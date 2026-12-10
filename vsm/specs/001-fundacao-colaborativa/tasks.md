# Tasks: Fundação Colaborativa da Plataforma VSM

**Entrada**: spec.md, plan.md, data-model.md, research.md, deployment.md e contracts/

**Constituição**: Constituição 1.1.0. Princípios I-XVII são gates.

**Ciclo obrigatório**:

1. RED: criar teste aplicável e confirmar falha por ausência da implementação.
2. GREEN: implementar o mínimo necessário e confirmar aprovação do teste.
3. REFACTOR: simplificar preservando a evidência verde.

Nenhuma implementação comportamental pode preceder seu teste correspondente.
Configuração de ferramentas e infraestrutura não representa implementação comportamental.

## Fase 1: Infraestrutura executável

- [x] T001 Criar workspaces frontend/backend/supabase em frontend/, backend/ e supabase/ | Princípios I, III | Dep: nenhuma | Arquivos: package.json, pyproject.toml, supabase/config.toml | Conclusão: estrutura reconhecida sem funcionalidade | Evidência: estrutura e builds-base | Testes: scaffold
- [x] T002 [P] Configurar React, TypeScript e Vite em frontend/ | Princípio XVI | Dep: T001 | Arquivos: frontend/package.json, frontend/vite.config.ts, frontend/tsconfig.json | Conclusão: build frontend-base passa | Evidência: npm run build passou | Testes: smoke Vitest
- [x] T003 [P] Configurar Tailwind e shadcn/ui em frontend/ | Princípio XIII | Dep: T001 | Arquivos: frontend/src/styles/, frontend/components.json | Conclusão: componentes-base compilam | Evidência: npm run build passou | Testes: render smoke
- [x] T004 [P] Configurar FastAPI em backend/ | Princípios I, V | Dep: T001 | Arquivos: backend/app/main.py, backend/app/core/config.py | Conclusão: health check local responde | Evidência: GET /health retornou {"status":"ok"} | Testes: Pytest health
- [x] T005 [P] Configurar Vitest em frontend/tests/unit/ | Princípio II | Dep: T002 | Arquivos: frontend/vitest.config.ts | Conclusão: runner executa baseline vazio | Evidência: 1 teste Vitest passou | Testes: framework
- [x] T006 [P] Configurar Playwright em frontend/tests/e2e/ | Princípio II, AC1-76 | Dep: T002 | Arquivos: frontend/playwright.config.ts | Conclusão: runner inicia ambiente sintético | Evidência: 1 teste Playwright passou | Testes: framework
- [x] T007 [P] Configurar Pytest em backend/tests/ | Princípio II | Dep: T004 | Arquivos: backend/pytest.ini, backend/tests/conftest.py | Conclusão: runner executa baseline | Evidência: 2 testes Pytest passaram | Testes: framework
- [x] T008 [P] Configurar i18n de infraestrutura em frontend/src/i18n/ | Princípio XVI, NFR-001 a NFR-006 | Dep: T002, T005 | Arquivos: frontend/src/i18n/, frontend/src/i18n/pt-BR.json | Conclusão: catálogo e fallback são executáveis sem regra de produto | Evidência: Vitest renderizou pt-BR | Testes: Vitest i18n
- [x] T009 [P] Configurar formatos/tempo backend em backend/app/i18n/ | Princípio XVI, NFR-005 | Dep: T004, T007 | Arquivos: backend/app/i18n/ | Conclusão: utilitários regionais executam em UTF-8 | Evidência: 2 testes Pytest passaram | Testes: locale
- [x] T010 [P] Configurar secrets, .gitignore e ambiente em backend/app/core/ | Princípio XVII, NFR-009 a NFR-010 | Dep: T004 | Arquivos: .gitignore, backend/.env.example | Conclusão: secrets reais não são versionados | Evidência: .gitignore e exemplos sem credenciais | Testes: configuração
- [x] T011 [P] Configurar Supabase local e migrations em supabase/ | FR-027, Princípio V | Dep: T001, T007 | Arquivos: supabase/config.toml, supabase/migrations/ | Conclusão: banco temporário e migrations são reproduzíveis | Evidência: migration dry-run sem migrations de negócio | Testes: migration
- [x] T012 [P] Configurar fixtures sintéticas em backend/tests/fixtures/ e frontend/tests/fixtures/ | NFR-015 | Dep: T005, T007 | Arquivos: backend/tests/fixtures/, frontend/tests/fixtures/ | Conclusão: somente dados sintéticos são usados | Evidência: fixtures sintéticas verificadas | Testes: fixtures
- [x] T013 Configurar GitHub Actions em ../.github/workflows/vsm-ci.yml | NFR-018 | Dep: T005, T006, T007, T010 | Arquivos: ../.github/workflows/vsm-ci.yml | Conclusão: pipeline executa unitários, build, backend e E2E | Evidência: configuração validada localmente; [VSM CI, execução #1](https://github.com/davifma/aiconsult/actions/runs/48413041403) no push de main do commit 0e872d8418a1d26310e8093ba4389b78663c6673 concluída com sucesso em 1m07s; jobs frontend e backend aprovados | Testes: CI smoke

**Ponto de verificação 1**: T001-T013 concluídas; ferramentas, banco temporário, i18n-base e secret handling estão operacionais; nenhum serviço externo foi configurado. A validação remota da T013 está registrada acima.

## Fase 2: RED dos fundamentos

- [x] T014 [P] Escrever RED RLS para identidade, perfil e isolamento em supabase/tests/authorization.sql | FR-025 a FR-028, NFR-011 a NFR-012 | Dep: T011, T012 | Arquivos: supabase/tests/authorization.sql | Conclusão: testes negativos falham antes das políticas | Evidência: RED pré-policies (psql exit 3: identidade própria não visível); GREEN pós-migrations (anon sem leitura, identidade própria permitida, demais identidades negadas; fixtures e grants revertidos); revalidação 2026-12-10 confirmou zero linhas de teste após ROLLBACK | Risco residual: RLS não usa FORCE; owner do banco e service_role continuam privilegiados, e cada estrutura futura precisa de sua própria policy antes de ser exposta | Testes: RLS
- [x] T015 [P] Escrever RED de migrations identity/consultor em backend/tests/unit/data/test_identity_consultant.py | FR-006 a FR-010 | Dep: T007, T011 | Arquivos: backend/tests/unit/data/test_identity_consultant.py | Conclusão: entidades e distinções falham antes da migration | Evidência: RED pré-migration (3 falhas por schema ausente); GREEN pós-migrations (3 testes passaram; suite backend 5/5); revalidação 2026-12-10: Pytest 5/5 | Risco residual: Pytest emite aviso de depreciação Starlette/HTTPX; uv pip check também detecta METADATA inválido do pacote local vsm-backend no ambiente virtual, sem impedir a suíte | Testes: Pytest
- [ ] T016 [P] Escrever RED único da hierarquia de concessões em backend/tests/unit/permissions/test_permission_hierarchy.py | FR-007-01, FR-007-06, FR-011-01 a FR-011-04 | Dep: T007 | Arquivos: backend/tests/unit/permissions/test_permission_hierarchy.py | Conclusão: origem sem concedente, concedente único e aciclicidade têm cobertura rastreável | Evidência: relatório RED | Testes: unit; reutilizado por T025/T052/T054
- [ ] T017 [P] Escrever RED de autorização em sessão ativa em backend/tests/unit/security/test_current_authorization.py | FR-030C | Dep: T007 | Arquivos: backend/tests/unit/security/test_current_authorization.py | Conclusão: mudança vigente não é reconhecida antes da implementação | Evidência: relatório RED | Testes: unit
- [ ] T018 [P] Escrever RED i18n em frontend/tests/unit/i18n/test_locale.ts | NFR-001 a NFR-006 | Dep: T005, T008 | Arquivos: frontend/tests/unit/i18n/test_locale.ts | Conclusão: catálogo, fallback e região falham antes da implementação | Evidência: relatório RED | Testes: Vitest
- [ ] T019 [P] Escrever RED de retenção em backend/tests/integration/privacy/test_retention.py | NFR-017A a NFR-017F | Dep: T007, T012 | Arquivos: backend/tests/integration/privacy/test_retention.py | Conclusão: política central e estados de dados falham antes da implementação | Evidência: relatório RED | Testes: Pytest
- [ ] T020 [P] Escrever RED de cascata em backend/tests/unit/cascade/test_cascade.py | FR-030 a FR-030E | Dep: T007 | Arquivos: backend/tests/unit/cascade/test_cascade.py | Conclusão: eventos definitivos e cascata falham antes da implementação | Evidência: relatório RED | Testes: unit
- [ ] T021 [P] Escrever RED de estados da exclusão em backend/tests/unit/deletion/test_deletion_states.py | FR-032-01, FR-032-02 | Dep: T007 | Arquivos: backend/tests/unit/deletion/test_deletion_states.py | Conclusão: cinco estados e transições falham antes da implementação | Evidência: relatório RED | Testes: unit

**Ponto de verificação 2**: T014 e T015 têm RED/GREEN registrados antes e depois das migrations. T016-T021 continuam pendentes; este checkpoint não declara esses testes concluídos.

## Fase 3: GREEN das fundações

- [x] T022 Criar migration identity/user_locale_preference em supabase/migrations/ | FR-006, NFR-001, NFR-005 | Dep: T014, T015 | Arquivos: supabase/migrations/*_identity.sql | Conclusão: data-model.md identity.status, identity.auth_subject e user_locale_preference.identity_id passam o RED correspondente | Evidência: migration 20261209223500 aplicada em transação local; versão registrada em supabase_migrations.schema_migrations; catálogo verificado; T015 GREEN; CLI Supabase 3.5.0 listou versão local e registrada iguais em 2026-12-10 | Risco residual: aplicação e registro foram manuais; listagem oficial confirmou compatibilidade do histórico, mas replay em banco limpo não foi executado | Testes: T015, migration list
- [x] T023 [P] Criar migration consultant_registration em supabase/migrations/ | FR-007, FR-010 | Dep: T022 | Arquivos: supabase/migrations/*_consultant_registration.sql | Conclusão: cadastro consultor independente é persistido | Evidência: migration 20261209223600 aplicada em transação local; registro separado e opcional, sem papel/permissão implícitos; T015 GREEN; CLI Supabase 3.5.0 listou versão local e registrada iguais em 2026-12-10 | Risco residual: aplicação e registro foram manuais; listagem oficial confirmou compatibilidade do histórico, mas replay em banco limpo não foi executado | Testes: T015, migration list
- [ ] T024 [P] Criar migrations client, journey e participation em supabase/migrations/ | FR-013 a FR-020 | Dep: T022, T059, T060 | Arquivos: supabase/migrations/*_client_journey.sql | Conclusão: data-model.md journey.client_id e participation.identity_id/journey_id/profile são persistidos conforme o modelo, com RLS aplicada antes de expor as tabelas | Evidência: migration GREEN | Testes: RLS
- [x] T025 Criar migration incremental inclusion_permission e permission_grant em supabase/migrations/ | FR-007-01, FR-007-06, FR-010, FR-011-01 a FR-011-04 | Dep: T023, T047 | Arquivos: supabase/migrations/20261210102000_inclusion_permission.sql | Conclusão: persistir permissão de origem do primeiro consultor sem antecipar estruturas futuras; demais invariantes de hierarquia permanecem no backlog T016/T052/T054 | Evidência: RED pré-migration por estruturas ausentes; migration aplicada sem reset via CLI oficial; igualdade local/histórico verificada; testes SQL transacionais GREEN | Testes: T047, migration list
- [ ] T026 [P] Criar migration permission_revocation em supabase/migrations/ | FR-011A a FR-030E | Dep: T025 | Arquivos: supabase/migrations/*_permission_revocation.sql | Conclusão: manual, automática e sucessão são persistidas com RLS antes da exposição | Evidência: migration GREEN | Testes: T020
- [ ] T027 [P] Criar migrations convites em supabase/migrations/ | FR-021 a FR-024H | Dep: T023, T024, T066 | Arquivos: supabase/migrations/*_invitations.sql | Conclusão: data-model.md platform_invitation.issuer_identity_id/status/expires_at e journey_invitation.profile/approval_mode/validity_end distinguem convites, com RLS antes da exposição | Evidência: migration GREEN | Testes: futuros US5
- [ ] T028 [P] Criar migrations exclusão, sucessão e retenção em supabase/migrations/ | FR-029 a FR-034B, NFR-017A a NFR-017F | Dep: T022, T023, T025 | Arquivos: supabase/migrations/*_deletion_retention.sql | Conclusão: data-model.md account_deletion_request.status, succession.status e retention_policy.category/purpose/retention_period persistem sem prazos inventados e com RLS antes da exposição | Evidência: migration GREEN | Testes: T019, T021
- [x] T029 Implementar RLS incremental para as tabelas utilizadas/expostas em cada recorte | FR-025 a FR-028, NFR-011 a NFR-012 | Dep: T022, T023, T025, T047 | Arquivos: supabase/migrations/20261210102100_first_consultant_rls.sql; migrations futuras aplicam RLS antes de expor novas tabelas | Conclusão: identidade, preferências, cadastro consultor e permissões do primeiro consultor têm acesso próprio mínimo; tabelas futuras permanecem protegidas por suas migrations | Evidência: RED de leitura própria antes das policies; GREEN de leitura própria, isolamento cruzado, negação anônima e RPC privilegiada; catálogo confirma RLS habilitada e nenhum SELECT de anon; SQL executado com ROLLBACK | Testes: T014, T047
- [ ] T030 Criar matriz backend de autorização em backend/app/security/ | FR-025 a FR-028 | Dep: T029 | Arquivos: backend/app/security/authorization.py | Conclusão: identidade+cliente+jornada+perfil+permissão | Evidência: Pytest matriz | Testes: auth
- [ ] T031 [P] Escrever RED do middleware em backend/tests/unit/auth/test_middleware.py | FR-001 a FR-006 | Dep: T030 | Arquivos: backend/tests/unit/auth/test_middleware.py | Conclusão: rota protegida falha antes da implementação | Evidência: RED | Testes: Pytest
- [ ] T032 Implementar middleware de autenticação em backend/app/auth/middleware.py | FR-001 a FR-006 | Dep: T031 | Arquivos: backend/app/auth/middleware.py | Conclusão: cada rota protegida passa RED/GREEN | Evidência: integração HTTP | Testes: T031
- [ ] T033 Implementar RED/GREEN do verificador de autorização ativa em backend/app/security/current_authorization.py | FR-030C | Dep: T032, T017 | Arquivos: backend/app/security/current_authorization.py | Conclusão: T017 passa GREEN | Evidência: test report | Testes: T017
- [ ] T034 [P] Implementar i18n GREEN em frontend/src/i18n/ e backend/app/i18n/ | NFR-001 a NFR-006 | Dep: T018 | Arquivos: frontend/src/i18n/, backend/app/i18n/ | Conclusão: T018 passa e fallback funciona | Evidência: Vitest/Pytest | Testes: i18n
- [ ] T035 Implementar configuração central de retenção em backend/app/privacy/retention_policy.py | NFR-017A a NFR-017F | Dep: T019, T028 | Arquivos: backend/app/privacy/retention_policy.py | Conclusão: T019 passa sem prazos inventados | Evidência: Pytest | Testes: T019
- [ ] T036 Implementar cascata inicial em backend/app/services/cascade_revocation_service.py | FR-030 a FR-030E | Dep: T020, T026 | Arquivos: backend/app/services/cascade_revocation_service.py | Conclusão: T020 passa GREEN | Evidência: Pytest/integração | Testes: T020
- [ ] T037 Implementar máquina dos cinco estados em backend/app/services/account_deletion_state_service.py | FR-032-01, FR-032-02 | Dep: T021, T028 | Arquivos: backend/app/services/account_deletion_state_service.py | Conclusão: T021 passa GREEN | Evidência: Pytest | Testes: T021
- [ ] T038 Criar redação segura de logs em backend/app/observability/ | NFR-013, NFR-016 | Dep: T032 | Arquivos: backend/app/observability/logging.py | Conclusão: logs não expõem credenciais/dados desnecessários | Evidência: secret/log scan | Testes: unit

**Ponto de verificação 3**: T022-T023 passaram; T029 concluiu policies incrementais apenas para as tabelas deste recorte. T024-T028 e T030-T038 permanecem pendentes; autorização geral, retenção, cascata e estados ainda não estão concluídos.

## Registro de aceite local do segundo bloco (2026-12-10)

O responsável aprovou a continuidade do desenvolvimento exclusivamente local, com dados sintéticos e sem usuários reais. O aceite não equivale a autorização de publicação. Na revalidação: SQL RLS passou com ROLLBACK; Pytest 5/5; Vitest 1/1; Playwright 1/1; build frontend passou; REST, Auth, Storage e Studio responderam HTTP 200; a CLI Supabase 3.5.0 listou `20261209223500` e `20261209223600` sem divergência entre arquivos e histórico. As três tabelas permaneceram vazias após os testes.

### Impedimentos reais à continuidade local

- Nenhum impedimento funcional foi demonstrado pelos testes. Existe, contudo, uma falha verificável de integridade do ambiente Python: `uv pip check` não consegue ler o METADATA de `vsm-backend` na `.venv`. Pytest continua executando; a verificação de consistência dos pacotes permanece não confiável até reparo autorizado do ambiente.

### Dívidas técnicas do ambiente local

- Codificação do terminal ainda apresenta caracteres acentuados corrompidos.
- A exibição de credenciais na inicialização não foi revalidada de ponta a ponta. A varredura de arquivos versionáveis e logs locais não encontrou padrões de credenciais; isso não comprova o conteúdo exibido no console.
- Vector reinicia repetidamente (40 reinícios observados); o log mostra falha de conectividade ao endpoint Docker IPv6 na porta 2375. Nenhum acesso Docker desprotegido foi habilitado.
- A CLI Supabase 3.6.0 está disponível; a versão 3.5.0 foi mantida sem atualização.
- O histórico das migrations foi registrado manualmente. A CLI oficial reconhece e lista as versões, mas a reprodução num banco limpo ainda não foi verificada; não executar reset nem alterar o histórico sem autorização.
- Os serviços locais estão publicados em `0.0.0.0` e `::` nas portas 54321, 54322, 54323, 54324 e 54327. Considerado risco aceito para este ambiente local sintético; não implica exposição autorizada em ambientes compartilhados.

### Requisitos obrigatórios antes da publicação

- Restringir ou proteger as bindings de rede e validar a ausência de exposição indevida de serviços/credenciais.
- Concluir T029 e os testes de autorização/RLS, além dos fluxos de autenticação e autorização previstos.
- Aprovar e validar retenção, exclusão, sucessão, privacidade, auditoria, transporte seguro, gestão de segredos, backup/restauração e limites/custos, incluindo os gates correspondentes das tarefas T104-T122.

Este aceite não altera requisitos, Constituição ou status das tarefas pendentes e não autoriza qualquer mudança no banco ou no ambiente.

## Checkpoint do primeiro recorte vertical local (2026-12-10) — Aprovado formalmente pelo produto

Implementação autorizada para cadastro/autenticação por e-mail e senha, configuração protegida do primeiro consultor, identidade, cadastro e permissão de origem, área inicial da Consultoria, logout e novo acesso. Não foram alterados requisitos ou Constituição. Migrations aplicadas apenas ao stack local com `supabase migration up`, sem reset; testes SQL usam transações com ROLLBACK. O backend usa o service-role somente para a RPC de bootstrap; a chave anon é a única configurada no frontend. O segredo de bootstrap é aleatório, ignorado pelo Git e protegido por ACL da conta Windows atual.

Evidências automatizadas GREEN: Pytest 12/12; Vitest 1/1; Playwright Chromium 2/2 (Auth e API simulados, sem criar usuários); build TypeScript/Vite aprovado; testes SQL de Auth→identity/locale, RLS, bootstrap único e permissão de origem passaram com ROLLBACK. O teste transacional detectou ambiguidade no trigger Auth; foi adicionada e aplicada a migration corretiva `20261210102200_auth_identity_trigger_fix.sql`, sem alterar migrations já aplicadas, e o teste passou. A CLI Supabase 3.5.0 confirma igualdade entre migrations locais e registradas. O build reporta aviso de chunk principal acima de 500 kB. O warning de depreciação Starlette/HTTPX e as pendências de ambiente listadas no aceite local anterior permanecem no backlog.

Evidências manuais e aceite formal (2026-12-10): o responsável pelo produto validou integralmente o recorte no navegador (`http://127.0.0.1:5173`) contra o stack local real (Supabase Auth + FastAPI + PostgreSQL) com dados sintéticos e **aprovou formalmente esta primeira entrega funcional**, confirmando:

- configuração inicial protegida do primeiro consultor e acesso à Área da Consultoria com exibição da permissão adicional de incluir consultores;
- persistência da sessão após recarregar a página (`F5`);
- encerramento de sessão (`logout`) e desaparecimento da opção de cadastro espontâneo (`setup_available: false`);
- rejeição de login com senha incorreta;
- novo login por e-mail/senha preservando o cadastro de consultor e a permissão adicional de incluir consultores.

Limites da aprovação (diferenciação explícita): este aceite formal aprova **exclusivamente o primeiro recorte vertical local** (`T039, T041, T045` na Fase 4 e `T047–T050` na Fase 5; critérios `AC1`, `AC4` e validação parcial de `AC25` para e-mail/senha). **Não conclui integralmente as histórias de usuário do incremento**: permanecem pendentes em US1/Fase 4 Google OAuth (`T042`/AC2), recuperação de senha (`T040, T043`/AC3), edição de dados próprios (`T044`/FR-005) e preferências (`T046`), além de convites/delegação/não-herança de clientes/jornadas (`T051–T058`), clientes e jornadas (`T059–T065`), autorização geral (`T030–T032`), exclusão, sucessão, retenção e publicação (`T066–T132`). As migrations anteriores de identidade continuam tendo o histórico de aplicação manual descrito no aceite local; as migrations deste recorte foram aplicadas pela CLI oficial. Nenhum commit ou push foi realizado.

### Indicadores de progresso (2026-12-10)

- **Tarefas concluídas**: **26 de 132 (19,7%)** — 106 pendentes (`Fase 1`: 13/13; `Fase 2`: 2/8; `Fase 3`: 4/17; `Fase 4/US1`: 3/8; `Fase 5/US2`: 4/4; `Fases 6–13`: 0/82).
- **Checklist de requisitos**: **29 de 36 (80,6%)** atendidos — 7 pendentes.
- **Critérios de aceitação (`spec.md`)**: **2 de 76** integralmente validados no recorte local (`AC1`, `AC4`), **1 parcialmente validado** (`AC25` — persistência de identidade/consultor/permissão entre sessões por e-mail/senha), **73 pendentes** (`AC2, AC3, AC5–AC24, AC26–AC76`) e `SC-001–SC-016` pendentes.

## Fase 4 - US1 Identidade e autenticação

- [x] T039 [P] [US1] Escrever RED de cadastro, e-mail/senha, sessão e logout | FR-001, FR-004, FR-006; AC1, AC4 | Dep: T005, T006, T007, T008, T011 | Arquivos: backend/tests/unit/consultant/test_initial_setup.py, frontend/tests/e2e/initial-consultant.spec.ts | Conclusão: cadastro/acesso por senha, sessão e encerramento falham antes da implementação | Evidência: Pytest inicial falhou por endpoints ausentes; Playwright inicial falhou pela ausência do formulário; GREEN final 12/12 Pytest e 2/2 Playwright | Testes: Pytest/Playwright
- [ ] T040 [P] [US1] Escrever RED recuperação AC3 em backend/tests/unit/auth/test_reset.py | FR-003 | Dep: T032 | Arquivos: backend/tests/unit/auth/test_reset.py | Conclusão: RED registrado sem revelar conta | Evidência: relatório RED | Testes: Pytest
- [x] T041 [US1] Implementar cadastro, login, validação de sessão e logout com Supabase Auth | FR-001, FR-004, FR-006 | Dep: T039 | Arquivos: backend/app/main.py, frontend/src/lib/supabase.ts | Conclusão: signup/login/logout via Supabase Auth; backend valida access token com Auth e consulta estado autorizado | Evidência: teste de sessão sem bearer retorna 401; E2E signup→logout→login GREEN | Testes: T039, T047
- [ ] T042 [P] [US1] Implementar Google OAuth e interface correspondente em backend/app/auth/google.py e frontend/src/pages/auth/ | FR-002 | Dep: T039, T041 | Arquivos: backend/app/auth/google.py, frontend/src/pages/auth/ | Conclusão: AC2 GREEN | Evidência: integração sandbox | Testes: T039
- [ ] T043 [P] [US1] Implementar recuperação de senha e interface correspondente em backend/app/auth/reset.py e frontend/src/pages/auth/ | FR-003 | Dep: T040, T041 | Arquivos: backend/app/auth/reset.py, frontend/src/pages/auth/ | Conclusão: AC3 GREEN | Evidência: testes | Testes: T040
- [ ] T044 [US1] Implementar dados próprios em backend/app/api/users.py | FR-005 | Dep: T041 | Arquivos: backend/app/api/users.py | Conclusão: usuário altera somente dados próprios | Evidência: integration | Testes: E2E
- [x] T045 [P] [US1] Implementar interface pt-BR de cadastro, login e logout por e-mail/senha | FR-001, FR-004, FR-006 | Dep: T039, T041 | Arquivos: frontend/src/App.tsx, frontend/src/i18n/pt-BR.json | Conclusão: fluxo de autenticação inicial utilizável; OAuth, recuperação e edição de perfil permanecem pendentes | Evidência: Vitest 1/1, Playwright 2/2 e build aprovado | Testes: T039, T047
- [ ] T046 [US1] Implementar preferências em backend/app/api/preferences.py | FR-005, NFR-001, NFR-005 | Dep: T044, T034 | Arquivos: backend/app/api/preferences.py | Conclusão: AC25 GREEN | Evidência: integration | Testes: AC25

**Checkpoint US1 (parcial)**: recorte e-mail/senha, sessão e logout (`T039, T041, T045` — AC1, FR-001, FR-004, FR-006 e validação parcial de AC25) concluído e formalmente aceito no ambiente local; `T040, T042, T043, T044, T046` (AC2 Google OAuth, AC3 recuperação de senha, FR-005 dados próprios e preferências) permanecem pendentes. US1 não está integralmente concluída.

## Fase 5 - US2 Primeiro consultor

- [x] T047 [P] [US2] Escrever RED SQL/API/E2E do bootstrap protegido, origem de permissão e primeiro acesso | FR-007, FR-007-01, FR-007-06, FR-008 | Dep: T005, T006, T007, T011, T022, T023, T039 | Arquivos: supabase/tests/first_consultant.sql, backend/tests/unit/consultant/test_initial_setup.py, frontend/tests/e2e/initial-consultant.spec.ts | Conclusão: duplicidade, acesso sem autenticação/código, acesso cruzado e origem inválida cobertos antes da implementação | Evidência: RED SQL por estruturas ausentes; RED API por rotas ausentes; RED E2E por formulário ausente; GREEN SQL transacional, Pytest 12/12 e Playwright 2/2 | Testes: RLS/Pytest/Playwright
- [x] T048 [US2] Implementar bootstrap transacional do primeiro consultor | FR-007, FR-007-01, FR-007-06 | Dep: T025, T047 | Arquivos: supabase/migrations/20261210102100_first_consultant_rls.sql, supabase/migrations/20261210102200_auth_identity_trigger_fix.sql, backend/app/main.py | Conclusão: uma identidade recebe cadastro e permissão de origem sem concedente ativo; operação serializada e atômica no PostgreSQL | Evidência: teste SQL GREEN, segunda origem rejeitada e ROLLBACK confirmado; trigger Auth cria identidade e locale padrão | Testes: T047
- [x] T049 [US2] Implementar endpoints autenticados de sessão e bootstrap protegido | FR-007, FR-008 | Dep: T041, T048 | Arquivos: backend/app/main.py, scripts/start-local.ps1 | Conclusão: valida identidade no Supabase Auth, exige segredo local, bloqueia reexecução e mantém service-role apenas no backend | Evidência: Pytest 12/12; código aleatório local com ACL; API expõe somente disponibilidade booleana sem autenticação | Testes: T047
- [x] T050 [P] [US2] Implementar interface pt-BR de configuração inicial, área Consultoria e logout | FR-007, FR-007-01, FR-007-06 | Dep: T045, T049 | Arquivos: frontend/src/App.tsx, frontend/src/lib/supabase.ts, frontend/tests/e2e/initial-consultant.spec.ts | Conclusão: signup/login, bootstrap, área inicial, logout e novo acesso funcionam no navegador | Evidência: Playwright 2/2; Vitest 1/1; build aprovado | Testes: T047

**Checkpoint US2 (recorte local aceito)**: `T047–T050` concluídas e formalmente aceitas no ambiente local (primeiro consultor protegido, permissão de origem e bloqueio de cadastro espontâneo — AC4, FR-007/FR-007-01/FR-007-06/FR-008). Cenários de não herança entre consultores, convites de plataforma e delegação permanecem pendentes na Fase 6 (`T051–T058`).

## Fase 6 - US3 Consultores e convites de plataforma

- [ ] T051 [P] [US3] Consolidar o rastreamento dos testes de hierarquia em T016 | FR-011-01 a FR-011-04 | Dep: T016 | Arquivos: backend/tests/unit/permissions/test_permission_hierarchy.py | Conclusão: T016 é a fonte única dos testes de concedente único e aciclicidade; nenhuma segunda suíte é criada | Evidência: pendente até criação e execução do RED de T016 (referências em T025/T052/T054 já apontam para T016, mas o arquivo de teste ainda não existe) | Testes: T016
- [ ] T052 [P] [US3] Escrever RED concessão/revogação em backend/tests/integration/permissions/test_grants.py | FR-007-03 a FR-011C | Dep: T016 | Arquivos: backend/tests/integration/permissions/test_grants.py | Conclusão: positivo/negativo RED | Evidência: RED | Testes: integration
- [ ] T053 [P] [US3] Escrever RED convite plataforma AC5-10 em frontend/tests/e2e/platform-consultants.spec.ts | AC5-10 | Dep: T047 | Arquivos: frontend/tests/e2e/platform-consultants.spec.ts | Conclusão: emissão/aceitação/revogação RED | Evidência: RED | Testes: Playwright
- [ ] T054 [US3] Implementar hierarquia em backend/app/services/inclusion_permission_service.py | FR-011-01 a FR-011-04 | Dep: T016 | Arquivos: backend/app/services/inclusion_permission_service.py | Conclusão: T016 GREEN | Evidência: unit | Testes: T016
- [ ] T055 [US3] Implementar concessão/revogação em backend/app/api/inclusion_permissions.py | FR-007-03, FR-007-04, FR-011A a FR-011C | Dep: T052, T054 | Arquivos: backend/app/api/inclusion_permissions.py | Conclusão: T052 GREEN | Evidência: integration | Testes: T052
- [ ] T056 [US3] Implementar revogação manual/cascata em backend/app/services/permission_revocation_service.py | FR-030 a FR-030E | Dep: T055, T036 | Arquivos: backend/app/services/permission_revocation_service.py | Conclusão: cascata preserva cadastro/jornadas | Evidência: integration | Testes: T052
- [ ] T057 [US3] Implementar convite plataforma em backend/app/services/platform_invitation_service.py | FR-009, FR-031, FR-031A/B | Dep: T027, T055 | Arquivos: backend/app/services/platform_invitation_service.py | Conclusão: emissão/aceitação/revogação corretas | Evidência: integration/e2e | Testes: T053
- [ ] T058 [P] [US3] Implementar UI consultores em frontend/src/pages/consultants/ | FR-025 | Dep: T055-T057 | Arquivos: frontend/src/pages/consultants/ | Conclusão: administração pelo contexto autorizado | Evidência: Playwright | Testes: T053

**Checkpoint US3**: hierarquia, origem, concessão, cascata e convites passam RED/GREEN.

## Fase 7 - US4 Clientes e jornadas

- [ ] T059 [P] [US4] Escrever RED isolamento clientes em backend/tests/integration/clients/test_clients.py | FR-013 a FR-015 | Dep: T007, T011, T012, T029 | Arquivos: backend/tests/integration/clients/test_clients.py | Conclusão: RED isolamento | Evidência: RED | Testes: Pytest
- [ ] T060 [P] [US4] Escrever RED jornadas em backend/tests/integration/journeys/test_journeys.py | FR-016 a FR-016D | Dep: T007, T011, T012, T029 | Arquivos: backend/tests/integration/journeys/test_journeys.py | Conclusão: RED criação/direitos iguais | Evidência: RED | Testes: Pytest
- [ ] T061 [P] [US4] Escrever RED E2E AC11-14/35 em frontend/tests/e2e/clients-journeys.spec.ts | AC11-14, AC35 | Dep: T006 | Arquivos: frontend/tests/e2e/clients-journeys.spec.ts | Conclusão: RED | Evidência: RED | Testes: Playwright
- [ ] T062 [US4] Implementar client service em backend/app/services/client_service.py | FR-013, FR-014 | Dep: T024, T030, T059 | Arquivos: backend/app/services/client_service.py | Conclusão: T059 GREEN | Evidência: integration | Testes: T059
- [ ] T063 [US4] Implementar journey service em backend/app/services/journey_service.py | FR-016 a FR-017 | Dep: T024, T030, T060, T062 | Arquivos: backend/app/services/journey_service.py | Conclusão: T060 GREEN | Evidência: integration | Testes: T060
- [ ] T064 [US4] Implementar igualdade administrativa em backend/app/services/journey_admin_service.py | FR-016C, FR-016D | Dep: T063 | Arquivos: backend/app/services/journey_admin_service.py | Conclusão: direitos iguais sem acesso lateral | Evidência: integration | Testes: T060/T061
- [ ] T065 [P] [US4] Implementar telas clientes/jornadas em frontend/src/pages/management/ | FR-013 a FR-017 | Dep: T062-T064 | Arquivos: frontend/src/pages/management/ | Conclusão: dados autorizados | Evidência: Playwright | Testes: T061

**Checkpoint US4**: clientes e jornadas isolados passam.

## Fase 8 - US5 Convites de jornada

- [ ] T066 [P] [US5] Escrever RED unitário convites em backend/tests/unit/invitations/test_journey_invitation.py | FR-021 a FR-024H | Dep: T007, T012 | Arquivos: backend/tests/unit/invitations/test_journey_invitation.py | Conclusão: RED estados/validade | Evidência: RED | Testes: Pytest
- [ ] T067 [P] [US5] Escrever RED integração aprovação em backend/tests/integration/invitations/test_join_requests.py | FR-024C a FR-024H | Dep: T066 | Arquivos: backend/tests/integration/invitations/test_join_requests.py | Conclusão: RED aprovação/recusa | Evidência: RED | Testes: integration
- [ ] T068 [P] [US5] Escrever RED E2E AC14-17/36-44 em frontend/tests/e2e/journey-invitations.spec.ts | AC14-17, AC36-44 | Dep: T006 | Arquivos: frontend/tests/e2e/journey-invitations.spec.ts | Conclusão: RED | Evidência: RED | Testes: Playwright
- [ ] T069 [US5] Implementar convites jornada em backend/app/services/journey_invitation_service.py | FR-021 a FR-024C | Dep: T027, T066 | Arquivos: backend/app/services/journey_invitation_service.py | Conclusão: T066 GREEN | Evidência: integration | Testes: T066
- [ ] T070 [US5] Implementar aceitação/uniqueness em backend/app/services/invitation_acceptance_service.py | FR-023, FR-024C | Dep: T069 | Arquivos: backend/app/services/invitation_acceptance_service.py | Conclusão: mesma identidade não duplica | Evidência: integration | Testes: T067/T068
- [ ] T071 [US5] Implementar aprovação/rejeição em backend/app/services/journey_join_request_service.py | FR-024D a FR-024F | Dep: T070 | Arquivos: backend/app/services/journey_join_request_service.py | Conclusão: pendente não acessa dados | Evidência: integration | Testes: T067/T068
- [ ] T072 [US5] Implementar revogação de convite jornada em backend/app/services/journey_invitation_revocation_service.py | FR-024G, FR-024H | Dep: T069 | Arquivos: backend/app/services/journey_invitation_revocation_service.py | Conclusão: convite revogado não autoriza; participação existente permanece | Evidência: integration | Testes: T068
- [ ] T073 [P] [US5] Implementar telas convites/solicitações em frontend/src/pages/invitations/ | FR-021 a FR-024H | Dep: T069-T072 | Arquivos: frontend/src/pages/invitations/ | Conclusão: emitir, aceitar, aprovar, rejeitar e revogar | Evidência: Playwright | Testes: T068

**Checkpoint US5**: convites individuais/compartilháveis e aprovação passam.

## Fase 9 - US6 Áreas dos perfis e i18n

- [ ] T074 [P] [US6] Escrever RED áreas dos perfis em frontend/tests/e2e/profile-areas.spec.ts | FR-025, FR-026 | Dep: T065 | Arquivos: frontend/tests/e2e/profile-areas.spec.ts | Conclusão: RED sem vazamento | Evidência: RED | Testes: Playwright
- [ ] T075 [P] [US6] Escrever RED i18n/formatos em frontend/tests/unit/i18n/test_locale.ts | NFR-001 a NFR-006 | Dep: T034 | Arquivos: frontend/tests/unit/i18n/test_locale.ts | Conclusão: RED definitivo | Evidência: RED | Testes: Vitest
- [ ] T076 [US6] Implementar áreas autenticadas por perfil em frontend/src/pages/app/ | FR-025, FR-026 | Dep: T074 | Arquivos: frontend/src/pages/app/ | Conclusão: T074 GREEN | Evidência: Playwright | Testes: T074
- [ ] T077 [P] [US6] Implementar preferência e formatos em frontend/src/components/preferences/ | NFR-001, NFR-005 | Dep: T075 | Arquivos: frontend/src/components/preferences/ | Conclusão: T075 GREEN | Evidência: Vitest/e2e | Testes: T075
- [ ] T078 [P] [US6] Implementar mensagens/notificações i18n backend em backend/app/i18n/ | NFR-004, NFR-006 | Dep: T034 | Arquivos: backend/app/i18n/ | Conclusão: fallback backend funciona | Evidência: Pytest | Testes: i18n

**Checkpoint US6**: três áreas e i18n passam RED/GREEN.

## Fase 10 - US7 Privacidade, auditoria e externos

- [ ] T079 [P] [US7] Escrever RED minimização/log em backend/tests/unit/privacy/test_minimization.py | NFR-007 a NFR-013, PRIV-008 | Dep: T038 | Arquivos: backend/tests/unit/privacy/test_minimization.py | Conclusão: RED | Evidência: RED | Testes: Pytest
- [ ] T080 [P] [US7] Escrever RED auditoria em backend/tests/integration/audit/test_audit.py | NFR-016 | Dep: T028 | Arquivos: backend/tests/integration/audit/test_audit.py | Conclusão: RED sem PII | Evidência: RED | Testes: integration
- [ ] T081 [US7] Implementar minimização em backend/app/privacy/data_minimization.py | NFR-007 | Dep: T079 | Arquivos: backend/app/privacy/data_minimization.py | Conclusão: T079 GREEN | Evidência: Pytest | Testes: T079
- [ ] T082 [US7] Implementar política de compartilhamento externo em backend/app/privacy/external_services.py | PRIV-008 | Dep: T081 | Arquivos: backend/app/privacy/external_services.py | Conclusão: dados mínimos enviados | Evidência: integration | Testes: T079
- [ ] T083 [US7] Implementar auditoria segura em backend/app/services/audit_service.py | NFR-016 | Dep: T080 | Arquivos: backend/app/services/audit_service.py | Conclusão: T080 GREEN | Evidência: integration | Testes: T080
- [ ] T084 [P] [US7] Adicionar secret scan no CI | NFR-009, NFR-013 | Dep: T013 | Arquivos: ../.github/workflows/vsm-ci.yml | Conclusão: secrets impedem merge | Evidência: CI | Testes: security

**Checkpoint US7**: privacidade e auditoria passam.

## Fase 11 - US8 Cascata

- [ ] T085 [P] [US8] Escrever RED eventos definitivos em backend/tests/unit/cascade/test_definitive_events.py | FR-030-01 a FR-030-03 | Dep: T036 | Arquivos: backend/tests/unit/cascade/test_definitive_events.py | Conclusão: RED | Evidência: RED | Testes: Pytest
- [ ] T086 [P] [US8] Escrever RED concorrência em backend/tests/integration/cascade/test_concurrency.py | FR-030E | Dep: T085 | Arquivos: backend/tests/integration/cascade/test_concurrency.py | Conclusão: RED concorrência | Evidência: RED | Testes: integration
- [ ] T087 [P] [US8] Escrever RED E2E AC45-52/56-70 em frontend/tests/e2e/cascade.spec.ts | AC45-52, AC56-70 | Dep: T006 | Arquivos: frontend/tests/e2e/cascade.spec.ts | Conclusão: RED | Evidência: RED | Testes: Playwright
- [ ] T088 [US8] Implementar detector de perda definitiva em backend/app/services/definitive_availability_service.py | FR-030-01, FR-030-02 | Dep: T085 | Arquivos: backend/app/services/definitive_availability_service.py | Conclusão: T085 GREEN | Evidência: unit | Testes: T085
- [ ] T089 [US8] Implementar cascata transacional em backend/app/services/cascade_revocation_service.py | FR-030, FR-030-03, FR-030E | Dep: T086, T088 | Arquivos: backend/app/services/cascade_revocation_service.py | Conclusão: T086 GREEN | Evidência: integração | Testes: T086
- [ ] T090 [US8] Atualizar autorização ativa em backend/app/security/current_authorization.py | FR-030C | Dep: T089 | Arquivos: backend/app/security/current_authorization.py | Conclusão: nova operação consulta estado vigente | Evidência: integração | Testes: T087
- [ ] T091 [P] [US8] Implementar auditoria da cascata em backend/app/services/audit_service.py | FR-030B | Dep: T089 | Arquivos: backend/app/services/audit_service.py | Conclusão: origem/alvo/instante registrados | Evidência: integration | Testes: T086

**Checkpoint US8**: cascata, sessão ativa e concorrência passam.

## Fase 12 - US9 Exclusão, retenção e sucessão

- [ ] T092 [P] [US9] Escrever RED estados em backend/tests/unit/deletion/test_state_machine.py | FR-032-01, FR-032-02 | Dep: T037 | Arquivos: backend/tests/unit/deletion/test_state_machine.py | Conclusão: RED cinco estados | Evidência: RED | Testes: Pytest
- [ ] T093 [P] [US9] Escrever RED identidade/confirmação em backend/tests/integration/deletion/test_account_deletion.py | FR-032A | Dep: T092 | Arquivos: backend/tests/integration/deletion/test_account_deletion.py | Conclusão: RED fraude/identidade | Evidência: RED | Testes: integration
- [ ] T094 [P] [US9] Escrever RED recuperação/backups em backend/tests/integration/deletion/test_recovery.py | FR-032B a FR-032D | Dep: T092 | Arquivos: backend/tests/integration/deletion/test_recovery.py | Conclusão: RED retomada | Evidência: RED | Testes: integration
- [ ] T095 [P] [US9] Escrever RED E2E AC53-76 em frontend/tests/e2e/deletion-succession.spec.ts | AC53-76 | Dep: T006 | Arquivos: frontend/tests/e2e/deletion-succession.spec.ts | Conclusão: RED excl/sucessão | Evidência: RED | Testes: Playwright
- [ ] T096 [US9] Implementar máquina dos cinco estados em backend/app/services/account_deletion_state_service.py | FR-032-01, FR-032-02 | Dep: T092 | Arquivos: backend/app/services/account_deletion_state_service.py | Conclusão: T092 GREEN | Evidência: unit | Testes: T092
- [ ] T097 [US9] Implementar solicitação/confirmação em backend/app/services/account_deletion_service.py | FR-029, FR-032A | Dep: T096 | Arquivos: backend/app/services/account_deletion_service.py | Conclusão: T093 GREEN | Evidência: integration | Testes: T093
- [ ] T098 [US9] Implementar processamento/invalidação em backend/app/services/account_deletion_processor.py | FR-032B | Dep: T097 | Arquivos: backend/app/services/account_deletion_processor.py | Conclusão: acessos/sessões/credenciais tratados | Evidência: integration | Testes: T093/T095
- [ ] T099 [US9] Implementar retomada em backend/app/services/deletion_recovery_service.py | FR-032D | Dep: T098 | Arquivos: backend/app/services/deletion_recovery_service.py | Conclusão: T094 GREEN | Evidência: integration | Testes: T094
- [ ] T100 [US9] Implementar sucessão em backend/app/services/succession_service.py | FR-034 a FR-034B | Dep: T096, T056 | Arquivos: backend/app/services/succession_service.py | Conclusão: sucessor independente | Evidência: integration | Testes: T095
- [ ] T101 [US9] Implementar convite de sucessão em backend/app/services/succession_invitation_service.py | FR-034-03, FR-034-04 | Dep: T100, T057 | Arquivos: backend/app/services/succession_invitation_service.py | Conclusão: novo titular conclui antes da exclusão | Evidência: integration/e2e | Testes: T095
- [ ] T102 [US9] Implementar UI exclusão em frontend/src/pages/account/DeletionPage.tsx | FR-029, FR-032 | Dep: T097-T099 | Arquivos: frontend/src/pages/account/DeletionPage.tsx | Conclusão: estados comunicados | Evidência: Playwright | Testes: T095
- [ ] T103 [US9] Implementar UI sucessão em frontend/src/pages/account/SuccessionPage.tsx | FR-034 | Dep: T100-T101 | Arquivos: frontend/src/pages/account/SuccessionPage.tsx | Conclusão: fluxo seguro completo | Evidência: Playwright | Testes: T095
- [ ] T104 [P] [US9] Implementar retenção central em backend/app/privacy/retention_policy.py | NFR-017A a NFR-017F | Dep: T035 | Arquivos: backend/app/privacy/retention_policy.py | Conclusão: configurações aprováveis sem prazos inventados | Evidência: revisão futura | Testes: T019
- [ ] T105 [P] [US9] Criar testes de retenção/anonimização em backend/tests/integration/privacy/test_retention.py | NFR-017A a NFR-017F | Dep: T104 | Arquivos: backend/tests/integration/privacy/test_retention.py | Conclusão: política central verificável | Evidência: RED/GREEN | Testes: integration

**Checkpoint US9**: estados, recuperação, exclusão, retenção e sucessão passam.

## Fase 13 - US10 Integração, publicação e rastreabilidade

- [ ] T106 [P] [US10] Criar matriz central individual em contracts/traceability-matrix.md | Princípio XV | Dep: todas as tarefas anteriores | Arquivos: contracts/traceability-matrix.md | Conclusão: 88 FR, 27 NFR, 76 AC, 16 SC, 10 US e 17 princípios listados individualmente | Evidência: matriz | Testes: contagem
- [ ] T107 [P] [US10] Criar testes RLS/backend cross-profile em backend/tests/integration/security/test_profiles.py | FR-025 a FR-028 | Dep: T029-T031 | Arquivos: backend/tests/integration/security/test_profiles.py | Conclusão: negativa cross-profile/client/journey | Evidência: integration/RLS | Testes: API/RLS
- [ ] T108 [P] [US10] Criar Playwright integral dos 76 AC em frontend/tests/e2e/foundation.acceptance.spec.ts | AC1-76 | Dep: T039-T103 | Arquivos: frontend/tests/e2e/foundation.acceptance.spec.ts | Conclusão: cada AC possui cenário explícito | Evidência: Playwright | Testes: e2e
- [ ] T109 [US10] Criar baseline RED integrado em artifacts/test-results/red/ | Princípio II | Dep: T106-T108 | Arquivos: artifacts/test-results/red/ | Conclusão: falhas iniciais de integração registradas | Evidência: relatório RED | Testes: full suite
- [ ] T110 [US10] Obter GREEN por suíte: Vitest em frontend/, Pytest em backend/, Playwright em frontend/tests/e2e/ e RLS em supabase/tests/ | Princípio II | Dep: T109 | Arquivos: frontend/tests/, backend/tests/, supabase/tests/ | Conclusão: todas as quatro suites passam separadamente e a falha integrada fica registrada | Evidência: quatro relatórios | Testes: Vitest/Pytest/Playwright/RLS
- [ ] T111 [P] [US10] Implementar headers/cookies/CORS em backend/app/core/security.py | NFR-008 a NFR-013 | Dep: T110 | Arquivos: backend/app/core/security.py | Conclusão: transporte seguro | Evidência: security tests | Testes: integration
- [ ] T112 [P] [US10] Configurar secret scan, dependências e SBOM | NFR-009, XVII | Dep: T110 | Arquivos: ../.github/workflows/vsm-ci.yml | Conclusão: CI bloqueia credenciais/dependências críticas | Evidência: CI | Testes: security
- [ ] T113 [P] [US10] Validar i18n integral em frontend/tests/e2e/i18n.spec.ts | NFR-001 a NFR-006 | Dep: T110 | Arquivos: frontend/tests/e2e/i18n.spec.ts | Conclusão: pt-BR/fallback/formato passam | Evidência: Playwright | Testes: i18n
- [ ] T114 [P] [US10] Validar privacidade/retention gates em backend/tests/integration/privacy/test_publication_gates.py | NFR-007 a NFR-017F | Dep: T110 | Arquivos: backend/tests/integration/privacy/test_publication_gates.py | Conclusão: gates previstos são verificáveis | Evidência: Pytest | Testes: privacy
- [ ] T115 [US10] Criar gate política de retenção em scripts/publication/check_retention.py | NFR-017F | Dep: T104, T114 | Arquivos: scripts/publication/check_retention.py | Conclusão: publicação bloqueada sem aprovação formal | Evidência: gate RED | Testes: publication
- [ ] T116 [US10] Criar gate sucessão/exceções em scripts/publication/check_succession.py | FR-029C, FR-034 | Dep: T100-T101, T114 | Arquivos: scripts/publication/check_succession.py | Conclusão: publicação bloqueada sem procedimento aprovado | Evidência: gate RED | Testes: publication
- [ ] T117 [US10] Criar gate de limites gratuitos em scripts/publication/check_free_limits.py | NFR-019 a NFR-021 | Dep: T110 | Arquivos: scripts/publication/check_free_limits.py | Conclusão: limites/custos revisados antes da publicação | Evidência: gate RED | Testes: publication
- [ ] T118 [P] [US10] Criar quickstart operacional em docs/quickstart.md | NFR-019 | Dep: T110 | Arquivos: docs/quickstart.md | Conclusão: ambiente local reproduzível | Evidência: smoke local | Testes: quickstart
- [ ] T119 [P] [US10] Criar estratégia de backup/restauração em docs/backup-recovery.md | PR-XVII, NFR-017 | Dep: T110 | Arquivos: docs/backup-recovery.md | Conclusão: procedimento local e publicação são diferenciados | Evidência: revisão técnica | Testes: recovery checklist
- [ ] T120 [US10] Implementar teste de backup/restauração local em backend/tests/integration/recovery/test_backup_restore.py | NFR-017A a NFR-017E | Dep: T119 | Arquivos: backend/tests/integration/recovery/test_backup_restore.py | Conclusão: restauração não reintroduz dados excluídos em ambiente local | Evidência: RED/GREEN recuperação | Testes: integration
- [ ] T121 [P] [US10] Revisar acessibilidade em frontend/tests/accessibility/ | Princípio XIII | Dep: T110 | Arquivos: frontend/tests/accessibility/ | Conclusão: teclado/clareza passam | Evidência: Playwright/a11y | Testes: a11y
- [ ] T122 [P] [US10] Revisar observabilidade sem PII em backend/tests/observability/ | Princípio IV | Dep: T110 | Arquivos: backend/tests/observability/ | Conclusão: logs úteis sem dados desnecessários | Evidência: test report | Testes: Pytest
- [ ] T123 [US10] Verificar dados sintéticos em backend/tests/ e frontend/tests/ | NFR-015 | Dep: T110 | Arquivos: backend/tests/, frontend/tests/ | Conclusão: não existem pessoas reais nas fixtures | Evidência: scan | Testes: fixture
- [ ] T124 [US10] Atualizar documentação pt-BR em docs/ | Princípio XVI | Dep: todas | Arquivos: docs/ | Conclusão: documentação de implementação e operação está em pt-BR | Evidência: revisão | Testes: link/spell
- [ ] T125 [US10] Executar análise `/speckit-analyze` e registrar problemas remanescentes | Princípio XV | Dep: T106-T124 | Arquivos: specs/001-fundacao-colaborativa/ | Conclusão: nenhuma divergência crítica pendente ou problema registrado para correção | Evidência: relatório | Testes: analysis

- [ ] T126 [P] [US10] Validar persistência entre sessões em backend/tests/integration/auth/test_session_persistence.py | AC22, FR-027 | Dep: T032, T039 | Arquivos: backend/tests/integration/auth/test_session_persistence.py | Conclusão: identidade/permissões persistem entre sessões sem reautorização insegura | Evidência: relatório integração | Testes: Pytest/REST
- [ ] T127 [P] [US10] Validar utilização simultânea por usuários distintos em frontend/tests/e2e/concurrency.spec.ts | AC28, SC005 | Dep: T108 | Arquivos: frontend/tests/e2e/concurrency.spec.ts | Conclusão: duas sessões independentes completam autenticação/acesso sem interferência | Evidência: Playwright concorrente | Testes: E2E
- [ ] T128 [P] [US10] Validar minimização e ausência de dados preservados sem finalidade em backend/tests/integration/privacy/test_retention.py | SC011, NFR-017A a NFR-017F | Dep: T104, T105 | Arquivos: backend/tests/integration/privacy/test_retention.py | Conclusão: todo dado preservado possui categoria, finalidade e fundamento rastreáveis | Evidência: relatório integração | Testes: Pytest
- [ ] T129 [P] [US10] Definir procedimento de backup/exportação protegida em docs/backup-recovery.md | NFR-017, FR-032B | Dep: T119 | Arquivos: docs/backup-recovery.md | Conclusão: método, criptografia, retenção e restauração estão documentados | Evidência: revisão técnica | Testes: checklist
- [ ] T130 [US10] Executar teste local de restauração em backend/tests/integration/recovery/test_backup_restore.py | NFR-017A a NFR-017E | Dep: T120, T129 | Arquivos: backend/tests/integration/recovery/test_backup_restore.py | Conclusão: restauração preserva integridade sem reintroduzir dados excluídos | Evidência: relatório local RED/GREEN | Testes: integration
- [ ] T131 [P] [US10] Adicionar teste de prevenção de reintrodução após restauração em backend/tests/integration/recovery/test_restore_exclusions.py | FR-032B, FR-033 | Dep: T130 | Arquivos: backend/tests/integration/recovery/test_restore_exclusions.py | Conclusão: snapshot não traz contas/dados concluídos de volta | Evidência: relatório local | Testes: integration
- [ ] T132 [P] [US10] Registrar estratégia assíncrona e mensageria em specs/001-fundacao-colaborativa/async-messaging.md | FR-032B a FR-032D, NFR-017 | Dep: nenhuma | Arquivos: specs/001-fundacao-colaborativa/async-messaging.md | Conclusão: convites, senha, exclusão, retry, idempotência e limitação são documentados | Evidência: revisão arquitetural | Testes: architecture review

**Ponto de verificação final**: testes RED/GREEN/REFACTOR completos, todos os identificadores possuem cobertura verificável e políticas de publicação bloqueiam publicações prematuras.

## Cobertura individual

- Os critérios AC1–76 são associados ao teste integrado T108 e às tarefas específicas das histórias.
- Os SC1–SC16 possuem método, evidência e tarefa na matriz central.
- Os 88 FR e 27 NFR possuem uma linha individual na matriz central.
- As 10 histórias possuem linha individual na matriz central.
- Os 17 princípios possuem linha individual na matriz central.
