# Estado de testes e verificações

## 27/12/2026 — Rodada operacional pré-4.1C (orquestração stdlib Windows + calibração real `agy`)

- **Correção `secret-scan` (PR14 `ab47d60`):** RED confirmado em `python -B vsm/scripts/security/secret_scan.py` (código 1, falso positivo sintético `private_key_block` em `vsm/scripts/test_orquestracao.py:606`). Revisão arquitetural manteve `secret_scan.py`, `vsm-ci.yml` e proteções intactos, montando o marcador sintético em tempo de execução no teste. Pós-correção: **GREEN** em `python -B vsm/scripts/security/secret_scan.py` (código 0, zero achados) e regressão **GREEN (`13/13`, código 0)** em `python -B vsm/scripts/test_orquestracao.py`.
- **RED → GREEN sintético (`python -B scripts/test_orquestracao.py`):** RED confirmado antes de cada correção (incluindo slugs literais `gemini-4-carbon-low/medium/high`, rejeição de `carbon-low` isolado e preflight local sem segunda aprovação humana); após correções, **GREEN (`13/13`, código 0)** em diretórios temporários descartáveis sem contato com o repositório original nem rede externa.
- **Calibração ponta a ponta real (`python -B scripts/test_orquestracao.py --real`):** **GREEN (`2/2` chamadas reais, código 0)** com `C:\Users\davif\.gemini\bin\agy.exe` autenticado pela conta (sem chaves de API, sem ferramentas, sem subagentes, em cópia temporária descartável, `gemini-4-neon-low`):
  - Curta: `4.292 s` (parede `7.562 s`), `11.709` tokens (`11.671` entrada / `38` saída), `status=SUCCESS`, `denied_actions=[]`, resposta `"OK"`.
  - Contexto redundante equivalente: `4.139 s` (parede `7.718 s`), `12.554` tokens (`12.518` entrada / `36` saída), `status=SUCCESS`, `denied_actions=[]`, resposta `"OK"`.
  - Comparação honesta: `-845` tokens (`-6,73%`); tempo no envelope `+0.153 s` (`+3,7%`, dentro do ruído de rede; parede `-0.156 s`).
- **Limites:** a calibração real cobriu exclusivamente pedido trivial sem ferramentas; não executa skills de produto nem GitHub Actions; sem alteração de produto, specs, skills, workflows ou repositório original; sem reexecução de suítes de produto já aprovadas.

## 15/12/2026 — Validação isolada com Supabase Auth real (4.1B, T154/T156 concluídas `[x]`)

- **Validação isolada (`frontend/validate-local-session.mjs`):** **PASS (`1/1`)** com `postgres:17.12.0.006` (`tmpfs`), `gotrue:v2.199.0` em loopback, `@supabase/supabase-js` e `sessionRecovery.ts` reais contra `GET /api/journeys` controlado (`401 → 200`, `attempts: 2`), confirmando `sub` e `session_id` no JWT real, rotação de token e preservação de conta/sessão, com limpeza automática de containers e rede em `finally` e sem contato com o banco do VSM.
- **Limites:** endpoint `GET` controlado (sem `PATCH` real nem FastAPI/RLS nessa execução); validação executada com script temporário fora da árvore do produto (`frontend/validate-local-session.mjs`); cobertura de acessibilidade limitada aos cenários testados, sem certificação integral WCAG; não repete suítes anteriores; os dois cenários não nomeados do relato manual de 15/12 permanecem apenas como lacuna de registro.

## 15/12/2026 — Correção 401 em leitura (4.1B, T154/T156 abertas)

- **Tester independente (candidata 3 final apta):** base reproduziu 2 falhas e 1 aprovação; na candidata 3 final, **3/3 E2E** pós-edição sob filtro (`session-recovery.spec.ts`: uma renovação, PATCH único, expiração definitiva voltando ao login) e **13/13 sondas sintéticas em Chromium** (trocas de conta `A→B` e de sessão `A→A2`, rotação válida, cancelamento e 403).
- **Antigravity:** build aprovado, **Vitest 83/83** (7 arquivos, incluindo 23/23 em `sessionRecovery.test.ts`) e **Playwright 35/35** (Chromium, 2 workers).
- **Limitações e pendências:** todas as evidências acima usam respostas simuladas e dados sintéticos; validação autenticada com Supabase real pendente; os dois cenários pendentes do relato manual original seguem sem identificação; sem novo aceite humano.

## 15/12/2026 — Rodada manual da 4.1B

Davi aprovou a experiência apresentada e adiou os resumos da Visão geral (DP-004). O tester confirmou login e reentrada, rotas e recarga das cinco telas, histórico do navegador entre Jornadas e Meu perfil, persistência de Clientes, filtros, convites e restrições da nova conta. Sem rolagem horizontal a 1280 px. Em Clientes, Cancelar restaurou o foco e Esc manteve o cadastro aberto. O relato menciona dois cenários pendentes sem identificá-los.

Falha intermitente com filtro de cliente ativo. A edição persistiu, mas a lista falhou mesmo após nova tentativa. O log local mostra PATCH de Jornada 200, GET de Jornadas 401, sessão 200, GET de Jornadas 401 e sessão 401. Após novo login, consulta e filtro funcionaram. A sequência não comprova a causa da rejeição. Investigar a renovação da sessão e o tratamento de 401 na leitura, sem repetir a gravação.

## 14/12/2026 — Paginação T155 e navegação T154/T156

- O Antigravity executou speckit-implement em cópia isolada. Na paginação, 12 falhas iniciais mostraram que a API ignorava os parâmetros e aceitava limites inválidos. A revisão do Codex detectou que a serialização também removia datas nulas de convites. Dois testes reproduziram essa regressão. A correção preserva os campos explícitos dos itens e omite somente os metadados não fornecidos. Passaram 17 testes de paginação e 27 de regressão. O Codex repetiu quatro verificações de autorização e contrato legado com sucesso.
- Na apresentação, dois testes falharam antes da implementação. O Antigravity confirmou build, 60 testes Vitest e 30 cenários Chromium. O Codex detectou a substituição dos dois cenários do diretório. Foram restaurados em consultants-directory.spec.ts com conteúdo conferido contra a versão anterior e passaram em execução separada. Total de 32 cenários com respostas simuladas.
- A paginação acontece em memória na camada de negócio sobre as linhas autorizadas já retornadas. Não houve alteração de banco. A publicação, o aceite humano das novas telas e a validação integral de acessibilidade permanecem separados dos resultados automatizados.

## 14/12/2026 — Consultores, parcela de T154 e T156 e leitura autorizada T168

Davi aceitou a parcela Consultores e autorizou a continuidade. O aceite não incluiu um relatório por cenário, portanto não acrescenta resultados de testes específicos às evidências abaixo.

- RED confirmado antes do produto. RPC ausente, seis respostas 404, componente ausente e tela inacessível. A página inicial consultava a lista de convites. As verificações de negação SQL passaram a exigir o erro de permissão específico para não capturar a falha da própria asserção.
- Dados. A primeira projeção separava o convite antigo do cadastro aceito. Lista e detalhe agora usam a mesma projeção autorizada por emissor, com vínculo ao aceite comprovado e chave histórica. A migração 20261214210000 foi validada em transação e aplicada somente no Supabase local, sem alterar tabelas ou colunas. consultants_directory_rls.sql passou com ROLLBACK, incluindo acesso cruzado, contagens, paginação e chave anterior ao aceite.
- Negócio. Antigravity obteve 6/6 em test_consultant_directory.py. Codex obteve 21/21 no conjunto de diretório, convites e configuração inicial, incluindo esses seis. No Windows foi necessário usar UTF-8 no processo Python para enviar o SQL ao Docker. FastAPI em processo devolveu 401 nas duas rotas sem sessão e 422 para página zero, tamanho 101 e filtro inválido. Contrato de leitura revisado contra OpenAPI 0.2.6. O aviso de depreciação do TestClient permanece.
- Apresentação. A perda de filtro ao reabrir a área foi corrigida na navegação. O tratamento de conflito 409 passou a remover o link correspondente e atualizar o diretório. Corrigidos também o mock que interceptava detalhes, datas vencidas nas fixtures e variante de Badge. Antigravity obteve build aprovado, 59/59 Vitest e 30/30 Chromium com APIs simuladas. Codex confirmou igualdade de fontes e testes com a cópia revisada, build, 13/13 Vitest e 3/3 Chromium selecionados (histórico e 360 px, navegação, conflito). Vite ainda alerta sobre bundle acima de 500 kB.
- Após reinício local pelos scripts oficiais em 14/12/2026, /consultores retornou 200. GET /api/consultants e detalhe por chave sintética retornaram 401 sem sessão em 8000 e 5173, resolvendo o 404 anterior. PostgreSQL manteve a migração 20261214210000. O fluxo autenticado da nova página com banco real, a inspeção visual humana e a validação integral de acessibilidade permanecem pendentes. A rodada selecionada não resolve a dívida anterior de contagem global em banco populado.

**14/12/2026 — Aceite de Jornadas.** Após o reteste independente bem-sucedido, Davi aprovou a parcela Jornadas da 4.1B e autorizou avançar para Consultores. O aceite atualiza as pendências anteriores de Jornadas e não encerra a 4.1B.

## 14/12/2026 — Reaplicação do filtro de Jornadas (4.1B, T154/T156, regressão T061 B, FR-035A)

- Antes da correção, Davi relatou sucesso pessoal. O tester confirmou em desktop navegação, recarga, histórico, persistência e edição de clientes e jornadas, preservação do filtro entre telas, recusa de e-mail incorreto, aceite do mesmo convite com identidade correta sem heranças e revogação de outro. Sem confirmação de e-mail local. Cliente e jornada fictícios inativados pelo tester, conta fictícia mantida ativa.
- Reprodução independente com Chromium e respostas sintéticas. Reaplicar por selectOption emitiu change e ocultou a jornada sem novo GET. Teclado e clique seguido de Enter não emitiram change ao repetir o valor. Sem teste exclusivamente com mouse. A repetição podia inclusive abortar uma consulta de detalhes e limpar o editor. FILTER_CHANGED invalidava a lista, mas a dependência do efeito continuava igual. As recargas explícitas incrementam refreshTick e as trocas reais mudam o cliente. Nenhuma indicação de causa em banco ou API.
- RED confirmado em 3 testes Vitest e 1 Playwright. Na apresentação, JourneysSection ignora o mesmo valor antes de cancelar a consulta e journeysState mantém o estado na ação redundante. GREEN pelo Antigravity na cópia isolada com 22/22 Vitest de Jornadas, 16/16 Playwright de Clientes e Jornadas e build aprovado. Codex confirmou os quatro arquivos, os três novos testes unitários e a reprodução após correção. A lista ficou visível sem novo GET ou carregamento preso. Sem repetição integral de suítes nessa execução.
- Reteste manual posterior relatado pelo tester no VSM local em desktop. Ao reaplicar o mesmo cliente, a lista permaneceu visível sem travar. O filtro foi preservado ao visitar Clientes e voltar. Passaram também login, navegação, recarga, Voltar/Avançar, destaque da área ativa, cadastro, consulta e edição de clientes e jornadas, com persistência do cliente após recarga. O convite recusado por e-mail incorreto pôde ser aceito com o e-mail correto após logout. A conta não herdou acesso aos clientes ou jornadas existentes nem permissão para convidar. O link de outro convite revogado ficou bloqueado. Cliente e jornada fictícios foram inativados. A conta de teste permaneceu ativa. O ambiente local dispensou confirmação por e-mail.

## 14/12/2026 — 4.1B, parcela Jornadas (US3, T154/T156, FR-035/A, AC86–87)

- RED do Antigravity com três falhas e um cenário de proteção sem sessão aprovado. Dois casos falharam pelo link ausente. O outro excedeu o limite de inicialização e o Codex confirmou separadamente a presença indevida do título de Jornadas na raiz.
- Revisão na apresentação. A raiz montava Jornadas e consultava clientes sem necessidade. A rota /jornadas passou a carregar o componente sob demanda com a mesma lista autorizada usada por Clientes. A consulta é cancelada ao retornar à raiz. A revisão identificou que uma falha de clientes deixava a criação indisponível sem explicação em Jornadas. O teste adicional com 503 sintético reproduziu o alerta ausente. O Antigravity corrigiu o aviso na composição da tela, mantendo visíveis as jornadas disponíveis. JourneysSection, journeysState, APIs, regras, permissões e banco preservados.
- GREEN na cópia isolada pelo Antigravity com build, Vitest 55/55 e Playwright Chromium 26/26. Codex confirmou o resultado gravado, a igualdade dos sete arquivos de código e testes, build local e Playwright T154 9/9, incluindo acesso direto, recarga, histórico, filtro, 360 px e falha parcial. O pacote principal tem 584,57 kB e permanece o aviso do Vite. HTTP 200 em /jornadas e /health locais. Testes com APIs simuladas. A validação autenticada real desta parcela está pendente. Sem reexecução de backend nesta alteração visual.

**14/12/2026 — Aceite humano.** Davi aprovou explicitamente a parcela Clientes da 4.1B e autorizou a separação de Jornadas. O aceite se restringe a Clientes e atualiza os registros anteriores de validação pendente.

## 4.1B — Validação pessoal e independente posterior à entrega local

- Davi relatou sucesso no teste pessoal. O tester informou Playwright Chromium 21/21 com respostas simuladas, Vitest 55/55 e Pytest 55 aprovados (um após redirecionar temporários), com sete bloqueados pelo acesso ao Docker. Login real e consultas de sessão, clientes, jornadas e convites retornaram HTTP 200.
- Em seguida, o tester validou manualmente em desktop a navegação, recarga, histórico, destaque da página ativa e posição de Novo cliente. Cadastrou, consultou e editou um cliente fictício com persistência após recarga, criou e editou jornada vinculada e confirmou o filtro ao retornar. O mesmo convite rejeitou o e-mail incorreto e foi aceito após sair e entrar com o correto, sem mensagens contraditórias. Outro link foi bloqueado após revogação. O ambiente local dispensou confirmação por e-mail. A avaliação visual manual foi apenas em desktop.
- Estado informado pelo tester após o roteiro: cliente e jornada fictícios inativos, conta fictícia ativa sem acesso aos clientes e jornadas preexistentes nem permissão de convidar consultores. Nenhuma limpeza adicional realizada.
- Verificação independente do Codex com Docker local acessível: dos sete testes PostgreSQL, seis passaram (inclusive isolamento de clientes e jornadas, convites e procedimento transacional de T149). Falha reproduzida em test_consultant_registration_is_distinct_and_optional. Contagens globais pressupõem banco vazio, conforme TECHNICAL-DEBT.md. Resultado combinado de execuções distintas: 61 aprovados e 1 falha em Pytest. O acesso do processo do tester ao Docker não foi revalidado.

## 14/12/2026 — 4.1B, parcela Clientes de T154 e T156 (US3, FR-025, FR-035/A, AC86–87)

- Antigravity CLI, cópia isolada, checklist 49/58 com continuidade explicitamente autorizada. RED Playwright com 3 falhas e 1 aprovação. Dois cenários não encontraram o link Clientes. A primeira navegação excedeu o tempo de inicialização. Em reprodução independente, Codex confirmou o título Clientes autorizados ainda presente na raiz (esperado 0, encontrado 1).
- Revisão de apresentação (XX e XXI). A montagem de ClientsSection alimentava Jornadas. O hook useAuthorizedClients concentra a leitura autenticada, cancela requisições obsoletas e mantém a lista fora da montagem da tela. O componente pai é recriado por identidade. Na revisão foi removida a leitura duplicada e preservado o código de JourneysSection e journeysState. O roteamento usa History API, Activity e carregamento sob demanda. Sem alteração de API, regras ou tabelas.
- Antigravity executou build e Vitest 55/55. Codex confirmou build e chunk separado de Clientes (8,60 kB). Permanece o aviso de bundle principal acima de 500 kB. Na regressão independente, Playwright 19/21. Dois testes pressupunham telas simultâneas (convite sem herança e nome longo em 360 px). O Antigravity atualizou os caminhos mantendo as asserções de acesso e medindo largura nas duas telas. Codex revalidou os dois (2/2).
- Após expiração do limite de uma sessão do CLI, nova execução completa pelo Antigravity em Chromium com 21/21 aprovados. Codex verificou o resultado gravado e a igualdade dos dez arquivos incorporados. Cobertura de /clientes, F5, Voltar/Avançar, filtro, criação, edição, ausência de sessão, convites e responsividade. APIs simuladas e dados sintéticos. HTTP 200 local em /clientes e /health, sem validação autenticada com persistência real nesta rodada. Aceite humano pendente.

**14/12/2026 — Antigravity CLI 1.5.30, canal da conta.** Validação isolada em .vsm-runtime com Gemini 4 Hydrogen Low. Controle negativo com ação de terminal negada apesar de status SUCCESS e saída 0. Com permissão temporária específica, o CLI executou 1 teste Python sintético com sucesso, devolveu CHECK-343378 igual à execução independente e gerou o marcador de execução. A skill speckit-implement (SHA-256 idêntico ao original) foi descoberta e invocada pelo CLI. O evento de pré-requisitos e o relatório identificaram a feature sintética 001-prova-8377 e checklist 2/3 com uma pendência. Parada esperada antes da etapa 3. Nenhuma execução de produto. A conta mostrou cotas semanais e de cinco horas, sem indicar o nome do plano.

**14/12/2026 — Comunicação Codex–Antigravity.** Produto pausado. Na rodada anterior, o Codex aplicou as instruções de speckit-tasks e speckit-implement e editou tasks.md. A execução dessas skills pelo Antigravity ainda precisa ser demonstrada. No SDK 0.1.24, uma sonda isolada com AgentBehavior.MINIMAL e ferramenta local sem parâmetros confirmou chamada e retorno de desafio aleatório (DESAFIO OK). O executor permanente ainda não dispõe desse teste. Após respostas 503, dois pedidos de correção ao Antigravity retornaram 429, com limite diário gratuito confirmado no segundo. Retomar após renovação da cota, validar o executor e a delegação do Spec Kit antes da 4.1B.

**14/12/2026 — T154, parcela Clientes.** Pré-requisitos do Spec Kit confirmados, checklist 49/58 com continuidade autorizada. Um diagnóstico sintético respondeu OK. Três pedidos RED com contexto progressivamente menor expiraram em 600 s cada. Observados HTTP 503 por alta demanda e chamadas de função inválidas nas tentativas do SDK. Sem patch retornado, sem execução de testes do produto, sem RED confirmado. O executor com FINISH permite produzir patches, sem executar testes diretamente.

**Última evidência automatizada de backend/SQL/RLS, scripts e container registrada:** 2026-12-12, **Recorte 4 — Entrega 4.1 + Revisão de Segurança (`feat/vsm-inclusao-consultores`)**: RED → GREEN com migration incremental `20261212150000_platform_invitations_security_hardening.sql` aplicada sem reset (`9/9` migrations iguais — H1 `IS DISTINCT FROM` contra NULL bypass, H2 revogação de `SELECT` em `token_hash` + exigência de `inclusion_permission` ativa na RLS, M1 bloqueio de reativação silenciosa de desativados/deleted, L1/L2 advisory lock em `accept`) + ajustes em `platform_invitation_service.py` (L3/L8), `platform_invitations_rls.sql` GREEN com `ROLLBACK` (15 asserções reais no PostgreSQL) e **Pytest `7/7` GREEN** (`test_platform_invitations.py` 7/7; regressões `test_journeys.py` 7/7 e `test_clients.py` 7/7 preservadas).  
**Última evidência automatizada de frontend registrada:** 2026-12-12, **Recorte 4 — Entrega `4.1A` (`T152`, `T167` e `T153` concluídas `[x]` e formalmente aceitas + hardening M2/L4–L7, branch `feat/vsm-inclusao-consultores`)**: **Vitest `53/53` GREEN** (`tokens.test.ts` 6/6 + `PlatformInvitationsSection.test.tsx` 12/12 + `App.test.tsx` 16/16 + `JourneysSection.test.tsx` 19/19), build TypeScript/Vite GREEN (`BUILD_EXIT=0`, CSS `20,66 kB`, JS `615,04 kB`) e **Playwright Chromium `platform-consultants.spec.ts` `4/4` GREEN** (`initial-consultant` 1/1, `visual-accessibility` 5/5 e `clients-journeys` 6/6 preservados). Ambiente local verificado (`FRONTEND_HTTP=200`, `BACKEND_HTTP=200`).  
**Última evidência remota de CI registrada:** 2026-12-12, **`VSM CI` Run `49015264702`** (PR #5 integrado à `main` em `f1eb701f6c6b6dccc5ea2ebf53a42654786ae0c7`, cabeça `4c25c2c`) — jobs `backend` (29s, 10 migrations + Pytest + RLS + Docker build) e `frontend` (1m, Vitest `55/55` + build + Playwright `17/17`) 100% aprovados; re-revisão do Codex concluída sem apontamentos ("Didn't find any major issues") após resolução dos 3 P2s (`discussion_r4900076170`, `discussion_r4900076173`, `discussion_r4900120391`).  
**Última evidência manual registrada:** 2026-12-12, **aceite humano formal da Entrega `4.1A` (`T153` concluída `[x]`)** — o responsável pelo produto confirmou o sucesso dos testes manuais no ambiente local (`http://127.0.0.1:5173`) e concedeu aceite humano explícito da Entrega `4.1A` (`F01`–`F06`), registrando separadamente a dívida do produto `DP-003` (sem bloqueio; preservando `DP-001` e `DP-002`). Todos os aceites anteriores permanecem integralmente preservados (1ª entrega funcional, Recorte 1 `T138`, Recorte 2 `T139`, reteste pós-`T142–T144`, Recorte 3 `T140`, rodadas independentes `VSM-462B4F51` e `VSM-FA4C26AD`, e transferência da verificação exploratória de `P2-3` para US5 `FR-018`/`T066–T073`). As Entregas `4.1B`–`4.3` e `T151` permanecem pendentes.

## Últimos resultados registrados

### 2026-12-12 — Executor Codex e Antigravity (ferramentas de desenvolvimento)

O SDK local recebeu dois pedidos sintéticos independentes pelo executor. Na primeira configuração houve `AntigravityExecutionError` sem causa específica confirmada. Com a lista explícita restrita a `FINISH`, o Antigravity produziu o teste e depois o patch de implementação. O Codex executou em memória o teste de dobro de 3 e confirmou RED (3 em vez de 6, saída 1). Após revisar o patch, confirmou GREEN para 3, 0 e −4 (3/3, saída 0). Sem dados reais ou arquivos de exemplo no projeto. A evidência cobre autenticação, delegação e revisão de patches sintéticos. O ciclo com uma tarefa de produto e a devolução de uma correção real continuam sem validação. Sem alteração de aceite ou progresso funcional.

| Verificação | Resultado registrado | Escopo e limites |
|---|---|---|
| Pytest (Recorte 4 — Entrega 4.1 + regressão Jornadas e Clientes) | **20 passaram** (`test_platform_invitations.py` 6/6 + `test_journeys.py` 7/7 + `test_clients.py` 7/7); 1 aviso de depreciação Starlette/HTTPX *(demais suítes preservadas e aprovadas em `VSM CI #10`)* | Valida `T027` Parcela A (`platform_invitations_rls.sql` 12 asserções com `ROLLBACK`), `T030` Parcela C parcial (`PlatformInvitationAction`), `T057` (`/api/invitations/platform*` sem `service_role`, hash SHA-256, vínculo de identidade, revogação pelo emissor, bloqueio de reuso/expirado/revogado, não herança de clientes/jornadas/permissão adicional) e regressão de jornadas e clientes. |
| Container Docker backend (`T142` — validação local real) | **Aprovado** (`BUILD_EXIT=0`, contexto `96,63 kB`, imagem `227 MB`, porta alternativa `18000:8000`, `--memory=512m`) | Execução real como usuário não-root `uid=10001(vsm)`, consumo de `37,16 MiB / 512 MiB (7,26%)`, `GET /health` HTTP `200` com `version`/`environment`, `/api/session` e `/api/clients` HTTP `401` sem Supabase local, ausência de `tests`/`.env`/credenciais na imagem e cleanup integral. |
| Vitest (suíte completa) | **51 passaram** (`tokens.test.ts` 6/6 + `PlatformInvitationsSection.test.tsx` 11/11 + `App.test.tsx` 15/15 + `JourneysSection.test.tsx` 19/19) | Suíte completa de frontend: tokens/contraste/ausência de `teal`, convites de plataforma (`4.1` + `4.1A` `F02a`–`F02d`, `F03a`–`F03b` + `F06a`/`F06b` sob tempo controlado `24 h` e `720 h`), sessão/P2-1/P2-2 + aceite de convite (`F04a`/`F04b`, `F05a`/`F05b`) e matriz assíncrona de `JourneysSection.tsx`/`journeysState.ts`. |
| Playwright Chromium (regressão focalizada Entrega `4.1A` + suíte preservada) | **`initial-consultant.spec.ts` 1/1 + `platform-consultants.spec.ts` 4/4 + `visual-accessibility.spec.ts` 5/5 passaram (`10/10`, `14,0s`)** *(demais testes — `clients-journeys` 6/6, `foundation` — preservados)* | Valida `T152`/`T167`/`T153` (`F01` em `360x800` e `1280x800` sem `overflow-x-hidden`/`clip`, `F02`/`F03`, `F04`/`F05` aceite com e-mail errado/correto sob `StrictMode` e `F06` expiração com página aberta via `page.clock`) e regressão de autenticação e identidade visual. |
| Navegador Chromium real com contexto persistente (sem mocks, 2026-12-11) | **Aprovado** (`PHASE_A_LOGIN_AND_CLIENTS=OK`, `REAL_BROWSER_FOCUS_MOBILE_375=OK inViewport=true`, `REAL_BROWSER_FOCUS_DESKTOP_1280=OK inViewport=true`, `PHASE_A_F5_RESTORE=OK`, `Encerrar-VSM.ps1` `exit 0` → `Iniciar-VSM.ps1 -NoBrowser` `exit 0`, `PHASE_C_PREEXISTING_SESSION_AFTER_RESTART=OK`, `PHASE_C_REVOKED_SESSION_CLEAN_LOGIN=OK`, `PHASE_C_RELOGIN=OK`, `PHASE_C_LOGOUT=OK`) | Executado contra o stack real (`Vite 5173 → FastAPI 8000 → Supabase Auth 54321 → PostgreSQL 54322`) usando `launchPersistentContext` antes e depois da reinicialização normal do ambiente pelos scripts, com limpeza integral da conta e clientes temporários (dados existentes do usuário 100% preservados). Não substitui a automação permanente `T126`. |
| SQL/RLS | **`platform_invitations_rls.sql` passou** em 2026-12-11 (12 asserções com `ROLLBACK`); `journeys_rls.sql`, `clients_rls.sql`, `authorization.sql` e `first_consultant.sql` aprovados localmente | PostgreSQL/Supabase local real com `ROLLBACK` (zero dados residuais) cobrindo `platform_invitation`, `token_hash` único, bloqueio a `anon`/outros emissores, duplicidade pendente, revogação pelo emissor, perda de `inclusion_permission`, expiração, mismatch de e-mail, reuso bloqueado e não herança de clientes/jornadas/permissão adicional. |
| GitHub Actions (`VSM CI #10`) | **Aprovado** (run `48812697365`, commit `ccc88f395d13bef38efc595a342c3762d212676a`, `main` pós-merge do PR #1 — `frontend=success`, `backend=success`, `Validate backend Docker image build (T143): success`) | Confirma remotamente `T143` (build Docker do backend), além de toda a suíte `frontend` e `backend`. Revisão específica de segurança do Codex solicitada no PR #1 não teve execução confirmada (preservada para preparação da publicação online). |
| Build frontend | TypeScript e Vite concluídos (`BUILD_EXIT=0`, CSS `20,66 kB`, JS principal `614,95 kB`) | Aviso: bundle JavaScript principal acima do limite de aviso de 500 kB (dívida acompanhada em `TECHNICAL-DEBT.md`; code splitting previsto na Entrega `4.1B` com `React.lazy`). |
| Histórico de migrations | CLI Supabase 3.5.0 listou **8 versões locais iguais às registradas** no stack local (incluindo `20261211223000_platform_invitations.sql` aplicada sem reset) | Replay em `postgres:17` descartável no GitHub Actions validado até o PR #2; `20261211223000_platform_invitations.sql` será validada no CI remoto no próximo push autorizado. |
| Browser manual / exploratório | **1ª entrega funcional:** aceita (2026-12-10). **Recorte 1 (`T138`):** aceito (2026-12-10). **Recorte 2 (`T139`):** aceito (2026-12-10). **Reteste pós-`T142–T144`:** aceito (2026-12-11). **Recorte 3 (`T140`):** aceito formalmente (2026-12-11). **Rodadas independentes `VSM-462B4F51` e `VSM-FA4C26AD`:** concluídas sem falhas (2026-12-11). **P2-3 exploratório:** transferido para US5 (`FR-018` / `T066–T073`). **Entrega `4.1A` (`T153`):** **formalmente aceita pelo responsável pelo produto em 2026-12-12** (`T153` concluída `[x]`; `DP-003` registrada sem bloqueio) | Aceite de `T153`, `T140` e todos os aceites anteriores integralmente preservados. Não encerra US3 (Entregas `4.1B`–`4.3` e `T151` pendentes), convites de jornada (US5), áreas de Governança/Operacional (US6), `T030` Parcela C, `T126`, `T121` nem `T141`. |
| Resíduos | Contagens registradas como zero após os testes SQL automatizados (antes da conta sintética criada pelo usuário no aceite manual) | Não apagar nem resetar a conta sintética criada pelo usuário para o aceite local. |

O início da saída Vitest foi registrado às 11:18:47 em 2026-12-10. As outras saídas foram produzidas no mesmo lote, mas não contêm carimbo individual confiável; não inferir horário exato. A árvore do browser confirmou o formulário de criação de conta e o título Consultoria VSM.

## Testes existentes

| Tipo | Arquivos | O que cobre hoje |
|---|---|---|
| Pytest | `backend/tests/test_health.py`, `backend/tests/test_container_config.py`, `backend/tests/unit/test_local_startup_scripts.py`, `backend/tests/test_localization.py` | `/health` com versão/ambiente sem segredos (`T144`), validação estrutural do `Dockerfile`/`.dockerignore` (`T142`), regressão dos scripts locais de inicialização (`Iniciar-VSM.ps1` e `start-local.ps1`) e formatação pt-BR. |
| Pytest + PostgreSQL | `backend/tests/unit/data/test_identity_consultant.py` | Colunas/restrições de identidade, preferência e cadastro; SQL usa transações com rollback. |
| Pytest API | `backend/tests/unit/consultant/test_initial_setup.py` | Ausência de bearer, configuração/availability, status e serviço-role no bootstrap; dependências HTTPX são mockadas. |
| Pytest Integração + RLS | `backend/tests/integration/clients/test_clients.py`, `backend/tests/integration/journeys/test_journeys.py`, `backend/tests/integration/permissions/test_platform_invitations.py` | Isolamento real no PostgreSQL (`clients_rls.sql`, `journeys_rls.sql` e `platform_invitations_rls.sql`), matriz pura `authorization.py` (Parcelas A, B e C parcial), `journey_admin_service.py`, endpoints `/api/clients`, `/api/journeys` e `/api/invitations/platform*` (sem `service_role`, hash SHA-256, vínculo de identidade, revogação, expiração e não herança). |
| Vitest | `frontend/src/App.test.tsx`, `frontend/tests/unit/design-system/tokens.test.ts`, `frontend/tests/unit/management/JourneysSection.test.tsx`, `frontend/tests/unit/consultants/PlatformInvitationsSection.test.tsx` | Formulário pt-BR, sessão/P2-1/P2-2; fonte única `tokens.css` + paridade `tokens.ts`, contraste WCAG 2.2 AA e ausência de `teal` legado (incluindo `ClientsSection.tsx`, `JourneysSection.tsx` e `PlatformInvitationsSection.tsx`); matriz assíncrona de jornadas; emissão, link único (limpeza imediata em revogação, `409`, expiração e recarga confirmada sem fechar outro convite válido nem sofrer com `GET` obsoleto), revogação concorrente, substituição de banners sequenciais preservando alertas concorrentes e rascunhos de convites de plataforma. |
| Playwright | `frontend/tests/e2e/foundation.spec.ts` | Carregamento local e formulário inicial. |
| Playwright | `frontend/tests/e2e/initial-consultant.spec.ts` | Fluxo visual de auth/bootstrap/logout/login com respostas sintéticas interceptadas. |
| Playwright | `frontend/tests/e2e/visual-accessibility.spec.ts` | Design Tokens institucionais aplicados, navegação por teclado + `:focus-visible`, estados/permissões com ícone+texto+ARIA e responsividade (`1280x800`, `375x812` e `360x800` com conteúdos longos verificando ausência de overflow e de mascaramento `overflow-x-hidden`/`clip`). |
| Playwright | `frontend/tests/e2e/clients-journeys.spec.ts` | Parcela A (Recorte 2 — Clientes) e Parcela B (Recorte 3 — Jornadas): cadastro, múltiplas jornadas por cliente sem Governança/Operacional obrigatórios, filtro por cliente, consulta, atualização, validação acessível, isolamento visual, tokens institucionais, foco por teclado (mobile/desktop) e responsividade. |
| Playwright | `frontend/tests/e2e/platform-consultants.spec.ts` | Entrega 4.1 (`T053` parcial): emissão com link único, revogação pelo emissor, ocultação da seção sem permissão, bloqueio de cadastro espontâneo sem convite e com convite revogado, e aceite exclusivo por convite válido sem herdar clientes, jornadas ou permissão adicional. |
| SQL | `supabase/tests/authorization.sql` | RLS positiva própria e negativa cruzada, anon e rollback. |
| SQL | `supabase/tests/first_consultant.sql` | Trigger Auth→identity/preferência, origem, bootstrap único, status e RLS; rollback integral. |
| SQL | `supabase/tests/clients_rls.sql` | RLS de `client` e `client_consultant`, RPCs autorizadas, negação cruzada mesmo com `inclusion_permission`, negação a não-consultores e validação; rollback integral. |
| SQL | `supabase/tests/journeys_rls.sql` | RLS de `journey` e `participation`, RPCs autorizadas, associação automática do criador, igualdade administrativa sem privilégio exclusivo, negação lateral entre jornadas do mesmo cliente, multiperfil por jornada (FR-020), negação a pendentes e negação mesmo com `inclusion_permission`; rollback integral. |
| SQL | `supabase/tests/platform_invitations_rls.sql` | RLS de `platform_invitation`, hash SHA-256 único, bloqueio a `anon`/outros emissores, duplicidade pendente, revogação, perda de permissão, expiração, mismatch de destinatário, reuso bloqueado e não herança de clientes/jornadas/permissão; rollback integral. |
| Fixture | `backend/tests/fixtures/synthetic-user.json`, `frontend/tests/fixtures/synthetic-user.json` | Dados sintéticos do backend e do frontend. |

## Integração real versus simulação

- **Integração real executada:** consultas e transações contra o PostgreSQL local/Supabase, migrations aplicadas no stack local, catálogo RLS, listagem de migrations pela CLI e validação manual completa do primeiro recorte pelo responsável no navegador (cadastro, bootstrap protegido, Área da Consultoria com permissão adicional, persistência após reload, logout sem opção de cadastro espontâneo, rejeição de senha incorreta e novo login preservando cadastro e permissão).
- **Integração sintética (automatizada):** Pytest substitui chamadas HTTP ao Auth/REST; Playwright intercepta `/auth/v1/*` e `/api/*`; Vitest substitui o cliente de auth e `fetch`.
- **Validação manual do primeiro recorte:** **concluída e formalmente aprovada em 2026-12-10** para o recorte funcional inicial (`AC1`, `AC4` e persistência de sessão/permissão de origem em `AC25`).
- **Não verificado:** testes automatizados sem mocks contra Auth real com procedimento de limpeza aprovado (`T126`); replay de todas as migrations em banco vazio; testes de deploy/produção.

## Indicadores de cobertura (evidências existentes)

- **Tarefas em `tasks.md`:** **50/168 concluídas (29,8%)**; **118 pendentes** (`48` concluídas anteriores preservadas + **`T145` e `T147` concluídas** na Trilha de Publicação Online Restrita; Parcelas A concluídas em `T111`, `T038` e `T117`; `T084`, `T148` e `T149` implementados e GREEN localmente aguardando CI remoto, 1º deploy e aprovação humana).
- **Checklist de requisitos:** **49/58 atendidos (84,5%)**; 9 pendentes preservados (`AMB-01`–`AMB-10` decididas; planejamento técnico e tarefas sincronizados à Constituição `1.4.0`, `ADR-14`, `OpenAPI 0.2.6` e `R18–R20`; `SUC-01`–`SUC-03` mantidas para US10; `L64` mantida aberta até revisão integral `T121`).
- **Governança de verificação (Constituição 1.4.0 — Princípios II, XIX, XX e XXI):** a aprovação isolada de testes automatizados **não** comprova consistência arquitetural; exige-se separação em 3 camadas (Dados, Negócio, Apresentação) com testabilidade independente por camada e contratos explícitos (`OpenAPI 0.2.6`, `ADR-14`), e diante de qualquer falha em qualquer componente ou etapa (`F01`–`F06` tratadas na Entrega `4.1A` com revisão arquitetural orientada à Camada de Apresentação e formalmente aceitas em `T153`), exige-se revisão arquitetural proporcional de 9 passos orientada à camada responsável (sem refatoração generalizada nem alteração de dados por motivos visuais) e testes de regressão cobrindo falha original, cenários relacionados e contratos afetados, preservando todas as evidências históricas ratificadas sob as versões `1.0.0`–`1.3.0`.
- **Critérios de aceitação (`spec.md` — 120 no total, `124 FR`, `41 NFR`, `27 SC`):** `AC1` e `AC4` validados com aceite humano no 1º recorte (`AC25` parcial); `AC77`, `AC78`, `AC81`, `AC82` e parcela da interface existente de `AC79`, `AC80`, `AC83` e `AC84` validados com aceite visual humano no Recorte 1 (`T138`); `AC14`, `AC22` e parcela de clientes de `AC21`, `AC79`, `AC80`, `AC83` e `AC84` validados com aceite humano no Recorte 2 (`T139`); `AC15`, `AC23`, `AC35`, `AC36`, `AC37`, `AC38` e parcela de jornadas de `AC21`, `AC79`, `AC80`, `AC83` e `AC84` (`AC16` parcial no banco/API/RLS) validados com aceite humano explícito no Recorte 3 (`T140`, 2026-12-11); **`AC96`, `AC97`, `AC98` e parcela `4.1A` de `AC107`, `AC108`, `AC109` (convites individuais + `F01`–`F06`)** validados com aceite humano explícito na Entrega `4.1A` (`T153`, 2026-12-12); demais `AC86`–`AC120` mapeados às Entregas `4.1B`–`4.3` e US10 (`AC103`); demais critérios e `SC-001–SC-027` pendentes.
- **Pipeline remoto `VSM CI`:** **`VSM CI #10` aprovado** (run `48812697365`, commit `ccc88f395d13bef38efc595a342c3762d212676a`, `main` — jobs `frontend`, `backend` e `Validate backend Docker image build (T143)` com `conclusion=success`; `T143` concluída). Revisão específica de segurança do Codex no PR #1 solicitada sem execução confirmada (preservada para preparação da publicação online).

## Critérios ainda não verificados

- Revisão integral de acessibilidade WCAG 2.2 nível AA em todas as telas futuras do incremento (`T121`) — o aceite visual do Recorte 1 não comprova conformidade integral do produto.
- Cobertura integral dos 120 critérios de aceitação e dos SC-001–SC-027 da [especificação](./specs/001-fundacao-colaborativa/spec.md), incluindo as entregas pendentes do Recorte 4: 5 telas e tela unificada Consultores (`T154`, `T168`, `T156`), **Gerar novo link** vs **Convidar novamente** (`T157–T159`), permissões adicionais (`4.2A`/`4.2B`) e desativação/reativação (`4.2C`/`4.3`).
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
