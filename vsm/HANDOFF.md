# Continuidade do desenvolvimento VSM

**Atualizado:** 2026-12-11  
**Escopo:** desenvolvimento local, dados sintéticos; planejamento atualizado para arquitetura definitiva com Northflank e primeira publicação em Experimentação Online Restrita.

## Estado atual

O incremento vigente é a fundação colaborativa (`001-fundacao-colaborativa`), alinhada à Constituição **`1.2.0`** (19 princípios).

- **Primeira entrega funcional (formalmente aceita em 2026-12-10, preservada sem reabertura)**: cadastro/autenticação por e-mail e senha, configuração protegida do primeiro consultor, identidade, cadastro de consultor, permissão inicial, Área da Consultoria, persistência no recarregamento, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login.
- **Recorte 1 — Identidade visual e Design System incremental (`T133–T138` concluídas e formalmente aceitas em 2026-12-10)**: Design Tokens centralizados com fonte única em `frontend/src/styles/tokens.css` (paridade automatizada com `tokens.ts`), paleta institucional (`#3997F0` principal) + variantes acessíveis WCAG 2.2 AA + 5 estados funcionais independentes, 5 componentes reutilizáveis mínimos (`Button`, `FormField`, `Card`, `StatusBanner`, `Badge`) e adequação visual das telas existentes com remoção integral dos `teal` legados.
- **Pipeline remoto `VSM CI` recuperado (2026-12-10 — `F6` / `T013` encerrado)**: confirmada via API do GitHub e visualmente pelo responsável a aprovação remota da execução **`VSM CI #6`** (run `48632643427`, commit `ff765d1`, branch `main`, 58s) com `conclusion=success` nos jobs `frontend` e `backend`.
- **Recorte 2 — Gerenciamento de clientes (concluído e formalmente aceito em 2026-12-10 — `T139` encerrada)**: `T059`, `T062` e `T139` concluídas; **Parcela A concluída** (mantendo a tarefa integral aberta `[ ]` para os recortes seguintes) em `T024` (`20261210170000_clients.sql` com `client`, `client_consultant`, RLS e RPCs sem `service_role`), `T030` (`backend/app/security/authorization.py`), `T061` (`frontend/tests/e2e/clients-journeys.spec.ts`) e `T065` (`frontend/src/pages/management/ClientsSection.tsx` integrada à Área da Consultoria reutilizando exclusivamente o Design System do Recorte 1). Incluiu a correção do impedimento de validação de sessão (daemon local persistente na porta `8000`, mapeamento GoTrue `403 → 401` em `backend/app/main.py`, renovação automática via `refreshSession()` e ações de recuperação em `frontend/src/App.tsx`). Evidências: Pytest/RLS `15/15` (clientes + setup/auth), Vitest `9/9` (suíte completa), build TypeScript/Vite GREEN, Playwright `8/8` (suíte completa) + regressão focalizada `3/3`, validação da comunicação real local (Vite → FastAPI → Supabase Auth/PostgREST/PostgreSQL) e **aceite humano explícito em 2026-12-10** após os 6 testes manuais ("Os seis testes manuais funcionaram. Aprovo o gerenciamento de clientes e o encerramento da T139.").

- **1º recorte da Trilha de Publicação Online implementado localmente (2026-12-11 — `T142` e `T144` concluídas; `T143` implementada aguardando CI remoto)**: criados `backend/Dockerfile` (multi-stage `python:3.12-slim` + `uv 0.13.13 --locked`, usuário não-root `uid=10001(vsm)`, porta `8000`/`${PORT:-8000}`, `--workers 1`, imagem `227 MB`, consumo `37,16 MiB / 512 MiB`), `backend/.dockerignore`, `backend/tests/test_container_config.py`, enriquecimento de `/health` (`status`, `version`, `environment` sem segredos) e etapa `Validate backend Docker image build (T143)` em `../.github/workflows/vsm-ci.yml`.
- **Correções das duas regressões identificadas na validação manual pós-`T142–T144` (2026-12-11 — formalmente aceitas e encerradas em 2026-12-11, preservando aceites anteriores)**:
  - **Falha 1 — validação/restauração de sessão preexistente (encerrada e aceita)**: corrigidas em `frontend/src/App.tsx` e `frontend/src/i18n/pt-BR.json` a corrida de inicialização (`StrictMode` / `getSession` vs `onAuthStateChange`), a renovação proativa quando `expires_at` está expirado/próximo de expirar antes de `/api/session`, o retry curto automático para indisponibilidade transitória (`502/503/504`/rede) e a limpeza local imediata (`signOut({ scope: "local" })`) com retorno ao login e aviso informativo quando a sessão foi revogada no servidor (`session_not_found` + `refresh_token_not_found`), além de fallback local em `handleSignOut`. Validado no navegador Chromium real com contexto persistente (`launchPersistentContext`, sem mocks) antes e depois de `Encerrar-VSM.ps1 → Iniciar-VSM.ps1 -NoBrowser` e **aprovado no reteste manual local** (sessão permaneceu ativa após recarregar, sem falhas observadas).
  - **Falha 2 — navegação por teclado na edição de clientes (encerrada e aceita)**: corrigido o gerenciamento de foco em `frontend/src/pages/management/ClientsSection.tsx` (com suporte a `ref` em `Button.tsx` e `FormField.tsx`): substituição de `disabled` por `aria-busy` no botão de disparo durante o carregamento, movimentação automática de foco visível para `Nome do cliente` ao abrir (com `scrollIntoView({ block: "nearest" })` em mobile/desktop), navegação lógica por `Tab`/`Shift+Tab` sem pular para outro cliente, suporte a `Escape` e retorno automático do foco ao botão `Consultar e editar` de origem ao fechar. Validado em Playwright (`9/9`), no navegador Chromium real em `375x812` e `1280x800` e **aprovado no reteste manual local** (em largura reduzida, foco direcionado a `Nome do cliente` e próximo `Tab` avançando para `Situação do cliente`; registro sintético salvo como `Cliente Sintético Jacarandá VSM-7F2B232A Atualizado`, situação `Inativo`).

- **Correções dos apontamentos P2-1 e P2-2 da revisão do PR #1 (`feat/vsm-publicacao-northflank`, 2026-12-11 — aguardando autorização para commit/push na branch do PR)**:
  - **P2-1 (preservar sessão em falhas transitórias ou desconhecidas de renovação)**: adicionado classificador `isDefinitiveRefreshRevocation` em `frontend/src/App.tsx` separando evidência positiva de revogação definitiva (`AuthSessionMissingError`, `AuthInvalidJwtError`, códigos explícitos como `refresh_token_not_found`, `refresh_token_already_used`, `session_not_found`, `invalid_grant` ou mensagens GoTrue inequívocas fora de status 0/408/429/5xx) de falhas transitórias (`AuthRetryableFetchError`, rede, 503/429/408) e respostas desconhecidas (`error=null` sem sessão ou erro genérico). Tanto na renovação proativa quanto após HTTP 401, falhas transitórias ou desconhecidas preservam a sessão local e mantêm disponíveis **Tentar novamente** e **Encerrar sessão**, permitindo recuperação manual ou automática (via `TOKEN_REFRESHED` com novo token) sem loops de renovação.
  - **P2-2 (preservar controles de recuperação em eventos com o mesmo token)**: ajustado `onAuthStateChange` em `frontend/src/App.tsx` para comparar `previousToken !== nextToken` via `sessionRef`, preservando `error` e os botões **Tentar novamente** / **Encerrar sessão** quando o evento repete o mesmo `access_token` (evitando travamento no banner de carregamento sem requisição ativa), e adicionado controle `validatedAccessTokenRef` + `consultantRef` para evitar validações duplicadas após atualização de token já validado.
  - **Evidências (RED → GREEN)**: Vitest RED (`VITEST_RED_EXIT=1`, 3 falhas reproduzindo P2-1 e P2-2) → Vitest GREEN (`17/17`, `App.test.tsx` 11/11 + `tokens.test.ts` 6/6), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, JS `560,13 kB`, CSS `20,08 kB`) e regressão Playwright Chromium `9/9` (`8,5s`).

**Escopo dos aceites:** a aprovação da primeira entrega refere-se exclusivamente ao primeiro recorte funcional local; o aceite visual do Recorte 1 (`T138`) refere-se às telas existentes adequadas; e o aceite do Recorte 2 (`T139`) refere-se exclusivamente ao gerenciamento de clientes e à correção de sessão — **nenhum deles declara integração automatizada ponta a ponta sem mocks (`T126`), conformidade integral com WCAG 2.2 AA (`T121`) nem conclusão integral de histórias de usuário ou do incremento**.

A conta inicial sintética configurada localmente pelo usuário permanece preservada; não recriar a conta inicial nem reinicializar o banco de dados. A interface local pode ser avaliada em [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Integração Spec Kit e ambiente de agentes

Em 2026-12-10, com autorização expressa, a integração do GitHub Spec Kit foi migrada de `copilot` para `agy` (Antigravity) por meio de `specify integration switch agy --script ps` (sem `--force` e sem `--refresh-shared-infra`). As 9 skills oficiais (`speckit-analyze`, `speckit-checklist`, `speckit-clarify`, `speckit-constitution`, `speckit-converge`, `speckit-implement`, `speckit-plan`, `speckit-specify`, `speckit-tasks`) estão disponíveis em `.agents/skills/`, com `Integration status: OK`. Na mesma data, a Constituição foi atualizada para a versão `1.2.0` (incorporando os Princípios XVIII e XIX) e os quatro templates personalizados em `.specify/templates/overrides/` foram sincronizados, preservando integralmente os 17 princípios anteriores, as especificações, os aceites existentes e o histórico Git.

## Git e alterações pendentes

Branch atual: **`feat/vsm-publicacao-northflank`** (PR #1 aberto em `davifma/aiconsult`).

Alterações locais não versionadas na branch do PR #1 (correções dos apontamentos P2-1 e P2-2 do Codex):
- `frontend/src/App.tsx` — classificação de revogação definitiva vs. falha transitória/desconhecida em `refreshSession()`, preservação de erro/controles de recuperação em `onAuthStateChange` com mesmo token e prevenção de validação duplicada;
- `frontend/src/App.test.tsx` — 5 novos testes cobrindo P2-1 (falha transitória 503/rede na renovação proativa + recuperação manual, falha transitória/desconhecida após 401 + recuperação automática via `TOKEN_REFRESHED`, resposta desconhecida `error=null` sem sessão, revogação definitiva por código) e P2-2 (evento `onAuthStateChange` com mesmo token preservando erro e botões de recuperação);
- `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md` — registro dos resultados.

Não houve commit, push ou merge. As chaves locais e o código de bootstrap não devem ser incluídos em documentação ou no controle de versão.

## Funcionalidades e aprovações

### Decisões aprovadas

- Constituição 1.0.0 e 1.1.0 ratificadas em 2026-12-09; **Constituição 1.2.0** (incorporação dos Princípios XVIII e XIX) aprovada e ratificada em 2026-12-10.
- Desenvolvimento local com dados sintéticos autorizado; isso não autoriza publicação ou usuários reais.
- **Primeira entrega funcional formalmente aprovada em 2026-12-10** (recorte de cadastro/autenticação por e-mail e senha, bootstrap protegido do primeiro consultor, Área da Consultoria, logout e retomada de sessão). A especificação e os requisitos aprovados continuam sendo a fonte do negócio; histórias de usuário não concluídas permanecem abertas.
- **Recorte 1 (Identidade visual e Design System incremental — `T133–T138`) formalmente aprovado em 2026-12-10** após os cinco testes manuais no navegador; preserva integralmente o aceite funcional anterior e não declara conformidade integral com WCAG 2.2 AA nem conclusão do incremento.
- **Recorte 2 (Gerenciamento de clientes — `T059`, `T062`, `T139` e Parcela A de `T024`, `T030`, `T061`, `T065`) formalmente aprovado em 2026-12-10** após os seis testes manuais no navegador (incluindo validação pós-correção da sessão real); não declara integração automatizada sem mocks (`T126`), conformidade integral WCAG 2.2 AA (`T121`) nem conclusão integral de US4 ou do incremento.
- **Planejamento Northflank, tarefas `T142–T151`, duas trilhas paralelas, Experimentação Online Restrita e ajuste pontual em `NFR-017F` formalmente aprovados em 2026-12-11** (`ADR-10`), preservando a Constituição `1.2.0` e todas as obrigações definitivas pré-comerciais; a liberação do acesso online permanece condicionada à aprovação explícita da política provisória de retenção e verificação dos controles em `T149`.
- **Correções das duas regressões locais pós-`T142–T144` (restauração de sessão preexistente e navegação por teclado na edição de clientes) formalmente aprovadas em 2026-12-11** após reteste manual local concluído sem falhas ou verificações pendentes (sessão mantida ativa após recarregar; foco direcionado a `Nome do cliente` em largura reduzida com próximo `Tab` avançando para `Situação do cliente`; registro sintético salvo como `Cliente Sintético Jacarandá VSM-7F2B232A Atualizado`, situação `Inativo`). `T143` permanece pendente (`[ ]`) até a confirmação do GitHub Actions remoto.

### Implementado e formalmente aceito (recorte local)

- Supabase Auth para cadastro/acesso por e-mail e senha, rejeição de senha incorreta, persistência no recarregamento, encerramento e retomada de sessão.
- Trigger Auth→`identity` e preferência pt-BR, corrigido por migration incremental.
- Bootstrap único e transacional do primeiro consultor, com origem sem concedente e bloqueio de cadastro espontâneo após conclusão.
- RLS nas cinco tabelas do recorte e RPC privilegiada disponível somente a `service_role`.
- UI pt-BR e área inicial da Consultoria exibindo a permissão adicional de incluir consultores.

Arquivos centrais: [backend/app/main.py](./backend/app/main.py), [frontend/src/App.tsx](./frontend/src/App.tsx), [cliente Supabase](./frontend/src/lib/supabase.ts), [migrations](./supabase/migrations/) e [testes SQL](./supabase/tests/).

### Ainda não implementado

OAuth Google (`T042`), recuperação de senha (`T040, T043`), edição de perfil/preferências (`T044, T046`), convites de plataforma e de jornada, hierarquia e revogação delegada completa, jornadas, participação, parcelas B e C da matriz de autorização (`T030–T032`), áreas dos outros perfis, retenção, exclusão, sucessão, auditoria completa e publicação. Consulte a lista canônica em [tasks.md](./specs/001-fundacao-colaborativa/tasks.md).

## Tarefas, indicadores de progresso e dependências

- **Tarefas**: **37 de 151 concluídas (24,5%)** e **114 pendentes**.
  - Concluídas: `T001–T015, T022, T023, T025, T029, T039, T041, T045, T047–T050, T133–T138` (preservadas) + `T059, T062, T139` (Recorte 2) + **`T142`, `T144`** (1º recorte da Trilha de Publicação Online).
  - Implementada localmente aguardando CI remoto após push: **`T143`** (`../.github/workflows/vsm-ci.yml`).
  - Parcelas concluídas com tarefa integral aberta `[ ]`: **Parcela A** de `T024`, `T030`, `T061` e `T065` (Recorte 2 — Clientes).
  - Por fase/recorte: Fase 1 `13/13`; Fase 2 `2/8`; Fase 3 `4/17` (`T024` e `T030` com Parcela A concluída); Fase 4 (US1) `3/8` (parcial); Fase 5 (US2 primeiro consultor) `4/4` (recorte aceito); Recorte 1 (`T133–T138`) `6/6` (concluído e aceito); Fase 7 — Recorte 2 (`T059`, `T062`, `T139` concluídas + Parcela A concluída em `T061`/`T065` — formalmente aceito); **Trilha de Publicação Online Restrita (`T142–T150`) `2/9`** (`T142`, `T144` concluídas; `T143` aguardando CI remoto); demais fases `0/78`.
- **Checklist de requisitos**: **34 de 42 (81,0%)** atendidos — 8 pendentes (`L64` atualizada com aprovação do Recorte 2, mantida aberta até Jornadas no Recorte 3 e revisão integral `T121`).
- **Critérios de aceitação (`spec.md`)**: **85** no total — `AC1` e `AC4` validados com aceite humano no 1º recorte (`AC25` parcial); `AC77`, `AC78`, `AC81`, `AC82` e parcela da interface existente de `AC79`, `AC80`, `AC83` e `AC84` validados com aceite visual humano no Recorte 1; **`AC14`, `AC22` e parcela de clientes de `AC21`, `AC79`, `AC80`, `AC83` e `AC84`** validados com evidências automatizadas, comunicação real local e aceite humano explícito no Recorte 2 (`T139`, 2026-12-10); demais critérios e `SC-001–SC-020` pendentes.
- **Achados de `/speckit-analyze`**:
  - `F1` (**corrigido em 2026-12-10**): dependências por parcela explicitadas em `T024`, `T030`, `T061`, `T062`, `T063`, `T065`, `T139` e `T140`;
  - `F4` (**parcialmente corrigido para clientes em 2026-12-10**): reconciliados `AC14`, `AC21`, `AC22` em `contracts/traceability-matrix.md` e a referência de `T061` em `tasks.md`; demais ACs legados deslocados permanecem para `T106` antes de `T141` (`/speckit-converge`);
  - `F6` (**encerrado em 2026-12-10**): `VSM CI #6` (run `48632643427`, commit `ff765d1`, 58s) confirmado com sucesso remoto nos jobs `frontend` e `backend`.

Dependências relevantes do recorte concluído:

- T039 → T041 → T045;
- T047 → T025 → T029;
- T025 e T047 → T048;
- T041 e T048 → T049;
- T045 e T049 → T050.

Pendências que condicionam outros fluxos:

- T016 ainda está pendente; T051, T052 e T054 dependem dela, T055 depende de T052/T054 e T057 depende de T027/T055.
- T059 e T060 (RED) precedem T024 (migration/RLS de clientes/jornadas/participações); T062–T065 compõem a entrega de clientes e jornadas (dependendo de T024 e T030).
- T030–T032 são a matriz e a proteção geral de autorização; não confundir a validação de sessão implementada no recorte com autorização completa por cliente/jornada/perfil.

As inconsistências de dependência, contrato OpenAPI, status de `spec.md`, `T051` e caminhos de CI foram corrigidas com autorização; os itens remanescentes seguem registrados em [TECHNICAL-DEBT.md](./TECHNICAL-DEBT.md).

## Próximas atividades autorizadas

1. **Versionamento das entregas prontas** (28 arquivos candidatos: planejamento Northflank/`NFR-017F` + `T142–T144` + correção dos scripts locais + correções aceitas das regressões de sessão e foco por teclado) e push autorizado para confirmar `T143` verde no GitHub Actions remoto.
2. **Próximo passo da Trilha de Publicação Online Restrita**: `T111` (Parcela A — CORS restritivo + headers), `T038` (Parcela A — redação segura de logs), `T084` (secret scan no CI) e `T117` (Parcela A — gate de limites gratuitos), seguidos por `T145–T150`.
3. **Próximo passo da Trilha Funcional (em paralelo)**: Recorte 3 — Gerenciamento de jornadas (`T060`, `T061` Parcela B, `T024` Parcela B, `T030` Parcela B, `T063`, `T064`, `T065` Parcela B, `T140`) → Recorte 4 — Convites e revogação de acesso de consultores (`T016`, `T020`, `T026`, `T027` Parcela A, `T036`, `T051–T058`, `T151`).

## Ambiente local

O Supabase local deve estar ativo antes de iniciar os serviços VSM. Na raiz de `vsm/`, execute:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-local.ps1
```

Esse comando consulta a configuração do Supabase sem imprimi-la, prepara arquivos locais ignorados pelo Git e inicia/reinicia apenas o frontend e backend VSM reconhecidos nas portas da aplicação. Não reinstala dependências nem redefine o banco. O código de configuração permanece no arquivo local ignorado `.vsm-runtime/bootstrap-code`; não copie seu conteúdo para este handoff.

Endereços locais conhecidos:

- VSM frontend: [http://127.0.0.1:5173](http://127.0.0.1:5173)
- VSM backend: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)
- Supabase API: `http://127.0.0.1:54321`
- Supabase PostgreSQL: `127.0.0.1:54322`
- Supabase Studio: [http://127.0.0.1:54323](http://127.0.0.1:54323)

Para experimentar o fluxo, abra o frontend no navegador, crie uma conta usando dados sintéticos e conclua a configuração inicial com o código local em `.vsm-runtime/bootstrap-code`; depois encerre a sessão e acesse novamente com essa conta. A conta criada fica persistida no Supabase local. Não use credenciais reais nem apague/reset o banco para limpar dados.

Para encerrar somente VSM, primeiro inspecione as portas e confirme os processos/command lines; então pare apenas os PIDs que correspondam ao workspace. O exemplo abaixo apenas lista os PIDs em 5173/8000; não os encerra:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 5173,8000 -ErrorAction SilentlyContinue |
  Select-Object LocalPort, OwningProcess
```

Para inspecionar um PID, substitua `<PID>` pelo número listado; não encerre processos do Supabase/Docker:

```powershell
Get-CimInstance Win32_Process -Filter "ProcessId = <PID>" |
  Select-Object ProcessId, Name, CommandLine
```

Só depois de confirmar que se trata de VSM, o comando abaixo encerra **aquele PID específico**:

```powershell
Stop-Process -Id <PID> -Force
```

Não use comandos genéricos por nome de processo. Não execute `supabase stop`, reset, remoção de dados ou alterações na rede como parte do fluxo normal.

## Leituras prioritárias do próximo agente

1. [Constituição 1.2.0](./.specify/memory/constitution.md);
2. [especificação](./specs/001-fundacao-colaborativa/spec.md), [plano](./specs/001-fundacao-colaborativa/plan.md) e [tarefas](./specs/001-fundacao-colaborativa/tasks.md);
3. [modelo de dados](./specs/001-fundacao-colaborativa/data-model.md), [matriz de autorização](./specs/001-fundacao-colaborativa/contracts/authorization-matrix.md), [OpenAPI](./specs/001-fundacao-colaborativa/contracts/openapi.yaml), [estratégia de testes](./specs/001-fundacao-colaborativa/contracts/test-strategy.md) e [rastreabilidade](./specs/001-fundacao-colaborativa/contracts/traceability-matrix.md);
4. [estado de testes](./TEST-STATUS.md) e [dívida técnica](./TECHNICAL-DEBT.md);
5. implementação em `backend/app/main.py`, `frontend/src/App.tsx`, `frontend/src/lib/supabase.ts`, migrations e testes referenciados acima.
