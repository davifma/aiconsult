# Dívida técnica, riscos e decisões pendentes

## 15/12/2026 — 4.1B (T154/T156 concluídas `[x]`): consolidação pós-validação de Auth real isolado

- **Pendências impeditivas para 4.1B:** nenhuma; `T154` e `T156` satisfeitas pelas evidências existentes (incluindo validação humana de 15/12, Vitest `83/83`, Playwright `35/35` e `validate-local-session.mjs` `1/1`).
- **Dívidas e lacunas de registro não impeditivas:** ausência de `PATCH` real na validação isolada (`GET /api/journeys` `401→200` controlado em `validate-local-session.mjs`), lacuna de registro dos dois cenários não nomeados do relato manual de 15/12, duplicação da classificação de erro definitivo entre `App.tsx` e `sessionRecovery.ts`, duas leituras de `GET /api/session` e `GET /api/invitations/platform` sem recuperação, e `DP-004` adiada.

## 15/12/2026 — 4.1B (T154/T156 abertas): recuperação de sessão após 401 em leitura

- **Escopo e dívidas:** a classificação de erro definitivo de renovação permanece duplicada entre `App.tsx` e `frontend/src/lib/sessionRecovery.ts`. Permanecem sem recuperação duas leituras de `GET /api/session` (reconciliação do aceite de convite e releitura após configuração inicial) e `GET /api/invitations/platform` (não disparado em Consultores com `hideList`).
- **Riscos e limitações:** a recuperação exige o par `(sub, session_id)` no JWT (falha fechada se ausente); cenários `A→B` e `A→A2` estão cobertos apenas com respostas simuladas e dados sintéticos, sem validação com Supabase real; os dois cenários pendentes do relato manual de 15/12 seguem sem identificação; sem novo aceite humano.

## DP-004 — Resumos nos cards da Visão geral

Em 15/12/2026, Davi pediu que cada card apresente um resumo útil da respectiva área. Em Consultores, por exemplo, mostrar o total e a distribuição entre ativos e inativos, respeitando a visibilidade do usuário. Definir os resumos das demais áreas quando a melhoria for priorizada. Adiada por decisão do produto, sem bloquear a 4.1B. Revisar FR-035B antes de implementar indicadores.

## 4.1B — Isolamento de teste PostgreSQL em base local populada

Pendência de testes, sem impedimento funcional identificado para Clientes. Em backend/tests/unit/data/test_identity_consultant.py, test_consultant_registration_is_distinct_and_optional falhou duas vezes na primeira contagem global (linha 106). O banco já tinha registros nas três tabelas. As linhas 109 e 119 repetem o pressuposto de base vazia para cadastro e preferência. A transação reverte a própria escrita, mas enxerga registros existentes. Na correção, restringir as três verificações às duas identidades sintéticas, mantendo a prova da opcionalidade e dos vínculos. Validar com dados prévios e rollback. Sem necessidade de alterar schema, regras de negócio ou apresentação.

**Atualizado:** 2026-12-12. Este registro usa evidências existentes, a revisão de planejamento com Northflank, a Constituição **1.4.0** (21 princípios: separação em 3 camadas, organização contextual da apresentação e revisão arquitetural de 9 passos orientada à camada responsável diante de falhas), `ADR-14`, `OpenAPI 0.2.6`, riscos `R18–R20` e a sincronização das Entregas `4.1A`–`4.3` do Recorte 4.

## Impedimentos reais para a entrega atual

**Recorte 4 — Inclusão de consultores na plataforma (`US3`, branch `feat/vsm-inclusao-consultores`)**: **Entrega `4.1A` concluída e formalmente aceita em 2026-12-12 (`T152`, `T167` e `T153` concluídas `[x]`)** — revisão arquitetural orientada à camada responsável (`INC-004` / Constituição `1.4.0`) localizou e corrigiu todas as ocorrências (`F01`–`F06`) exclusivamente na **Camada de Apresentação** (zero alteração em Negócio ou Dados), preservando `F01–F03`, corrigindo `F04` e `F05` em `App.tsx` e validando/corrigindo `F06` em `PlatformInvitationsSection.tsx` sob controle de tempo (`24 h` e `720 h`, sem alterar opções de validade do usuário), com confirmação de sucesso nos testes manuais e aceite humano explícito em 2026-12-12. Progresso atualizado para **48/168 tarefas concluídas (28,6%)** e **120 pendentes** (sem reabrir tarefas concluídas nem marcar tarefas parciais ou `T151` `[x]`). Branch `feat/vsm-inclusao-consultores` pronta para Code Review, revisão de segurança e versionamento. Permanecem sequencialmente planejadas no Recorte 4 (sem iniciar `4.1B` antes de autorização): `4.1B` (`T154`, `T168`, `T155`, `T156`), `4.1C` (`T157–T159`), `4.2A`/`4.2B` (`T016`, `T020`, `T026`, `T030` Parcela C1, `T036`, `T051–T058`), `4.2C` (`T160–T165`) e `4.3` (`T166`, `T151`).

**Dívidas do produto formalmente aprovadas e postergadas (sem implementação nas Entregas `4.1A`–`4.3`)**:
- **`DP-001` — Envio automático e reenvio de convites por e-mail**: postergada por decisão humana (2026-12-12) para acelerar entregas funcionais, substituída temporariamente por link individual seguro (`FR-031D`/`FR-031E`) na Experimentação Online Restrita; exige implementação minimizada (`PRIV-008`, `NFR-004`, `NFR-020`) ou aprovação humana explícita de alternativa antes da abertura comercial.
- **`DP-002` — Revisão e aprimoramento da política de segurança das senhas**: postergada por decisão humana (2026-12-12) mantendo integralmente os controles vigentes (`NFR-008`–`NFR-010`, `FR-008`, contas revogáveis e ausência de usuários/dados comerciais reais na Experimentação Online Restrita); **obrigatória sua resolução e aprovação de segurança (Princípios V e XVII) antes de qualquer abertura a usuários reais externos ou publicação comercial**.
- **`DP-003` (`DP003`) — Melhorar a clareza das mensagens de erro e das orientações sobre os requisitos de senha**: registrada por decisão humana (2026-12-12) no encerramento da Entrega `4.1A` como dívida do produto (não investigar nem implementar neste momento; preserva integralmente `DP-001` e `DP-002`, não bloqueia versionamento nem a Experimentação Online Restrita, devendo ser priorizada antes da abertura a usuários reais externos).

**Decisões complementares pendentes específicas da US10 (`T100–T101`)**: **`SUC-01`**, **`SUC-02`** e **`SUC-03`** (limite/cancelamento, vínculo atômico com saída do emissor e verificação reforçada de legitimidade do convite excepcional de sucessão — `FR-036D`) permanecem pendentes de deliberação humana antes de planejar/implementar US10; não bloqueiam `4.1A`–`4.3`.

**Verificação exploratória do cenário P2-3 transferida para US5 (`FR-018` / `T066–T073`)**: a validação exploratória no navegador do cenário **P2-3** (consultor associado exclusivamente a uma jornada sem vínculo direto em `client_consultant`, confirmando exibição do cliente no filtro e bloqueio de criação sem alterar permissões diretamente no banco) está aprovada nos testes automatizados (`JourneysSection.test.tsx` e `journeys_rls.sql`), mas não pode ser reproduzida apenas com o Recorte 4 (US3), porque convites de plataforma propositalmente não concedem acesso a clientes nem a jornadas (`AC13`). Sua verificação exploratória fica formalmente transferida para a validação de **US5 (`FR-018` / `T066–T073`, convites de jornada)**, quando for possível incluir um segundo consultor exclusivamente em uma jornada.

**Pontos que exigem aprovação/conferência humana ou verificação antes da liberação do acesso online (`T146`/`T149`/`T150`)**:
1. **Aprovação explícita da política provisória de retenção e verificação do procedimento auditável de exclusão de contas (`T149`)**: o ajuste pontual em `NFR-017F` (`spec.md` / `ADR-10`) foi aprovado em 2026-12-11 preservando a Constituição vigente (ratificada sob `1.2.0` e preservada na `1.3.0`) e todas as obrigações definitivas pré-comerciais, mas a liberação efetiva do acesso online (`T150`) exige a aprovação expressa da política provisória de retenção e dos 8 controles obrigatórios documentados em `T149`.
2. **Conferência visual no painel do Northflank (`T146` / `T117` Parcela A)**: confirmar que a conta está travada no plano `Developer Sandbox` (sem upgrade para `Pay-as-you-go`), verificar tratamento de egress/build minutes excedentes e ativar alertas de faturamento antes do primeiro deploy.
3. **Revisão específica de segurança executada em 2026-12-12 na branch `feat/vsm-inclusao-consultores` (encerrando a pendência preservada desde o PR #1 para o recorte atual)**: corrigidos em ciclo RED→GREEN por camada responsável os achados **H1** (NULL bypass em `accept_platform_invitation` via `IS DISTINCT FROM`), **H2** (revogação de `SELECT` em `token_hash` e exigência de `inclusion_permission` ativa na RLS — `20261212150000_platform_invitations_security_hardening.sql`), **M1** (bloqueio de reativação silenciosa de cadastros `deactivated`/`deleted`), **M2** (`<meta name="referrer" content="no-referrer" />`) e **L1–L8** (`advisory_xact_lock`, `mode="before"`, mapeamento `401`/`identity_unavailable`, limpeza de `authorizedClients` no logout, guarda de clipboard, `clockTick` e `sessionUserKey`). **Achado M3 preservado como gate pré-online (`T145`/`T146`/`T149`)**: exigir confirmação de e-mail ativa no Supabase online (`enable_confirmations` / controle de posse de e-mail ou verificação de participantes autorizados na experimentação restrita) antes de liberar o acesso em `T150`.

O ambiente Python apresenta uma dívida conhecida de integridade de metadados (`uv pip check` não consegue ler o METADATA do pacote local `vsm-backend`), mas a suíte Pytest executou normalmente; portanto, permanece classificada como dívida que permite continuidade local (não reparar nem reinstalar dependências sem autorização).

## Dívidas locais que permitem continuidade (não impedem o próximo recurso)

| Prioridade | Pendência e evidência existente | Impacto | Tarefas/referências |
|---|---|---|---|
| Média | Serviços locais anteriormente observados publicados em `0.0.0.0` e `::` (portas 54321, 54322, 54323, 54324 e 54327). | Risco de alcance pela rede local; aceitável somente no ambiente local sintético conforme o aceite anterior, nunca como configuração de compartilhamento/publicação. | T010–T011, T111–T112. |
| Média | Vector reiniciando repetidamente; evidência anterior relatou falha de conectividade ao endpoint Docker IPv6/2375. | Diagnóstico e estabilidade do componente; não bloqueia o fluxo VSM já validado. Docker desprotegido não foi habilitado. | T011 e registro de aceite local em [tasks.md](./specs/001-fundacao-colaborativa/tasks.md). |
| Média | Exibição de credenciais durante inicialização foi registrada como pendência; a inspeção anterior de arquivos não comprovou o que aparece em todo console de startup. O novo script captura a saída de status e não imprime chaves, mas isso não valida o startup completo do Supabase. | Possível exposição no console; confirmar antes de qualquer ambiente compartilhado. Nenhuma credencial deve ser copiada para documentação. | T010, T038, T084, T112. |
| Baixa | Terminal/PowerShell apresentou mojibake em caracteres acentuados. | Diagnóstico e comandos de operação menos claros; a interface do navegador exibiu pt-BR. | T124. |
| Baixa | Supabase CLI instalada 3.5.0; saída anterior indicou 3.6.0 disponível. | Sem bloqueio funcional demonstrado; manter versão até atualização aprovada e planejada. | T011, T118. |
| Baixa | Pytest emite aviso de depreciação Starlette/HTTPX ao usar `TestClient`. | Dívida de compatibilidade futura; testes passaram. Não atualizar dependências nesta atividade. | T110, T124. |
| Baixa | Build Vite passou com bundle principal de cerca de 614,95 kB (CSS 20,66 kB), acima do limite de aviso de 500 kB. | Pode afetar carregamento inicial; não impediu o build. Acompanhar e mitigar com `React.lazy` na Entrega `4.1B` (`T156`). | T110, T118, T156. |
| Média | Histórico base das migrations de identidade/cadastro foi aplicado/registrado manualmente no stack local; `20261211223000_platform_invitations.sql` foi aplicada localmente via CLI sem reset (`8/8` migrations iguais, aguardando replay remoto em `postgres:17` no próximo push autorizado). | Manter disciplina incremental sem reset ou alteração de histórico sem autorização. | T022–T025, T027, T029, T110. |
| Média | RLS está habilitada (inclusive em `client`, `client_consultant`, `journey`, `participation` e `platform_invitation`), mas não usa `FORCE ROW LEVEL SECURITY`; owner/superusuário e service role mantêm capacidade privilegiada. O uso de service role permanece estritamente limitado à RPC de bootstrap (clientes, jornadas e convites de plataforma operam apenas com token do usuário + chave `anon`). | Defesa de banco não substitui controle de acesso privilegiado e gestão de secrets. Rever para a implantação, sem bloquear o fluxo local validado. | T029–T032, T107, T111–T112. |
| Média | Playwright e API usam mocks para Auth/API; os fluxos reais do primeiro recorte e do gerenciamento de clientes foram validados na comunicação local real e formalmente aceitos no navegador em 2026-12-10, mas ainda falta integração automatizada ponta a ponta sem mocks com limpeza controlada (`T126`). | A experiência real possui aceite humano por recorte; não declarar concluída a automação ponta a ponta sem mocks até `T126`. | T039, T047, T050, T059, T061, T108, T110, T126. |

## Riscos aceitos somente no desenvolvimento local

- Dados sintéticos e nenhum usuário real; endpoints e serviços locais não são autorização para exposição à rede.
- Serviço Supabase local e bindings de rede existentes; não usar para validação com usuários reais ou publicação.
- A chave privilegiada e o código de bootstrap ficam fora do Git em runtime local. Não documentar seus valores, e não transferir arquivos `.vsm-runtime` ou `.env.local`.
- Nenhum banco foi resetado e nenhum dado de usuário foi criado pelos testes SQL; fixtures foram revertidas por `ROLLBACK`.

Esses riscos não são aceites para staging compartilhado ou produção.

## Requisitos obrigatórios antes da publicação

Publicação com usuários reais permanece bloqueada até, no mínimo:

1. Binding de rede, TLS, gestão de secrets e logs protegidos e verificados ponta a ponta.
2. Política central de retenção aprovada por categoria/finalidade e procedimentos excepcionais de sucessão/exclusão definidos.
3. Autorização completa, convites, isolamento entre clientes/jornadas/perfis, auditoria e RLS para toda tabela exposta.
4. Testes automatizados e integração para cascata, concorrência, exclusão, sucessão, recuperação, backup/restauração e contas/sessões.
5. Validação de política de dados, LGPD, provedores externos, limites/custos e plano de serviço/backup adequado.
6. Validação real de signup, sessão e logout em ambiente sintético controlado, sem deixar dados de teste residuais.

Referências principais: [decisões e riscos](./specs/001-fundacao-colaborativa/risks-and-decisions.md), [deployment](./specs/001-fundacao-colaborativa/deployment.md), requisitos NFR-017A–F e tarefas T104–T132.

## Dependências e inconsistências do backlog/contratos

### Corrigidas em 2026-12-10 (com autorização)

- [spec.md](./specs/001-fundacao-colaborativa/spec.md): status atualizado de `Draft` para alinhar ao registrado em `plan.md` (aprovada para planejamento técnico, com condições futuras de publicação pendentes), sem alterar requisitos.
- [openapi.yaml](./specs/001-fundacao-colaborativa/contracts/openapi.yaml): documentados os endpoints já implementados no recorte local (`/health`, `/api/consultant/setup-status`, `/api/session` e `/api/consultant/initial`), mantendo os demais claramente diferenciados como planejados.
- [tasks.md](./specs/001-fundacao-colaborativa/tasks.md): `T051` revertida para pendente (`[ ]`) por aguardar o arquivo/execução RED de `T016`; invertidas as dependências test-first (`T059`/`T060` agora precedem `T024`, e `T066` precede `T027`); incluídas dependências ausentes (`T027` em `T057` e `T069`; `T024`/`T030` em `T062`/`T063`); corrigidos os caminhos de CI de `T084` e `T112` para `../.github/workflows/vsm-ci.yml`.

### Pendências estruturais e achados de `/speckit-analyze`

- **F1 (corrigido em 2026-12-10)**: qualificação explícita `(Parcela A)` / `(Parcela B)` aplicada nos campos `Dep:` de `T024`, `T030`, `T061`, `T062`, `T063`, `T065`, `T139` e `T140` em `tasks.md`, validada estruturalmente para garantir execução, teste e aceite do Recorte 2 (Clientes) sem dependência de Jornadas.
- **F4 (parcialmente corrigido para clientes em 2026-12-10 e para jornadas em 2026-12-11; restante em `T106` antes de `T141` `/speckit-converge`)**: reconciliados `FR-015` a `FR-017`, `AC14`, `AC15`, `AC16`, `AC21`, `AC22`, `AC23`, `AC35` a `AC38` e `US4` em `contracts/traceability-matrix.md` e a referência de ACs de `T061` em `tasks.md` para refletir fielmente `spec.md`; o restante do deslocamento legado em ACs de outras histórias permanece para reconciliação integral em `T106`.
- **F6 (encerrado em 2026-12-10)**: confirmada via API do GitHub e visualmente pelo responsável a execução remota **`VSM CI #6`** (run `48632643427`, commit `ff765d1`, branch `main`, 58s) com `conclusion=success` nos jobs `frontend` e `backend`.
- **Achados `A1`–`A7` da análise de consistência (`/speckit-analyze`, 2026-12-12 — 0 CRITICAL, 0 HIGH)**:
  - **`A1` (Média — contratado em `OpenAPI 0.2.6` e encaminhado à Entrega `4.1B` / `T155` e `T168`)**: assegurar que `page` e `page_size` nos endpoints de listagem (`/api/clients`, `/api/journeys`, `/api/invitations/platform`, `/api/consultants`) permaneçam opcionais com resposta retrocompatível (`items`).
  - **`A2` (Média — encaminhado às Entregas `4.2A` / `T055`, `4.2C` / `T163` e `T106`)**: manter rastreabilidade granular de `FR-036-RD01`–`RD14` e eliminar qualquer leitura de autorização em `inclusion_permission` legada ao consolidar `permission_grant` como SSOT.
  - **`A3` (Média — contratado em `OpenAPI 0.2.6` e encaminhado às Entregas `4.1C`, `4.2A` e `4.2C`)**: manter paridade exata dos códigos de erro `409` (`invitation_already_accepted`, `invitation_already_revoked`, `invitation_expired`, `already_active_consultant`, `deactivated_consultant_requires_reactivation`, `pending_invitation_by_another_issuer`, `deactivation_impact_changed`) entre `openapi.yaml`, backend e frontend em cada entrega.
  - **`A4` (Média — encaminhado à `US10` / `T100` e `SUC-02`)**: detalhar a atomicidade do convite excepcional de sucessão com a saída do último titular (`FR-036D`) somente na deliberação/implementação da `US10`.
  - **`A5` (Baixa — contratado em `OpenAPI 0.2.6` e encaminhado à Entrega `4.1C` / `T158`)**: confirmar que `GET /api/invitations/platform/{invitation_id}`, `regenerate-link` e `reissue` preservem `expires_at` original em `regenerate-link` e omitam qualquer material de token nos eventos.
  - **`A6` (Baixa — resolvido em 2026-12-12)**: sincronizadas as referências residuais de contagem em `plan.md`, `tasks.md`, `contracts/traceability-matrix.md`, `HANDOFF.md`, `TEST-STATUS.md` e `TECHNICAL-DEBT.md` (agora atualizadas para Constituição `1.4.0`: `124 FR`, `41 NFR`, `120 AC`, `27 SC`, `21` Princípios e `46/168` tarefas).
  - **`A7` (Baixa — consolidado em `F4` / `T106`, sem duplicação)**: deslocamento legado de numeração de ACs fora do Recorte 4 permanece coberto por `F4` para reconciliação integral em `T106` antes de `/speckit-converge` (`T141`).
- **Achados `B1`–`B6` da análise de consistência Constituição `1.4.0` (`/speckit-analyze`, 2026-12-12 — `0 CRITICAL`, `0 HIGH`)**:
  - **`B1` (Média — resolvido em 2026-12-12 na atualização de `4.1A`)**: sincronizadas `F04`, `F05` e `F06` em `spec.md`, `plan.md`, `contracts/test-strategy.md`, `risks-and-decisions.md` (`R14`) e `checklists/requirements.md`.
  - **`B4` (Baixa — resolvido em 2026-12-12 na atualização de `4.1A`)**: atualizadas em `plan.md` as referências residuais à branch (`feat/vsm-inclusao-consultores`), `AMB-01`–`AMB-10` e revisão arquitetural de 9 passos da Constituição `1.4.0`.
  - **`B2` (Média — encaminhado à Entrega `4.1B` / `T168`)**: explicitar no contrato `openapi.yaml` de `GET /api/consultants/{entryKey}` a resolução estável para qualquer `invitation_id` autorizado do mesmo destinatário (ou `identity_id` após aceite) retornando `summary.entry_key` canônico atualizado.
  - **`B3` (Média — encaminhado às Entregas `4.1B` / `T168` e `4.1C` / `T158`)**: garantir compatibilidade de `ConsultantDirectoryDetailResponse.invitation_history` em `4.1B` (defaults compatíveis ou campos opcionais até a introdução de `link_generation`/`last_link_generated_at`/`events` em `4.1C`).
  - **`B5` (Baixa — encaminhado a `US1` restante, `US5` e `US9`)**: padronizar o prefixo `/api/` nos 11 endpoints legados de fases futuras em `openapi.yaml`.
  - **`B6` (Baixa — consolidado em `F4`/`A7` em `T106` e em `US5`/`US7`)**: reconciliar ACs legados fora do Recorte 4 em `T106` e detalhar citações de campos restritos de `journey_invitation`, `invitation_request` e `audit_event` ao planejar/implementar `US5` e `US7`.
- **Riscos da emenda `1.4.0` incorporados ao planejamento e tarefas (`risks-and-decisions.md` `R18`–`R20`)**:
  - **`R18` (`T154`, `T168`, `T156`, `T166`)**: prevenir vazamento indireto em contadores (`status_counts`), filtros, resumos e paginação da tela unificada **Consultores** executando a autorização nas camadas de Dados e Negócio (`AMB-07`, `AMB-09`);
  - **`R19` (`T157`, `T158`, `T159`, `T166`)**: prevenir revogação indevida de convite pendente anterior em falha de **Convidar novamente** e vazamento de metadados de outro emissor em `409` via transação única serializada sob `pg_advisory_xact_lock` com rollback integral (`AMB-10`);
  - **`R20` (`T154`, `T168`, `T156`, `T166`)**: impedir acoplamento da consolidação visual à estrutura de armazenamento (zero novas tabelas/colunas para apresentação) e exigir revisão arquitetural orientada à camada responsável (`INC-004`, Princípios XX e XXI).
- A matriz de autorização geral `T030–T032` concluiu as **Parcelas A (Clientes) e B (Jornadas)** e avançou parcialmente na **Parcela C (convites individuais de plataforma na Entrega 4.1)** em `backend/app/security/authorization.py`; permanecem pendentes concessão/revogação da permissão adicional (Entrega 4.2) e perfis Governança/Operacional (Fases 8–9). Não generalizar o recorte atual como autorização integral.
- Algumas tarefas de fases diferentes em `tasks.md` apontam para o mesmo arquivo-alvo (ex.: `T018`/`T075`, `T019`/`T105`/`T128`, `T035`/`T104`, `T036`/`T089`, `T037`/`T096`); observar essa sobreposição ao planejar cada recorte futuro para evitar retrabalho.

## Identidade visual — Recorte 1 encerrado e formalmente aceito (`T133–T138`)

O **Princípio XVIII (Identidade Visual e Coerência Semântica)** foi aplicado às interfaces existentes no Recorte 1 (`T133–T138`), **formalmente aprovado em 2026-12-10** após os cinco testes manuais no navegador:

- **Fonte única centralizada**: `frontend/src/styles/tokens.css` (paleta institucional `#3997F0`, `#FACC15`, `#808080`, `#FFFFFF`, `#F97316`, variantes acessíveis WCAG 2.2 AA e 5 estados funcionais independentes) com paridade verificada automaticamente contra `frontend/src/styles/tokens.ts`.
- **Componentes reutilizáveis mínimos**: `Button`, `FormField`, `Card`, `StatusBanner` e `Badge` em `frontend/src/components/ui/` + `frontend/src/lib/utils.ts`.
- **Valores `teal` legados removidos** de `frontend/src/styles.css` e `frontend/src/App.tsx`.
- **Limites preservados**: o aceite visual do Recorte 1 **não declara conformidade integral com WCAG 2.2 AA** (novas telas dos Recortes 2/3 e revisão integral `T121` permanecem pendentes) nem conclusão integral do incremento.
