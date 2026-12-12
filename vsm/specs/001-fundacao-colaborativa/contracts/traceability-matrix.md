# Matriz central de rastreabilidade

Status significa planejamento ou cobertura prevista, não teste executado.

## Requisitos funcionais — 88 identificadores

| ID | Tarefas | Evidência esperada |
|---|---|---|
| FR-001 | T031-T032, T039-T041 | Auth unit/e2e |
| FR-002 | T039, T042 | OAuth integration/e2e |
| FR-003 | T040, T043 | Reset test/e2e |
| FR-004 | T039, T041 | Session test |
| FR-005 | T039, T044, T046 | Perfil próprio test |
| FR-006 | T022, T031, T039 | Persistência identity |
| FR-007 | T015, T047-T050 | Setup inicial test |
| FR-007-01 | T047-T049 | Origem inicial test |
| FR-007-02 | T051-T052 | Não concessão automática test |
| FR-007-03 | T054-T055 | Concessão delegável test |
| FR-007-04 | T054-T055 | Delegação pelo recebente test |
| FR-007-05 | T051-T052 | Bloqueio consultor sem permissão |
| FR-007-06 | T025, T047-T048 | Origem sem concedente ativo |
| FR-008 | T047-T049 | Bloqueio espontâneo test |
| FR-009 | T051-T053, T057 | Convite individual test |
| FR-010 | T023, T025 | Distinção cadastro/permissão test |
| FR-011 | T025, T051-T055 | Histórico concessões test |
| FR-011-01 | T016, T051, T054 | Concedente único test |
| FR-011-02 | T051, T054 | Histórico anterior test |
| FR-011-03 | T016, T051, T054 | Ciclo bloqueado test |
| FR-011-04 | T051, T054 | Hierarquia exclusiva test |
| FR-011A | T052, T055-T056 | Revogação pelo concedente test |
| FR-011B | T052, T055-T056 | Histórico revogação test |
| FR-011C | T049, T051, T056 | Último titular test |
| FR-012 | T051-T058 | Convite consultor/jornada test |
| FR-013 | T024 (Parcela A), T030 (Parcela A), T059, T061 (Parcela A), T062, T065 (Parcela A), T139 | Cadastro cliente test |
| FR-014 | T024 (Parcela A), T030 (Parcela A), T059, T061 (Parcela A), T062, T065 (Parcela A), T139 | Consulta e atualização de clientes autorizados |
| FR-015 | T024 (Parcela B), T060, T061 (Parcela B), T063, T065 (Parcela B), T140 | Múltiplas jornadas por cliente (Recorte 3 aceito) |
| FR-016 | T024 (Parcela B), T030 (Parcela B), T060, T061 (Parcela B), T063, T065 (Parcela B), T140 | Jornada vinculada a cliente autorizado (Recorte 3 aceito) |
| FR-016A | T024 (Parcela B), T030 (Parcela B), T060, T063, T140 | Criação exclusiva por consultor responsável (Recorte 3 aceito) |
| FR-016B | T024 (Parcela B), T060, T061 (Parcela B), T063, T065 (Parcela B), T140 | Governança/Operacional não obrigatórios na criação (Recorte 3 aceito) |
| FR-016C | T024 (Parcela B), T030 (Parcela B), T060, T063, T064, T140 | Administração igualitária sem privilégio de criador (Recorte 3 aceito) |
| FR-016D | T024 (Parcela B), T030 (Parcela B), T060, T063, T064, T140 | Sem acesso lateral a jornadas/clientes/permissão adicional (Recorte 3 aceito) |
| FR-017 | T024 (Parcela B), T060, T061 (Parcela B), T063, T065 (Parcela B), T140 | Identificação, nome, descrição e situação da jornada (Recorte 3 aceito) |
| FR-018 | T058, T066-T073 | Inclusão consultor journey |
| FR-019 | T066-T073 | Inclusão Governança/Operacional |
| FR-020 | T074-T076 | Perfis em jornadas diferentes |
| FR-021 | T027, T066-T069 | Convite individual |
| FR-022 | T027, T066-T073 | Convite compartilhável |
| FR-023 | T066-T070 | Autenticação individual |
| FR-024 | T066-T072 | Bloqueio contexto/perfil |
| FR-024A | T066, T069 | Validade configurável |
| FR-024B | T066, T069, T072 | Expirado/revogado bloqueado |
| FR-024C | T066-T070 | Link reutilizável sem duplicação |
| FR-024D | T067, T071 | Modo automático/aprovado |
| FR-024E | T067, T071 | Pendente sem dados |
| FR-024F | T067, T071 | Administração solicitações |
| FR-024G | T066, T072 | Revogação por administrador |
| FR-024H | T066, T072 | Participação não removida |
| FR-025 | T030, T074-T076 | Área autenticada por contexto |
| FR-026 | T074-T076 | Área Governança/Operacional |
| FR-027 | T022-T030, T126 | Persistência entre sessões |
| FR-028 | T029-T033, T107 | Rejeição direta por autorização |
| FR-029 | T092-T097 | Solicitação exclusão |
| FR-029A | T092-T099 | Preservação legítima |
| FR-029B | T100-T101 | Direito não impedido |
| FR-029C | T114, T116 | Procedimento excepcional |
| FR-029D | T114, T119-T131 | Exceções retenção/exclusão |
| FR-030 | T020, T036, T088-T091 | Revogação cascata |
| FR-030-01 | T085, T088 | Eventos definitivos |
| FR-030-02 | T085, T088 | Ausência não definitiva |
| FR-030-03 | T086, T089 | Cascata dependente |
| FR-030A | T089, T091 | Cadastro/jornadas preservados |
| FR-030B | T086, T091 | Auditoria cascata |
| FR-030C | T017, T033, T090 | Sessão ativa |
| FR-030D | T085, T088 | Inatividade não revoga |
| FR-030E | T086, T089 | Concorrência/falha |
| FR-031 | T051-T057 | Emissor revoga convite plataforma |
| FR-031A | T051-T057 | Emissor sem autorização |
| FR-031B | T051-T057 | Convite expirado/revogado |
| FR-032 | T092-T103 | Exclusão automatizada |
| FR-032-01 | T021, T092, T096 | Estados |
| FR-032-02 | T092, T096 | Transições protegidas |
| FR-032A | T093, T097 | Identidade/confirmação/fraude |
| FR-032B | T094, T098, T129-T131 | Dados externos/backups |
| FR-032C | T097, T102 | Comunicação titular |
| FR-032D | T094, T099 | Recuperação falha |
| FR-033 | T104-T105, T128-T131 | Retenção somente necessária |
| FR-033A | T092-T103 | Fluxo sem intervenção regular |
| FR-034 | T100-T103, T116 | Sucessão |
| FR-034-01 | T100 | Autoridade independente |
| FR-034-02 | T100 | Sucessor não revogado |
| FR-034-03 | T101 | Convite novo consultor |
| FR-034-04 | T101 | Aceite antes da exclusão |
| FR-034-05 | T100-T101 | Nunca zero titulares |
| FR-034-06 | T100-T101 | Direito não impedido |
| FR-034A | T100-T101 | Sucessão legítima |
| FR-034B | T100-T103 | Direito à exclusão |

## Requisitos não funcionais — 36 identificadores

| ID | Tarefas | Evidência esperada |
|---|---|---|
| NFR-001 | T008, T034, T077 | Catálogo pt-BR/preferência |
| NFR-002 | T008, T034 | Separação textos/código |
| NFR-003 | T008, T034 | Adição futura sem reimplementação |
| NFR-004 | T078 | Mensagens/notificações/convites i18n |
| NFR-005 | T009, T034, T077 | Regiões, timezone, formatos |
| NFR-006 | T034, T078 | Fallback |
| NFR-007 | T079, T081 | Minimização |
| NFR-008 | T111, T145, T146, T148 | TLS/HTTPS, CORS restritivo e armazenamento seguro |
| NFR-009 | T010, T084, T112, T142, T145, T146 | Secrets protegidos |
| NFR-010 | T010 | Sem senha em texto puro |
| NFR-011 | T014, T029-T030 | Menor privilégio |
| NFR-012 | T014, T029, T107 | Isolamento |
| NFR-013 | T038, T079, T084, T144, T149 | Logs seguros |
| NFR-014 | T079, T081 | Autoria/anonimização contextual |
| NFR-015 | T012, T123 | Dados sintéticos |
| NFR-016 | T038, T080, T083 | Auditoria sem PII |
| NFR-017 | T114, T119-T131 | LGPD/retention |
| NFR-017A | T019, T104-T105 | Política central |
| NFR-017B | T104-T105 | Sem retenção por cliente |
| NFR-017C | T104-T105 | Sem prazos inventados |
| NFR-017D | T104-T105 | Categorias completas |
| NFR-017E | T104-T105 | Campos da política |
| NFR-017F | T115, T149, T150 | Gate definitivo pré-comercial (`T115`) + controles obrigatórios da Experimentação Online Restrita com política provisória de retenção aprovada e exclusão auditável (`T149`, `T150`) |
| NFR-018 | T013, T109-T110, T143, T147 | CI automatizado e publicação controlada |
| NFR-019 | T117-T118, T142-T148, T150 | Publicação ambiente online (Northflank + Cloudflare Pages + Supabase) |
| NFR-020 | T117, T146, T147, T150 | Nenhum serviço pago automático |
| NFR-021 | T117, T145, T146, T150 | Limitações documentadas |
| NFR-022 | T003, T065, T133, T135, T137 | Paleta institucional aplicada na UI existente e em Clientes/Jornadas |
| NFR-023 | T003, T133, T135, T137 | Tokens centralizados (`tokens.css` fonte única + paridade `tokens.ts`) e ausência de cores legadas dispersas |
| NFR-024 | T003, T065, T134, T136, T137 | Reutilização de primitivos sob demanda sem componentes antecipados |
| NFR-025 | T121, T133, T134, T135, T136, T137, T138, T139, T140 | Contraste WCAG 2.2 AA, teclado, foco visível, responsividade e revisão manual |
| NFR-026 | T121, T133, T134, T135, T136, T137 | Estados funcionais independentes da paleta institucional e comunicação não dependente só de cor |
| NFR-027 | T039-T050, T059-T065, T138, T139, T140, T150, T151 | Recortes verticais com evidências proporcionais e aceite humano explícito |
| NFR-028 | T106, T110, T138, T139, T140, T150, T151 | Classificação proporcional em 3 níveis e regressão seletiva |
| NFR-029 | T124, T138, T139, T140, T141, T150, T151 | Continuidade independente do agente e uso prioritário das 9 skills oficiais |
| NFR-030 | T125, T141, T147, T150 | Convergência integral (`/speckit-converge`) distinta de aceite, versionamento, CI e publicação |

## Critérios de aceitação — 85 identificadores

Cada AC abaixo possui pelo menos uma tarefa ou procedimento específico.

| AC | Tarefas/evidência |
|---|---|
| AC1 | T039-T041 |
| AC2 | T039, T042 |
| AC3 | T040, T043 |
| AC4 | T047-T050 |
| AC5 | T051-T053, T057 |
| AC6 | T051-T053, T057 |
| AC7 | T051-T055 |
| AC8 | T051-T055 |
| AC9 | T051-T056 |
| AC10 | T051, T057 |
| AC11 | T059, T062 |
| AC12 | T060, T063 |
| AC13 | T060, T063 |
| AC14 | T024 (Parcela A), T030 (Parcela A), T059, T061 (Parcela A), T062, T065 (Parcela A), T139 |
| AC15 | T024 (Parcela B), T030 (Parcela B), T060, T061 (Parcela B), T063, T065 (Parcela B), T140 |
| AC16 | T024 (Parcela B), T060, T064 (parcial: banco/API/RLS), T066-T073 (inclusão por convite pendente) |
| AC17 | T074-T076 |
| AC18 | T074-T076 |
| AC19 | T107 |
| AC20 | T107 |
| AC21 | T024 (Parcelas A e B), T030 (Parcelas A e B), T059, T060, T061, T062, T063, T065, T139, T140 (Consultoria aceita), T107 (demais perfis pendentes) |
| AC22 | T024 (Parcela A), T030 (Parcela A), T059, T062, T139, T126 |
| AC23 | T024 (Parcela B), T030 (Parcela B), T060, T063, T064, T140, T107 |
| AC24 | T075-T078 |
| AC25 | T046, T075-T077 |
| AC26 | T079-T084 |
| AC27 | T079-T084 |
| AC28 | T127 |
| AC29 | T052, T055-T056 |
| AC30 | T052, T056 |
| AC31 | T049, T055-T056 |
| AC32 | T058, T064 |
| AC33 | T058, T064 |
| AC34 | T064 |
| AC35 | T024 (Parcela B), T030 (Parcela B), T060, T063, T064, T140 |
| AC36 | T024 (Parcela B), T030 (Parcela B), T060, T063, T064, T140 |
| AC37 | T024 (Parcela B), T030 (Parcela B), T060, T063, T064, T140 |
| AC38 | T024 (Parcela B), T060, T061 (Parcela B), T063, T065 (Parcela B), T140 |
| AC39 | T071 |
| AC40 | T072 |
| AC41 | T072 |
| AC42 | T092-T097 |
| AC43 | T100-T103 |
| AC44 | T104-T105 |
| AC45 | T085-T090 |
| AC46 | T085-T089 |
| AC47 | T089, T091 |
| AC48 | T088, T090 |
| AC49 | T086, T089 |
| AC50 | T089 |
| AC51 | T088 |
| AC52 | T086, T089 |
| AC53 | T092-T097 |
| AC54 | T093, T097 |
| AC55 | T098 |
| AC56 | T098 |
| AC57 | T099 |
| AC58 | T051-T057 |
| AC59 | T051-T057 |
| AC60 | T100 |
| AC61 | T100 |
| AC62 | T100 |
| AC63 | T104-T105 |
| AC64 | T094, T129-T131 |
| AC65 | T094, T099 |
| AC66 | T093 |
| AC67 | T104, T128 |
| AC68 | T100-T103 |
| AC69 | T100 |
| AC70 | T100 |
| AC71 | T101 |
| AC72 | T101 |
| AC73 | T100-T101 |
| AC74 | T100-T103 |
| AC75 | T087, T092, T096 |
| AC76 | T092, T096 |
| AC77 | T003, T061, T065, T133, T135, T137 |
| AC78 | T003, T133, T135, T137 |
| AC79 | T003, T061, T065, T134, T136, T137, T139, T140 |
| AC80 | T061, T065, T121, T133, T134, T137, T138, T139, T140 |
| AC81 | T061, T065, T121, T134, T136, T137 |
| AC82 | T003, T133, T135, T136, T137 |
| AC83 | T039-T050, T059-T065, T138, T139, T140, T150, T151 |
| AC84 | T106, T138, T139, T140, T150, T151 |
| AC85 | T125, T141 |

## Critérios de sucesso — 20 identificadores

| SC | Medição | Evidência | Tarefas |
|---|---|---|---|
| SC-001 | Percentual de cenários com evidência | Relatório AC | T108 |
| SC-002 | 100% das negativas bloqueadas | Pytest/RLS/Playwright | T107-T108 |
| SC-003 | 100% das sessões preservam contexto | Integração sessão | T126 |
| SC-004 | Nenhuma fixture real | Scan de fixtures | T123 |
| SC-005 | Primeiro acesso concluído por participantes elegíveis | Métrica Playwright | T127 |
| SC-006 | Toda interface internacionalizável coberta | i18n report | T113 |
| SC-007 | Cascatas preservam cadastro/jornadas/histórico | Integration report | T085-T091 |
| SC-008 | Operações simultâneas retornam estado íntegro | Concurrency report | T086, T089 |
| SC-009 | Exclusão completa ou retomada sem intervenção regular | Integration report | T092-T103 |
| SC-010 | Solicitações fraudulentas bloqueadas | Security test | T093 |
| SC-011 | Dados preservados com categoria/finalidade/fundamento | Retention report | T128 |
| SC-012 | Último titular preservado antes da exclusão | Succession integration | T100-T103 |
| SC-013 | Máximo um concedente ativo | Permission test | T051, T054 |
| SC-014 | 100% dos ciclos bloqueados | Unit test | T051, T054 |
| SC-015 | Eventos definitivos disparam cascata | Cascade test | T085-T089 |
| SC-016 | Cascata preserva cadastro/participações/histórico | Cascade/audit test | T089, T091 |
| SC-017 | 100% das telas entregues/adequadas consomem Design Tokens sem cores legadas dispersas | Teste de tokens/paridade + revisão | T003, T065, T133, T135, T137, T139, T140 |
| SC-018 | 100% das telas avaliadas cumprem critérios aplicáveis WCAG 2.2 AA sem violações críticas/sérias | Vitest contraste + Playwright a11y + revisão manual | T121, T133, T134, T137, T138, T139, T140 |
| SC-019 | 100% dos recortes aceitos têm evidências rastreáveis e aprovação humana delimitada | Registros em `tasks.md`/`HANDOFF.md`/`TEST-STATUS.md` | T039-T050, T059-T065, T138, T139, T140 |
| SC-020 | 100% dos encerramentos de incremento precedidos de convergência integral | Relatório `/speckit-converge` | T125, T141 |

## Histórias de usuário — 10

| US | Tarefas | Evidência |
|---|---|---|
| US1 | T039-T046 | Login, OAuth, reset, dados próprios, preferência |
| US2 | T047-T050 | Setup protegido primeiro consultor |
| US3 | T051-T058, T151 | Permissões, hierarquia, convites plataforma e aceite do Recorte 4 |
| US4 | T059-T065, T139, T140 | Clientes e jornadas (Recortes 2 e 3 aceitos; não encerra convites de US5, áreas de US6, T030 Parcela C, T121 ou T126) |
| US5 | T066-T073 | Convites jornada e solicitações |
| US6 | T074-T078 | Perfis e i18n |
| US7 | T079-T084 | Privacidade e auditoria |
| US8 | T085-T091 | Cascata |
| US9 | T092-T105 | Exclusão, retenção e sucessão |
| US10 | T106-T132, T141-T150 | Integração, publicação online restrita (Northflank) e convergência |

## Princípios constitucionais — 19

| Princípio | Tarefas de conformidade |
|---|---|
| I | T001-T125 |
| II | T005-T007, T014-T125, T133-T151 (test-first + regressão de falha original e cenários relacionados; aprovação isolada de testes não comprova consistência arquitetural — Constituição 1.3.0) |
| III | T001-T125 |
| IV | T038, T083, T122 |
| V | T011, T029-T033, T107 |
| VI | T022-T030, T106-T107 |
| VII | Fora do incremento; escopo preservado |
| VIII | Fora do incremento; escopo preservado |
| IX | Fora do incremento; escopo preservado |
| X | Fora do incremento; escopo preservado |
| XI | Fora do incremento; escopo preservado |
| XII | T059-T103 |
| XIII | T003, T074-T078, T121 |
| XIV | T117, T142, T145-T147, T150 |
| XV | T106, T125 |
| XVI | T008-T009, T034, T113 |
| XVII | T010, T079-T084, T114-T131, T149 |
| XVIII | T003, T061, T065, T121, T133-T140 |
| XIX | T039-T050, T059-T065, T106, T124-T125, T138-T141, T150-T151 (inclui revisão arquitetural obrigatória e proporcional diante de falhas em qualquer componente — Constituição 1.3.0) |

## Requisitos transversais das emendas 1.2.0 e 1.3.0 — VIS-001 a VIS-004 e INC-001 a INC-004

| ID | Requisitos relacionados | Tarefas efetivas | Evidência esperada |
|---|---|---|---|
| VIS-001 | NFR-022, AC77, SC-017 | T003, T061, T065, T133, T135, T137 | Paleta institucional aplicada na UI existente e em Clientes/Jornadas (Alpha proMpto fora de escopo sem bloqueio estrutural) |
| VIS-002 | NFR-023, NFR-024, AC78, AC79, SC-017 | T003, T065, T133, T134, T135, T136, T137 | Fonte única `tokens.css` + paridade `tokens.ts` e reuso incremental do Design System sem antecipação |
| VIS-003 | NFR-025, AC80, SC-018 | T061, T065, T121, T133, T134, T137, T138, T139, T140 | Contraste WCAG 2.2 AA, teclado, foco visível, responsividade e verificação manual |
| VIS-004 | NFR-026, AC81, AC82, SC-017, SC-018 | T121, T133, T134, T135, T136, T137 | Separação cores institucionais vs estados funcionais e comunicação independente de cor |
| INC-001 | NFR-027, AC83, SC-019 | T039-T050, T059-T065, T138, T139, T140 | Recortes verticais pequenos com evidências proporcionais e aceite humano independente |
| INC-002 | NFR-028, AC84 | T106, T110, T138, T139, T140 | Classificação proporcional em 3 níveis (preservando `VSM CI` como dívida local) e regressão seletiva |
| INC-003 | NFR-029, NFR-030, AC85, SC-020 | T124, T125, T138, T139, T140, T141 | Continuidade independente do agente, 9 skills oficiais preservadas e convergência integral (`/speckit-converge`) |
| INC-004 | Princípios II e XIX (Constituição 1.3.0) | T039-T151 (transversal a toda correção de falha) | Revisão arquitetural proporcional registrada (8 passos, sem exigir refatoração injustificada), vedação ao acúmulo de correções pontuais e testes de regressão da falha original e cenários relacionados |
