# Estado de testes e verificações

**Última evidência automatizada de backend/SQL/RLS registrada:** 2026-12-10, Recorte 2 + correção de validação de sessão (`T059` + regressão `test_initial_setup.py` incluindo mapeamento GoTrue `403 → 401`: Pytest `15/15` GREEN incluindo `supabase/tests/clients_rls.sql` real no PostgreSQL com `ROLLBACK`; `supabase migration list` 6/6 em igualdade).  
**Última evidência automatizada de frontend registrada:** 2026-12-10, Recorte 2 + correção de renovação/recuperação de sessão (`T061` Parcela A + `T065` Parcela A + regressão: Vitest `9/9`, build TypeScript/Vite GREEN, Playwright Chromium `8/8` / regressão focalizada `3/3`).  
**Última evidência remota de CI registrada:** 2026-12-10, **`VSM CI #6`** (run `48632643427`, commit `ff765d1`, branch `main`, 58s) — jobs `frontend` e `backend` aprovados (`conclusion=success`).  
**Última evidência manual registrada:** 2026-12-10, aceite formal da primeira entrega funcional (preservado), aceite visual humano explícito do Recorte 1 (`T138`) e **aceite humano explícito do Recorte 2 (`T139`)** após os seis testes manuais no navegador (incluindo validação pós-correção da sessão real).

## Últimos resultados registrados

| Verificação | Resultado registrado | Escopo e limites |
|---|---|---|
| Pytest (lote focalizado do Recorte 2 + auth) | **15 passaram** (`test_clients.py` 7/7 + `test_initial_setup.py` 8/8, incluindo regressão GoTrue `403 → 401`); 1 aviso de depreciação Starlette/HTTPX *(demais 5 testes da suíte completa — `test_health.py`, `test_localization.py`, `test_identity_consultant.py` — preservados e aprovados em `VSM CI #6`)* | Lote focalizado nas suítes afetadas (sem repetir testes não afetados já verdes no CI): cobre `T059` (SQL/RLS real com `ROLLBACK`, `authorization.py` puro, auth 401, não-consultor 403, CRUD sem `service_role`, negação cruzada mesmo com `inclusion_permission`, validação 422) e regressão de `/api/session` com GoTrue `403 → 401`. |
| Vitest (suíte completa) | **9 passaram** (`tokens.test.ts` 6/6 + `App.test.tsx` 3/3) | Suíte completa de frontend: fonte única `tokens.css` + paridade `tokens.ts`, 5 hex institucionais, contraste WCAG 2.2 AA, separação de 5 estados funcionais, ausência de `teal` legado (incluindo `ClientsSection.tsx`), renderização pt-BR, renovação automática de sessão em `401` (`refreshSession`) e ações de recuperação (**Tentar novamente** / **Encerrar sessão**). |
| Playwright Chromium (suíte completa + regressão focalizada) | **8 passaram** na suíte completa do Recorte 2 (`clients-journeys.spec.ts` 2/2 + `foundation.spec.ts` 1/1 + `initial-consultant.spec.ts` 1/1 + `visual-accessibility.spec.ts` 4/4) + **3 passaram** na regressão focalizada pós-ajuste de `App.tsx` (`clients-journeys.spec.ts` 2/2 + `initial-consultant.spec.ts` 1/1) | Distinção preservada: suíte completa `8/8` executada para o Recorte 2; após a correção pontual de recuperação de sessão em `App.tsx`, executada regressão focalizada `3/3`. Endpoints API/Auth interceptados sinteticamente; integração real validada separadamente contra os serviços locais. |
| Integração local real (sem mocks) | **Aprovada** (`127.0.0.1:5173` HTTP 200, `127.0.0.1:8000/health` `ok`, proxy `/api/consultant/setup-status` `available=false`, proxy `/api/session` e `/api/clients` sem token e com token inválido retornando `401`, `current_consultant_status()` e `list_authorized_clients()` verdes no PostgreSQL real via `ROLLBACK`) | Confirma comunicação real Vite → FastAPI daemon → Supabase Auth (`/auth/v1/user`) → PostgREST/PostgreSQL sem alterar ou recriar a conta existente; não substitui a automação ponta a ponta sem mocks (`T126`). |
| SQL/RLS | **`clients_rls.sql` passou** em 2026-12-10 (`ROLLBACK`); `authorization.sql` e `first_consultant.sql` aprovados em `VSM CI #6` (`ff765d1`) | PostgreSQL/Supabase local real com `ROLLBACK` (zero dados residuais) e replay completo de migrations em `postgres:17` descartável no GitHub Actions. |
| GitHub Actions (`VSM CI #6`) | **Aprovado** (run `48632643427`, commit `ff765d1`, `main`, 58s — `frontend=success`, `backend=success`) | Comprova execução remota do workflow corrigido (`T013` / `F6` encerrado). Os novos testes do Recorte 2 são compatíveis com o workflow existente (`postgres:17` + `SUPABASE_DB_CONTAINER` + mocks E2E). |
| Build frontend | TypeScript e Vite concluídos (`BUILD_EXIT=0`, CSS `20,08 kB`, JS principal `556,91 kB`) | Aviso: bundle JavaScript principal acima do limite de aviso de 500 kB (dívida acompanhada em `TECHNICAL-DEBT.md`). |
| Histórico de migrations | CLI Supabase 3.5.0 listou **6 versões locais iguais às registradas** no stack local (incluindo `20261210170000_clients.sql` aplicada sem reset) | As 5 migrations anteriores tiveram replay validado em `postgres:17` descartável no `VSM CI #6`; `20261210170000_clients.sql` aguarda execução remota no próximo push autorizado. |
| Browser manual | **1ª entrega funcional:** aceita formalmente (2026-12-10). **Recorte 1 visual (`T138`):** aceito formalmente (2026-12-10). **Recorte 2 clientes (`T139`):** **aceito formalmente em 2026-12-10** após os 6 testes manuais em `127.0.0.1:5173` (autenticação real e recuperação do acesso, listagem de clientes e identidade visual, validação de cadastro, cadastro e persistência real no banco, consulta e atualização de clientes, acessibilidade e responsividade) | Aceites anteriores preservados; não declara integração automatizada ponta a ponta sem mocks (`T126`), conformidade integral com WCAG 2.2 AA (`T121`) nem conclusão integral do incremento. |
| Resíduos | Contagens registradas como zero após os testes SQL automatizados (antes da conta sintética criada pelo usuário no aceite manual) | Não apagar nem resetar a conta sintética criada pelo usuário para o aceite local. |

O início da saída Vitest foi registrado às 11:18:47 em 2026-12-10. As outras saídas foram produzidas no mesmo lote, mas não contêm carimbo individual confiável; não inferir horário exato. A árvore do browser confirmou o formulário de criação de conta e o título Consultoria VSM.

## Testes existentes

| Tipo | Arquivos | O que cobre hoje |
|---|---|---|
| Pytest | `backend/tests/test_health.py`, `backend/tests/test_localization.py` | Health e formatação pt-BR. |
| Pytest + PostgreSQL | `backend/tests/unit/data/test_identity_consultant.py` | Colunas/restrições de identidade, preferência e cadastro; SQL usa transações com rollback. |
| Pytest API | `backend/tests/unit/consultant/test_initial_setup.py` | Ausência de bearer, configuração/availability, status e serviço-role no bootstrap; dependências HTTPX são mockadas. |
| Pytest Integração + RLS | `backend/tests/integration/clients/test_clients.py` | Isolamento real no PostgreSQL (`clients_rls.sql`), matriz pura `authorization.py`, endpoints `/api/clients` e `/api/clients/{id}` (auth 401, não-consultor 403, CRUD sem `service_role`, negação cruzada mesmo com `inclusion_permission`, validação 422). |
| Vitest | `frontend/src/App.test.tsx`, `frontend/tests/unit/design-system/tokens.test.ts` | Formulário pt-BR (`supabase`/`fetch` simulados); fonte única `tokens.css` + paridade `tokens.ts`, 5 hex institucionais, contraste WCAG 2.2 AA, separação de estados funcionais e ausência de `teal` legado (incluindo `ClientsSection.tsx`). |
| Playwright | `frontend/tests/e2e/foundation.spec.ts` | Carregamento local e formulário inicial. |
| Playwright | `frontend/tests/e2e/initial-consultant.spec.ts` | Fluxo visual de auth/bootstrap/logout/login com respostas sintéticas interceptadas. |
| Playwright | `frontend/tests/e2e/visual-accessibility.spec.ts` | Design Tokens institucionais aplicados, navegação por teclado + `:focus-visible`, estados/permissões com ícone+texto+ARIA e responsividade (`1280x800` e `375x812`). |
| Playwright | `frontend/tests/e2e/clients-journeys.spec.ts` | Parcela A (Recorte 2 — Clientes): cadastro, listagem autorizada, consulta, atualização, validação acessível, isolamento visual, tokens institucionais, foco visível e responsividade. |
| SQL | `supabase/tests/authorization.sql` | RLS positiva própria e negativa cruzada, anon e rollback. |
| SQL | `supabase/tests/first_consultant.sql` | Trigger Auth→identity/preferência, origem, bootstrap único, status e RLS; rollback integral. |
| SQL | `supabase/tests/clients_rls.sql` | RLS de `client` e `client_consultant`, RPCs autorizadas, negação cruzada mesmo com `inclusion_permission`, negação a não-consultores e validação; rollback integral. |
| Fixture | `backend/tests/fixtures/synthetic-user.json`, `frontend/tests/fixtures/synthetic-user.json` | Dados sintéticos do backend e do frontend. |

## Integração real versus simulação

- **Integração real executada:** consultas e transações contra o PostgreSQL local/Supabase, migrations aplicadas no stack local, catálogo RLS, listagem de migrations pela CLI e validação manual completa do primeiro recorte pelo responsável no navegador (cadastro, bootstrap protegido, Área da Consultoria com permissão adicional, persistência após reload, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login preservando cadastro e permissão).
- **Integração sintética (automatizada):** Pytest substitui chamadas HTTP ao Auth/REST; Playwright intercepta `/auth/v1/*` e `/api/*`; Vitest substitui o cliente de auth e `fetch`.
- **Validação manual do primeiro recorte:** **concluída e formalmente aprovada em 2026-12-10** para o recorte funcional inicial (`AC1`, `AC4` e persistência de sessão/permissão de origem em `AC25`).
- **Não verificado:** testes automatizados sem mocks contra Auth real com procedimento de limpeza aprovado (`T126`); replay de todas as migrations em banco vazio; testes de deploy/produção.

## Indicadores de cobertura (evidências existentes)

- **Tarefas em `tasks.md`:** **35/141 concluídas (24,8%)**; **106 pendentes** (`T059`, `T062` e `T139` concluídas; Parcela A concluída em `T024`, `T030`, `T061` e `T065`, mantidas abertas).
- **Checklist de requisitos:** **34/42 atendidos (81,0%)**; 8 pendentes (`L64` atualizada com aprovação do Recorte 2, mantida aberta até Jornadas e `T121`).
- **Critérios de aceitação (`spec.md` — 85 no total):** `AC1` e `AC4` validados com aceite humano no 1º recorte (`AC25` parcial); `AC77`, `AC78`, `AC81`, `AC82` e parcela da interface existente de `AC79`, `AC80`, `AC83` e `AC84` validados com aceite visual humano no Recorte 1; **`AC14`, `AC22` e parcela de clientes de `AC21`, `AC79`, `AC80`, `AC83` e `AC84`** validados com evidências automatizadas, integração local real e aceite humano explícito no Recorte 2 (`T139`, 2026-12-10); demais critérios e `SC-001–SC-020` pendentes.
- **Pipeline remoto `VSM CI`:** **`VSM CI #6` aprovado** (run `48632643427`, commit `ff765d1`, `main`, 58s — jobs `frontend` e `backend` com `conclusion=success`; `F6` encerrado).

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
