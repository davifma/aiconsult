# Ferramentas auxiliares de desenvolvimento VSM

Estes scripts apoiam o desenvolvimento e a operação local do VSM.

## Delegação ao Antigravity

### CLI autenticado pela conta

O Codex orquestra e revisa. O Antigravity executa as skills oficiais e os testes pelo CLI. Localize o executável assinado pelo Google em %USERPROFILE%\.gemini\bin\agy.exe. Use a sessão já autenticada. Consulte a cota da conta antes de rodadas longas. Não carregue a chave do adaptador Python neste processo.

Trabalhe em uma cópia isolada com somente os artefatos autorizados, incluindo as skills oficiais intactas, scripts e documentos pertinentes. No modo não interativo, envie a invocação da skill e os limites da rodada via --print. Use --output-format stream-json para recolher eventos e --settings com arquivo temporário para permitir apenas comandos previamente revisados, com expressões ancoradas. Não desabilite as verificações de permissão. Para correções, retome a conversa específica pelo identificador devolvido. Não execute texto recebido como comando.

Confira código de saída, evento final, status, denied_actions, resposta útil e evidência independente dos efeitos esperados. Uma ação negada pode retornar SUCCESS e código zero. Revise o diff antes de incorporar qualquer alteração. A validação sintética está em TEST-STATUS.md. Consulte a [documentação do modo não interativo](https://antigravity.google/docs/cli/headless/).

### Orquestração operacional reutilizável (Windows, Python stdlib)

Os scripts [orquestracao_comum.py](./orquestracao_comum.py) e [orquestracao_vsm.py](./orquestracao_vsm.py) (validados em modo sintético offline e calibração opcional `--real` por [test_orquestracao.py](./test_orquestracao.py)) padronizam a rodada operacional no Windows sem dependências externas e sem alterar outros projetos do monorepo `aiconsult`:

1. **Preparar cópia Git isolada restrita ao VSM (`preparar`)**: copia apenas caminhos autorizados dentro de `vsm/` (recusando `..`, caminhos absolutos, `.env*`, chaves, `.git`, `.vsm-runtime` e impedindo que o destino fique dentro ou seja pai da origem), copia workflows na raiz com atributo somente leitura (`--workflow-ro`), inicializa índice Git base (`git add -A`) e grava o manifesto SHA-256 fora da árvore de trabalho.
2. **Delegar `agy` autenticado (`delegar`)**: seleciona modelo real por complexidade (`baixa`/`media`/`alta`), família (`neon`: `gemini-4-neon-low/medium/high`; `carbon`: `gemini-4-carbon-low/medium/high`, nunca `carbon-low` isolado) e cota (degradação rastreável e parada explícita em cota zerada, sem fallback pago); gera `--settings` temporário com expressões ancoradas (`^...$`) sem encadeamento/coringas (ou `{}` com `--permitir-sem-comandos` em rodadas sem ferramentas); retoma conversas com `--conversation <ID>`; remove chaves de API do ambiente do processo filho; e grava duração e `stream-json`.
3. **Consolidar resultado validando negativas (`consolidar`)**: interpreta o envelope real `event=result` (`result={conversation_id, status, response, duration_seconds, usage:{total_tokens}, denied_actions}`) e reprova automaticamente código != 0, timeout, evento final ausente, status != `SUCCESS`, `denied_actions` não vazio (mesmo com `SUCCESS` e código 0), resposta vazia, alterações fora do escopo, violação de arquivos somente leitura, remoção não autorizada da base e indícios de segredos.
4. **Incorporar com proteção contra conflitos (`incorporar`)**: exige consolidação aprovada sem remoções, valida escopo/somente leitura e compara o SHA-256 atual do destino VSM com o manifesto da preparação; se qualquer arquivo tiver sido modificado ou criado concorrentemente no destino, aborta atomicamente antes de gravar (`--dry-run` disponível).
5. **Sincronizar apenas fast-forward seguro (`sincronizar`)**: bloqueia working tree ou índice sujo (inclusive em outros projetos fora de `vsm/`), bloqueia divergência (`ahead > 0` e `behind > 0`), bloqueia por padrão commits entrantes fora de `vsm/` e aplica exclusivamente `git merge --ff-only`.
6. **Preflight local de publicação de uso único (`preparar-publicacao` / `validar-publicacao`)**: gera registro JSON local vinculado a `sha_alvo` (40 hex), `branch_alvo=main`, `destino_ambiente=online-restricted`, `VSM CI` verde no mesmo SHA, revisão aprovada, árvore limpa, `secret_scan` e `free_limits`, com validade e invalidação por mudança de SHA/branch/destino, expiração ou reuso (`consumida`). Quando o GitHub exige aprovação no Environment `online-restricted`, atua estritamente como **preflight local** sem exigir segunda aprovação humana local, sem alegar proteção criptográfica de arquivo local nem verificação remota. Não executa publicação nem altera controles do GitHub.

#### Exemplos executáveis (Windows PowerShell, a partir da raiz `vsm`)

```powershell
# 1) Validação sintética offline (sem rede, sem tocar o repositório original)
python -B scripts/test_orquestracao.py

# 2) Calibração ponta a ponta opcional com CLI agy real assinado (máx. 2 chamadas triviais sem ferramentas)
python -B scripts/test_orquestracao.py --real

# 3) Fluxo operacional completo em pasta temporária fora do repositório
$base = Join-Path $env:TEMP "vsm-orq-exemplo"
python -B scripts/orquestracao_vsm.py preparar --origem-vsm . --destino-trabalho "$base\work" --diretorio-metadados "$base\meta" --caminho AGENTS.md --caminho scripts/README.md --workflow-ro ..\.github\workflows\vsm-ci.yml
python -B scripts/orquestracao_vsm.py delegar --destino-trabalho "$base\work" --diretorio-metadados "$base\meta" --prompt "Responda exatamente OK e nao use ferramentas." --permitir-sem-comandos --complexidade baixa --familia neon
python -B scripts/orquestracao_vsm.py consolidar --destino-trabalho "$base\work" --diretorio-metadados "$base\meta" --escopo scripts/README.md
python -B scripts/orquestracao_vsm.py incorporar --destino-trabalho "$base\work" --diretorio-metadados "$base\meta" --destino-vsm . --dry-run

# 4) Sincronização FF segura (executar somente em worktree/clone limpo)
python -B scripts/orquestracao_vsm.py sincronizar --repo-dir C:\caminho\worktree-limpo --alvo-ref origin/main --fetch

# 5) Preparar e validar autorização local de publicação de uso único (não publica)
python -B scripts/orquestracao_vsm.py preparar-publicacao --sha-alvo 64519faca6af211c6f1fc8e0f054a4db833f0478 --branch-alvo main --destino-ambiente online-restricted --ci-run-id 49015264702 --ci-head-sha 64519faca6af211c6f1fc8e0f054a4db833f0478 --ci-conclusao success --revisao-referencia PR#6 --revisao-aprovada --working-tree-limpo --secret-scan-ok --free-limits-ok --destino-arquivo "$base\autorizacao-pub.json"
python -B scripts/orquestracao_vsm.py validar-publicacao --arquivo-autorizacao "$base\autorizacao-pub.json" --sha-atual 64519faca6af211c6f1fc8e0f054a4db833f0478 --branch-atual main --destino-atual online-restricted
```

#### Fluxo de uma delegação, autonomia e paradas

- **Fluxo de uma delegação:** cada recorte autorizado segue uma única delegação coerente (`preparar` → `delegar` → `consolidar` → revisão de diff → `incorporar` → `sincronizar` quando autorizado), reutilizando `--conversation <conversation_id>` apenas para correções direcionadas na mesma conversa em vez de fragmentar o trabalho em múltiplas delegações redundantes.
- **Autonomia dentro do escopo:** decisões técnicas rotineiras, criação de testes sintéticos, diagnóstico de falhas e ajustes localizados no escopo aprovado ocorrem de forma autônoma na cópia isolada.
- **Condições obrigatórias de parada:** ambiguidade relevante de negócio, mudança de escopo/requisito/Constituição, esgotamento de cota sem faixa elegível, qualquer `denied_actions`, conflito de SHA-256 no destino, alteração fora de `vsm/` ou em arquivo somente leitura, detecção de segredo, operação destrutiva ou necessidade de commit/push/publicação.

#### Leitura seletiva e reuso de evidências

- **Leitura seletiva:** consultar apenas as seções pertinentes de `AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md`, Constituição e artefatos do Spec Kit diretamente ligados ao recorte, evitando carregar histórico antigo ou arquivos não relacionados.
- **Reuso de evidências:** não repetir suítes já aprovadas sem justificativa técnica, necessidade de regressão ou mudança no comportamento validado; referenciar a evidência registrada preservando explicitamente seus limites (mocks, escopo, ausência de validação real).

#### Métricas de tempo/tokens e baseline honesta

Cada consolidação registra `duracao_segundos` (do envelope `result` quando presente), `duracao_parede_segundos`, `modelo_usado`, `faixa_usada`, `degradado_por_cota`, `tokens_entrada`, `tokens_saida` e `tokens_total`. A função `comparar_metricas_baseline` calcula deltas absolutos e percentuais apenas quando há baseline real medida com tempo e tokens válidos no mesmo escopo; quando a baseline está ausente ou incompleta, retorna `comparavel: false` com motivo explícito, proibindo estimativas fabricadas.

Calibração real medida em 27/12/2026 com `C:\Users\davif\.gemini\bin\agy.exe` (`gemini-4-neon-low`, pedido trivial fixo `"OK"` sem ferramentas, em cópia temporária isolada):
- **Curta:** `4.292 s` (parede `7.562 s`), `11.709` tokens (`11.671` entrada / `38` saída), `denied_actions=[]`, `SUCCESS`.
- **Contexto redundante equivalente:** `4.139 s` (parede `7.718 s`), `12.554` tokens (`12.518` entrada / `36` saída), `denied_actions=[]`, `SUCCESS`.
- **Delta honesto (curta vs redundante):** `-845` tokens (`-6,73%`); tempo de resposta dentro do ruído de rede (`+0,153 s` no envelope / `-0,156 s` na parede), mostrando o piso fixo de ~11,6k tokens de sistema do CLI.

#### Uma autorização por publicação vinculada à revisão, o que depende do GitHub e limites dos workflows

- **Autorização única por publicação:** quando o GitHub exige aprovação no Environment `online-restricted`, `preparar-publicacao` / `validar-publicacao` atua apenas como **preflight local** (sem duplicar aprovação humana localmente, sem verificação remota e sem garantia criptográfica local), mantendo uma única aprovação humana real no GitHub vinculada ao SHA revisado e ao `VSM CI` verde.
- **O que depende exclusivamente do GitHub (não substituído pelo script local):** proteção da branch `main` (branch protection / PR revisado), execução real e status verde de `VSM CI` no `head_sha`, aprovação humana do Environment `online-restricted`, disparo manual via `workflow_dispatch`, segredos/variáveis do ambiente (`SUPABASE_*`, `NORTHFLANK_*`, `CLOUDFLARE_*`, `VSM_GATE_*`) e logs imutáveis de auditoria no GitHub Actions.
- **Análise somente leitura dos workflows (`vsm-ci.yml` e `vsm-deploy.yml`, sem alteração no GitHub):**
  - `vsm-ci.yml`: executa `secret-scan`, `frontend` (Vitest, build Vite com ambiente sintético, Playwright Chromium `--workers=1`) e `backend` (`postgres:17` descartável, todas as migrations, `pytest`, build Docker `T143`). Limites observados: (1) a etapa `Run SQL/RLS verification suites` invoca diretamente apenas `authorization.sql` e `first_consultant.sql` (as demais suítes RLS dependem da execução via `pytest`); (2) o frontend no CI usa ambiente/respostas sintéticas sem GoTrue real; (3) `test_orquestracao.py` ainda não está incluído em job de CI; (4) `cancel-in-progress: true` exige conferência do `head_sha` exato antes do deploy.
  - `vsm-deploy.yml`: disparo estritamente manual (`workflow_dispatch`, `confirm_restricted_mode=online-restricted`, `cancel-in-progress: false`) com `environment: online-restricted` nos 5 jobs, exigindo `refs/heads/main`, `VSM CI` verde para o `github.sha` (T147), `secret_scan.py` (T084) e `check_free_limits.py --require-explicit-env` (T117 A). Limites observados: (1) a consulta do `VSM CI` verifica `per_page=10` runs do `head_sha`; (2) `apply-migrations` executa `supabase db push --include-all` antes do deploy de backend/frontend sem rollback automático de banco em caso de falha posterior; (3) `deploy-backend` dispara build assíncrono no Northflank e `post-deploy-smoke` aguarda no máximo 12×10s (2 min) pela propagação de `TARGET_SHA`; (4) `skip_backend_trigger` permite pular o disparo da API do Northflank em acionamento manual, mantendo o smoke final contra `TARGET_SHA`.

### SDK com chave da API

O caminho anterior usa [Delegar-Antigravity.ps1](./Delegar-Antigravity.ps1) conforme [AGENTS.md](../AGENTS.md). No Windows, use o perfil que protegeu o SecureString em `%LOCALAPPDATA%\gemini-antigravity-key.xml` e o Python de `Consultoria agentica\.venv-antigravity`. O parâmetro opcional `-Python` aceita o caminho de outro interpretador confiável com o SDK instalado. O PowerShell restaura o ambiente ao sair. O [adaptador Python](./delegar_antigravity.py) retira a chave do ambiente antes de carregar o SDK e a entrega diretamente à configuração local.

Exemplo de diagnóstico opcional a partir da raiz VSM. Abre um processo PowerShell sem perfil, com política RemoteSigned limitada à sessão, e faz uma consulta ao provedor usando a cota configurada. A resposta é texto para revisão. O executor não aplica patches nem executa o código gerado.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\scripts\Delegar-Antigravity.ps1 -Etapa DIAGNOSTICO -Pedido "Responda apenas OK."
```

Para delegar, monte `-Pedido` em memória no processo PowerShell. Evite incluir código longo na linha de comando. Informe os IDs oficiais e critérios, o comportamento esperado, caminhos relativos permitidos, trechos suficientes para produzir o diff e evidências saneadas. Exclua segredos, dados pessoais, arquivos de ambiente e logs brutos. O modelo recebe o pedido via SDK com apenas a ferramenta de finalização habilitada. Cada chamada é independente. Reenvie o contexto necessário na próxima etapa.

- `RED` solicita o patch dos testes. O Codex revisa o teste e confirma a falha localmente.
- `GREEN` recebe a evidência RED e solicita o patch mínimo de implementação.
- `CORRECAO` recebe o achado reproduzível e a análise da camada responsável. Em nova regressão comportamental, confirme antes o teste RED.

Revise os caminhos e o conteúdo, incluindo arquivos novos, antes de incorporar os trechos ao VSM. Recuse caminhos absolutos, travessias, destinos fora do escopo e alterações que sobrescrevam trabalho anterior. Não encaminhe a resposta diretamente ao shell ou ao Git. O Codex executa os testes sem a credencial do SDK e compara os resultados com os critérios originais.

## Requisito de Node.js

O arquivo `.nvmrc` registra `26.14.0` como versão esperada. O iniciador confere a versão ativa, mas não instala nem atualiza o Node global.

## Iniciar

Duplo clique em `Iniciar-VSM.cmd` ou execute no Prompt de Comando, a partir da pasta `vsm`:

```cmd
scripts\Iniciar-VSM.cmd
```

O comando abre uma janela de terminal dedicada para mostrar o resultado. O script localiza esta pasta pelo próprio caminho, verifica o Docker e inicia o Docker Desktop apenas se a Engine não responder. Em seguida, inicia o Supabase deste projeto, sincroniza o backend com `uv sync --locked` se precisar iniciá-lo (respeitando `uv.lock`), instala as dependências frontend com `npm.cmd ci` somente se o Vite local estiver ausente (respeitando `package-lock.json`), inicia os servidores e verifica os endpoints.

O Supabase CLI é executado na versão `3.5.0` por `npm.cmd exec --yes --package=supabase@3.5.0 -- supabase`; não é necessária uma instalação global da CLI.

Para iniciar sem abrir páginas no navegador:

```cmd
scripts\Iniciar-VSM.cmd -NoBrowser
```

`-NoBrowser` é encaminhado ao helper PowerShell; todos os serviços continuam sendo verificados.

No Ulanzi Deck, configure uma tecla para executar `Iniciar-VSM.cmd`. O arquivo `.cmd` abre uma janela independente, portanto o Deck não fica bloqueado durante a inicialização. O caminho da pasta não está fixado no script; se a VSM for movida, basta selecionar novamente o `.cmd` no Deck.

## Endereços locais

- Frontend: <http://127.0.0.1:5173/>
- Backend e documentação OpenAPI: <http://127.0.0.1:8000/docs>
- Supabase Studio: <http://127.0.0.1:54323/>
- Mailpit: <http://127.0.0.1:54324/>

O iniciador também verifica PostgreSQL, Auth, API e Storage. Se uma porta do frontend ou backend estiver ocupada por outro produto, ele informa o conflito e não encerra esse processo. Processos já pertencentes à VSM são reutilizados para evitar duplicação.

## Encerrar

Duplo clique em `Encerrar-VSM.cmd` ou execute:

```cmd
scripts\Encerrar-VSM.cmd
```

O encerrador identifica os processos Vite e Uvicorn pelo caminho e comando do projeto antes de encerrá-los. Para o Supabase, executa `supabase stop --project-id vsm-local` (o identificador é lido de `supabase/config.toml`) apenas para este projeto. Não usa `--all`, não usa `--no-backup`, não apaga volumes e não encerra o Docker Desktop. Assim, os dados persistidos do banco são preservados.

O encerramento também pode ser associado a uma tecla do Ulanzi Deck. Repetir o comando é seguro: componentes já encerrados são reportados como tal.

## Diagnóstico e pendências

Logs dos processos VSM ficam em `.vsm-runtime/`, pasta ignorada pelo Git. Saídas da Supabase CLI são filtradas para não exibir chaves ou credenciais.

O container Vector continua com uma falha de conectividade do coletor de logs. Ela é reportada como pendência técnica de observabilidade; estes scripts não tentam reiniciar nem corrigir o Vector.
