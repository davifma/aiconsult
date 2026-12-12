# Estado de testes e verificações

**Última evidência automatizada de backend/SQL/RLS, scripts e container registrada:** 2026-12-11, **Recorte 3 — Gerenciamento de jornadas** (`T024` Parcela B, `T030` Parcela B, `T060`, `T063`, `T064`): RED (`PYTEST_RED_EXIT=1`, 7 falhas) → migration incremental `20261211150000_journeys.sql` aplicada sem reset (`7/7` migrations iguais), `journeys_rls.sql` GREEN com `ROLLBACK` (`SQL_RLS_EXIT=0`), Pytest `14/14` (`test_journeys.py` 7/7 + regressão `test_clients.py` 7/7) e validação real ponta a ponta contra FastAPI + Supabase Auth + PostgreSQL locais com cleanup integral (preservadas as evidências anteriores de `T142`, `T144`, scripts e container em `VSM CI #10`).  
**Última evidência automatizada de frontend registrada:** 2026-12-11, **correção estrutural do apontamento P2-7 (`discussion_r4894167173`) com modelo canônico `journeysState.ts` + `useReducer` em `JourneysSection.tsx` (integrada à `main` no PR #2, `e557669`)**: RED determinístico (`VITEST_RED_EXIT=1`, 3 falhas reproduzindo P2-7a, P2-7b e `GET` obsoleto após `PATCH`) → **Vitest `36/36` GREEN** (`JourneysSection.test.tsx` 19/19 preservando P2-1 a P2-7 e Achados 1–4 + `tokens.test.ts` 6/6 + `App.test.tsx` 11/11), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, JS `590,37 kB`, CSS `20,49 kB`) e **Playwright `clients-journeys.spec.ts` `6/6` GREEN** (`7,9s`).  
**Última evidência remota de CI registrada:** 2026-12-11, **`VSM CI #10`** (run `48812697365`, commit `ccc88f395d13bef38efc595a342c3762d212676a`, branch `main` após merge do PR #1) — jobs `frontend` e `backend` aprovados (`conclusion=success`), incluindo etapa `Validate backend Docker image build (T143): success` (**`T143` concluída**). Code Review do PR #1 concluído sem novos apontamentos relevantes (P2-1 e P2-2 resolvidos); revisão específica de segurança do Codex solicitada sem execução confirmada (pendência preservada para preparação da publicação online).  
**Última evidência manual registrada:** 2026-12-11, **aceite humano formal do Recorte 3 — Gerenciamento de jornadas (`T140`)** (preservado) + **rodada independente `VSM-462B4F51` concluída sem falhas observadas ou verificações pendentes dentro do seu escopo** + **aprovação anterior para versionamento das correções P2-1, P2-2 e P2-3 do PR #2**: rodada independente **`VSM-FA4C26AD`** concluída sem falhas; testes exploratórios do Antigravity em Chrome aprovados para **P2-1**, **P2-2** (inclusive edição concorrente na própria jornada A e em jornada B) e **regressão do filtro**, sob latência artificial (`Slow 3G`/`Fast 3G`); **P2-3** aprovado nos testes automatizados (`JourneysSection.test.tsx` + `journeys_rls.sql`), com sua validação exploratória no navegador bloqueada pela ausência de uma segunda conta com participação exclusiva em jornada e **transferida para a validação do Recorte 4 (`T151`)**.

## Últimos resultados registrados

| Verificação | Resultado registrado | Escopo e limites |
|---|---|---|
| Pytest (Recorte 3 — Jornadas + regressão Clientes) | **14 passaram** (`test_journeys.py` 7/7 + `test_clients.py` 7/7); 1 aviso de depreciação Starlette/HTTPX *(demais suítes preservadas e aprovadas em `VSM CI #10`)* | Valida `T060`, `T024` Parcela B (`journeys_rls.sql` com `ROLLBACK`), `T030` Parcela B (`authorization.py`), `T064` (`journey_admin_service.py` igualdade administrativa sem privilégio do criador), `T063` (`/api/journeys` CRUD sem `service_role`, múltiplas jornadas por cliente sem Governança/Operacional obrigatórios, bloqueio lateral e negação mesmo com `inclusion_permission`) e regressão de clientes. |
| Container Docker backend (`T142` — validação local real) | **Aprovado** (`BUILD_EXIT=0`, contexto `96,63 kB`, imagem `227 MB`, porta alternativa `18000:8000`, `--memory=512m`) | Execução real como usuário não-root `uid=10001(vsm)`, consumo de `37,16 MiB / 512 MiB (7,26%)`, `GET /health` HTTP `200` com `version`/`environment`, `/api/session` e `/api/clients` HTTP `401` sem Supabase local, ausência de `tests`/`.env`/credenciais na imagem e cleanup integral. |
| Vitest (suíte completa) | **36 passaram** (`tokens.test.ts` 6/6 + `App.test.tsx` 11/11 + `JourneysSection.test.tsx` 19/19) | Suíte completa de frontend: tokens/contraste/ausência de `teal`, renderização pt-BR, sessão/P2-1/P2-2 do PR #1 e matriz completa de transições assíncronas de `JourneysSection.tsx`/`journeysState.ts` (filtro fora de ordem, P2-1 a P2-7, Achados 1–4, `GET` obsoleto após `PATCH`, rascunho sujo sobre base obsoleta com sincronização explícita e cancelamento de `GET` de detalhes). |
| Playwright Chromium (regressão focalizada `clients-journeys.spec.ts` + suíte base) | **`clients-journeys.spec.ts` 6/6 passaram** (`7,9s`) *(demais 5 testes — `foundation`, `initial-consultant`, `visual-accessibility` — preservados da execução completa anterior)* | Valida regressão completa de `T061` Parcela A (3/3) e Parcela B (3/3: múltiplas jornadas, filtro, edição, banners com nome da jornada, foco por teclado em `375x812`/`1280x800` e respostas fora de ordem no filtro) após a consolidação estrutural do P2-7 no PR #2. |
| Navegador Chromium real com contexto persistente (sem mocks, 2026-12-11) | **Aprovado** (`PHASE_A_LOGIN_AND_CLIENTS=OK`, `REAL_BROWSER_FOCUS_MOBILE_375=OK inViewport=true`, `REAL_BROWSER_FOCUS_DESKTOP_1280=OK inViewport=true`, `PHASE_A_F5_RESTORE=OK`, `Encerrar-VSM.ps1` `exit 0` → `Iniciar-VSM.ps1 -NoBrowser` `exit 0`, `PHASE_C_PREEXISTING_SESSION_AFTER_RESTART=OK`, `PHASE_C_REVOKED_SESSION_CLEAN_LOGIN=OK`, `PHASE_C_RELOGIN=OK`, `PHASE_C_LOGOUT=OK`) | Executado contra o stack real (`Vite 5173 → FastAPI 8000 → Supabase Auth 54321 → PostgreSQL 54322`) usando `launchPersistentContext` antes e depois da reinicialização normal do ambiente pelos scripts, com limpeza integral da conta e clientes temporários (dados existentes do usuário 100% preservados). Não substitui a automação permanente `T126`. |
| SQL/RLS | **`journeys_rls.sql` passou** em 2026-12-11 (`SQL_RLS_EXIT=0`, `ROLLBACK`); `clients_rls.sql`, `authorization.sql` e `first_consultant.sql` aprovados localmente e em `VSM CI #10` | PostgreSQL/Supabase local real com `ROLLBACK` (zero dados residuais) cobrindo `journey`, `participation`, igualdade administrativa sem privilégio de criador, bloqueio lateral, multiperfil por jornada (FR-020), negação a pendentes e negação mesmo com `inclusion_permission`. |
| GitHub Actions (`VSM CI #10`) | **Aprovado** (run `48812697365`, commit `ccc88f395d13bef38efc595a342c3762d212676a`, `main` pós-merge do PR #1 — `frontend=success`, `backend=success`, `Validate backend Docker image build (T143): success`) | Confirma remotamente `T143` (build Docker do backend), além de toda a suíte `frontend` e `backend`. Os novos testes do Recorte 3 são compatíveis com o workflow existente (`postgres:17` + `SUPABASE_DB_CONTAINER` + mocks E2E). Revisão específica de segurança do Codex solicitada no PR #1 não teve execução confirmada (preservada para preparação da publicação online). |
| Build frontend | TypeScript e Vite concluídos (`BUILD_EXIT=0`, CSS `20,49 kB`, JS principal `590,37 kB`) | Aviso: bundle JavaScript principal acima do limite de aviso de 500 kB (dívida acompanhada em `TECHNICAL-DEBT.md`). |
| Histórico de migrations | CLI Supabase 3.5.0 listou **7 versões locais iguais às registradas** no stack local (incluindo `20261211150000_journeys.sql` aplicada sem reset) | As 6 migrations anteriores tiveram replay validado em `postgres:17` descartável no `VSM CI #10`; `20261211150000_journeys.sql` aguarda execução remota no próximo push autorizado. |
| Browser manual / exploratório | **1ª entrega funcional:** aceita (2026-12-10). **Recorte 1 (`T138`):** aceito (2026-12-10). **Recorte 2 (`T139`):** aceito (2026-12-10). **Reteste pós-`T142–T144`:** aceito (2026-12-11). **Recorte 3 (`T140`):** aceito formalmente (2026-12-11). **Rodada independente `VSM-462B4F51`:** concluída sem falhas observadas ou verificações pendentes dentro do seu escopo (2026-12-11). **Correções P2-1/P2-2/P2-3 do PR #2 (aprovadas para versionamento em 2026-12-11):** rodada independente **`VSM-FA4C26AD`** sem falhas; testes exploratórios do Antigravity em Chrome aprovados para P2-1, P2-2 e regressão do filtro sob latência artificial (`Slow 3G`/`Fast 3G`); P2-3 aprovado nos testes automatizados, com validação exploratória bloqueada por ausência de segunda conta somente-jornada e transferida para o Recorte 4 (`T151`) | Aceite de `T140` e todos os aceites anteriores integralmente preservados. Não encerra convites (US3/US5), áreas de Governança/Operacional (US6), `T030` Parcela C, integração automatizada permanente sem mocks (`T126`), conformidade integral com WCAG 2.2 AA (`T121`) nem conclusão integral do incremento (`T141`). |
| Resíduos | Contagens registradas como zero após os testes SQL automatizados (antes da conta sintética criada pelo usuário no aceite manual) | Não apagar nem resetar a conta sintética criada pelo usuário para o aceite local. |

O início da saída Vitest foi registrado às 11:18:47 em 2026-12-10. As outras saídas foram produzidas no mesmo lote, mas não contêm carimbo individual confiável; não inferir horário exato. A árvore do browser confirmou o formulário de criação de conta e o título Consultoria VSM.

## Testes existentes

| Tipo | Arquivos | O que cobre hoje |
|---|---|---|
| Pytest | `backend/tests/test_health.py`, `backend/tests/test_container_config.py`, `backend/tests/unit/test_local_startup_scripts.py`, `backend/tests/test_localization.py` | `/health` com versão/ambiente sem segredos (`T144`), validação estrutural do `Dockerfile`/`.dockerignore` (`T142`), regressão dos scripts locais de inicialização (`Iniciar-VSM.ps1` e `start-local.ps1`) e formatação pt-BR. |
| Pytest + PostgreSQL | `backend/tests/unit/data/test_identity_consultant.py` | Colunas/restrições de identidade, preferência e cadastro; SQL usa transações com rollback. |
| Pytest API | `backend/tests/unit/consultant/test_initial_setup.py` | Ausência de bearer, configuração/availability, status e serviço-role no bootstrap; dependências HTTPX são mockadas. |
| Pytest Integração + RLS | `backend/tests/integration/clients/test_clients.py`, `backend/tests/integration/journeys/test_journeys.py` | Isolamento real no PostgreSQL (`clients_rls.sql` e `journeys_rls.sql`), matriz pura `authorization.py` (Parcelas A e B), `journey_admin_service.py` (igualdade administrativa sem privilégio do criador), endpoints `/api/clients` e `/api/journeys` (auth 401, não-consultor 403, CRUD sem `service_role`, negação lateral/cruzada mesmo com `inclusion_permission`, validação 422). |
| Vitest | `frontend/src/App.test.tsx`, `frontend/tests/unit/design-system/tokens.test.ts`, `frontend/tests/unit/management/JourneysSection.test.tsx` | Formulário pt-BR, sessão/P2-1/P2-2 (`supabase`/`fetch` simulados); fonte única `tokens.css` + paridade `tokens.ts`, 5 hex institucionais, contraste WCAG 2.2 AA, separação de estados funcionais e ausência de `teal` legado (incluindo `ClientsSection.tsx` e `JourneysSection.tsx`); regressão determinística de corrida e respostas fora de ordem no filtro por cliente de jornadas. |
| Playwright | `frontend/tests/e2e/foundation.spec.ts` | Carregamento local e formulário inicial. |
| Playwright | `frontend/tests/e2e/initial-consultant.spec.ts` | Fluxo visual de auth/bootstrap/logout/login com respostas sintéticas interceptadas. |
| Playwright | `frontend/tests/e2e/visual-accessibility.spec.ts` | Design Tokens institucionais aplicados, navegação por teclado + `:focus-visible`, estados/permissões com ícone+texto+ARIA e responsividade (`1280x800` e `375x812`). |
| Playwright | `frontend/tests/e2e/clients-journeys.spec.ts` | Parcela A (Recorte 2 — Clientes) e Parcela B (Recorte 3 — Jornadas): cadastro, múltiplas jornadas por cliente sem Governança/Operacional obrigatórios, filtro por cliente, consulta, atualização, validação acessível, isolamento visual, tokens institucionais, foco por teclado (mobile/desktop) e responsividade. |
| SQL | `supabase/tests/authorization.sql` | RLS positiva própria e negativa cruzada, anon e rollback. |
| SQL | `supabase/tests/first_consultant.sql` | Trigger Auth→identity/preferência, origem, bootstrap único, status e RLS; rollback integral. |
| SQL | `supabase/tests/clients_rls.sql` | RLS de `client` e `client_consultant`, RPCs autorizadas, negação cruzada mesmo com `inclusion_permission`, negação a não-consultores e validação; rollback integral. |
| SQL | `supabase/tests/journeys_rls.sql` | RLS de `journey` e `participation`, RPCs autorizadas, associação automática do criador, igualdade administrativa sem privilégio exclusivo, negação lateral entre jornadas do mesmo cliente, multiperfil por jornada (FR-020), negação a pendentes e negação mesmo com `inclusion_permission`; rollback integral. |
| Fixture | `backend/tests/fixtures/synthetic-user.json`, `frontend/tests/fixtures/synthetic-user.json` | Dados sintéticos do backend e do frontend. |

## Integração real versus simulação

- **Integração real executada:** consultas e transações contra o PostgreSQL local/Supabase, migrations aplicadas no stack local, catálogo RLS, listagem de migrations pela CLI e validação manual completa do primeiro recorte pelo responsável no navegador (cadastro, bootstrap protegido, Área da Consultoria com permissão adicional, persistência após reload, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login preservando cadastro e permissão).
- **Integração sintética (automatizada):** Pytest substitui chamadas HTTP ao Auth/REST; Playwright intercepta `/auth/v1/*` e `/api/*`; Vitest substitui o cliente de auth e `fetch`.
- **Validação manual do primeiro recorte:** **concluída e formalmente aprovada em 2026-12-10** para o recorte funcional inicial (`AC1`, `AC4` e persistência de sessão/permissão de origem em `AC25`).
- **Não verificado:** testes automatizados sem mocks contra Auth real com procedimento de limpeza aprovado (`T126`); replay de todas as migrations em banco vazio; testes de deploy/produção.

## Indicadores de cobertura (evidências existentes)

- **Tarefas em `tasks.md`:** **45/151 concluídas (29,8%)**; **106 pendentes** (`T024`, `T060`, `T061`, `T063`, `T064`, `T065` e `T140` concluídas no Recorte 3; Parcelas A e B concluídas em `T030`, mantida aberta para Parcela C).
- **Checklist de requisitos:** **36/44 atendidos (81,8%)**; 8 pendentes preservados (`L64` mantida aberta até revisão integral `T121` e telas futuras; 2 itens da sincronização constitucional 1.3.0 atendidos).
- **Governança de verificação (Constituição 1.3.0 — Princípios II e XIX, ratificada em `29f302d`):** a aprovação isolada de testes automatizados **não** comprova consistência arquitetural; diante de qualquer falha em qualquer componente ou etapa, exige-se revisão arquitetural proporcional (8 passos, sem obrigatoriedade de refatoração quando a arquitetura for adequada) e testes de regressão cobrindo a falha original e os cenários relacionados da mesma classe de problema, preservando todas as evidências históricas ratificadas sob as versões `1.0.0`–`1.2.0`.
- **Critérios de aceitação (`spec.md` — 85 no total):** `AC1` e `AC4` validados com aceite humano no 1º recorte (`AC25` parcial); `AC77`, `AC78`, `AC81`, `AC82` e parcela da interface existente de `AC79`, `AC80`, `AC83` e `AC84` validados com aceite visual humano no Recorte 1 (`T138`); `AC14`, `AC22` e parcela de clientes de `AC21`, `AC79`, `AC80`, `AC83` e `AC84` validados com aceite humano no Recorte 2 (`T139`); **`AC15`, `AC23`, `AC35`, `AC36`, `AC37`, `AC38` e parcela de jornadas de `AC21`, `AC79`, `AC80`, `AC83` e `AC84` (`AC16` parcial no banco/API/RLS)** validados com evidências automatizadas, integração local real, retestes no navegador e aceite humano explícito no Recorte 3 (`T140`, 2026-12-11); demais critérios e `SC-001–SC-020` pendentes.
- **Pipeline remoto `VSM CI`:** **`VSM CI #10` aprovado** (run `48812697365`, commit `ccc88f395d13bef38efc595a342c3762d212676a`, `main` — jobs `frontend`, `backend` e `Validate backend Docker image build (T143)` com `conclusion=success`; `T143` concluída). Revisão específica de segurança do Codex no PR #1 solicitada sem execução confirmada (preservada para preparação da publicação online).

## Critérios ainda não verificados

- Revisão integral de acessibilidade WCAG 2.2 nível AA em todas as telas futuras do incremento (`T121`) — o aceite visual do Recorte 1 não comprova conformidade integral do produto.
- Cobertura integral dos 85 critérios de aceitação e dos SC-001–SC-020 da [especificação](./specs/001-fundacao-colaborativa/spec.md).
- Restante de US1: OAuth Google (`AC2`), recuperação de senha (`AC3`) e edição de dados próprios/preferências (`FR-005`).
- Convites de plataforma e de jornada, aceitação por destinatário, delegação e não herança de clientes/jornadas.
- Clientes, jornadas, participação, autorização completa por cliente/jornada/perfil e teste direto cross-profile.
- Revogação, cascata, concorrência, exclusão, sucessão, retomada, auditoria e retenção.
- Acessibilidade automatizada, i18n completa/fallback e testes de Unicode/formatos.
- Integração real de signup/login/logout do Supabase Auth sem persistir fixture; tratar essa validação apenas em ambiente sintético autorizado e com procedimento de limpeza aprovado.
- Gates de publicação, backups/restauração, transporte, exposição de rede, secret scanning e custos.

## Comandos para execução futura

Os comandos abaixo são referências operacionais; **não foram executados durante a criação deste documento**. Execute-os a partir da raiz `vsm`, salvo indicação. Os testes SQL executam fixtures dentro de transações que fazem rollback.

```powershell
uv run --offline --no-sync --directory backend pytest -q
```

Executa toda a suíte Pytest usando o ambiente Python existente, sem sincronizar ou instalar dependências.

```powershell
Set-Location frontend; npm.cmd test
```

Entra em `frontend` e executa a suíte Vitest.

```powershell
Set-Location frontend; npm.cmd run test:e2e -- --workers=1
```

Entra em `frontend` e executa Playwright no Chromium com um worker; o fluxo inicial continua usando mocks, não Auth real.

```powershell
Set-Location frontend; npm.cmd run build
```

Entra em `frontend`, roda as verificações de tipos e gera o build Vite; é build, não teste funcional.

```powershell
docker ps --format "table {{.Names}}\t{{.Image}}"
```

Lista containers ativos para que a pessoa confirme o nome exato do PostgreSQL do projeto local; não use um container de outro projeto.

```powershell
$dbContainer = "<nome-exato-do-container-postgres-local>"
$sql = Get-Content -Raw .\supabase\tests\authorization.sql
$sql | docker exec -i $dbContainer psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Substitua o placeholder pelo nome conferido na listagem e envia o teste RLS ao PostgreSQL local. `ON_ERROR_STOP` interrompe em erro e o script termina com `ROLLBACK`.

```powershell
$dbContainer = "<nome-exato-do-container-postgres-local>"
$sql = Get-Content -Raw .\supabase\tests\first_consultant.sql
$sql | docker exec -i $dbContainer psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
```

Substitua o placeholder pelo mesmo nome conferido e envia o teste do trigger/bootstrap ao PostgreSQL local; os dados sintéticos são revertidos pela própria transação.

```powershell
npm.cmd exec --offline --yes --package=supabase@3.5.0 -- supabase migration list
```

Consulta, sem atualizar a CLI, as versões de migration locais e registradas no stack local. Não executa nem reseta migrations.

## Obrigatório antes da publicação

Não considerar este estado suficiente para publicação. Cumprir os gates de segurança, retenção, sucessão, backups, exclusão, autorização, acessibilidade e privacidade descritos em [spec.md](./specs/001-fundacao-colaborativa/spec.md), [deployment.md](./specs/001-fundacao-colaborativa/deployment.md), [test-strategy.md](./specs/001-fundacao-colaborativa/contracts/test-strategy.md) e tarefas T104–T132.
