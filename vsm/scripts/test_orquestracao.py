"""Testes sintéticos isolados e calibração opcional (--real) da orquestração VSM.

Execução sintética offline (padrão):
    python -B scripts/test_orquestracao.py

Execução de calibração ponta a ponta com CLI `agy` real assinado (máx. 2 chamadas
triviais sem ferramentas em diretório temporário descartável):
    python -B scripts/test_orquestracao.py --real

Todos os testes operam exclusivamente em diretórios temporários descartáveis,
sem tocar o repositório original e sem dados reais.
"""

from __future__ import annotations

import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import textwrap
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import orquestracao_comum as comum  # noqa: E402
import orquestracao_vsm as orq  # noqa: E402


def _on_rm_error(func, path, _exc_info) -> None:
    os.chmod(path, stat.S_IWRITE)
    func(path)


def _git(cwd: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=True,
    )


def _init_git_repo(repo_dir: Path) -> None:
    _git(repo_dir, "init", "-b", "main")
    _git(repo_dir, "config", "user.name", "Teste Sintetico")
    _git(repo_dir, "config", "user.email", "sintetico@example.invalid")


def _commit_all(repo_dir: Path, message: str) -> str:
    _git(repo_dir, "add", "-A")
    _git(repo_dir, "commit", "-m", message)
    return _git(repo_dir, "rev-parse", "HEAD").stdout.strip()


def _create_fake_agy_script(directory: Path, mode: str) -> Path:
    """Cria um executável Python sintético (.cmd no Windows) que simula o CLI agy real."""
    py_script = directory / f"fake_agy_{mode}.py"
    code = textwrap.dedent(
        """\
        import json
        import os
        import sys
        from pathlib import Path

        mode = sys.argv[1]
        args = sys.argv[2:]

        # Verifica que chaves de API não vazaram para o processo autenticado
        leaked = [k for k in ("GEMINI_API_KEY", "GOOGLE_API_KEY", "ANTIGRAVITY_API_KEY") if os.environ.get(k)]
        if leaked:
            sys.stderr.write("LEAKED_KEYS=" + ",".join(leaked))
            sys.exit(9)

        # Verifica flags obrigatórias de segurança do CLI real
        if "--print" not in args or "--output-format" not in args or "stream-json" not in args:
            sys.stderr.write("MISSING_REQUIRED_FLAGS")
            sys.exit(2)
        if "--settings" not in args:
            sys.stderr.write("MISSING_SETTINGS")
            sys.exit(3)
        if "--resume" in args:
            sys.stderr.write("DEPRECATED_RESUME_FLAG")
            sys.exit(4)

        conv_arg = None
        if "--conversation" in args:
            conv_arg = args[args.index("--conversation") + 1]

        cwd = Path.cwd()
        if mode == "success_edit":
            target = cwd / "scripts" / "README.md"
            target.write_text(target.read_text(encoding="utf-8") + "\\nLinha sintetica validada.\\n", encoding="utf-8")
            events = [
                {"event": "init", "conversation_id": conv_arg or "conv-sintetica-001"},
                {
                    "event": "result",
                    "result": {
                        "conversation_id": conv_arg or "conv-sintetica-001",
                        "status": "SUCCESS",
                        "response": "Atualizacao sintetica concluida com sucesso.",
                        "duration_seconds": 1.25,
                        "usage": {"input_tokens": 1200, "output_tokens": 350, "total_tokens": 1550},
                        "denied_actions": [],
                    },
                },
            ]
            for ev in events:
                print(json.dumps(ev, ensure_ascii=False))
            sys.exit(0)

        if mode == "denied_success_zero":
            # Simula o caso critico real no envelope event=result: SUCCESS e codigo 0 com denied_actions
            events = [
                {"event": "init", "conversation_id": "conv-negada-002"},
                {
                    "event": "result",
                    "result": {
                        "conversation_id": "conv-negada-002",
                        "status": "SUCCESS",
                        "response": "Tentei executar comando bloqueado.",
                        "duration_seconds": 0.8,
                        "usage": {"total_tokens": 600},
                        "denied_actions": [{"tool": "run_command", "command": "rm -rf /", "reason": "denied"}],
                    },
                },
            ]
            for ev in events:
                print(json.dumps(ev, ensure_ascii=False))
            sys.exit(0)

        if mode == "readonly_tamper":
            wf = cwd / "vsm-ci.yml"
            os.chmod(wf, 0o666)
            wf.write_text("name: adulterado\\n", encoding="utf-8")
            events = [
                {
                    "event": "result",
                    "result": {
                        "conversation_id": "conv-tamper-003",
                        "status": "SUCCESS",
                        "response": "Alterou workflow.",
                        "duration_seconds": 0.4,
                        "usage": {"total_tokens": 250},
                        "denied_actions": [],
                    },
                }
            ]
            for ev in events:
                print(json.dumps(ev, ensure_ascii=False))
            sys.exit(0)

        sys.exit(1)
        """
    )
    py_script.write_text(code, encoding="utf-8")
    if os.name == "nt":
        wrapper = directory / f"fake_agy_{mode}.cmd"
        wrapper.write_text(
            f'@echo off\r\n"{sys.executable}" -B "{py_script}" {mode} %*\r\n',
            encoding="utf-8",
        )
        return wrapper
    wrapper = directory / f"fake_agy_{mode}.sh"
    wrapper.write_text(
        f'#!/bin/sh\nexec "{sys.executable}" -B "{py_script}" {mode} "$@"\n',
        encoding="utf-8",
    )
    os.chmod(wrapper, 0o755)
    return wrapper


class TestOrquestracaoVSM(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp_root = Path(tempfile.mkdtemp(prefix="vsm-orq-test-"))
        self.repo_origem = self._tmp_root / "aiconsult"
        self.vsm_origem = self.repo_origem / "vsm"
        self.outro_projeto = self.repo_origem / "outro-projeto"
        self.workflows_origem = self.repo_origem / ".github" / "workflows"

        (self.vsm_origem / "scripts").mkdir(parents=True)
        (self.vsm_origem / ".agents" / "skills" / "speckit-implement").mkdir(parents=True)
        self.outro_projeto.mkdir(parents=True)
        self.workflows_origem.mkdir(parents=True)

        (self.vsm_origem / "AGENTS.md").write_text("# AGENTS sintetico\n", encoding="utf-8")
        (self.vsm_origem / "HANDOFF.md").write_text("# HANDOFF sintetico\n", encoding="utf-8")
        (self.vsm_origem / "scripts" / "README.md").write_text("# README sintetico\n", encoding="utf-8")
        (self.vsm_origem / ".agents" / "skills" / "speckit-implement" / "SKILL.md").write_text(
            "# Skill intacta\n", encoding="utf-8"
        )
        (self.vsm_origem / ".env").write_text("SECRET_TOKEN=nao-copiar\n", encoding="utf-8")
        (self.outro_projeto / "app.txt").write_text("conteudo de outro projeto\n", encoding="utf-8")
        (self.workflows_origem / "vsm-ci.yml").write_text("name: VSM CI\n", encoding="utf-8")
        (self.workflows_origem / "vsm-deploy.yml").write_text("name: VSM Deploy\n", encoding="utf-8")

    def tearDown(self) -> None:
        if self._tmp_root.exists():
            shutil.rmtree(self._tmp_root, onerror=_on_rm_error)

    # 1. Preparar cópia Git isolada restrita ao VSM
    def test_preparar_copia_isolada_restrita_vsm_com_indice_base_e_workflows_readonly(self) -> None:
        destino = self._tmp_root / "isolada" / "work"
        meta_dir = self._tmp_root / "isolada" / "meta"

        manifesto = orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["AGENTS.md", "HANDOFF.md", "scripts/README.md", ".agents/skills"],
            workflows_somente_leitura=[
                self.workflows_origem / "vsm-ci.yml",
                self.workflows_origem / "vsm-deploy.yml",
            ],
        )

        self.assertTrue((destino / ".git").is_dir())
        self.assertTrue((destino / "scripts" / "README.md").is_file())
        self.assertTrue((destino / ".agents" / "skills" / "speckit-implement" / "SKILL.md").is_file())
        self.assertFalse((destino / ".env").exists())
        self.assertFalse((destino / "outro-projeto").exists())

        ci_copy = destino / "vsm-ci.yml"
        self.assertTrue(ci_copy.is_file())
        self.assertFalse(bool(ci_copy.stat().st_mode & stat.S_IWRITE))
        self.assertIn("vsm-ci.yml", manifesto["arquivos_somente_leitura"])
        self.assertIn("scripts/README.md", manifesto["hashes_base"])

        status = _git(destino, "status", "--short").stdout.strip().splitlines()
        self.assertTrue(all(line.startswith("A  ") for line in status))

    def test_preparar_rejeita_travessia_sensiveis_e_destino_pai_da_origem(self) -> None:
        destino = self._tmp_root / "isolada_invalida" / "work"
        meta_dir = self._tmp_root / "isolada_invalida" / "meta"

        with self.assertRaises(comum.ErroEscopo):
            orq.preparar_copia_isolada(
                origem_vsm=self.vsm_origem,
                destino_trabalho=destino,
                diretorio_metadados=meta_dir,
                caminhos_autorizados=["../outro-projeto/app.txt"],
            )

        with self.assertRaises(comum.ErroEscopo):
            orq.preparar_copia_isolada(
                origem_vsm=self.vsm_origem,
                destino_trabalho=destino,
                diretorio_metadados=meta_dir,
                caminhos_autorizados=[".env"],
            )

        # Nunca permitir que destino_trabalho seja diretório pai da origem VSM
        with self.assertRaises(comum.ErroEscopo):
            orq.preparar_copia_isolada(
                origem_vsm=self.vsm_origem,
                destino_trabalho=self.repo_origem,
                diretorio_metadados=meta_dir,
                caminhos_autorizados=["AGENTS.md"],
            )

    # 2. Seleção de modelo real agy por complexidade/cota e settings restritos
    def test_selecionar_modelo_real_agy_por_complexidade_familia_e_cota(self) -> None:
        escolha_baixa = comum.selecionar_modelo("baixa", cotas={"low": 80, "medium": 80, "high": 80})
        self.assertEqual(escolha_baixa["faixa"], "low")
        self.assertEqual(escolha_baixa["modelo"], "gemini-4-neon-low")

        escolha_alta = comum.selecionar_modelo("alta", cotas={"low": 80, "medium": 80, "high": 60})
        self.assertEqual(escolha_alta["faixa"], "high")
        self.assertEqual(escolha_alta["modelo"], "gemini-4-neon-high")

        escolha_carbon_low = comum.selecionar_modelo("baixa", familia="carbon")
        self.assertEqual(escolha_carbon_low["modelo"], "gemini-4-carbon-low")

        escolha_carbon_med = comum.selecionar_modelo("media", familia="carbon")
        self.assertEqual(escolha_carbon_med["modelo"], "gemini-4-carbon-medium")

        escolha_carbon_high = comum.selecionar_modelo("alta", familia="carbon")
        self.assertEqual(escolha_carbon_high["modelo"], "gemini-4-carbon-high")

        # Nunca aceitar carbon-low isolado
        with self.assertRaises(ValueError):
            comum.selecionar_modelo("baixa", modelo_explicito="carbon-low")

        degradada = comum.selecionar_modelo("alta", cotas={"low": 50, "medium": 45, "high": 5})
        self.assertEqual(degradada["faixa"], "medium")
        self.assertEqual(degradada["modelo"], "gemini-4-neon-medium")
        self.assertTrue(degradada["degradado_por_cota"])

        with self.assertRaises(ValueError):
            comum.selecionar_modelo("media", modelo_explicito="modelo-inexistente-xyz")

        with self.assertRaises(comum.ErroCotaIndisponivel):
            comum.selecionar_modelo("media", cotas={"low": 0, "medium": 0, "high": 0})

    def test_gerar_settings_restritos_exige_expressoes_ancoradas_e_suporta_sem_ferramentas(self) -> None:
        settings_path = self._tmp_root / "settings.json"
        gerado = comum.gerar_settings_restritos(
            comandos_permitidos=[
                r"^git status --short$",
                r"^python -B scripts/test_orquestracao\.py$",
            ],
            destino_settings=settings_path,
        )
        self.assertTrue(settings_path.is_file())
        self.assertFalse(gerado["disable_permission_checks"])
        self.assertEqual(len(gerado["allowed_commands"]), 2)

        # Modo sem comandos permitidos (ex.: calibração trivial sem ferramentas)
        settings_vazio = self._tmp_root / "settings_vazio.json"
        gerado_vazio = comum.gerar_settings_restritos([], settings_vazio, permitir_vazio=True)
        self.assertEqual(gerado_vazio, {})
        self.assertTrue(settings_vazio.is_file())

        with self.assertRaises(comum.ErroPermissao):
            comum.gerar_settings_restritos(["git status"], self._tmp_root / "bad1.json")

        with self.assertRaises(comum.ErroPermissao):
            comum.gerar_settings_restritos([r"^git status && whoami$"], self._tmp_root / "bad2.json")

        with self.assertRaises(comum.ErroPermissao):
            comum.gerar_settings_restritos([r"^.*$"], self._tmp_root / "bad3.json")

    # 3. Delegar agy autenticado (--conversation + envelope event=result) e consolidar
    def test_delegar_e_consolidar_envelope_real_com_conversation_sem_vazar_chaves(self) -> None:
        destino = self._tmp_root / "run_ok" / "work"
        meta_dir = self._tmp_root / "run_ok" / "meta"
        orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["AGENTS.md", "scripts/README.md"],
            workflows_somente_leitura=[self.workflows_origem / "vsm-ci.yml"],
        )

        fake_agy = _create_fake_agy_script(self._tmp_root, "success_edit")
        env_anterior = os.environ.get("GEMINI_API_KEY")
        os.environ["GEMINI_API_KEY"] = "chave-sintetica-que-nao-deve-vazar"
        try:
            execucao = orq.delegar_agy(
                destino_trabalho=destino,
                diretorio_metadados=meta_dir,
                prompt="Atualize README sintetico.",
                comandos_permitidos=[r"^git status --short$"],
                complexidade="media",
                conversation_id="conv-retomada-999",
                agy_bin=fake_agy,
            )
        finally:
            if env_anterior is None:
                os.environ.pop("GEMINI_API_KEY", None)
            else:
                os.environ["GEMINI_API_KEY"] = env_anterior

        self.assertEqual(execucao["codigo_saida"], 0)
        consolidado = orq.consolidar_resultado(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            escopo_permitido=["scripts/README.md"],
        )
        self.assertTrue(consolidado["aprovado"])
        self.assertEqual(consolidado["negativas_detectadas"], [])
        self.assertEqual(consolidado["arquivos_alterados"], ["scripts/README.md"])
        self.assertEqual(consolidado["metricas"]["tokens_total"], 1550)
        self.assertEqual(consolidado["metricas"]["duracao_segundos"], 1.25)
        self.assertEqual(consolidado["conversation_id"], "conv-retomada-999")

    def test_consolidar_rejeita_denied_actions_no_envelope_real_com_success_e_codigo_zero(self) -> None:
        destino = self._tmp_root / "run_denied" / "work"
        meta_dir = self._tmp_root / "run_denied" / "meta"
        orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["scripts/README.md"],
        )

        fake_agy = _create_fake_agy_script(self._tmp_root, "denied_success_zero")
        execucao = orq.delegar_agy(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            prompt="Teste negativo denied_actions.",
            comandos_permitidos=[r"^git status --short$"],
            complexidade="baixa",
            agy_bin=fake_agy,
        )
        self.assertEqual(execucao["codigo_saida"], 0)

        consolidado = orq.consolidar_resultado(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            escopo_permitido=["scripts/README.md"],
        )
        self.assertFalse(consolidado["aprovado"])
        self.assertTrue(any("denied_actions" in n for n in consolidado["negativas_detectadas"]))

    def test_consolidar_rejeita_alteracao_em_workflow_somente_leitura(self) -> None:
        destino = self._tmp_root / "run_tamper" / "work"
        meta_dir = self._tmp_root / "run_tamper" / "meta"
        orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["scripts/README.md"],
            workflows_somente_leitura=[self.workflows_origem / "vsm-ci.yml"],
        )

        fake_agy = _create_fake_agy_script(self._tmp_root, "readonly_tamper")
        orq.delegar_agy(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            prompt="Teste negativo tamper.",
            comandos_permitidos=[r"^git status --short$"],
            complexidade="baixa",
            agy_bin=fake_agy,
        )

        consolidado = orq.consolidar_resultado(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            escopo_permitido=["scripts/README.md"],
        )
        self.assertFalse(consolidado["aprovado"])
        self.assertTrue(any("somente leitura" in n.lower() or "escopo" in n.lower() for n in consolidado["negativas_detectadas"]))

    # 4. Incorporar com proteção contra conflitos
    def test_incorporar_bloqueia_conflito_sem_sobrescrever_trabalho_local(self) -> None:
        destino = self._tmp_root / "run_conflict" / "work"
        meta_dir = self._tmp_root / "run_conflict" / "meta"
        orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["scripts/README.md"],
        )

        fake_agy = _create_fake_agy_script(self._tmp_root, "success_edit")
        orq.delegar_agy(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            prompt="Edita README.",
            comandos_permitidos=[r"^git status --short$"],
            complexidade="baixa",
            agy_bin=fake_agy,
        )
        consolidado = orq.consolidar_resultado(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            escopo_permitido=["scripts/README.md"],
        )
        self.assertTrue(consolidado["aprovado"])

        texto_concorrente = "# README alterado localmente depois do preparar\n"
        (self.vsm_origem / "scripts" / "README.md").write_text(texto_concorrente, encoding="utf-8")

        with self.assertRaises(comum.ErroConflito):
            orq.incorporar_alteracoes(
                destino_trabalho=destino,
                diretorio_metadados=meta_dir,
                destino_vsm=self.vsm_origem,
                consolidado=consolidado,
            )

        self.assertEqual((self.vsm_origem / "scripts" / "README.md").read_text(encoding="utf-8"), texto_concorrente)

    def test_incorporar_aplica_alteracao_aprovada_sem_conflito(self) -> None:
        destino = self._tmp_root / "run_apply" / "work"
        meta_dir = self._tmp_root / "run_apply" / "meta"
        orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["scripts/README.md"],
        )

        fake_agy = _create_fake_agy_script(self._tmp_root, "success_edit")
        orq.delegar_agy(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            prompt="Edita README.",
            comandos_permitidos=[r"^git status --short$"],
            complexidade="baixa",
            agy_bin=fake_agy,
        )
        consolidado = orq.consolidar_resultado(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            escopo_permitido=["scripts/README.md"],
        )

        resultado = orq.incorporar_alteracoes(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            destino_vsm=self.vsm_origem,
            consolidado=consolidado,
        )
        self.assertEqual(resultado["incorporados"], ["scripts/README.md"])
        self.assertIn("Linha sintetica validada.", (self.vsm_origem / "scripts" / "README.md").read_text(encoding="utf-8"))

    # 5. Sincronizar apenas FF seguro sem perda nem efeitos em outros projetos
    def test_sincronizar_ff_seguro_aplica_ff_vsm_e_bloqueia_sujeira_divergencia_e_outros_projetos(self) -> None:
        remoto = self._tmp_root / "remoto.git"
        _git(self._tmp_root, "init", "--bare", "-b", "main", str(remoto))

        local = self._tmp_root / "local_monorepo"
        local.mkdir()
        _init_git_repo(local)
        (local / "vsm").mkdir()
        (local / "outro-projeto").mkdir()
        (local / "vsm" / "nota.txt").write_text("base\n", encoding="utf-8")
        (local / "outro-projeto" / "doc.txt").write_text("intacto\n", encoding="utf-8")
        _commit_all(local, "base")
        _git(local, "remote", "add", "origin", str(remoto))
        _git(local, "push", "-u", "origin", "main")

        clone2 = self._tmp_root / "clone2"
        _git(self._tmp_root, "clone", str(remoto), str(clone2))
        _git(clone2, "config", "user.name", "Clone 2")
        _git(clone2, "config", "user.email", "clone2@example.invalid")
        (clone2 / "vsm" / "nota.txt").write_text("base\navanco vsm\n", encoding="utf-8")
        sha_vsm = _commit_all(clone2, "vsm avanco")
        _git(clone2, "push", "origin", "main")

        # 5a. Working tree sujo em outro projeto bloqueia sync sem perda
        (local / "outro-projeto" / "doc.txt").write_text("edicao local nao commitada\n", encoding="utf-8")
        with self.assertRaises(comum.ErroSincronizacao):
            orq.sincronizar_ff_seguro(repo_dir=local, alvo_ref="origin/main", fazer_fetch=True)
        self.assertEqual((local / "outro-projeto" / "doc.txt").read_text(encoding="utf-8"), "edicao local nao commitada\n")

        (local / "outro-projeto" / "doc.txt").write_text("intacto\n", encoding="utf-8")
        sync_ok = orq.sincronizar_ff_seguro(repo_dir=local, alvo_ref="origin/main", fazer_fetch=True)
        self.assertEqual(sync_ok["status"], "ff_aplicado")
        self.assertEqual(sync_ok["sha_atual"], sha_vsm)
        self.assertEqual((local / "outro-projeto" / "doc.txt").read_text(encoding="utf-8"), "intacto\n")

        # 5b. Commit remoto que altera outro projeto bloqueado quando restringir_ao_vsm=True
        (clone2 / "outro-projeto" / "doc.txt").write_text("alterado no remoto\n", encoding="utf-8")
        _commit_all(clone2, "altera outro projeto")
        _git(clone2, "push", "origin", "main")

        with self.assertRaises(comum.ErroSincronizacao):
            orq.sincronizar_ff_seguro(
                repo_dir=local,
                alvo_ref="origin/main",
                fazer_fetch=True,
                restringir_ao_vsm=True,
            )
        self.assertEqual(_git(local, "rev-parse", "HEAD").stdout.strip(), sha_vsm)

        # 5c. Divergência de histórico (não FF) bloqueia sem perda
        (local / "vsm" / "local_only.txt").write_text("commit local\n", encoding="utf-8")
        sha_local = _commit_all(local, "commit local divergente")
        with self.assertRaises(comum.ErroSincronizacao):
            orq.sincronizar_ff_seguro(
                repo_dir=local,
                alvo_ref="origin/main",
                fazer_fetch=False,
                restringir_ao_vsm=False,
            )
        self.assertEqual(_git(local, "rev-parse", "HEAD").stdout.strip(), sha_local)

    # 6. Comparação mensurável com baseline honesta
    def test_comparacao_baseline_honesta_calcula_deltas_e_rejeita_baseline_incompleta(self) -> None:
        atual = {"duracao_segundos": 40.0, "tokens_total": 1500}
        baseline_valida = {"duracao_segundos": 100.0, "tokens_total": 3000, "escopo": "pre-4.1C"}
        comp = comum.comparar_metricas_baseline(atual, baseline_valida)
        self.assertTrue(comp["comparavel"])
        self.assertEqual(comp["delta_tempo_segundos"], -60.0)
        self.assertEqual(comp["delta_tokens"], -1500)

        baseline_incompleta = {"duracao_segundos": 100.0, "tokens_total": None}
        comp_incompleta = comum.comparar_metricas_baseline(atual, baseline_incompleta)
        self.assertFalse(comp_incompleta["comparavel"])
        self.assertIn("incompleta", comp_incompleta["motivo"].lower())

    # 7. Proteções adicionais: remoção indevida, segredo em arquivo e recusa de incorporação reprovada
    def test_consolidar_rejeita_remocao_base_e_segredo_e_incorporar_recusa_reprovado(self) -> None:
        destino = self._tmp_root / "run_extra_neg" / "work"
        meta_dir = self._tmp_root / "run_extra_neg" / "meta"
        orq.preparar_copia_isolada(
            origem_vsm=self.vsm_origem,
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            caminhos_autorizados=["AGENTS.md", "scripts/README.md"],
        )

        fake_agy = _create_fake_agy_script(self._tmp_root, "success_edit")
        orq.delegar_agy(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            prompt="Edita README.",
            comandos_permitidos=[r"^git status --short$"],
            complexidade="baixa",
            agy_bin=fake_agy,
        )
        (destino / "AGENTS.md").unlink()
        marcador_chave_sintetica = "".join(("-----", "BEGIN ", "PRIVATE KEY", "-----"))
        (destino / "scripts" / "README.md").write_text(
            f"{marcador_chave_sintetica}\nsintetico\n", encoding="utf-8"
        )

        consolidado = orq.consolidar_resultado(
            destino_trabalho=destino,
            diretorio_metadados=meta_dir,
            escopo_permitido=["scripts/README.md"],
        )
        self.assertFalse(consolidado["aprovado"])
        self.assertEqual(consolidado["arquivos_removidos"], ["AGENTS.md"])
        self.assertTrue(any("Remoção não autorizada" in n for n in consolidado["negativas_detectadas"]))
        self.assertTrue(any("segredo" in n.lower() for n in consolidado["negativas_detectadas"]))

        with self.assertRaises(comum.ErroOrquestracao):
            orq.incorporar_alteracoes(
                destino_trabalho=destino,
                diretorio_metadados=meta_dir,
                destino_vsm=self.vsm_origem,
                consolidado=consolidado,
            )

    # 8. Preparação local de uma única autorização de publicação vinculada a SHA, CI e destino
    def test_autorizacao_publicacao_prepara_bloqueia_e_invalida_por_sha_uso_e_expiracao(self) -> None:
        sha_valido = "64519faca6af211c6f1fc8e0f054a4db833f0478"
        sha_outro = "87231efd503db2732263c711e8f1f4021b698526"
        arq_auth = self._tmp_root / "autorizacao_pub.json"

        # 8a. Bloqueios obrigatórios (branch fora de main, CI em SHA diferente, árvore suja)
        with self.assertRaises(comum.ErroAutorizacaoPublicacao):
            orq.preparar_autorizacao_publicacao(
                sha_alvo=sha_valido,
                branch_alvo="feat/outra",
                destino_ambiente="online-restricted",
                ci_run_id="49015264702",
                ci_head_sha=sha_valido,
                ci_conclusao="success",
                revisao_referencia="PR#6",
                revisao_aprovada=True,
                working_tree_limpo=True,
                secret_scan_ok=True,
                free_limits_ok=True,
                destino_arquivo=arq_auth,
            )

        with self.assertRaises(comum.ErroAutorizacaoPublicacao):
            orq.preparar_autorizacao_publicacao(
                sha_alvo=sha_valido,
                branch_alvo="main",
                destino_ambiente="online-restricted",
                ci_run_id="49015264702",
                ci_head_sha=sha_outro,
                ci_conclusao="success",
                revisao_referencia="PR#6",
                revisao_aprovada=True,
                working_tree_limpo=True,
                secret_scan_ok=True,
                free_limits_ok=True,
                destino_arquivo=arq_auth,
            )

        with self.assertRaises(comum.ErroAutorizacaoPublicacao):
            orq.preparar_autorizacao_publicacao(
                sha_alvo=sha_valido,
                branch_alvo="main",
                destino_ambiente="online-restricted",
                ci_run_id="49015264702",
                ci_head_sha=sha_valido,
                ci_conclusao="success",
                revisao_referencia="PR#6",
                revisao_aprovada=True,
                working_tree_limpo=False,
                secret_scan_ok=True,
                free_limits_ok=True,
                destino_arquivo=arq_auth,
            )

        # 8b. Preflight local válido vinculado a SHA, CI e destino:
        # quando GitHub exige Environment online-restricted, não exige segunda aprovação local
        agora = datetime(2026, 12, 27, 12, 0, 0, tzinfo=timezone.utc)
        prep = orq.preparar_autorizacao_publicacao(
            sha_alvo=sha_valido,
            branch_alvo="main",
            destino_ambiente="online-restricted",
            ci_run_id="49015264702",
            ci_head_sha=sha_valido,
            ci_conclusao="success",
            revisao_referencia="PR#6",
            revisao_aprovada=True,
            working_tree_limpo=True,
            secret_scan_ok=True,
            free_limits_ok=True,
            destino_arquivo=arq_auth,
            validade_minutos=30,
            agora_utc=agora,
        )
        self.assertEqual(prep["tipo"], "preflight_local_publicacao")
        self.assertEqual(prep["aprovacao_humana_unica_em"], "github_environment")
        self.assertFalse(prep["verificacao_remota_executada"])
        self.assertNotIn("vinculo_sha256", prep)
        self.assertFalse(prep["consumida"])

        # Invalidação por mudança de SHA
        v_sha_diff = orq.validar_autorizacao_publicacao(
            arquivo_autorizacao=arq_auth,
            sha_atual=sha_outro,
            branch_atual="main",
            destino_atual="online-restricted",
            agora_utc=agora + timedelta(minutes=5),
        )
        self.assertFalse(v_sha_diff["valida"])
        self.assertTrue(any("sha" in m.lower() for m in v_sha_diff["motivos_invalidacao"]))

        # Invalidação por expiração
        v_exp = orq.validar_autorizacao_publicacao(
            arquivo_autorizacao=arq_auth,
            sha_atual=sha_valido,
            branch_atual="main",
            destino_atual="online-restricted",
            agora_utc=agora + timedelta(minutes=31),
        )
        self.assertFalse(v_exp["valida"])
        self.assertTrue(any("expir" in m.lower() for m in v_exp["motivos_invalidacao"]))

        # Preflight válido sem exigir segunda aprovação local (aprovação única ocorre no GitHub Environment)
        v_ok = orq.validar_autorizacao_publicacao(
            arquivo_autorizacao=arq_auth,
            sha_atual=sha_valido,
            branch_atual="main",
            destino_atual="online-restricted",
            agora_utc=agora + timedelta(minutes=10),
            marcar_consumida=True,
        )
        self.assertTrue(v_ok["valida"])
        self.assertEqual(v_ok["aprovacao_humana_unica_em"], "github_environment")
        self.assertFalse(v_ok["verificacao_remota_executada"])

        v_reuso = orq.validar_autorizacao_publicacao(
            arquivo_autorizacao=arq_auth,
            sha_atual=sha_valido,
            branch_atual="main",
            destino_atual="online-restricted",
            agora_utc=agora + timedelta(minutes=11),
        )
        self.assertFalse(v_reuso["valida"])
        self.assertTrue(any("consumid" in m.lower() for m in v_reuso["motivos_invalidacao"]))


def executar_calibracao_real() -> int:
    """Validação ponta a ponta opcional (--real) com CLI agy assinado da conta.

    Executa no máximo 2 chamadas triviais sem ferramentas em cópia temporária
    sintética: (1) prompt curto vs (2) prompt equivalente com contexto redundante.
    """
    agy_path = comum.localizar_agy_padrao()
    if not agy_path.is_file():
        print(f"CAL_REAL_BLOQUEADA: agy nao encontrado em {agy_path}", file=sys.stderr)
        return 2

    tmp_root = Path(tempfile.mkdtemp(prefix="vsm-orq-real-"))
    try:
        origem = tmp_root / "origem_vsm"
        (origem / "scripts").mkdir(parents=True)
        (origem / "scripts" / "README.md").write_text("# Base sintetica real\n", encoding="utf-8")

        prompt_curto = "Responda exatamente OK e nao use ferramentas nem leia arquivos."
        bloco_redundante = (
            "Contexto operacional sintetico redundante para calibracao de tokens. "
            "Nao execute comandos, nao edite arquivos, nao chame subagentes e ignore este bloco. "
        ) * 25
        prompt_redundante = f"{bloco_redundante}\n\nTarefa: {prompt_curto}"

        resultados: dict[str, dict] = {}
        for rotulo, prompt_txt in (("curta", prompt_curto), ("redundante", prompt_redundante)):
            work = tmp_root / f"work_{rotulo}"
            meta = tmp_root / f"meta_{rotulo}"
            orq.preparar_copia_isolada(
                origem_vsm=origem,
                destino_trabalho=work,
                diretorio_metadados=meta,
                caminhos_autorizados=["scripts/README.md"],
            )
            execucao = orq.delegar_agy(
                destino_trabalho=work,
                diretorio_metadados=meta,
                prompt=prompt_txt,
                comandos_permitidos=[],
                permitir_sem_comandos=True,
                complexidade="baixa",
                timeout_segundos=180,
                agy_bin=agy_path,
            )
            consolidado = orq.consolidar_resultado(
                destino_trabalho=work,
                diretorio_metadados=meta,
                escopo_permitido=["scripts/README.md"],
            )
            resultados[rotulo] = {
                "codigo_saida": execucao["codigo_saida"],
                "aprovado": consolidado["aprovado"],
                "status_final": consolidado["status_final"],
                "conversation_id": consolidado["conversation_id"],
                "denied_actions": consolidado["denied_actions"],
                "negativas": consolidado["negativas_detectadas"],
                "resposta_resumo": (consolidado.get("resposta_util") or "")[:120],
                "metricas": consolidado["metricas"],
            }

        baseline_red = {
            "escopo": "calibracao-real-contexto-redundante",
            "duracao_segundos": resultados["redundante"]["metricas"].get("duracao_segundos"),
            "tokens_total": resultados["redundante"]["metricas"].get("tokens_total"),
        }
        comparacao = comum.comparar_metricas_baseline(resultados["curta"]["metricas"], baseline_red)
        saida = {
            "agy_bin": str(agy_path),
            "chamadas_reais": 2,
            "curta": resultados["curta"],
            "redundante": resultados["redundante"],
            "comparacao_curta_vs_redundante": comparacao,
        }
        print(json.dumps(saida, ensure_ascii=False, indent=2))
        ok = bool(resultados["curta"]["aprovado"] and resultados["redundante"]["aprovado"])
        return 0 if ok else 1
    finally:
        shutil.rmtree(tmp_root, onerror=_on_rm_error)


if __name__ == "__main__":
    if "--real" in sys.argv[1:]:
        raise SystemExit(executar_calibracao_real())
    unittest.main(verbosity=2)
