# Continuidade do desenvolvimento VSM

**Atualizado:** 2026-12-10  
**Escopo:** desenvolvimento local, dados sintéticos; sem usuários reais.

## Estado atual

O incremento vigente é a fundação colaborativa. O recorte vertical mais recente implementa o primeiro acesso pelo navegador: cadastro e autenticação por e-mail/senha, configuração protegida do primeiro consultor, identidade, cadastro de consultor, permissão inicial, área da Consultoria, logout e novo login.

O responsável pelo produto autorizou a continuidade local e esse recorte de implementação. A execução técnica passou pelos testes registrados em [TEST-STATUS.md](./TEST-STATUS.md), e o responsável concluiu integralmente os testes manuais no navegador contra o stack local real, **aprovando formalmente a primeira entrega funcional** em 2026-12-10:

- configuração inicial protegida do primeiro consultor e acesso à Área da Consultoria com a permissão adicional de incluir consultores;
- persistência da sessão após atualizar a página (`F5`);
- encerramento da sessão (`logout`) e ausência da opção de cadastro espontâneo (`setup_available: false`);
- rejeição de login com senha incorreta;
- novo login com manutenção do cadastro de consultor e da permissão adicional.

**Escopo do aceite:** a aprovação formal refere-se **exclusivamente a este primeiro recorte funcional local** e **não equivale à conclusão integral das histórias de usuário** do incremento (US1 ainda mantém pendentes Google OAuth, recuperação de senha, edição de dados próprios e preferências; os cenários de convites, delegação e isolamento de clientes/jornadas permanecem pendentes).

A conta inicial sintética configurada localmente pelo usuário deve ser preservada; não recriar a conta inicial nem reinicializar o banco de dados. O fluxo funcional pode ser experimentado em [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Integração Spec Kit e ambiente de agentes

Em 2026-12-10, com autorização expressa, a integração do GitHub Spec Kit foi migrada de `copilot` para `agy` (Antigravity) por meio de `specify integration switch agy --script ps` (sem `--force` e sem `--refresh-shared-infra`). As 9 skills oficiais (`speckit-analyze`, `speckit-checklist`, `speckit-clarify`, `speckit-constitution`, `speckit-converge`, `speckit-implement`, `speckit-plan`, `speckit-specify`, `speckit-tasks`) estão disponíveis em `.agents/skills/`, com `Integration status: OK`. A Constituição 1.1.0, os quatro templates personalizados em `.specify/templates/overrides/`, as especificações e o histórico Git foram integralmente preservados.

## Git e alterações pendentes

Último commit: `eb351fbb80cd835693c1a0c1c396e80f72a29737` — `feat(vsm): implementar fundacao da identidade e cadastro de consultores`, em 2026-12-10. A branch `main` estava alinhada com `origin/main` na última inspeção. O commit inclui a fundação de identidade e cadastro de consultor, testes de dados e migrations base. Histórico anterior relevante: `0e872d8` infraestrutura inicial, `19d13b4` especificação e planejamento, `c219658` ratificação da Constituição 1.1.0.

As alterações do recorte atual, da migração Spec Kit para Antigravity e das correções documentais ainda não estão versionadas. Arquivos alterados/removidos:

- `.specify/init-options.json`, `.specify/integration.json`, remoção de `.specify/integrations/copilot.manifest.json` e `.github/skills/speckit-*/SKILL.md` (substituídos pela integração `agy`);
- `backend/.env.example`, `backend/app/main.py`;
- `frontend/package.json`, `frontend/package-lock.json`, `frontend/src/App.tsx`, `frontend/src/App.test.tsx`, `frontend/src/i18n/pt-BR.json`, `frontend/src/styles.css`, `frontend/vite.config.ts`, `frontend/tests/e2e/foundation.spec.ts`;
- `specs/001-fundacao-colaborativa/spec.md`, `specs/001-fundacao-colaborativa/contracts/openapi.yaml`, `specs/001-fundacao-colaborativa/quickstart.md`, `specs/001-fundacao-colaborativa/tasks.md`;
- `supabase/tests/authorization.sql`.

Arquivos novos não versionados:

- `.agents/skills/speckit-*/SKILL.md` (9 skills) e `.specify/integrations/agy.manifest.json`;
- `AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md`;
- `backend/tests/unit/consultant/test_initial_setup.py`;
- `frontend/src/lib/supabase.ts`, `frontend/tests/e2e/initial-consultant.spec.ts`;
- `scripts/start-local.ps1` (os scripts legados `scripts/Iniciar-VSM.*`, `scripts/Encerrar-VSM.*` e `scripts/README.md` já estavam versionados);
- `supabase/migrations/20261210102000_inclusion_permission.sql`;
- `supabase/migrations/20261210102100_first_consultant_rls.sql`;
- `supabase/migrations/20261210102200_auth_identity_trigger_fix.sql`;
- `supabase/tests/first_consultant.sql`.

Não houve commit ou push. As chaves locais e o código de bootstrap não devem ser incluídos em documentação ou no controle de versão.

## Funcionalidades e aprovações

### Decisões aprovadas

- Constituição 1.1.0 ratificada em 2026-12-09.
- Desenvolvimento local com dados sintéticos autorizado; isso não autoriza publicação ou usuários reais.
- **Primeira entrega funcional formalmente aprovada em 2026-12-10** (recorte de cadastro/autenticação por e-mail e senha, bootstrap protegido do primeiro consultor, Área da Consultoria, logout e retomada de sessão). A especificação e os requisitos aprovados continuam sendo a fonte do negócio; histórias de usuário não concluídas permanecem abertas.

### Implementado e formalmente aceito (recorte local)

- Supabase Auth para cadastro/acesso por e-mail e senha, rejeição de senha incorreta, persistência no recarregamento, encerramento e retomada de sessão.
- Trigger Auth→`identity` e preferência pt-BR, corrigido por migration incremental.
- Bootstrap único e transacional do primeiro consultor, com origem sem concedente e bloqueio de cadastro espontâneo após conclusão.
- RLS nas cinco tabelas do recorte e RPC privilegiada disponível somente a `service_role`.
- UI pt-BR e área inicial da Consultoria exibindo a permissão adicional de incluir consultores.

Arquivos centrais: [backend/app/main.py](./backend/app/main.py), [frontend/src/App.tsx](./frontend/src/App.tsx), [cliente Supabase](./frontend/src/lib/supabase.ts), [migrations](./supabase/migrations/) e [testes SQL](./supabase/tests/).

### Ainda não implementado

OAuth Google (`T042`), recuperação de senha (`T040, T043`), edição de perfil/preferências (`T044, T046`), convites de plataforma e de jornada, hierarquia e revogação delegada completa, clientes, jornadas, participação, matriz geral de autorização (`T030–T032`), áreas dos outros perfis, retenção, exclusão, sucessão, auditoria completa e publicação. Consulte a lista canônica em [tasks.md](./specs/001-fundacao-colaborativa/tasks.md).

## Tarefas, indicadores de progresso e dependências

- **Tarefas**: **26 de 132 concluídas (19,7%)** e **106 pendentes**.
  - Concluídas: `T001–T015, T022, T023, T025, T029, T039, T041, T045, T047–T050` (`T051` permanece pendente por aguardar criação/execução do RED de `T016`).
  - Por fase: Fase 1 `13/13`; Fase 2 `2/8`; Fase 3 `4/17`; Fase 4 (US1) `3/8` (parcial — e-mail/senha/sessão/logout aceito); Fase 5 (US2 primeiro consultor) `4/4` (recorte aceito); Fases 6–13 `0/82`.
- **Checklist de requisitos**: **29 de 36 (80,6%)** atendidos — 7 pendentes (autorizado prosseguir localmente sem alterá-la).
- **Critérios de aceitação (`spec.md`)**: **2 de 76** validados integralmente no recorte local (`AC1`, `AC4`), **1 parcial** (`AC25` — persistência entre sessões para e-mail/senha), **73 pendentes** (`AC2, AC3, AC5–AC24, AC26–AC76`) e `SC-001–SC-016` pendentes.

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

1. **Próxima atividade imediata — Atualização da Constituição para v1.2.0**: formalizar a identidade visual do produto na Constituição (Princípio XVIII, incluindo o azul institucional `#3997F0` e a paleta definitiva), submetendo a proposta à aprovação expressa do responsável pelo produto.
2. **Próxima entrega funcional — Gerenciamento de Clientes e Jornadas** (`T059–T065`, `T024` com RLS e núcleo da matriz de autorização `T030`), a ser iniciada após a ratificação da Constituição v1.2.0.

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

1. [Constituição 1.1.0](./.specify/memory/constitution.md);
2. [especificação](./specs/001-fundacao-colaborativa/spec.md), [plano](./specs/001-fundacao-colaborativa/plan.md) e [tarefas](./specs/001-fundacao-colaborativa/tasks.md);
3. [modelo de dados](./specs/001-fundacao-colaborativa/data-model.md), [matriz de autorização](./specs/001-fundacao-colaborativa/contracts/authorization-matrix.md), [OpenAPI](./specs/001-fundacao-colaborativa/contracts/openapi.yaml), [estratégia de testes](./specs/001-fundacao-colaborativa/contracts/test-strategy.md) e [rastreabilidade](./specs/001-fundacao-colaborativa/contracts/traceability-matrix.md);
4. [estado de testes](./TEST-STATUS.md) e [dívida técnica](./TECHNICAL-DEBT.md);
5. implementação em `backend/app/main.py`, `frontend/src/App.tsx`, `frontend/src/lib/supabase.ts`, migrations e testes referenciados acima.
