"""Utilitários compartilhados (stdlib, Windows) para orquestração operacional VSM.

Fornece validação estrita de escopo VSM, seleção de modelo por complexidade/cota,
geração de configurações restritas para o CLI autenticado `agy`, sanitização de
ambiente, execução segura de Git e comparação mensurável com baseline honesta.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import stat
import subprocess
from pathlib import Path
from typing import Any, Iterable, Mapping, Sequence


class ErroOrquestracao(RuntimeError):
    """Erro base da orquestração operacional VSM."""


class ErroEscopo(ErroOrquestracao):
    """Caminho fora do escopo VSM, travessia ou arquivo sensível proibido."""


class ErroPermissao(ErroOrquestracao):
    """Configuração de permissões do CLI insegura ou não ancorada."""


class ErroCotaIndisponivel(ErroOrquestracao):
    """Nenhuma faixa de modelo elegível possui cota disponível."""


class ErroConflito(ErroOrquestracao):
    """Alteração concorrente no destino impede incorporação sem perda."""


class ErroSincronizacao(ErroOrquestracao):
    """Condição insegura impede sincronização Git fast-forward."""


class ErroAutorizacaoPublicacao(ErroOrquestracao):
    """Pré-condição obrigatória ausente ou violada para autorização de publicação."""


FAIXAS_ORDENADAS = ("low", "medium", "high")

COMPLEXIDADE_PARA_FAIXA = {
    "baixa": "low",
    "media": "medium",
    "alta": "high",
}

MODELOS_POR_FAMILIA = {
    "neon": {
        "low": "gemini-4-neon-low",
        "medium": "gemini-4-neon-medium",
        "high": "gemini-4-neon-high",
    },
    "carbon": {
        "low": "gemini-4-carbon-low",
        "medium": "gemini-4-carbon-medium",
        "high": "gemini-4-carbon-high",
    },
}

MODELOS_POR_FAIXA = MODELOS_POR_FAMILIA["neon"]

MODELOS_AGY_VALIDOS = frozenset(
    modelo for mapa in MODELOS_POR_FAMILIA.values() for modelo in mapa.values()
)

REGEX_SHA_GIT = re.compile(r"^[0-9a-fA-F]{40}$")

COTA_MINIMA_PCT = 15

CHAVES_API_PROIBIDAS = (
    "GEMINI_API_KEY",
    "GOOGLE_API_KEY",
    "ANTIGRAVITY_API_KEY",
    "OPENAI_API_KEY",
    "ANTHROPIC_API_KEY",
)

SEGMENTOS_PROIBIDOS = frozenset(
    {
        ".git",
        ".vsm-runtime",
        "node_modules",
        ".venv",
        ".venv-antigravity",
        "__pycache__",
    }
)

EXTENSOES_SENSIVEIS = frozenset({".key", ".pem", ".pfx", ".p12"})

NOMES_SENSIVEIS = frozenset({"gemini-antigravity-key.xml", "id_rsa", "id_ed25519"})

METACARACTERES_PROIBIDOS = ("&&", "||", ";", "|", "`", "$(", ">", "<", "\n", "\r")

PADROES_CORINGA_AMPLOS = (
    re.compile(r"^\^\.\*\$$"),
    re.compile(r"^\^\.\+\$$"),
    re.compile(r"(?<!\\)\.\*"),
    re.compile(r"(?<!\\)\*"),
)

PADROES_SEGREDOS = (
    re.compile(r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----"),
    re.compile(r"\bAIza[0-9A-Za-z\-_]{35}\b"),
    re.compile(r"\bsb_secret_[0-9A-Za-z\-_]{16,}\b"),
    re.compile(r"\bghp_[0-9A-Za-z]{30,}\b"),
)


def _on_rm_error(func: Any, path: str, _exc_info: Any) -> None:
    os.chmod(path, stat.S_IWRITE)
    func(path)


def remover_arvore_segura(caminho: Path) -> None:
    """Remove diretório no Windows limpando atributos somente leitura."""
    if caminho.exists():
        shutil.rmtree(caminho, onerror=_on_rm_error)


def calcular_sha256(arquivo: Path) -> str:
    h = hashlib.sha256()
    with arquivo.open("rb") as fh:
        for bloco in iter(lambda: fh.read(65536), b""):
            h.update(bloco)
    return h.hexdigest()


def eh_arquivo_sensivel(caminho_relativo: str) -> bool:
    partes = [p for p in caminho_relativo.replace("\\", "/").split("/") if p]
    for parte in partes:
        parte_lower = parte.lower()
        if parte_lower in SEGMENTOS_PROIBIDOS:
            return True
        if parte_lower == ".env" or parte_lower.startswith(".env."):
            return True
        if parte_lower in NOMES_SENSIVEIS:
            return True
    nome = partes[-1].lower() if partes else ""
    for ext in EXTENSOES_SENSIVEIS:
        if nome.endswith(ext):
            return True
    return False


def normalizar_caminho_relativo(caminho: str) -> str:
    """Normaliza para POSIX relativo e rejeita travessias, caminhos absolutos e sensíveis."""
    if not isinstance(caminho, str) or not caminho.strip():
        raise ErroEscopo("Caminho relativo vazio ou inválido.")
    bruto = caminho.strip().replace("\\", "/")
    if bruto.startswith("/") or bruto.startswith("~"):
        raise ErroEscopo(f"Caminho absoluto não permitido: {caminho}")
    if re.match(r"^[A-Za-z]:", bruto):
        raise ErroEscopo(f"Caminho com unidade Windows não permitido: {caminho}")
    partes = [p for p in bruto.split("/") if p not in ("", ".")]
    if not partes:
        raise ErroEscopo(f"Caminho inválido: {caminho}")
    if any(p == ".." for p in partes):
        raise ErroEscopo(f"Travessia de diretório ('..') proibida: {caminho}")
    normalizado = "/".join(partes)
    if eh_arquivo_sensivel(normalizado):
        raise ErroEscopo(f"Arquivo ou diretório sensível proibido: {caminho}")
    return normalizado


def validar_caminho_dentro_raiz(raiz: Path, destino: Path) -> Path:
    """Garante que `destino` resolve estritamente dentro de `raiz` (proteção contra symlink)."""
    raiz_res = raiz.resolve()
    destino_res = destino.resolve()
    try:
        destino_res.relative_to(raiz_res)
    except ValueError as exc:
        raise ErroEscopo(f"Caminho escapa da raiz autorizada ({raiz_res}): {destino}") from exc
    return destino_res


def caminho_no_escopo(caminho_rel: str, escopo_permitido: Sequence[str]) -> bool:
    """Verifica se `caminho_rel` corresponde a um arquivo ou prefixo permitido."""
    norm = normalizar_caminho_relativo(caminho_rel)
    for item in escopo_permitido:
        item_norm = normalizar_caminho_relativo(item)
        if norm == item_norm or norm.startswith(item_norm + "/"):
            return True
    return False


def localizar_agy_padrao() -> Path:
    """Retorna o caminho esperado do executável assinado `agy.exe` no Windows."""
    userprofile = os.environ.get("USERPROFILE")
    base = Path(userprofile) if userprofile else Path.home()
    return base / ".gemini" / "bin" / ("agy.exe" if os.name == "nt" else "agy")


def ambiente_sem_chaves_api(env_base: Mapping[str, str] | None = None) -> dict[str, str]:
    """Cria cópia do ambiente removendo chaves de API para garantir uso exclusivo da conta."""
    env = dict(os.environ if env_base is None else env_base)
    for chave in CHAVES_API_PROIBIDAS:
        env.pop(chave, None)
    env["PYTHONUTF8"] = "1"
    return env


def validar_sha_git(sha: str) -> str:
    """Valida SHA Git completo de 40 caracteres hexadecimais."""
    if not isinstance(sha, str) or not REGEX_SHA_GIT.match(sha.strip()):
        raise ErroAutorizacaoPublicacao(f"SHA Git inválido (esperado 40 hex): {sha!r}")
    return sha.strip().lower()


def selecionar_modelo(
    complexidade: str,
    cotas: Mapping[str, float | int] | None = None,
    cota_minima_pct: float = COTA_MINIMA_PCT,
    modelo_explicito: str | None = None,
    familia: str = "neon",
) -> dict[str, Any]:
    """Seleciona faixa e modelo real do CLI `agy` por complexidade, família e cota.

    Famílias suportadas: `neon` (`gemini-4-neon-low/medium/high`) e `carbon`
    (`gemini-4-carbon-low/medium/high`). Se a cota da faixa ideal estiver abaixo de
    `cota_minima_pct`, degrada de forma rastreável para a faixa inferior.
    """
    comp_norm = complexidade.strip().lower()
    if comp_norm not in COMPLEXIDADE_PARA_FAIXA:
        raise ValueError(f"Complexidade inválida: {complexidade!r}. Use: baixa, media ou alta.")

    fam_norm = familia.strip().lower()
    if fam_norm not in MODELOS_POR_FAMILIA:
        raise ValueError(f"Família de modelo inválida: {familia!r}. Use: neon ou carbon.")
    modelos_familia = MODELOS_POR_FAMILIA[fam_norm]

    faixa_ideal = COMPLEXIDADE_PARA_FAIXA[comp_norm]
    if modelo_explicito:
        slug = modelo_explicito.strip()
        if slug not in MODELOS_AGY_VALIDOS:
            raise ValueError(
                f"Modelo agy inválido: {slug!r}. Modelos disponíveis: {', '.join(sorted(MODELOS_AGY_VALIDOS))}."
            )
        return {
            "complexidade": comp_norm,
            "familia": fam_norm,
            "faixa": faixa_ideal,
            "modelo": slug,
            "degradado_por_cota": False,
            "motivo": "Modelo real agy informado explicitamente.",
        }

    if cotas is None:
        return {
            "complexidade": comp_norm,
            "familia": fam_norm,
            "faixa": faixa_ideal,
            "modelo": modelos_familia[faixa_ideal],
            "degradado_por_cota": False,
            "motivo": "Cota não restringida; selecionada faixa ideal.",
        }

    idx_ideal = FAIXAS_ORDENADAS.index(faixa_ideal)
    candidatas = list(reversed(FAIXAS_ORDENADAS[: idx_ideal + 1]))

    for faixa in candidatas:
        saldo = float(cotas.get(faixa, 0))
        if saldo >= cota_minima_pct:
            degradado = faixa != faixa_ideal
            motivo = (
                f"Faixa ideal '{faixa_ideal}' abaixo do limite ({cota_minima_pct}%); degradada para '{faixa}'."
                if degradado
                else f"Faixa ideal '{faixa}' com cota suficiente ({saldo:.0f}%)."
            )
            return {
                "complexidade": comp_norm,
                "familia": fam_norm,
                "faixa": faixa,
                "modelo": modelos_familia[faixa],
                "degradado_por_cota": degradado,
                "cota_restante_pct": saldo,
                "motivo": motivo,
            }

    for faixa in candidatas:
        saldo = float(cotas.get(faixa, 0))
        if saldo > 0:
            return {
                "complexidade": comp_norm,
                "familia": fam_norm,
                "faixa": faixa,
                "modelo": modelos_familia[faixa],
                "degradado_por_cota": True,
                "cota_restante_pct": saldo,
                "motivo": f"Cota reduzida ({saldo:.0f}%); executando na faixa '{faixa}'.",
            }

    raise ErroCotaIndisponivel(
        f"Nenhuma faixa elegível ({', '.join(candidatas)}) possui cota disponível. "
        "Interrompa a rodada e aguarde renovação da cota sem fallback pago."
    )


def validar_comando_ancorado(padrao: str) -> str:
    """Valida expressão regular ancorada de comando permitido sem encadeamento ou coringa amplo."""
    if not isinstance(padrao, str) or not padrao.strip():
        raise ErroPermissao("Expressão de comando vazio não permitida.")
    texto = padrao.strip()
    if not (texto.startswith("^") and texto.endswith("$")) or len(texto) <= 2:
        raise ErroPermissao(f"Comando permitido deve ser expressão ancorada (^...$): {padrao!r}")
    for meta in METACARACTERES_PROIBIDOS:
        if meta in texto:
            raise ErroPermissao(f"Metacaractere de encadeamento/redirecionamento proibido ({meta!r}): {padrao!r}")
    for rx in PADROES_CORINGA_AMPLOS:
        if rx.search(texto):
            raise ErroPermissao(f"Coringa amplo proibido em comando permitido: {padrao!r}")
    try:
        re.compile(texto)
    except re.error as exc:
        raise ErroPermissao(f"Expressão regular inválida ({padrao!r}): {exc}") from exc
    return texto


def gerar_settings_restritos(
    comandos_permitidos: Iterable[str],
    destino_settings: Path,
    permitir_vazio: bool = False,
) -> dict[str, Any]:
    """Gera arquivo JSON temporário de permissões restritas para `--settings` do CLI `agy`."""
    lista = [validar_comando_ancorado(cmd) for cmd in comandos_permitidos]
    if not lista:
        if not permitir_vazio:
            raise ErroPermissao("Lista de comandos permitidos não pode ser vazia.")
        conteudo: dict[str, Any] = {}
    else:
        conteudo = {
            "disable_permission_checks": False,
            "permission_mode": "allowlist",
            "allowed_commands": lista,
        }
    destino_settings.parent.mkdir(parents=True, exist_ok=True)
    destino_settings.write_text(
        json.dumps(conteudo, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return conteudo


def executar_git(
    repo_dir: Path,
    args: Sequence[str],
    check: bool = True,
) -> subprocess.CompletedProcess[str]:
    """Executa comando Git sem shell, com UTF-8 explícito e diagnóstico claro."""
    proc = subprocess.run(
        ["git", *args],
        cwd=str(repo_dir),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        shell=False,
        check=False,
    )
    if check and proc.returncode != 0:
        detalhe = (proc.stderr or proc.stdout).strip()
        raise ErroOrquestracao(f"Falha ao executar git {' '.join(args)} (código {proc.returncode}): {detalhe}")
    return proc


def detectar_segredos_em_texto(texto: str) -> list[str]:
    """Detecta padrões explícitos de vazamento de credenciais em texto/diff."""
    achados: list[str] = []
    for idx, rx in enumerate(PADROES_SEGREDOS, start=1):
        if rx.search(texto):
            achados.append(f"padrao_segredo_{idx}")
    return achados


def comparar_metricas_baseline(
    atual: Mapping[str, Any],
    baseline: Mapping[str, Any] | None,
) -> dict[str, Any]:
    """Compara métricas de tempo e tokens contra baseline honesta sem fabricar números."""
    if not baseline:
        return {
            "comparavel": False,
            "motivo": "Baseline ausente; registrar execução atual como referência inicial.",
        }

    t_atual = atual.get("duracao_segundos")
    tok_atual = atual.get("tokens_total")
    t_base = baseline.get("duracao_segundos")
    tok_base = baseline.get("tokens_total")

    if any(v is None for v in (t_atual, tok_atual, t_base, tok_base)):
        return {
            "comparavel": False,
            "motivo": "Baseline incompleta (tempo ou tokens ausentes); comparação não fabricada.",
        }

    t_atual_f = float(t_atual)
    t_base_f = float(t_base)
    tok_atual_i = int(tok_atual)
    tok_base_i = int(tok_base)

    delta_tempo = round(t_atual_f - t_base_f, 3)
    delta_tokens = tok_atual_i - tok_base_i
    delta_tempo_pct = round((delta_tempo / t_base_f) * 100.0, 2) if t_base_f > 0 else None
    delta_tokens_pct = round((delta_tokens / tok_base_i) * 100.0, 2) if tok_base_i > 0 else None

    return {
        "comparavel": True,
        "escopo_baseline": baseline.get("escopo"),
        "delta_tempo_segundos": delta_tempo,
        "delta_tempo_pct": delta_tempo_pct,
        "delta_tokens": delta_tokens,
        "delta_tokens_pct": delta_tokens_pct,
    }
