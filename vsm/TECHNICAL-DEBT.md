# Dívida técnica, riscos e decisões pendentes

**Atualizado:** 2026-12-11. Este registro usa evidências existentes e a revisão de planejamento com Northflank.

## Impedimentos reais para a entrega atual

**Não há impedimento técnico bloqueando o versionamento das correções do PR #2 (`feat/vsm-gerenciamento-jornadas`) nem o avanço paralelo do Recorte 4 ou da Trilha de Publicação**: o PR #1 foi integrado à `main` (`ccc88f395d13bef38efc595a342c3762d212676a`, `VSM CI #10` `48812697365`, `T142–T144` concluídas), o Recorte 3 (`T024`, `T060`, `T061`, `T063`, `T064`, `T065`, `T140` concluídas; `T030` Parcela B concluída — **45/151 tarefas concluídas**) mantém seu aceite formal de 2026-12-11 preservado, a rodada independente **`VSM-462B4F51`** foi concluída sem falhas observadas ou verificações pendentes dentro do seu escopo, os apontamentos **P2-1 a P2-6** e os 4 achados preventivos estão integrados na branch (`a57f3be41e2c231907b7e6ea2901f4d6e81fc8aa`), e o apontamento **P2-7** (`discussion_r4894167173`) foi resolvido estruturalmente com o modelo canônico `journeysState.ts` + `useReducer` em `JourneysSection.tsx` sob ciclo RED→GREEN (Vitest `36/36`, build `BUILD_EXIT=0`, Playwright `clients-journeys.spec.ts` `6/6`).

**Verificação exploratória transferida para o Recorte 4 (`T151`)**: a validação exploratória no navegador do cenário **P2-3** (consultor associado exclusivamente a uma jornada sem vínculo direto em `client_consultant`, confirmando exibição do cliente no filtro e bloqueio de criação sem alterar permissões diretamente no banco) ficou bloqueada pela ausência de uma segunda conta de consultor no ambiente local; o comportamento está aprovado nos testes automatizados (`JourneysSection.test.tsx` e `journeys_rls.sql`) e sua verificação exploratória fica formalmente transferida para a validação do **Recorte 4 (`T151`)**, quando a inclusão de outros consultores estiver disponível.

**Pontos que exigem aprovação/conferência humana ou verificação antes da liberação do acesso online (`T146`/`T149`/`T150`)**:
1. **Aprovação explícita da política provisória de retenção e verificação do procedimento auditável de exclusão de contas (`T149`)**: o ajuste pontual em `NFR-017F` (`spec.md` / `ADR-10`) foi aprovado em 2026-12-11 preservando a Constituição `1.2.0`, mas a liberação efetiva do acesso online (`T150`) exige a aprovação expressa da política provisória de retenção e dos 8 controles obrigatórios documentados em `T149`.
2. **Conferência visual no painel do Northflank (`T146` / `T117` Parcela A)**: confirmar que a conta está travada no plano `Developer Sandbox` (sem upgrade para `Pay-as-you-go`), verificar tratamento de egress/build minutes excedentes e ativar alertas de faturamento antes do primeiro deploy.
3. **Revisão específica de segurança não confirmada no PR #1 (preservada para a preparação da publicação online)**: a revisão específica de segurança do Codex foi solicitada durante o PR #1, mas não teve execução confirmada. Não bloqueia o desenvolvimento local nem o avanço das próximas tarefas, mas deve ser realizada/compensada durante a preparação da publicação online (junto a `T084`, `T111` Parcela A, `T038` Parcela A e `T149`, antes da liberação em `T150`).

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
| Baixa | Build Vite passou com bundle principal de cerca de 590,37 kB (CSS 20,49 kB), acima do limite de aviso de 500 kB. | Pode afetar carregamento inicial; não impediu o build. Acompanhar quando houver evidência de impacto. | T110, T118. |
| Média | Histórico base das migrations de identidade/cadastro foi aplicado/registrado manualmente no stack local; as 6 migrations anteriores tiveram replay validado em `postgres:17` descartável no `VSM CI #10` (`48812697365`), e `20261211150000_journeys.sql` foi aplicada localmente via CLI sem reset (aguardando execução remota no próximo push autorizado). | Manter disciplina incremental sem reset ou alteração de histórico sem autorização. | T022–T025, T029, T110. |
| Média | RLS está habilitada (inclusive em `client`, `client_consultant`, `journey` e `participation`), mas não usa `FORCE ROW LEVEL SECURITY`; owner/superusuário e service role mantêm capacidade privilegiada. O uso de service role permanece estritamente limitado à RPC de bootstrap (clientes e jornadas operam apenas com token do usuário + chave `anon`). | Defesa de banco não substitui controle de acesso privilegiado e gestão de secrets. Rever para a implantação, sem bloquear o fluxo local validado. | T029–T032, T107, T111–T112. |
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
- A matriz de autorização geral `T030–T032` concluiu as **Parcelas A (Clientes) e B (Jornadas)** em `backend/app/security/authorization.py`; a Parcela C (perfis Governança/Operacional e permissão adicional completos) permanece pendente. Não generalizar o recorte atual como autorização integral de áreas Governança/Operacional ou delegação completa.
- Algumas tarefas de fases diferentes em `tasks.md` apontam para o mesmo arquivo-alvo (ex.: `T018`/`T075`, `T019`/`T105`/`T128`, `T035`/`T104`, `T036`/`T089`, `T037`/`T096`); observar essa sobreposição ao planejar cada recorte futuro para evitar retrabalho.

## Identidade visual — Recorte 1 encerrado e formalmente aceito (`T133–T138`)

O **Princípio XVIII (Identidade Visual e Coerência Semântica)** foi aplicado às interfaces existentes no Recorte 1 (`T133–T138`), **formalmente aprovado em 2026-12-10** após os cinco testes manuais no navegador:

- **Fonte única centralizada**: `frontend/src/styles/tokens.css` (paleta institucional `#3997F0`, `#FACC15`, `#808080`, `#FFFFFF`, `#F97316`, variantes acessíveis WCAG 2.2 AA e 5 estados funcionais independentes) com paridade verificada automaticamente contra `frontend/src/styles/tokens.ts`.
- **Componentes reutilizáveis mínimos**: `Button`, `FormField`, `Card`, `StatusBanner` e `Badge` em `frontend/src/components/ui/` + `frontend/src/lib/utils.ts`.
- **Valores `teal` legados removidos** de `frontend/src/styles.css` e `frontend/src/App.tsx`.
- **Limites preservados**: o aceite visual do Recorte 1 **não declara conformidade integral com WCAG 2.2 AA** (novas telas dos Recortes 2/3 e revisão integral `T121` permanecem pendentes) nem conclusão integral do incremento.
