# Dívida técnica, riscos e decisões pendentes

**Atualizado:** 2026-12-10. Este registro usa evidências existentes; nenhuma verificação de infraestrutura foi executada para produzi-lo.

## Impedimentos reais para a entrega atual

**Não há impedimento técnico nem de governança bloqueando a próxima etapa**: Pytest, Vitest, Playwright, SQL/RLS e build passaram nas evidências registradas, a primeira entrega funcional foi formalmente aceita em 2026-12-10 e a **Constituição 1.2.0** (Princípios XVIII e XIX) foi ratificada em 2026-12-10.

Antes de iniciar a codificação de **Clientes e Jornadas**, resta apenas adequar os artefatos do incremento `001-fundacao-colaborativa` (`spec.md`, `plan.md`, `tasks.md`) à Constituição 1.2.0 por meio das skills oficiais do Spec Kit para incluir os critérios de identidade visual, Design Tokens incrementais e WCAG 2.2 AA.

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
| Baixa | Build Vite passou com bundle principal de cerca de 509,21 kB, acima do limite de aviso de 500 kB. | Pode afetar carregamento inicial; não impediu o build. Acompanhar quando houver evidência de impacto. | T110, T118. |
| Média | Histórico base das migrations de identidade/cadastro foi aplicado/registrado manualmente; CLI lista as versões, mas replay integral em banco vazio não foi verificado. As três migrations posteriores do onboarding foram aplicadas pela CLI, sem reset. | Risco de reprodutibilidade do banco; não alterar histórico nem executar reset sem autorização. | T022–T025, T029, T110. |
| Média | RLS está habilitada, mas não usa `FORCE ROW LEVEL SECURITY`; owner/superusuário e service role mantêm capacidade privilegiada. O uso de service role no app foi limitado à RPC de bootstrap neste recorte. | Defesa de banco não substitui controle de acesso privilegiado e gestão de secrets. Rever para a implantação, sem bloquear o fluxo local validado. | T029–T032, T107, T111–T112. |
| Média | Playwright e API usam mocks para Auth/API; o fluxo real foi validado manualmente no navegador e formalmente aceito em 2026-12-10, mas ainda falta integração automatizada sem mocks com limpeza controlada. | A experiência real já tem aceite humano; permanece a dívida de automatizar a integração real sem resíduos (`T126`). | T039, T047, T050, T108, T110, T126. |
| Média | Pipeline remoto `VSM CI` (Run #3 `48612076992`) falhou nos jobs `backend` (`test_identity_consultant.py` exige container `supabase_db_vsm-local` ausente no runner) e `frontend` (`test:e2e` sem `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` sintéticos no workflow, enquanto `npm run test` e `npm run build` passaram). | Dívida de integração do CI remoto; não invalida o aceite local nem impede adequação constitucional ou a próxima entrega funcional local, mas deve ser tratada antes de considerar CI verde/publicação. | T013, `../.github/workflows/vsm-ci.yml`. |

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

### Pendências estruturais ainda abertas

- A matriz de autorização geral `T030–T032` permanece pendente. Não generalizar a validação de identidade do onboarding como autorização pronta para clientes e jornadas.
- Algumas tarefas de fases diferentes em `tasks.md` apontam para o mesmo arquivo-alvo (ex.: `T018`/`T075`, `T019`/`T105`/`T128`, `T035`/`T104`, `T036`/`T089`, `T037`/`T096`); observar essa sobreposição ao planejar cada recorte futuro para evitar retrabalho.

## Identidade visual — ratificada na Constituição 1.2.0 (adequação incremental pendente)

O **Princípio XVIII (Identidade Visual e Coerência Semântica)** foi ratificado na Constituição 1.2.0 em 2026-12-10:

- **Azul `#3997F0`** (cor institucional principal) — Gestão e Governança / Alpha proMpto: Conselheiro;
- **Amarelo `#FACC15`** — Criatividade / Alpha proMpto: Criativo;
- **Cinza `#808080`** — Tarefas / Alpha proMpto: Tarefeiro;
- **Branco `#FFFFFF`** — Educação;
- **Laranja `#F97316`** — Pessoas.

**Dívida visual de transição (permite continuidade; a ser tratada incrementalmente na próxima entrega):** a interface já aceita da primeira entrega ([frontend/src/styles.css](./frontend/src/styles.css) e [frontend/src/App.tsx](./frontend/src/App.tsx)) ainda utiliza acentos dispersos em `teal` (`#115e59`, `#134e4a`, `#0f766e`, `bg-teal-800`, `text-teal-800`, `bg-teal-50`) e não possui ainda os Design Tokens centralizados. A migração para Design Tokens e azul institucional `#3997F0` (com contraste WCAG 2.2 AA e diferenciação de cores de estados funcionais) deverá ocorrer incrementalmente junto à adequação do incremento 001 e à entrega de Clientes e Jornadas, sem reabrir o aceite funcional do primeiro recorte.
