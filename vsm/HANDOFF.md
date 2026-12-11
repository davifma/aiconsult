# Continuidade do desenvolvimento VSM

**Atualizado:** 2026-12-11  
**Escopo:** desenvolvimento local, dados sintéticos; planejamento atualizado para arquitetura definitiva com Northflank e primeira publicação em Experimentação Online Restrita.

## Estado atual

O incremento vigente é a fundação colaborativa (`001-fundacao-colaborativa`), alinhada à Constituição **`1.2.0`** (19 princípios).

- **Primeira entrega funcional (formalmente aceita em 2026-12-10, preservada sem reabertura)**: cadastro/autenticação por e-mail e senha, configuração protegida do primeiro consultor, identidade, cadastro de consultor, permissão inicial, Área da Consultoria, persistência no recarregamento, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login.
- **Recorte 1 — Identidade visual e Design System incremental (`T133–T138` concluídas e formalmente aceitas em 2026-12-10)**: Design Tokens centralizados com fonte única em `frontend/src/styles/tokens.css` (paridade automatizada com `tokens.ts`), paleta institucional (`#3997F0` principal) + variantes acessíveis WCAG 2.2 AA + 5 estados funcionais independentes, 5 componentes reutilizáveis mínimos (`Button`, `FormField`, `Card`, `StatusBanner`, `Badge`) e adequação visual das telas existentes com remoção integral dos `teal` legados.
- **Pipeline remoto `VSM CI` recuperado (2026-12-10 — `F6` / `T013` encerrado)**: confirmada via API do GitHub e visualmente pelo responsável a aprovação remota da execução **`VSM CI #6`** (run `48632643427`, commit `ff765d1`, branch `main`, 58s) com `conclusion=success` nos jobs `frontend` e `backend`.
- **Recorte 2 — Gerenciamento de clientes (concluído e formalmente aceito em 2026-12-10 — `T139` encerrada)**: `T059`, `T062` e `T139` concluídas; **Parcela A concluída** (mantendo a tarefa integral aberta `[ ]` para os recortes seguintes) em `T024` (`20261210170000_clients.sql` com `client`, `client_consultant`, RLS e RPCs sem `service_role`), `T030` (`backend/app/security/authorization.py`), `T061` (`frontend/tests/e2e/clients-journeys.spec.ts`) e `T065` (`frontend/src/pages/management/ClientsSection.tsx` integrada à Área da Consultoria reutilizando exclusivamente o Design System do Recorte 1). Incluiu a correção do impedimento de validação de sessão (daemon local persistente na porta `8000`, mapeamento GoTrue `403 → 401` em `backend/app/main.py`, renovação automática via `refreshSession()` e ações de recuperação em `frontend/src/App.tsx`). Evidências: Pytest/RLS `15/15` (clientes + setup/auth), Vitest `9/9` (suíte completa), build TypeScript/Vite GREEN, Playwright `8/8` (suíte completa) + regressão focalizada `3/3`, validação da comunicação real local (Vite → FastAPI → Supabase Auth/PostgREST/PostgreSQL) e **aceite humano explícito em 2026-12-10** após os 6 testes manuais ("Os seis testes manuais funcionaram. Aprovo o gerenciamento de clientes e o encerramento da T139.").

- **1º recorte da Trilha de Publicação Online concluído e integrado à `main` (2026-12-11 — `T142`, `T143` e `T144` concluídas)**: criados `backend/Dockerfile` (multi-stage `python:3.12-slim` + `uv 0.13.13 --locked`, usuário não-root `uid=10001(vsm)`, porta `8000`/`${PORT:-8000}`, `--workers 1`, imagem `227 MB`, consumo `37,16 MiB / 512 MiB`), `backend/.dockerignore`, `backend/tests/test_container_config.py`, enriquecimento de `/health` (`status`, `version`, `environment` sem segredos) e etapa `Validate backend Docker image build (T143)` em `../.github/workflows/vsm-ci.yml`. PR #1 integrado à `main` no commit `ccc88f395d13bef38efc595a342c3762d212676a`, com execução remota **`VSM CI #10`** (`48812697365`) concluída com sucesso (`frontend=success`, `backend=success`, `Validate backend Docker image build (T143): success`) e branch `feat/vsm-publicacao-northflank` excluída.
- **Correções das duas regressões identificadas na validação manual pós-`T142–T144` (2026-12-11 — formalmente aceitas e encerradas em 2026-12-11, preservando aceites anteriores)**:
  - **Falha 1 — validação/restauração de sessão preexistente (encerrada e aceita)**: corrigidas em `frontend/src/App.tsx` e `frontend/src/i18n/pt-BR.json` a corrida de inicialização (`StrictMode` / `getSession` vs `onAuthStateChange`), a renovação proativa quando `expires_at` está expirado/próximo de expirar antes de `/api/session`, o retry curto automático para indisponibilidade transitória (`502/503/504`/rede) e a limpeza local imediata (`signOut({ scope: "local" })`) com retorno ao login e aviso informativo quando a sessão foi revogada no servidor (`session_not_found` + `refresh_token_not_found`), além de fallback local em `handleSignOut`. Validado no navegador Chromium real com contexto persistente (`launchPersistentContext`, sem mocks) antes e depois de `Encerrar-VSM.ps1 → Iniciar-VSM.ps1 -NoBrowser` e **aprovado no reteste manual local** (sessão permaneceu ativa após recarregar, sem falhas observadas).
  - **Falha 2 — navegação por teclado na edição de clientes (encerrada e aceita)**: corrigido o gerenciamento de foco em `frontend/src/pages/management/ClientsSection.tsx` (com suporte a `ref` em `Button.tsx` e `FormField.tsx`): substituição de `disabled` por `aria-busy` no botão de disparo durante o carregamento, movimentação automática de foco visível para `Nome do cliente` ao abrir (com `scrollIntoView({ block: "nearest" })` em mobile/desktop), navegação lógica por `Tab`/`Shift+Tab` sem pular para outro cliente, suporte a `Escape` e retorno automático do foco ao botão `Consultar e editar` de origem ao fechar. Validado em Playwright (`9/9`), no navegador Chromium real em `375x812` e `1280x800` e **aprovado no reteste manual local** (em largura reduzida, foco direcionado a `Nome do cliente` e próximo `Tab` avançando para `Situação do cliente`; registro sintético salvo como `Cliente Sintético Jacarandá VSM-7F2B232A Atualizado`, situação `Inativo`).
- **Correções dos apontamentos P2-1 e P2-2 da revisão do PR #1 integradas na `main` (`ccc88f395d13bef38efc595a342c3762d212676a`, 2026-12-11)**:
  - **P2-1 (preservar sessão em falhas transitórias ou desconhecidas de renovação)**: adicionado classificador `isDefinitiveRefreshRevocation` em `frontend/src/App.tsx` separando evidência positiva de revogação definitiva (`AuthSessionMissingError`, `AuthInvalidJwtError`, códigos explícitos como `refresh_token_not_found`, `refresh_token_already_used`, `session_not_found`, `invalid_grant` ou mensagens GoTrue inequívocas fora de status 0/408/429/5xx) de falhas transitórias (`AuthRetryableFetchError`, rede, 503/429/408) e respostas desconhecidas (`error=null` sem sessão ou erro genérico). Tanto na renovação proativa quanto após HTTP 401, falhas transitórias ou desconhecidas preservam a sessão local e mantêm disponíveis **Tentar novamente** e **Encerrar sessão**, permitindo recuperação manual ou automática (via `TOKEN_REFRESHED` com novo token) sem loops de renovação.
  - **P2-2 (preservar controles de recuperação em eventos com o mesmo token)**: ajustado `onAuthStateChange` em `frontend/src/App.tsx` para comparar `previousToken !== nextToken` via `sessionRef`, preservando `error` e os botões **Tentar novamente** / **Encerrar sessão** quando o evento repete o mesmo `access_token` (evitando travamento no banner de carregamento sem requisição ativa), e adicionado controle `validatedAccessTokenRef` + `consultantRef` para evitar validações duplicadas após atualização de token já validado.
  - **Code Review e pendência preservada**: Code Review do PR #1 concluído sem novos apontamentos relevantes, com ambas as conversas anteriores resolvidas. **Pendência preservada para a preparação da publicação online**: a revisão específica de segurança do Codex foi solicitada, mas não teve execução confirmada (registrada em `TECHNICAL-DEBT.md` para verificação antes da liberação online).
  - **Evidências (RED → GREEN)**: Vitest RED (`VITEST_RED_EXIT=1`, 3 falhas reproduzindo P2-1 e P2-2) → Vitest GREEN (`17/17`, `App.test.tsx` 11/11 + `tokens.test.ts` 6/6), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, JS `560,13 kB`, CSS `20,08 kB`), regressão Playwright Chromium `9/9` (`8,5s`) e `VSM CI #10` (`48812697365`) GREEN após o merge.
- **Recorte 3 — Gerenciamento de jornadas concluído e formalmente aceito em 2026-12-11 (`T140` encerrada; branch `feat/vsm-gerenciamento-jornadas`)**:
  - Persistência/RLS (`T024` concluída integralmente): migration incremental `supabase/migrations/20261211150000_journeys.sql` aplicada sem reset (`7/7` migrations iguais) criando `public.journey` e `public.participation` com RLS estrita (negando `anon`, participantes `pending`/`removed`, acesso lateral entre jornadas do mesmo cliente e elevação via `inclusion_permission`) e RPCs `list/get/create/update_authorized_journey` com associação automática do consultor criador e igualdade administrativa sem privilégio exclusivo.
  - Autorização e serviços/API (`T030` Parcela B concluída — mantida `[ ]` para Parcela C; `T063`, `T064` concluídas): estendida matriz `backend/app/security/authorization.py` (`JourneyAction`, `journey_memberships`, `authorize_journey_action`), criado `backend/app/services/journey_admin_service.py` (igualdade administrativa) e `backend/app/services/journey_service.py`, expostos `GET/POST /api/journeys` e `GET/PATCH /api/journeys/{journey_id}` em `backend/app/main.py` (exclusivamente com token do usuário + chave `anon`, sem `service_role`) e atualizado `contracts/openapi.yaml`.
  - Interface (`T061` e `T065` concluídas integralmente): criado `frontend/src/pages/management/JourneysSection.tsx` integrado à Área da Consultoria em `App.tsx` e `ClientsSection.tsx`, reutilizando exclusivamente o Design System do Recorte 1, i18n pt-BR (`pt-BR.json`), filtro por cliente, múltiplas jornadas por cliente e gerenciamento de foco por teclado aprovado no PR #1 (mobile/desktop).
  - **Ocorrência do filtro por cliente encerrada e aceita (2026-12-11)**: corrigida condição de corrida em `JourneysSection.tsx` (`AbortController`, `loadRequestSeqRef`, `active`, `loadedFilterClientId` e `loadingList` síncrono no `onChange`), reproduzida em RED determinístico (`VITEST_RED_EXIT=1` 2/2 + `PW_RED_EXIT=1` 1 falha) e validada em GREEN (`JourneysSection.test.tsx` 2/2, Vitest `19/19`, build `BUILD_EXIT=0`, Playwright `clients-journeys.spec.ts` `6/6`), no reteste de 5 iterações pelo agente de navegador do Antigravity (com `Fast 3G` e rajadas rápidas) e pelo tester independente — zero falhas e nenhuma verificação pendente.
  - **Aceite humano explícito (2026-12-11)**: "Aprovo formalmente o Recorte 3, Gerenciamento de jornadas, e autorizo o encerramento da T140."
  - **Correções dos apontamentos P2-1, P2-2 e P2-3 da revisão de código do PR #2 (`feat/vsm-gerenciamento-jornadas`, 2026-12-11 — formalmente aprovadas para versionamento em 2026-12-11, preservando o aceite da `T140`)**:
    - **P2-1 (`discussion_r4892716041`)**: `handleCreateSubmit` em `JourneysSection.tsx` passou a avaliar o filtro efetivamente ativo (`filterClientIdRef.current`) e coordenar com listagens em andamento (`loadingListRef`/`loadedFilterClientIdRef` + `listRefreshTick`), impedindo que um `POST` concluído após troca de filtro injete jornada de outro cliente ou seja sobrescrito por uma listagem antiga em andamento.
    - **P2-2 (`discussion_r4892716056`)**: isoladas sessões/revisões de edição (`editSessionSeqRef`, `editRevisionRef`, `savingEditSession`, `inspectRequestSeqRef`), garantindo que a conclusão do `PATCH` da jornada A atualize apenas a linha de A na lista sem substituir o formulário nem descartar alterações não salvas da jornada B ou edições locais em A (preservando navegação por teclado e foco).
    - **P2-3 (`discussion_r4892716069`)**: adicionados contextos de clientes descobertos das jornadas autorizadas (`journeyClientContexts` → `filterClientOptions`) exclusivamente no filtro `"Filtrar por cliente"`, preservando o botão `"Nova jornada"` e o seletor `"Cliente da jornada"` estritamente restritos aos clientes diretamente autorizados (`/api/clients`) sem ampliar permissões no backend ou banco.
    - **Evidências (RED → GREEN e validações exploratórias)**: Vitest RED (`VITEST_RED_EXIT=1`, 4 falhas) → Vitest GREEN (`23/23`, `JourneysSection.test.tsx` 6/6 cobrindo inclusive P2-3 + `tokens.test.ts` 6/6 + `App.test.tsx` 11/11), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, JS `577,74 kB`, CSS `20,49 kB`), Playwright `clients-journeys.spec.ts` `6/6` GREEN (`37,4s`), **rodada independente `VSM-FA4C26AD` concluída sem falhas** e **testes exploratórios do Antigravity aprovados para P2-1, P2-2 e regressão do filtro inclusive sob latência artificial (`Slow 3G`/`Fast 3G`)**. A validação exploratória de **P2-3** ficou bloqueada no ambiente local pela ausência de uma segunda conta com participação exclusiva em jornada (sem alterar permissões diretamente no banco) e foi **transferida para a validação do Recorte 4 (`T151`)**, quando a inclusão de outros consultores estiver disponível.
  - **Correções dos apontamentos P2-4 e P2-5 da revisão de código do PR #2 (`feat/vsm-gerenciamento-jornadas`, commit `062e9a0a2e9c6aa878b88aa5104dd29ad48d4617`, 2026-12-11 — preservando o aceite da `T140`)**:
    - **P2-4 (`discussion_r4893422685`)**: adicionado `invalidateInspection()` com `AbortController` (`inspectAbortControllerRef`) e limpeza imediata de `loadingDetailId` ao invalidar uma consulta de detalhes por mudança de filtro, fechamento de edição ou abertura de criação (além de permitir abrir outra jornada sem bloqueio permanente e ignorar respostas antigas preservando foco e acessibilidade).
    - **P2-5 (`discussion_r4893422698`)**: adicionadas sessões/revisões de criação (`createSessionSeqRef`, `createRevisionRef`, `submittingCreateSession`, `submittingCreateSessionRef`), bloqueando reenvio acidental duplicado na mesma sessão e preservando rascunhos/formulários iniciados posteriormente quando um `POST` anterior conclui, mantendo o feedback de sucesso da operação concluída.
    - **Evidências (RED → GREEN)**: Vitest RED (`VITEST_RED_EXIT=1`, 2 falhas reproduzindo P2-4 e P2-5) → Vitest GREEN (`25/25`, `JourneysSection.test.tsx` 8/8 preservando P2-1/P2-2/P2-3 + `tokens.test.ts` 6/6 + `App.test.tsx` 11/11), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, JS `578,41 kB`, CSS `20,49 kB`) e Playwright `clients-journeys.spec.ts` `6/6` GREEN.
  - **Correção do apontamento P2-6 + 4 achados concretos da revisão preventiva em `JourneysSection.tsx` (`feat/vsm-gerenciamento-jornadas`, commit `a57f3be41e2c231907b7e6ea2901f4d6e81fc8aa`, 2026-12-11 — preservando o aceite da `T140`)**:
    - **P2-6 (`discussion_r4893618622`)**: recarga coordenada da listagem respeitando o filtro ativo após criação em estado de erro + botão secundário **"Tentar novamente"** (`journeys.retryLoad` em `pt-BR.json`).
    - **Achados 1 a 4 da revisão preventiva**: bloqueio por jornada contra salvamentos simultâneos e coordenação `PATCH`×`GET`, diferenciação entre criação submetida e rascunho não enviado, banners de feedback independentes com nome da jornada (`{{name}}`) e correções de foco sem roubo de foco de formulários mais recentes.
    - **Rodadas exploratórias/independentes**: **rodada independente `VSM-462B4F51`** concluída sem falhas observadas ou verificações pendentes dentro do seu escopo; **rodada exploratória do Antigravity em Chrome** concluída sem falhas observadas nos cenários executáveis (com 3 subcenários de sobreposição/falha seletiva por URL bloqueados por emulação global de rede e cobertos deterministicamente em Vitest).
  - **Correção estrutural do apontamento P2-7 (`discussion_r4894167173`, `feat/vsm-gerenciamento-jornadas`, 2026-12-11 — preservando o aceite da `T140`, aguardando autorização para versionamento)**:
    - **Diagnóstico estrutural**: o componente mantinha cópias desconectadas de dados persistidos (`journeys`, `selectedJourney`, rascunhos de edição/criação e 19 `useRef` espelhados), sem ordenação de frescor entre leituras (`GET`) e gravações (`POST`/`PATCH`). Assim, ao reabrir uma jornada durante um `PATCH` pendente, um `GET` obsoleto populava o formulário e a conclusão do `PATCH` ignorava a sincronização porque `editSessionSeqRef` havia mudado — permitindo que um salvamento posterior sobrescrevesse dados já persistidos.
    - **Modelo consistente implementado**: criado módulo puro [journeysState.ts](./frontend/src/pages/management/journeysState.ts) com `useReducer(journeysReducer, initialJourneysState)` centralizando `persistedById` (fonte única de verdade com versionamento lógico `version` e frescor causal/temporal `lastWriteSeq` + `updated_at`), `list`, `createForm`, `editor` (separando explicitamente rascunho `dirty`/`baseVersion` do estado persistido), `savingJourneyIds`, `feedbackItems` e `focusRequest` em [JourneysSection.tsx](./frontend/src/pages/management/JourneysSection.tsx). Quando `PATCH` conclui com a mesma jornada reaberta: sincroniza automaticamente se o rascunho estiver limpo (`!dirty`, corrigindo P2-7); se o usuário editou sobre base obsoleta, preserva o rascunho sem descarte silencioso e exibe alerta (`StatusBanner state="warning"`) com ação explícita **"Carregar versão mais recente"** (`journeys.outdatedBaseWarning` / `journeys.loadLatestVersion` em `pt-BR.json`). Um `GET` atrasado iniciado antes de uma gravação confirmada nunca sobrescreve dados mais recentes.
    - **Evidências (RED → GREEN)**: Vitest RED (`VITEST_RED_EXIT=1`, 3 falhas reproduzindo P2-7a, P2-7b e `GET` de detalhes antigo após `PATCH`) → **Vitest `36/36` GREEN** (`JourneysSection.test.tsx` 19/19 cobrindo toda a matriz de transições assíncronas + P2-1 a P2-7 + Achados 1–4; `tokens.test.ts` 6/6; `App.test.tsx` 11/11), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, JS `590,37 kB`, CSS `20,49 kB`) e **Playwright `clients-journeys.spec.ts` `6/6` GREEN** (`7,9s`).

**Escopo dos aceites:** a aprovação da primeira entrega refere-se exclusivamente ao primeiro recorte funcional local; o aceite visual do Recorte 1 (`T138`) refere-se às telas existentes adequadas; o aceite do Recorte 2 (`T139`) refere-se ao gerenciamento de clientes e correção de sessão; e o aceite do Recorte 3 (`T140`) refere-se ao gerenciamento de jornadas no contexto de Consultoria (encerrando a Fase 7 / US4 no escopo aprovado de clientes e jornadas) — **nenhum deles encerra convites de consultores ou participantes (US3/US5), áreas Governança/Operacional (US6), `T030` Parcela C, integração automatizada permanente sem mocks (`T126`), conformidade integral com WCAG 2.2 AA (`T121`) nem convergência integral do incremento (`T141`)**.

A conta inicial sintética configurada localmente pelo usuário permanece preservada; não recriar a conta inicial nem reinicializar o banco de dados. A interface local pode ser avaliada em [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Integração Spec Kit e ambiente de agentes

Em 2026-12-10, com autorização expressa, a integração do GitHub Spec Kit foi migrada de `copilot` para `agy` (Antigravity) por meio de `specify integration switch agy --script ps` (sem `--force` e sem `--refresh-shared-infra`). As 9 skills oficiais (`speckit-analyze`, `speckit-checklist`, `speckit-clarify`, `speckit-constitution`, `speckit-converge`, `speckit-implement`, `speckit-plan`, `speckit-specify`, `speckit-tasks`) estão disponíveis em `.agents/skills/`, com `Integration status: OK`. Na mesma data, a Constituição foi atualizada para a versão `1.2.0` (incorporando os Princípios XVIII e XIX) e os quatro templates personalizados em `.specify/templates/overrides/` foram sincronizados, preservando integralmente os 17 princípios anteriores, as especificações, os aceites existentes e o histórico Git.

## Git e alterações pendentes

Branch local atual: **`feat/vsm-gerenciamento-jornadas`** (PR #2 aberto no GitHub).

Alterações locais pendentes de versionamento na branch do PR #2 (7 arquivos — correção estrutural do P2-7 e consolidação de estado assíncrono em `JourneysSection`):
- `frontend/src/pages/management/journeysState.ts` *(novo)* — modelo de estado explícito e reducer puro (`journeysReducer`) separando estado persistido canônico (`persistedById` com frescor causal `lastWriteSeq` e temporal `updated_at`), rascunho de edição (`dirty`/`baseVersion`), rascunho de criação, listagem, locks por jornada, feedback e solicitações de foco;
- `frontend/src/pages/management/JourneysSection.tsx` — migrado para `useReducer(journeysReducer, initialJourneysState)`, eliminando espelhamento manual de refs, sincronizando automaticamente formulário reaberto limpo pós-`PATCH` (P2-7) e exibindo alerta não destrutivo com ação **"Carregar versão mais recente"** quando há rascunho modificado sobre base obsoleta;
- `frontend/src/i18n/pt-BR.json` — inclusão de `journeys.outdatedBaseWarning` e `journeys.loadLatestVersion`;
- `frontend/tests/unit/management/JourneysSection.test.tsx` — 4 novos testes determinísticos cobrindo P2-7a, P2-7b, `GET` de detalhes obsoleto após `PATCH` e cancelamento de `GET` de detalhes ao fechar painel (19/19 no arquivo, preservando P2-1 a P2-6 e Achados 1–4);
- `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md` — registro do diagnóstico, modelo de estado, evidências e riscos remanescentes.

Não houve commit, push ou merge. As chaves locais e o código de bootstrap não devem ser incluídos em documentação ou no controle de versão.

## Funcionalidades e aprovações

### Decisões aprovadas

- Constituição 1.0.0 e 1.1.0 ratificadas em 2026-12-09; **Constituição 1.2.0** (incorporação dos Princípios XVIII e XIX) aprovada e ratificada em 2026-12-10.
- Desenvolvimento local com dados sintéticos autorizado; isso não autoriza publicação ou usuários reais.
- **Primeira entrega funcional formalmente aprovada em 2026-12-10** (recorte de cadastro/autenticação por e-mail e senha, bootstrap protegido do primeiro consultor, Área da Consultoria, logout e retomada de sessão). A especificação e os requisitos aprovados continuam sendo a fonte do negócio; histórias de usuário não concluídas permanecem abertas.
- **Recorte 1 (Identidade visual e Design System incremental — `T133–T138`) formalmente aprovado em 2026-12-10** após os cinco testes manuais no navegador; preserva integralmente o aceite funcional anterior e não declara conformidade integral com WCAG 2.2 AA nem conclusão do incremento.
- **Recorte 2 (Gerenciamento de clientes — `T059`, `T062`, `T139` e Parcela A de `T024`, `T030`, `T061`, `T065`) formalmente aprovado em 2026-12-10** após os seis testes manuais no navegador (incluindo validação pós-correção da sessão real); não declara integração automatizada sem mocks (`T126`), conformidade integral WCAG 2.2 AA (`T121`) nem conclusão integral de US4 ou do incremento.
- **Planejamento Northflank, tarefas `T142–T151`, duas trilhas paralelas, Experimentação Online Restrita e ajuste pontual em `NFR-017F` formalmente aprovados em 2026-12-11** (`ADR-10`), preservando a Constituição `1.2.0` e todas as obrigações definitivas pré-comerciais; a liberação do acesso online permanece condicionada à aprovação explícita da política provisória de retenção e verificação dos controles em `T149`.
- **Correções das duas regressões locais pós-`T142–T144` (restauração de sessão preexistente e navegação por teclado na edição de clientes) formalmente aprovadas em 2026-12-11** após reteste manual local concluído sem falhas ou verificações pendentes (sessão mantida ativa após recarregar; foco direcionado a `Nome do cliente` em largura reduzida com próximo `Tab` avançando para `Situação do cliente`; registro sintético salvo como `Cliente Sintético Jacarandá VSM-7F2B232A Atualizado`, situação `Inativo`). Com o merge do PR #1 (`ccc88f395d13bef38efc595a342c3762d212676a`) e a aprovação remota de `VSM CI #10` (`48812697365`), **`T143` foi concluída**.
- **Recorte 3 (Gerenciamento de jornadas — `T024`, `T060`, `T061`, `T063`, `T064`, `T065`, `T140` concluídas e `T030` Parcela B concluída) formalmente aprovado em 2026-12-11** após validação manual do responsável, correção da ocorrência intermitente no filtro por cliente (`JourneysSection.tsx`) e retestes sem falhas pelo agente de navegador do Antigravity (5 iterações com variação de velocidade e `Fast 3G`) e pelo tester independente. Encerra a Fase 7 / US4 no escopo aprovado de clientes e jornadas sem encerrar `T030` Parcela C, convites (`FR-018`/`FR-019`/US5), áreas de Governança/Operacional (US6), `T121`, `T126` ou `T141`.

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

- **Tarefas**: **45 de 151 concluídas (29,8%)** e **106 pendentes**.
  - Concluídas: `T001–T015, T022–T025, T029, T039, T041, T045, T047–T050, T059–T065, T133–T140, T142–T144`.
  - Parcelas concluídas com tarefa integral aberta `[ ]`: **Parcelas A e B** de `T030` (mantida aberta para Parcela C).
  - Por fase/recorte: Fase 1 `13/13`; Fase 2 `2/8`; Fase 3 `5/17` (`T024` concluída; `T030` com Parcelas A e B concluídas); Fase 4 (US1) `3/8` (parcial); Fase 5 (US2 primeiro consultor) `4/4` (recorte aceito); Recorte 1 (`T133–T138`) `6/6` (concluído e aceito); Fase 7 — US4 / Recortes 2 e 3 (`T059–T065`, `T139`, `T140`) `9/9` (concluídos e aceitos); **Trilha de Publicação Online Restrita (`T142–T150`) `3/9`** (`T142`, `T143`, `T144` concluídas); demais fases `0/78`.
- **Checklist de requisitos**: **34 de 42 (81,0%)** atendidos — 8 pendentes (`L64` mantida aberta até revisão integral de acessibilidade WCAG 2.2 AA `T121` e telas futuras).
- **Critérios de aceitação (`spec.md`)**: **85** no total — `AC1` e `AC4` validados com aceite humano no 1º recorte (`AC25` parcial); `AC77`, `AC78`, `AC81`, `AC82` e parcela da interface existente de `AC79`, `AC80`, `AC83` e `AC84` validados com aceite visual humano no Recorte 1 (`T138`); `AC14`, `AC22` e parcela de clientes de `AC21`, `AC79`, `AC80`, `AC83` e `AC84` validados com aceite humano no Recorte 2 (`T139`); **`AC15`, `AC23`, `AC35`, `AC36`, `AC37`, `AC38` e parcela de jornadas de `AC21`, `AC79`, `AC80`, `AC83` e `AC84` (`AC16` parcial no banco/API/RLS)** validados com aceite humano explícito no Recorte 3 (`T140`, 2026-12-11); demais critérios e `SC-001–SC-020` pendentes.
- **Achados de `/speckit-analyze`**:
  - `F1` (**corrigido em 2026-12-10**): dependências por parcela explicitadas em `T024`, `T030`, `T061`, `T062`, `T063`, `T065`, `T139` e `T140`;
  - `F4` (**parcialmente corrigido para clientes em 2026-12-10 e para jornadas em 2026-12-11**): reconciliados `FR-015` a `FR-017`, `AC14`, `AC15`, `AC16`, `AC21`, `AC22`, `AC23`, `AC35` a `AC38` e `US4` em `contracts/traceability-matrix.md`; demais ACs legados deslocados permanecem para `T106` antes de `T141` (`/speckit-converge`);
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

1. **Versionamento autorizado da branch `feat/vsm-gerenciamento-jornadas`** (21 arquivos candidatos: registro de `T143` + Recorte 3 aceito `T140` + correção encerrada do filtro de jornadas) e abertura de PR para `main`.
2. **Trilha de Publicação Online Restrita (em paralelo)**: `T111` (Parcela A — CORS restritivo + headers), `T038` (Parcela A — redação segura de logs), `T084` (secret scan no CI) e `T117` (Parcela A — gate de limites gratuitos), seguidos por `T145–T150`, incluindo a resolução da pendência da revisão específica de segurança do Codex (solicitada sem execução confirmada no PR #1) antes da liberação online.
3. **Trilha Funcional (em paralelo)**: Recorte 4 — Convites e revogação de acesso de consultores (`T016`, `T020`, `T026`, `T027` Parcela A, `T036`, `T051–T058`, `T151`), incluindo a validação exploratória transferida do cenário P2-3 (consultor associado exclusivamente a uma jornada sem vínculo direto ao cliente) assim que a inclusão de outros consultores estiver disponível.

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
