"""Scripts reutilizáveis (stdlib, Windows) de orquestração operacional VSM.

Etapas cobertas:
1. `preparar`: prepara cópia Git isolada restrita ao VSM com índice base e
   workflows somente leitura na raiz.
2. `delegar`: executa o CLI autenticado `agy` em modo não interativo com
   permissões restritas (`--settings`), sem chaves de API no ambiente e com
   seleção de modelo por complexidade e cota.
3. `consolidar`: analisa stream-json, código de saída, `denied_actions`, escopo,
   arquivos somente leitura, vazamento de segredos e métricas (tempo/tokens).
4. `incorporar`: incorpora alterações aprovadas no destino VSM com proteção
   atômica contra conflitos (comparação de SHA-256 contra a base).
5. `sincronizar`: sincroniza repositório Git exclusivamente por fast-forward
   seguro (`--ff-only`), bloqueando sujeira, divergência ou efeitos fora de `vsm/`.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import stat
import subprocess
import sys
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Mapping, Sequence

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import orquestracao_comum as comum  # noqa: E402

ARQUIVO_MANIFESTO = "manifesto_base.json"
ARQUIVO_EXECUCAO = "execucao_agy.json"
ARQUIVO_STREAM = "stream_agy.jsonl"
ARQUIVO_SETTINGS = "settings_restritos.json"
ARQUIVO_CONSOLIDACAO = "consolidacao.json"


def _copiar_item_restrito(origem_vsm: Path, destino_trabalho: Path, caminho_rel: str) -> list[str]:
    """Copia arquivo ou diretório autorizado dentro de `origem_vsm` ignorando sensíveis."""
    norm = comum.normalizar_caminho_relativo(caminho_rel)
    src = comum.validar_caminho_dentro_raiz(origem_vsm, origem_vsm / norm)
    if not src.exists():
        raise comum.ErroEscopo(f"Caminho autorizado não encontrado em {origem_vsm}: {norm}")

    copiados: list[str] = []
    if src.is_file():
        dst = comum.validar_caminho_dentro_raiz(destino_trabalho, destino_trabalho / norm)
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        os.chmod(dst, stat.S_IREAD | stat.S_IWRITE)
        copiados.append(norm)
        return copiados

    for raiz_atual, dirs, arquivos in os.walk(src):
        raiz_path = Path(raiz_atual)
        dirs[:] = [d for d in dirs if d.lower() not in comum.SEGMENTOS_PROIBIDOS]
        for nome_arq in arquivos:
            arq_src = raiz_path / nome_arq
            rel_posix = arq_src.relative_to(origem_vsm).as_posix()
            if comum.eh_arquivo_sensivel(rel_posix):
                continue
            comum.validar_caminho_dentro_raiz(origem_vsm, arq_src)
            dst = comum.validar_caminho_dentro_raiz(destino_trabalho, destino_trabalho / rel_posix)
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(arq_src, dst)
            os.chmod(dst, stat.S_IREAD | stat.S_IWRITE)
            copiados.append(rel_posix)
    return copiados


def preparar_copia_isolada(
    origem_vsm: Path,
    destino_trabalho: Path,
    diretorio_metadados: Path,
    caminhos_autorizados: Sequence[str],
    workflows_somente_leitura: Sequence[Path] = (),
) -> dict[str, Any]:
    """Cria cópia Git isolada restrita ao VSM com índice base staged e manifesto SHA-256."""
    origem_res = origem_vsm.resolve()
    destino_res = destino_trabalho.resolve()
    meta_res = diretorio_metadados.resolve()

    if not origem_res.is_dir():
        raise comum.ErroEscopo(f"Diretório origem VSM inexistente: {origem_res}")

    try:
        destino_res.relative_to(origem_res)
        raise comum.ErroEscopo("O diretório isolado de trabalho não pode ficar dentro da origem VSM.")
    except ValueError:
        pass

    try:
        origem_res.relative_to(destino_res)
        raise comum.ErroEscopo("O diretório isolado de trabalho não pode ser pai da origem VSM.")
    except ValueError:
        pass

    if destino_res.exists():
        comum.remover_arvore_segura(destino_res)
    destino_res.mkdir(parents=True, exist_ok=True)
    meta_res.mkdir(parents=True, exist_ok=True)

    copiados: list[str] = []
    for caminho in caminhos_autorizados:
        copiados.extend(_copiar_item_restrito(origem_res, destino_res, caminho))

    arquivos_readonly: list[str] = []
    hashes_readonly: dict[str, str] = {}
    for wf in workflows_somente_leitura:
        wf_path = Path(wf).resolve()
        if not wf_path.is_file():
            raise comum.ErroEscopo(f"Workflow somente leitura não encontrado: {wf_path}")
        nome_wf = wf_path.name
        if "/" in nome_wf or "\\" in nome_wf or nome_wf in ("..", "."):
            raise comum.ErroEscopo(f"Nome de workflow inválido: {nome_wf}")
        dst_wf = comum.validar_caminho_dentro_raiz(destino_res, destino_res / nome_wf)
        shutil.copy2(wf_path, dst_wf)
        os.chmod(dst_wf, stat.S_IREAD)
        arquivos_readonly.append(nome_wf)
        hashes_readonly[nome_wf] = comum.calcular_sha256(dst_wf)

    hashes_base: dict[str, str] = {}
    for rel in sorted(set(copiados)):
        hashes_base[rel] = comum.calcular_sha256(destino_res / rel)

    comum.executar_git(destino_res, ["init", "-b", "main"])
    comum.executar_git(destino_res, ["config", "user.name", "VSM Isolado"])
    comum.executar_git(destino_res, ["config", "user.email", "vsm-isolado@example.invalid"])
    comum.executar_git(destino_res, ["add", "-A"])

    manifesto: dict[str, Any] = {
        "criado_em": datetime.now(timezone.utc).isoformat(),
        "origem_vsm": str(origem_res),
        "destino_trabalho": str(destino_res),
        "caminhos_autorizados": [comum.normalizar_caminho_relativo(c) for c in caminhos_autorizados],
        "hashes_base": hashes_base,
        "arquivos_somente_leitura": sorted(arquivos_readonly),
        "hashes_somente_leitura": hashes_readonly,
    }
    (meta_res / ARQUIVO_MANIFESTO).write_text(
        json.dumps(manifesto, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return manifesto


def delegar_agy(
    destino_trabalho: Path,
    diretorio_metadados: Path,
    prompt: str,
    comandos_permitidos: Sequence[str],
    complexidade: str = "media",
    cotas: Mapping[str, float | int] | None = None,
    modelo_explicito: str | None = None,
    familia: str = "neon",
    conversation_id: str | None = None,
    permitir_sem_comandos: bool = False,
    timeout_segundos: int = 600,
    agy_bin: Path | None = None,
) -> dict[str, Any]:
    """Executa o CLI autenticado `agy` em cópia isolada com permissões restritas."""
    destino_res = destino_trabalho.resolve()
    meta_res = diretorio_metadados.resolve()
    meta_res.mkdir(parents=True, exist_ok=True)

    if not destino_res.is_dir():
        raise comum.ErroEscopo(f"Cópia isolada inexistente: {destino_res}")
    if not prompt or not prompt.strip():
        raise ValueError("O prompt de delegação não pode ser vazio.")

    selecao = comum.selecionar_modelo(
        complexidade=complexidade,
        cotas=cotas,
        modelo_explicito=modelo_explicito,
        familia=familia,
    )
    settings_path = meta_res / ARQUIVO_SETTINGS
    comum.gerar_settings_restritos(
        comandos_permitidos,
        settings_path,
        permitir_vazio=permitir_sem_comandos,
    )

    executavel = Path(agy_bin).resolve() if agy_bin is not None else comum.localizar_agy_padrao()
    if not executavel.is_file():
        raise comum.ErroOrquestracao(f"Executável agy não encontrado: {executavel}")

    cmd = [
        str(executavel),
        "--print",
        prompt,
        "--output-format",
        "stream-json",
        "--settings",
        str(settings_path),
        "--model",
        selecao["modelo"],
    ]
    if conversation_id:
        cmd.extend(["--conversation", conversation_id.strip()])

    env_seguro = comum.ambiente_sem_chaves_api()
    inicio = time.monotonic()
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(destino_res),
            env=env_seguro,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            shell=False,
            timeout=timeout_segundos,
            check=False,
        )
        expirou = False
        codigo_saida = proc.returncode
        stdout_texto = proc.stdout or ""
        stderr_texto = proc.stderr or ""
    except subprocess.TimeoutExpired as exc:
        expirou = True
        codigo_saida = 124
        stdout_texto = (exc.stdout or "") if isinstance(exc.stdout, str) else ""
        stderr_texto = (exc.stderr or "") if isinstance(exc.stderr, str) else ""
    duracao = round(time.monotonic() - inicio, 3)

    (meta_res / ARQUIVO_STREAM).write_text(stdout_texto, encoding="utf-8")

    registro: dict[str, Any] = {
        "executado_em": datetime.now(timezone.utc).isoformat(),
        "executavel": str(executavel),
        "codigo_saida": codigo_saida,
        "expirou_timeout": expirou,
        "duracao_segundos": duracao,
        "selecao_modelo": selecao,
        "settings_path": str(settings_path),
        "stderr_resumo": stderr_texto[:2000],
    }
    (meta_res / ARQUIVO_EXECUCAO).write_text(
        json.dumps(registro, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return registro


def _listar_alteracoes_copia(
    destino_trabalho: Path, manifesto: Mapping[str, Any]
) -> tuple[list[str], list[str], list[str], list[str]]:
    """Compara o estado atual da cópia isolada contra o manifesto base."""
    hashes_base: Mapping[str, str] = manifesto.get("hashes_base", {})
    hashes_ro: Mapping[str, str] = manifesto.get("hashes_somente_leitura", {})

    alterados: list[str] = []
    novos: list[str] = []
    removidos: list[str] = []
    readonly_violados: list[str] = []

    for nome_ro, hash_ro in hashes_ro.items():
        arq_ro = destino_trabalho / nome_ro
        if not arq_ro.is_file() or comum.calcular_sha256(arq_ro) != hash_ro:
            readonly_violados.append(nome_ro)

    encontrados_base: set[str] = set()
    for raiz_atual, dirs, arquivos in os.walk(destino_trabalho):
        raiz_path = Path(raiz_atual)
        dirs[:] = [d for d in dirs if d != ".git"]
        for nome_arq in arquivos:
            arq = raiz_path / nome_arq
            rel = arq.relative_to(destino_trabalho).as_posix()
            if rel in hashes_ro:
                continue
            if rel in hashes_base:
                encontrados_base.add(rel)
                if comum.calcular_sha256(arq) != hashes_base[rel]:
                    alterados.append(rel)
            else:
                novos.append(rel)

    for rel_base in hashes_base:
        if rel_base not in encontrados_base:
            removidos.append(rel_base)

    return sorted(alterados), sorted(novos), sorted(removidos), sorted(readonly_violados)


def consolidar_resultado(
    destino_trabalho: Path,
    diretorio_metadados: Path,
    escopo_permitido: Sequence[str],
    baseline: Mapping[str, Any] | None = None,
) -> dict[str, Any]:
    """Consolida resultado da delegação validando negativas, escopo, segredos e métricas."""
    destino_res = destino_trabalho.resolve()
    meta_res = diretorio_metadados.resolve()

    manifesto = json.loads((meta_res / ARQUIVO_MANIFESTO).read_text(encoding="utf-8"))
    execucao = json.loads((meta_res / ARQUIVO_EXECUCAO).read_text(encoding="utf-8"))
    stream_linhas = (meta_res / ARQUIVO_STREAM).read_text(encoding="utf-8").splitlines()

    negativas: list[str] = []
    eventos: list[dict[str, Any]] = []
    denied_actions: list[Any] = []
    conversation_id: str | None = None
    evento_resultado: dict[str, Any] | None = None

    for linha in stream_linhas:
        texto = linha.strip()
        if not texto:
            continue
        try:
            ev = json.loads(texto)
        except json.JSONDecodeError:
            continue
        if not isinstance(ev, dict):
            continue
        eventos.append(ev)

        payload_interno = ev.get("result") if isinstance(ev.get("result"), dict) else None
        if ev.get("conversation_id"):
            conversation_id = str(ev["conversation_id"])
        if payload_interno and payload_interno.get("conversation_id"):
            conversation_id = str(payload_interno["conversation_id"])

        for fonte in (ev, payload_interno):
            if isinstance(fonte, dict):
                ev_denied = fonte.get("denied_actions")
                if isinstance(ev_denied, list) and ev_denied:
                    denied_actions.extend(ev_denied)

        if ev.get("event") == "result" or ev.get("type") == "result":
            evento_resultado = payload_interno if payload_interno is not None else ev

    if execucao.get("expirou_timeout"):
        negativas.append("Execução excedeu o tempo limite (timeout).")
    if execucao.get("codigo_saida") != 0:
        negativas.append(f"Código de saída diferente de zero: {execucao.get('codigo_saida')}.")

    if evento_resultado is None and eventos:
        ultimo = eventos[-1]
        evento_resultado = ultimo.get("result") if isinstance(ultimo.get("result"), dict) else ultimo

    if not evento_resultado:
        negativas.append("Evento final JSON ausente no stream do CLI.")
        status_final = "AUSENTE"
        resposta_util = ""
        usage: Mapping[str, Any] = {}
        duracao_envelope: float | None = None
    else:
        status_final = str(evento_resultado.get("status", "DESCONHECIDO"))
        if status_final != "SUCCESS":
            negativas.append(f"Status final não aprovado: {status_final}.")
        resposta_bruta = evento_resultado.get("response")
        if resposta_bruta is None and isinstance(evento_resultado.get("result"), str):
            resposta_bruta = evento_resultado.get("result")
        resposta_util = str(resposta_bruta or "").strip()
        if not resposta_util:
            negativas.append("Resposta útil vazia no evento final.")
        usage = evento_resultado.get("usage") if isinstance(evento_resultado.get("usage"), dict) else {}
        dur_raw = evento_resultado.get("duration_seconds")
        duracao_envelope = float(dur_raw) if isinstance(dur_raw, (int, float)) else None

    if denied_actions:
        negativas.append(
            f"Ações negadas detectadas em denied_actions ({len(denied_actions)}), mesmo com código {execucao.get('codigo_saida')}."
        )

    alterados, novos, removidos, readonly_violados = _listar_alteracoes_copia(destino_res, manifesto)
    if readonly_violados:
        negativas.append(f"Arquivos somente leitura violados: {', '.join(readonly_violados)}.")
    if removidos:
        negativas.append(f"Remoção não autorizada de arquivos da base detectada: {', '.join(removidos)}.")

    fora_escopo: list[str] = []
    for rel in [*alterados, *novos]:
        try:
            if not comum.caminho_no_escopo(rel, escopo_permitido):
                fora_escopo.append(rel)
        except comum.ErroEscopo:
            fora_escopo.append(rel)
    if fora_escopo:
        negativas.append(f"Alterações fora do escopo permitido: {', '.join(sorted(fora_escopo))}.")

    # Verifica vazamento explícito de segredos nos arquivos alterados/novos e na resposta
    for rel in [*alterados, *novos]:
        arq = destino_res / rel
        if arq.is_file():
            conteudo = arq.read_text(encoding="utf-8", errors="ignore")
            segredos = comum.detectar_segredos_em_texto(conteudo)
            if segredos:
                negativas.append(f"Possível segredo detectado em {rel}: {', '.join(segredos)}.")
    if resposta_util:
        seg_resp = comum.detectar_segredos_em_texto(resposta_util)
        if seg_resp:
            negativas.append(f"Possível segredo detectado na resposta: {', '.join(seg_resp)}.")

    tokens_entrada = usage.get("input_tokens")
    tokens_saida = usage.get("output_tokens")
    tokens_total = usage.get("total_tokens")
    if tokens_total is None and tokens_entrada is not None and tokens_saida is not None:
        tokens_total = int(tokens_entrada) + int(tokens_saida)

    duracao_medida = (
        round(duracao_envelope, 3)
        if duracao_envelope is not None
        else execucao.get("duracao_segundos")
    )
    metricas = {
        "duracao_segundos": duracao_medida,
        "duracao_parede_segundos": execucao.get("duracao_segundos"),
        "modelo_usado": execucao.get("selecao_modelo", {}).get("modelo"),
        "faixa_usada": execucao.get("selecao_modelo", {}).get("faixa"),
        "degradado_por_cota": execucao.get("selecao_modelo", {}).get("degradado_por_cota", False),
        "tokens_entrada": tokens_entrada,
        "tokens_saida": tokens_saida,
        "tokens_total": tokens_total,
    }

    resultado: dict[str, Any] = {
        "aprovado": len(negativas) == 0,
        "status_final": status_final,
        "codigo_saida": execucao.get("codigo_saida"),
        "conversation_id": conversation_id,
        "resposta_util": resposta_util,
        "denied_actions": denied_actions,
        "arquivos_alterados": alterados,
        "arquivos_novos": novos,
        "arquivos_removidos": removidos,
        "arquivos_somente_leitura_violados": readonly_violados,
        "negativas_detectadas": negativas,
        "metricas": metricas,
        "comparacao_baseline": comum.comparar_metricas_baseline(metricas, baseline),
    }
    (meta_res / ARQUIVO_CONSOLIDACAO).write_text(
        json.dumps(resultado, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return resultado


def incorporar_alteracoes(
    destino_trabalho: Path,
    diretorio_metadados: Path,
    destino_vsm: Path,
    consolidado: Mapping[str, Any] | None = None,
    dry_run: bool = False,
) -> dict[str, Any]:
    """Incorpora arquivos aprovados no destino VSM com proteção atômica contra conflitos."""
    destino_trab_res = destino_trabalho.resolve()
    meta_res = diretorio_metadados.resolve()
    destino_vsm_res = destino_vsm.resolve()

    manifesto = json.loads((meta_res / ARQUIVO_MANIFESTO).read_text(encoding="utf-8"))
    if consolidado is None:
        consolidado = json.loads((meta_res / ARQUIVO_CONSOLIDACAO).read_text(encoding="utf-8"))

    if not consolidado.get("aprovado"):
        motivos = "; ".join(consolidado.get("negativas_detectadas", [])) or "Consolidação não aprovada."
        raise comum.ErroOrquestracao(f"Incorporação recusada: {motivos}")
    if consolidado.get("arquivos_removidos"):
        raise comum.ErroOrquestracao(
            "Incorporação recusada: remoções de arquivos exigem revisão e ação explícita."
        )

    hashes_base: Mapping[str, str] = manifesto.get("hashes_base", {})
    arquivos_ro = set(manifesto.get("arquivos_somente_leitura", []))
    alterados = list(consolidado.get("arquivos_alterados", []))
    novos = list(consolidado.get("arquivos_novos", []))

    conflitos: list[str] = []
    plano: list[tuple[str, Path, Path]] = []

    for rel in [*alterados, *novos]:
        norm = comum.normalizar_caminho_relativo(rel)
        if norm in arquivos_ro:
            raise comum.ErroEscopo(f"Proibido incorporar arquivo somente leitura: {norm}")
        src = comum.validar_caminho_dentro_raiz(destino_trab_res, destino_trab_res / norm)
        dst = comum.validar_caminho_dentro_raiz(destino_vsm_res, destino_vsm_res / norm)
        if not src.is_file():
            raise comum.ErroEscopo(f"Arquivo de origem ausente na cópia isolada: {norm}")

        if norm in hashes_base:
            if not dst.is_file():
                conflitos.append(f"{norm} (removido no destino após preparação)")
            elif comum.calcular_sha256(dst) != hashes_base[norm]:
                conflitos.append(f"{norm} (modificado no destino após preparação)")
        else:
            if dst.exists():
                conflitos.append(f"{norm} (arquivo novo já existe no destino)")

        plano.append((norm, src, dst))

    if conflitos:
        raise comum.ErroConflito(
            "Incorporação abortada para proteger alterações existentes. Conflitos: "
            + "; ".join(conflitos)
        )

    incorporados: list[str] = []
    if not dry_run:
        for norm, src, dst in plano:
            dst.parent.mkdir(parents=True, exist_ok=True)
            if dst.exists():
                os.chmod(dst, stat.S_IREAD | stat.S_IWRITE)
            shutil.copy2(src, dst)
            incorporados.append(norm)
    else:
        incorporados = [norm for norm, _, _ in plano]

    return {
        "dry_run": dry_run,
        "incorporados": incorporados,
        "destino_vsm": str(destino_vsm_res),
    }


def sincronizar_ff_seguro(
    repo_dir: Path,
    alvo_ref: str = "origin/main",
    fazer_fetch: bool = False,
    remote: str = "origin",
    restringir_ao_vsm: bool = True,
    prefixo_vsm: str = "vsm/",
) -> dict[str, Any]:
    """Sincroniza branch atual exclusivamente via `--ff-only`, sem perda e sem efeitos fora de `vsm/`."""
    repo_res = repo_dir.resolve()
    if not (repo_res / ".git").exists():
        raise comum.ErroSincronizacao(f"Diretório não é um repositório Git: {repo_res}")

    # 1. Bloqueia qualquer sujeira no working tree ou índice (protege VSM e outros projetos)
    porcelain = comum.executar_git(repo_res, ["status", "--porcelain"]).stdout.strip()
    if porcelain:
        raise comum.ErroSincronizacao(
            "Working tree ou índice com alterações pendentes; sincronização abortada sem perda."
        )

    if fazer_fetch:
        comum.executar_git(repo_res, ["fetch", "--prune", remote])

    sha_anterior = comum.executar_git(repo_res, ["rev-parse", "HEAD"]).stdout.strip()
    sha_alvo = comum.executar_git(repo_res, ["rev-parse", alvo_ref]).stdout.strip()

    contagem = comum.executar_git(
        repo_res, ["rev-list", "--left-right", "--count", f"HEAD...{alvo_ref}"]
    ).stdout.strip()
    partes = contagem.split()
    ahead, behind = int(partes[0]), int(partes[1])

    if ahead > 0 and behind > 0:
        raise comum.ErroSincronizacao(
            f"Histórico divergente (ahead={ahead}, behind={behind}); fast-forward recusado."
        )
    if ahead > 0 and behind == 0:
        return {
            "status": "ja_adiantado",
            "sha_anterior": sha_anterior,
            "sha_atual": sha_anterior,
            "arquivos_afetados": [],
        }
    if ahead == 0 and behind == 0:
        return {
            "status": "ja_sincronizado",
            "sha_anterior": sha_anterior,
            "sha_atual": sha_anterior,
            "arquivos_afetados": [],
        }

    # 2. Inspeciona arquivos que seriam trazidos pelo fast-forward
    diff_out = comum.executar_git(repo_res, ["diff", "--name-only", f"HEAD..{alvo_ref}"]).stdout.strip()
    arquivos_entrantes = [linha.strip() for linha in diff_out.splitlines() if linha.strip()]

    if restringir_ao_vsm:
        fora_vsm = [arq for arq in arquivos_entrantes if not arq.startswith(prefixo_vsm)]
        if fora_vsm:
            raise comum.ErroSincronizacao(
                "Sincronização bloqueada: commits entrantes afetam arquivos fora de "
                f"{prefixo_vsm}: {', '.join(fora_vsm)}"
            )

    # 3. Aplica exclusivamente fast-forward
    comum.executar_git(repo_res, ["merge", "--ff-only", alvo_ref])
    sha_atual = comum.executar_git(repo_res, ["rev-parse", "HEAD"]).stdout.strip()

    return {
        "status": "ff_aplicado",
        "sha_anterior": sha_anterior,
        "sha_atual": sha_atual,
        "sha_alvo": sha_alvo,
        "arquivos_afetados": arquivos_entrantes,
    }


def preparar_autorizacao_publicacao(
    sha_alvo: str,
    branch_alvo: str,
    destino_ambiente: str,
    ci_run_id: str,
    ci_head_sha: str,
    ci_conclusao: str,
    revisao_referencia: str,
    revisao_aprovada: bool,
    working_tree_limpo: bool,
    secret_scan_ok: bool,
    free_limits_ok: bool,
    destino_arquivo: Path,
    validade_minutos: int = 60,
    agora_utc: datetime | None = None,
) -> dict[str, Any]:
    """Prepara preflight local de publicação vinculado a SHA, CI e destino.

    Quando o GitHub exige aprovação no Environment `online-restricted`, esta etapa
    atua apenas como preflight local (sem exigir segunda aprovação humana local,
    sem verificação remota e sem garantia criptográfica de arquivo local).
    """
    sha_norm = comum.validar_sha_git(sha_alvo)
    ci_sha_norm = comum.validar_sha_git(ci_head_sha)
    bloqueios: list[str] = []

    if branch_alvo != "main":
        bloqueios.append(f"Branch '{branch_alvo}' bloqueada: publicação permitida apenas a partir de 'main'.")
    if destino_ambiente != "online-restricted":
        bloqueios.append(
            f"Destino '{destino_ambiente}' bloqueado: apenas 'online-restricted' está autorizado."
        )
    if not ci_run_id or not str(ci_run_id).strip():
        bloqueios.append("Identificador de execução do VSM CI ausente.")
    if ci_sha_norm != sha_norm:
        bloqueios.append(f"CI head_sha ({ci_sha_norm[:7]}) diverge do SHA alvo ({sha_norm[:7]}).")
    if str(ci_conclusao).strip().lower() != "success":
        bloqueios.append(f"VSM CI não aprovado (conclusão: {ci_conclusao!r}).")
    if not revisao_aprovada or not revisao_referencia.strip():
        bloqueios.append("Revisão técnica aprovada e referência vinculada são obrigatórias.")
    if not working_tree_limpo:
        bloqueios.append("Working tree sujo bloqueia preparação de publicação.")
    if not secret_scan_ok:
        bloqueios.append("Verificação de secret_scan (T084) não confirmada.")
    if not free_limits_ok:
        bloqueios.append("Verificação de limites gratuitos (T117 A) não confirmada.")
    if validade_minutos <= 0 or validade_minutos > 240:
        bloqueios.append("Validade do preflight deve ficar entre 1 e 240 minutos.")

    if bloqueios:
        raise comum.ErroAutorizacaoPublicacao("Publicação bloqueada: " + " ".join(bloqueios))

    ref_agora = agora_utc if agora_utc is not None else datetime.now(timezone.utc)
    expira = ref_agora + timedelta(minutes=validade_minutos)
    registro: dict[str, Any] = {
        "tipo": "preflight_local_publicacao",
        "autorizacao_id": f"pub-{uuid.uuid4().hex[:12]}",
        "uso_unico": True,
        "consumida": False,
        "aprovacao_humana_unica_em": "github_environment",
        "verificacao_remota_executada": False,
        "criada_em": ref_agora.isoformat(),
        "expira_em": expira.isoformat(),
        "sha_alvo": sha_norm,
        "branch_alvo": branch_alvo,
        "destino_ambiente": destino_ambiente,
        "ci_run_id": str(ci_run_id).strip(),
        "ci_conclusao": "success",
        "revisao_referencia": revisao_referencia.strip(),
        "controles_github_obrigatorios": [
            "branch_protection_main",
            "environment_online_restricted_approval",
            "workflow_dispatch_manual",
            "vsm_ci_green_for_sha",
        ],
    }

    destino_arquivo.parent.mkdir(parents=True, exist_ok=True)
    destino_arquivo.write_text(
        json.dumps(registro, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return registro


def validar_autorizacao_publicacao(
    arquivo_autorizacao: Path,
    sha_atual: str,
    branch_atual: str,
    destino_atual: str = "online-restricted",
    agora_utc: datetime | None = None,
    marcar_consumida: bool = False,
) -> dict[str, Any]:
    """Valida preflight local de uso único, invalidando em caso de divergência, expiração ou reuso.

    Não exige segunda aprovação humana local quando a aprovação única ocorre no
    GitHub Environment `online-restricted`, e não realiza verificação remota.
    """
    if not arquivo_autorizacao.is_file():
        return {
            "valida": False,
            "verificacao_remota_executada": False,
            "motivos_invalidacao": ["Arquivo de preflight local inexistente."],
        }

    dados = json.loads(arquivo_autorizacao.read_text(encoding="utf-8"))
    motivos: list[str] = []

    if dados.get("consumida"):
        motivos.append("Preflight local de uso único já consumido; gere novo preflight após nova revisão.")

    try:
        sha_norm = comum.validar_sha_git(sha_atual)
    except comum.ErroAutorizacaoPublicacao as exc:
        sha_norm = ""
        motivos.append(str(exc))
    if sha_norm and dados.get("sha_alvo") != sha_norm:
        motivos.append(
            f"SHA alterado após preparação ({str(dados.get('sha_alvo', ''))[:7]} != {sha_norm[:7]}); preflight invalidado."
        )
    if dados.get("branch_alvo") != branch_atual:
        motivos.append(
            f"Branch divergente ({dados.get('branch_alvo')} != {branch_atual}); preflight invalidado."
        )
    if dados.get("destino_ambiente") != destino_atual:
        motivos.append(
            f"Destino divergente ({dados.get('destino_ambiente')} != {destino_atual}); preflight invalidado."
        )

    ref_agora = agora_utc if agora_utc is not None else datetime.now(timezone.utc)
    expira_str = dados.get("expira_em")
    try:
        expira_dt = datetime.fromisoformat(str(expira_str))
        if ref_agora > expira_dt:
            motivos.append("Preflight expirado; prepare novo preflight vinculado ao estado atual.")
    except ValueError:
        motivos.append("Data de expiração inválida no arquivo de preflight.")

    valida = len(motivos) == 0
    if valida and marcar_consumida:
        dados["consumida"] = True
        dados["consumida_em"] = ref_agora.isoformat()
        arquivo_autorizacao.write_text(
            json.dumps(dados, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    return {
        "valida": valida,
        "autorizacao_id": dados.get("autorizacao_id"),
        "aprovacao_humana_unica_em": dados.get("aprovacao_humana_unica_em", "github_environment"),
        "verificacao_remota_executada": False,
        "consumida": bool(dados.get("consumida")),
        "motivos_invalidacao": motivos,
    }


def _construir_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Orquestração operacional reutilizável VSM (Windows, Python stdlib)."
    )
    sub = parser.add_subparsers(dest="comando", required=True)

    p_prep = sub.add_parser("preparar", help="Prepara cópia Git isolada restrita ao VSM.")
    p_prep.add_argument("--origem-vsm", required=True, type=Path)
    p_prep.add_argument("--destino-trabalho", required=True, type=Path)
    p_prep.add_argument("--diretorio-metadados", required=True, type=Path)
    p_prep.add_argument("--caminho", action="append", required=True, dest="caminhos")
    p_prep.add_argument("--workflow-ro", action="append", default=[], type=Path, dest="workflows")

    p_del = sub.add_parser("delegar", help="Executa agy autenticado com permissões restritas.")
    p_del.add_argument("--destino-trabalho", required=True, type=Path)
    p_del.add_argument("--diretorio-metadados", required=True, type=Path)
    p_del.add_argument("--prompt", required=True)
    p_del.add_argument("--permitir", action="append", default=[], dest="comandos")
    p_del.add_argument("--permitir-sem-comandos", action="store_true")
    p_del.add_argument("--complexidade", default="media", choices=["baixa", "media", "alta"])
    p_del.add_argument("--familia", default="neon", choices=["neon", "carbon"])
    p_del.add_argument("--modelo", default=None)
    p_del.add_argument("--conversation", default=None)
    p_del.add_argument("--timeout", type=int, default=600)
    p_del.add_argument("--agy-bin", type=Path, default=None)

    p_cons = sub.add_parser("consolidar", help="Consolida resultado validando negativas e métricas.")
    p_cons.add_argument("--destino-trabalho", required=True, type=Path)
    p_cons.add_argument("--diretorio-metadados", required=True, type=Path)
    p_cons.add_argument("--escopo", action="append", required=True, dest="escopos")
    p_cons.add_argument("--baseline-json", type=Path, default=None)

    p_inc = sub.add_parser("incorporar", help="Incorpora alterações aprovadas com proteção a conflitos.")
    p_inc.add_argument("--destino-trabalho", required=True, type=Path)
    p_inc.add_argument("--diretorio-metadados", required=True, type=Path)
    p_inc.add_argument("--destino-vsm", required=True, type=Path)
    p_inc.add_argument("--dry-run", action="store_true")

    p_sync = sub.add_parser("sincronizar", help="Sincroniza branch apenas via fast-forward seguro.")
    p_sync.add_argument("--repo-dir", required=True, type=Path)
    p_sync.add_argument("--alvo-ref", default="origin/main")
    p_sync.add_argument("--fetch", action="store_true")
    p_sync.add_argument("--remote", default="origin")
    p_sync.add_argument("--permitir-fora-vsm", action="store_true")

    p_pub = sub.add_parser(
        "preparar-publicacao",
        help="Prepara localmente autorização única de publicação vinculada a SHA, CI e destino.",
    )
    p_pub.add_argument("--sha-alvo", required=True)
    p_pub.add_argument("--branch-alvo", default="main")
    p_pub.add_argument("--destino-ambiente", default="online-restricted")
    p_pub.add_argument("--ci-run-id", required=True)
    p_pub.add_argument("--ci-head-sha", required=True)
    p_pub.add_argument("--ci-conclusao", required=True)
    p_pub.add_argument("--revisao-referencia", required=True)
    p_pub.add_argument("--revisao-aprovada", action="store_true")
    p_pub.add_argument("--working-tree-limpo", action="store_true")
    p_pub.add_argument("--secret-scan-ok", action="store_true")
    p_pub.add_argument("--free-limits-ok", action="store_true")
    p_pub.add_argument("--destino-arquivo", required=True, type=Path)
    p_pub.add_argument("--validade-minutos", type=int, default=60)

    p_val = sub.add_parser(
        "validar-publicacao",
        help="Valida autorização local de publicação de uso único.",
    )
    p_val.add_argument("--arquivo-autorizacao", required=True, type=Path)
    p_val.add_argument("--sha-atual", required=True)
    p_val.add_argument("--branch-atual", default="main")
    p_val.add_argument("--destino-atual", default="online-restricted")
    p_val.add_argument("--marcar-consumida", action="store_true")

    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = _construir_parser()
    args = parser.parse_args(argv)
    try:
        if args.comando == "preparar":
            res = preparar_copia_isolada(
                origem_vsm=args.origem_vsm,
                destino_trabalho=args.destino_trabalho,
                diretorio_metadados=args.diretorio_metadados,
                caminhos_autorizados=args.caminhos,
                workflows_somente_leitura=args.workflows,
            )
        elif args.comando == "delegar":
            res = delegar_agy(
                destino_trabalho=args.destino_trabalho,
                diretorio_metadados=args.diretorio_metadados,
                prompt=args.prompt,
                comandos_permitidos=args.comandos,
                complexidade=args.complexidade,
                modelo_explicito=args.modelo,
                familia=args.familia,
                conversation_id=args.conversation,
                permitir_sem_comandos=args.permitir_sem_comandos,
                timeout_segundos=args.timeout,
                agy_bin=args.agy_bin,
            )
        elif args.comando == "consolidar":
            baseline = None
            if args.baseline_json:
                baseline = json.loads(args.baseline_json.read_text(encoding="utf-8"))
            res = consolidar_resultado(
                destino_trabalho=args.destino_trabalho,
                diretorio_metadados=args.diretorio_metadados,
                escopo_permitido=args.escopos,
                baseline=baseline,
            )
        elif args.comando == "incorporar":
            res = incorporar_alteracoes(
                destino_trabalho=args.destino_trabalho,
                diretorio_metadados=args.diretorio_metadados,
                destino_vsm=args.destino_vsm,
                dry_run=args.dry_run,
            )
        elif args.comando == "sincronizar":
            res = sincronizar_ff_seguro(
                repo_dir=args.repo_dir,
                alvo_ref=args.alvo_ref,
                fazer_fetch=args.fetch,
                remote=args.remote,
                restringir_ao_vsm=not args.permitir_fora_vsm,
            )
        elif args.comando == "preparar-publicacao":
            res = preparar_autorizacao_publicacao(
                sha_alvo=args.sha_alvo,
                branch_alvo=args.branch_alvo,
                destino_ambiente=args.destino_ambiente,
                ci_run_id=args.ci_run_id,
                ci_head_sha=args.ci_head_sha,
                ci_conclusao=args.ci_conclusao,
                revisao_referencia=args.revisao_referencia,
                revisao_aprovada=args.revisao_aprovada,
                working_tree_limpo=args.working_tree_limpo,
                secret_scan_ok=args.secret_scan_ok,
                free_limits_ok=args.free_limits_ok,
                destino_arquivo=args.destino_arquivo,
                validade_minutos=args.validade_minutos,
            )
        elif args.comando == "validar-publicacao":
            res = validar_autorizacao_publicacao(
                arquivo_autorizacao=args.arquivo_autorizacao,
                sha_atual=args.sha_atual,
                branch_atual=args.branch_atual,
                destino_atual=args.destino_atual,
                marcar_consumida=args.marcar_consumida,
            )
        else:
            raise comum.ErroOrquestracao(f"Subcomando desconhecido: {args.comando}")

        print(json.dumps(res, ensure_ascii=False, indent=2))
        if args.comando == "consolidar" and not res.get("aprovado"):
            return 2
        if args.comando == "validar-publicacao" and not res.get("valida"):
            return 2
        return 0
    except comum.ErroOrquestracao as exc:
        print(json.dumps({"erro": type(exc).__name__, "mensagem": str(exc)}, ensure_ascii=False), file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
