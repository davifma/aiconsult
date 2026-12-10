# Continuidade do desenvolvimento VSM

**Atualizado:** 2026-12-10  
**Escopo:** desenvolvimento local, dados sintéticos; sem usuários reais.

## Estado atual

O incremento vigente é a fundação colaborativa (`001-fundacao-colaborativa`), alinhada à Constituição **`1.2.0`** (19 princípios).

- **Primeira entrega funcional (formalmente aceita em 2026-12-10, preservada sem reabertura)**: cadastro/autenticação por e-mail e senha, configuração protegida do primeiro consultor, identidade, cadastro de consultor, permissão inicial, Área da Consultoria, persistência no recarregamento, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login.
- **Recorte 1 — Identidade visual e Design System incremental (`T133–T138` concluídas e formalmente aceitas em 2026-12-10)**: Design Tokens centralizados com fonte única em `frontend/src/styles/tokens.css` (paridade automatizada com `tokens.ts`), paleta institucional (`#3997F0` principal) + variantes acessíveis WCAG 2.2 AA + 5 estados funcionais independentes, 5 componentes reutilizáveis mínimos (`Button`, `FormField`, `Card`, `StatusBanner`, `Badge`) e adequação visual das telas existentes com remoção integral dos `teal` legados. Evidências automatizadas (`Vitest 7/7`, `Playwright 6/6`, `build GREEN`) e os cinco testes manuais (identidade visual institucional, navegação por teclado e foco visível, mensagens de erro independentes de cor, Área da Consultoria e responsividade) foram **formalmente aprovados pelo responsável pelo produto em 2026-12-10** ("Os cinco testes manuais funcionaram. Aprovo a identidade visual e o encerramento da T138.").

**Escopo dos aceites:** a aprovação da primeira entrega refere-se exclusivamente ao primeiro recorte funcional local, e o aceite visual do Recorte 1 (`T138`) refere-se exclusivamente às telas existentes adequadas — **nenhum deles declara conformidade integral com WCAG 2.2 AA nem conclusão integral de histórias de usuário ou do incremento**.

A conta inicial sintética configurada localmente pelo usuário permanece preservada; não recriar a conta inicial nem reinicializar o banco de dados. A interface local pode ser avaliada em [http://127.0.0.1:5173](http://127.0.0.1:5173).

## Integração Spec Kit e ambiente de agentes

Em 2026-12-10, com autorização expressa, a integração do GitHub Spec Kit foi migrada de `copilot` para `agy` (Antigravity) por meio de `specify integration switch agy --script ps` (sem `--force` e sem `--refresh-shared-infra`). As 9 skills oficiais (`speckit-analyze`, `speckit-checklist`, `speckit-clarify`, `speckit-constitution`, `speckit-converge`, `speckit-implement`, `speckit-plan`, `speckit-specify`, `speckit-tasks`) estão disponíveis em `.agents/skills/`, com `Integration status: OK`. Na mesma data, a Constituição foi atualizada para a versão `1.2.0` (incorporando os Princípios XVIII e XIX) e os quatro templates personalizados em `.specify/templates/overrides/` foram sincronizados, preservando integralmente os 17 princípios anteriores, as especificações, os aceites existentes e o histórico Git.

## Git e alterações pendentes

Últimos commits em `main` (alinhada com `origin/main` antes dos artefatos de adequação 1.2.0 e do Recorte 1):
- `d4a93a8` — `docs(vsm): atualizar constituicao para v1.2.0` (2026-12-10);
- `9d663d7e3026bc83386a8b852618ee2228300f6f` — `chore(vsm): migrar integracao do Spec Kit para Antigravity` (2026-12-10);
- `af0a9e82e348253ac238f92a73a76f366214cd7f` — `feat(vsm): entregar e validar configuracao do primeiro consultor` (2026-12-10).

Alterações locais ainda não versionadas (Recorte 1 `T133–T138` encerrado e aceito + correção de `F1` + correção pontual de `VSM CI` / `F6`):
- Recorte 1 (Design System incremental, adequação visual e testes): `frontend/src/styles/tokens.css`, `frontend/src/styles/tokens.ts`, `frontend/src/styles.css`, `frontend/src/lib/utils.ts`, `frontend/src/components/ui/{Button,FormField,Card,StatusBanner,Badge}.tsx`, `frontend/src/App.tsx`, `frontend/tests/unit/design-system/tokens.test.ts`, `frontend/tests/e2e/visual-accessibility.spec.ts`;
- Pipeline CI (`T013` / `F6` — autorizado excepcionalmente na raiz do repositório pai): `../.github/workflows/vsm-ci.yml`;
- Rastreabilidade, checklist e preparação `F1`: `specs/001-fundacao-colaborativa/tasks.md`, `specs/001-fundacao-colaborativa/checklists/requirements.md`;
- Documentos de continuidade: `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md`.

Não houve commit ou push. A correção de `../.github/workflows/vsm-ci.yml` aguarda execução efetiva no GitHub Actions após push (não declarar o CI aprovado antes do resultado remoto). As chaves locais e o código de bootstrap não devem ser incluídos em documentação ou no controle de versão.

## Funcionalidades e aprovações

### Decisões aprovadas

- Constituição 1.0.0 e 1.1.0 ratificadas em 2026-12-09; **Constituição 1.2.0** (incorporação dos Princípios XVIII e XIX) aprovada e ratificada em 2026-12-10.
- Desenvolvimento local com dados sintéticos autorizado; isso não autoriza publicação ou usuários reais.
- **Primeira entrega funcional formalmente aprovada em 2026-12-10** (recorte de cadastro/autenticação por e-mail e senha, bootstrap protegido do primeiro consultor, Área da Consultoria, logout e retomada de sessão). A especificação e os requisitos aprovados continuam sendo a fonte do negócio; histórias de usuário não concluídas permanecem abertas.
- **Recorte 1 (Identidade visual e Design System incremental — `T133–T138`) formalmente aprovado em 2026-12-10** após os cinco testes manuais no navegador; preserva integralmente o aceite funcional anterior e não declara conformidade integral com WCAG 2.2 AA nem conclusão do incremento.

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

- **Tarefas**: **32 de 141 concluídas (22,7%)** e **109 pendentes**.
  - Concluídas: `T001–T015, T022, T023, T025, T029, T039, T041, T045, T047–T050` (preservadas) + **`T133–T138`** (Recorte 1 encerrado e aceito).
  - Por fase/recorte: Fase 1 `13/13`; Fase 2 `2/8`; Fase 3 `4/17`; Fase 4 (US1) `3/8` (parcial); Fase 5 (US2 primeiro consultor) `4/4` (recorte aceito); **Recorte 1 (`T133–T138`) `6/6` (concluído e aceito)**; Fases 6–13 (`T051–T132`, `T139–T141`) `0/85`.
- **Checklist de requisitos**: **34 de 42 (81,0%)** atendidos — 8 pendentes (`L64` permanece aberta por aguardar validação de Design Tokens/WCAG 2.2 AA em Clientes e Jornadas e revisão integral `T121`).
- **Critérios de aceitação (`spec.md`)**: **85** no total — `AC1` e `AC4` validados com aceite humano no 1º recorte (`AC25` parcial); `AC77`, `AC78`, `AC81`, `AC82` e a parcela da interface existente de `AC79`, `AC80`, `AC83` e `AC84` validados com aceite visual humano no Recorte 1 (sem declarar conformidade integral WCAG 2.2 AA); demais critérios e `SC-001–SC-020` pendentes.
- **Achados de `/speckit-analyze`**:
  - `F1` (**corrigido em 2026-12-10**): dependências por parcela explicitadas em `T024`, `T030`, `T061`, `T062`, `T063`, `T065`, `T139` e `T140`, garantindo execução, teste e aceite independentes do Recorte 2 (Clientes) antes do Recorte 3 (Jornadas);
  - `F4` (deslocamento legado de `AC11–AC63` na matriz): preservado para reconciliação em `T106` antes de `T141` (`/speckit-converge`);
  - `F6` (correção pontual aplicada em `../.github/workflows/vsm-ci.yml` em 2026-12-10): **aguarda execução efetiva no GitHub Actions após push**; não declarar aprovado antes do resultado remoto.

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

1. **Versionamento do Recorte 1** (mediante autorização expressa de commit/push).
2. **Recorte 2 — Gerenciamento de clientes** (`T059`, `T061` Parcela A, `T024` Parcela A, `T030` Parcela A, `T062`, `T065` Parcela A, `T139`), independente de Jornadas e reutilizando o Design System aprovado no Recorte 1.
3. **Recorte 3 — Gerenciamento de jornadas** (`T060`, `T061` Parcela B, `T024` Parcela B, `T030` Parcela B, `T063`, `T064`, `T065` Parcela B, `T140`).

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
