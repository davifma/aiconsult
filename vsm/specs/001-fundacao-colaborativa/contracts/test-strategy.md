# Estratégia de testes

## Obrigação constitucional

Testes automatizados são obrigatórios quando tecnicamente viáveis.
Mudanças comportamentais usam test-first.
Exceções ficam no registro de exceções e exigem aprovação.

## Pirâmide

### Testes unitários: Vitest e Pytest

- entidades e transições;
- validação de formatos i18n;
- serialização, fallback e UTC;
- matriz de autorização pura;
- estados da exclusão;
- regras de convites;
- hierarquia e prevenção de ciclos;
- minimização e mascaramento.

### Testes de integração

- Supabase Auth;
- PostgreSQL/RLS;
- migrações;
- FastAPI;
- Google;
- recuperação de senha;
- convites individuais e compartilháveis;
- concessão/revogação;
- cascata;
- concorrência;
- exclusão externa;
- retenção e auditoria.

### Testes ponta a ponta: Playwright

- login e logout;
- recuperação de senha;
- convite e aceitação;
- cadastro e administração de clientes;
- criação e administração de jornadas;
- convite de participantes;
- alteração de idioma;
- acesso indevido;
- solicitação e estados de exclusão;
- sucessão do último titular.

## Testes negativos de autorização

Cobrem ações indevidas para todos os perfis, clientes e jornadas.
São obrigatórios tanto no backend quanto no banco.

## Concorrência

Casos planejados:

- duas concessões simultâneas;
- revogação e operação simultânea;
- exclusão e uso ativo;
- sucessão e exclusão simultâneas;
- revogação em cascata com falha intermediária;
- link compartilhável usado por duas identidades;
- aceite simultâneo da mesma identidade;
- geração de novo link concorrente com aceite, revogação, expiração ou segunda geração de novo link (`FR-031D`, `FR-031F`);
- reemissão de convite (`Convidar novamente`) concorrente com aceite, revogação, expiração, geração de novo link, segunda reemissão para o mesmo destinatário ou falha induzida na inserção do novo convite (garantindo atomicidade, zero duplicidade de convite pendente ativo e preservação intacta do convite pendente anterior em caso de falha — `FR-031G`, `FR-031I`, `AMB-10`);
- desativação concorrente com concessão/revogação de permissão adicional, aceite de convite pendente ou transferência de responsabilidade de cliente/jornada (`RD08`, `RD09`, `RD11`, `AMB-03`, `AMB-05`).

## Recuperação de falhas

Cada operação longa deve possuir estado durável e retomada idempotente.
Falha não pode duplicar participação, conceder privilégio indevido ou deixar zero titulares.

## Internacionalização

- pt-BR padrão;
- preferência individual;
- fallback;
- Unicode;
- timezone;
- datas, números e moedas;
- convites e notificações.

## Privacidade

- dados sintéticos;
- ausência de dados reais em testes;
- sem credenciais em logs;
- minimização;
- mascaramento;
- remoção de dados temporários;
- retenção;
- falhas de integração externa.

## Rastreabilidade

Cada requisito FR/NFR e cenário AC será associado a:

- teste unitário;
- teste integração;
- teste e2e, quando aplicável;
- migração/política RLS;
- contrato de interface.

## Identidade visual, Design System e acessibilidade (WCAG 2.2 nível AA — Princípio XVIII)

As verificações abaixo utilizam prioritariamente as ferramentas já instaladas (`Vitest`, `@testing-library/react` e `Playwright`), **sem exigir novas dependências** neste planejamento. Eventual adoção futura de scanner complementar (como `@axe-core/playwright` em `T121`) dependerá de justificativa técnica e aprovação explícita do responsável pelo produto.

> **Limite normativo obrigatório:** a ausência de violações detectadas automaticamente **não** comprova conformidade integral com a WCAG 2.2 nível AA; verificações manuais estruturadas permanecem obrigatórias para critérios perceptivos, cognitivos e de usabilidade.

| Dimensão verificada | Verificação automatizada (Vitest / Playwright) | Verificação manual obrigatória |
|---|---|---|
| Centralização e utilização de Design Tokens (`NFR-023`, `AC78`, `SC-017`) | Teste unitário valida presença dos tokens em `tokens.ts`/`tokens.css` e ausência de classes/hex legados (`teal`, `#115e59`, `#134e4a`, `#0f766e`) nos arquivos de interface do recorte. | Inspeção de revisão de código confirmando reutilização dos primitivos de `components/ui/` sem estilos dispersos. |
| Preservação da paleta institucional (`NFR-022`, `AC77`) | Asserção unitária garante exatamente os 5 códigos institucionais (`#3997F0`, `#FACC15`, `#808080`, `#FFFFFF`, `#F97316`) como referências imutáveis no registro de tokens. | Validação visual pelo responsável pelo produto confirmando coerência da marca (`#3997F0`) e da semântica visual nas telas. |
| Contraste WCAG 2.2 nível AA (`NFR-025`, `AC80`, `SC-018`) | Cálculo objetivo de luminância relativa (WCAG 2.2) em Vitest sobre todos os pares texto/fundo e componente/fundo dos tokens (`≥ 4,5:1` texto normal; `≥ 3,0:1` texto grande, ícones e bordas/foco). | Conferência visual real no navegador em estados padrão, hover, foco, desabilitado e sobre superfícies suaves. |
| Navegação por teclado (`NFR-025`, `AC80`) | Playwright percorre formulários, botões e ações de clientes/jornadas usando `Tab`, `Shift+Tab`, `Enter` e `Space`, validando alcance e ausência de armadilha de foco. | Teste manual de ordem lógica de tabulação, clareza de sequência em fluxos reais e ausência de obstáculos operacionais. |
| Foco visível (`NFR-025`, `AC80`) | Playwright verifica estilos computados em `:focus-visible` (presença de anel/outline visível e contraste do token de foco). | Inspeção visual em desktop e mobile garantindo que o foco nunca fique oculto por cabeçalhos, bordas ou rolagem. |
| Comunicação independente de cor e estados funcionais (`NFR-026`, `AC81`, `AC82`) | Vitest/Playwright validam que `StatusBanner` e `Badge` sempre renderizam rótulo textual/ícone e papéis semânticos (`role="alert"` / `role="status"`), e que os tokens de estado funcional são distintos dos tokens institucionais. | Verificação manual de compreensão de alertas, erros, avisos, indisponibilidade e badges sem depender da percepção cromática. |
| Responsividade (`NFR-024`, `NFR-025`) | Playwright testa renderização e ausência de overflow horizontal indevido em viewports desktop (ex.: `1280x800`) e mobile (ex.: `375x812`). | Revisão manual de legibilidade, espaçamentos, toque e hierarquia visual em diferentes larguras de tela. |
| Preservação de comportamentos funcionais existentes (`NFR-027`, `NFR-028`) | Regressão focalizada apenas nos testes afetados pela adequação visual (`App.test.tsx`, `foundation.spec.ts`, `initial-consultant.spec.ts`, build TypeScript/Vite e novos testes de tokens/a11y). | Aceite visual independente do Recorte 1 pelo responsável pelo produto, preservando o aceite funcional já concedido à primeira entrega sem recriar conta nem resetar o banco. |

## Aceite incremental, proporcionalidade e convergência (Princípio XIX)

- **Não repetição injustificada**: testes anteriormente aprovados (ex.: SQL/RLS e Pytest não afetados por uma mudança puramente visual) não devem ser repetidos sem justificativa técnica, necessidade de regressão ou alteração relevante no comportamento validado.
- **Evidências proporcionais por recorte**: cada recorte (`1. Design Tokens/UI existente`, `2. Clientes`, `3. Jornadas`) conclui com evidências automatizadas verdes + evidências manuais aplicáveis + aprovação humana explícita, registrada em `tasks.md`, `HANDOFF.md`, `TEST-STATUS.md` e `TECHNICAL-DEBT.md`.
- **Pendências proporcionais**: a falha conhecida do pipeline remoto `VSM CI` e demais dívidas que permitem continuidade local permanecem registradas separadamente dos impedimentos reais e dos requisitos obrigatórios antes da publicação.
- **Convergência integral**: o aceite incremental não substitui a verificação de convergência integral (`/speckit-converge`) obrigatória antes do encerramento definitivo do incremento.

## Testabilidade independente por camada e contratos entre camadas (Constituição 1.4.0 — Princípios II, XIX, XX e XXI)

Cada camada arquitetural deve ser testável de forma independente, acompanhada de verificações explícitas dos contratos e interações entre camadas e de revisão arquitetural orientada à camada responsável diante de qualquer falha (`INC-004`, `NFR-031`–`NFR-035`):

| Camada / Fronteira | Escopo independente de verificação | Ferramenta / evidência |
|---|---|---|
| **Camada de Dados** | Integridade referencial, índices únicos parciais (`platform_invitation` pendente por e-mail; `permission_grant` ativo por `(grantee, permission_kind)`), RLS, RPCs transacionais (incluindo rollback integral em falha de `reissue_platform_invitation`, precedência visual de projeção sem alterar estados armazenados e isolamento `AMB-07`/`AMB-09`). | SQL transacional (`ROLLBACK`) em `supabase/tests/` sobre PostgreSQL/Supabase local real. |
| **Camada de Negócio** | Regras puras (matriz `authorization.py`, elegibilidade `AMB-10`, hierarquia/ciclos/cascata, precedência visual `AMB-08`), serviços FastAPI, orquestração de filtros/paginação/contadores estritamente no escopo autorizado (`AMB-09`), mapeamento de conflitos `403`/`409` sem vazamento e validação de contratos de entrada/saída. | Pytest unitário e de integração FastAPI em `backend/tests/` (sem dependência do navegador). |
| **Camada de Apresentação** | Renderização contextual por chave única (sem duplicar entidades), diferenciação visual entre **Gerar novo link** e **Convidar novamente**, manutenção do painel do novo link após emissão, preservação de filtros/paginação na navegação, acessibilidade WCAG 2.2 AA, foco por teclado e responsividade `360 px`/`1280 px`. | Vitest (`frontend/tests/unit/`) e Playwright (`frontend/tests/e2e/`) com contratos sintéticos + validação integrada real. |
| **Contratos e interações entre camadas** | Conformidade entre `openapi.yaml`, payloads FastAPI, chamadas RPC da Camada de Dados e consumo no frontend (garantindo que alterações em uma camada preservem contratos das demais e que nenhuma regra crítica dependa exclusivamente da apresentação). | Testes de contrato Pytest/Vitest, validação de schema OpenAPI e integração real local da Entrega `4.3`. |

## Estratégia de verificação das Entregas 4.1A a 4.3 (Constituição 1.4.0)

| Entrega | Verificações automatizadas obrigatórias (RED → GREEN por camada) | Verificações manuais / exploratórias |
|---|---|---|
| **4.1A (`F01`–`F06`)** | **Apresentação**: Playwright em viewport `360x800` validando `scrollWidth <= innerWidth` sem mascaramento por `overflow-x-hidden` (`F01`); Vitest/Playwright validando limpeza imediata do link único após revogação/conflito `409`/recarga sem afetar painel de outro convite (`F02`); Vitest validando substituição limpa de feedback sequencial com preservação de alertas de erro concorrente (`F03`); Vitest (`StrictMode` + corrida de reexecução) e Playwright validando bloqueio de e-mail incorreto sem processamento indefinido (`F04`) e aceite correto sem mensagens contraditórias (`F05`); Vitest (`vi.useFakeTimers` para `24 h` e `720 h`) e Playwright (`page.clock.install`) validando ocultação automática do painel e transição para `Expirado` com a página aberta sem alterar opções de validade (`F06`). | Conferência visual em `360 px`/`1280 px`, consistência de convites, fluxo emitir → revogar → emitir e aceite com e-mail incorreto seguido de e-mail correto sem exposição de tokens ou senhas. |
| **4.1B (5 telas + tela unificada Consultores)** | **Dados/Negócio**: SQL/RLS + Pytest validando `GET /api/consultants` e `GET /api/consultants/{entryKey}` (consolidação por chave única `identity_id` / e-mail normalizado provisório `AMB-08`, precedência visual sem alterar estados armazenados, filtros por situação atual, paginação servidor-side, contadores `status_counts` sem vazamento, visibilidade de nome+situação para consultor ativo e isolamento de convidados ao emissor `AMB-07`/`AMB-09`) + paginação retrocompatível (`A1`) em `/api/clients`, `/api/journeys`, `/api/invitations/platform`. **Apresentação**: Vitest/Playwright validando 5 rotas, acesso direto, `F5`, Voltar/Avançar (`popstate`), `?invite=`, controle de acesso, cancelamento `AbortController`, carregamento sob demanda (zero carregamento integral no navegador), preservação de filtros/paginação, 19 asserções de `JourneysSection.test.tsx`/`journeysState.ts`, teclado e `360 px`/`1280 px`. | Navegação real por teclado/mobile entre as 5 telas, conferência de que cada pessoa aparece uma única vez na tela Consultores, filtros por situação e abertura de detalhes sob demanda. |
| **4.1C (Detalhes, `Gerar novo link` e `Convidar novamente`)** | **Dados/Negócio**: SQL/RLS (`ROLLBACK`) + Pytest validando `GET /api/invitations/platform/{id}` restrito ao próprio emissor (`403` para outros — `AMB-07`, sem token bruto `A5`), `POST .../regenerate-link` preservando `expires_at` original e rejeitando `409` em encerrados, **`POST /api/invitations/platform/reissue` (`Convidar novamente`)**: nova validade, revogação atômica apenas de pendente do próprio emissor, **teste de falha induzida comprovando rollback e preservação intacta do convite pendente anterior (`AMB-10`)**, bloqueio `409` para ativo/desativado/pendente de outro emissor sem vazamento de dados, preservação integral do histórico e concorrência (reemissão × aceite × revogação × regeneração × segunda reemissão). **Apresentação**: Vitest/Playwright diferenciando **Gerar novo link** vs. **Convidar novamente**, mantendo o painel do novo link disponível após reemissão e validando preservação de `F02`/`F03`. | Teste funcional na UI: abrir detalhes de convites, testar **Gerar novo link** (validade original mantida, link antigo inválido) e **Convidar novamente** (nova validade, painel do novo link visível, pendente anterior revogado e histórico completo preservado nos detalhes). |
| **4.2A (Mecanismo comum + `inclusion_consultants`)** | **Dados/Negócio**: Pytest unitário do motor puro de hierarquias (`permission_grant` SSOT, unicidade de concedente por permissão, ciclos, cascata) + Pytest/RLS de `/api/permissions/grants*` para `inclusion_consultants` (proteção pós-cascata do último titular, `FR-031A`, `FR-030C`, zero leitura de autorização em `inclusion_permission` legada) e visibilidade do histórico de concessões de `inclusion_consultants` nos detalhes de `Consultores` restrita a titulares ativos (`AMB-09`). **Apresentação**: Vitest/Playwright de gestão de `incluir consultores` na tela unificada `Consultores`. | Validação na tela **Consultores** de concessão, delegação, revogação e histórico de `incluir consultores`. |
| **4.2B (Permissão `deactivate_consultants`)** | **Dados/Negócio**: Pytest + SQL/RLS (`ROLLBACK`) validando backfill idempotente (`RD01`), não concessão automática (`RD02`), concessão/delegação/revogação (`RD03`, `RD04`), proteção pós-cascata (`RD05`), independência estrita frente a `inclusion_consultants` e visibilidade do histórico de concessões de `deactivate_consultants` restrita a seus titulares ativos (`AMB-09`). **Apresentação**: Vitest/Playwright da gestão independente na tela **Consultores**. | Validação na tela **Consultores** da gestão independente da permissão de desativar consultores. |
| **4.2C (Desativação, autodesativação, transferência e reativação)** | **Dados/Negócio**: Pytest + SQL/RLS (`ROLLBACK`) cobrindo `RD06`–`RD14` e `AMB-01`–`AMB-06` (pré-avaliação com `impact_fingerprint`, reavaliação atômica abortando com `409 deactivation_impact_changed`, transferência prévia, bloqueio pós-cascata, autoperda `AMB-05`, autodesativação `AMB-02`, preservação `Governança`/`Operacional`/`Meu perfil`/exclusão `AMB-06`, `RD08`, `RD13`, `RD14`) + visibilidade do histórico de desativação/reativação e justificativas restrita a titulares de `deactivate_consultants` (`AMB-09`) e bloqueio de **Convidar novamente** sobre consultor desativado (`AMB-10`). **Apresentação**: Vitest/Playwright dos fluxos na tela unificada **Consultores** (incluindo filtro `Consultor desativado`) e em **Meu perfil**. | Validação funcional dos fluxos de pré-avaliação, transferência, desativação, autodesativação e reativação na interface. |
| **4.3 (Validação integrada e aceite humano `T151`)** | Execução consolidada das 9 dimensões incluindo testes independentes por camada (Dados/RLS, Negócio/Pytest, Apresentação/Vitest+Playwright) e contratos entre camadas, integração real com Supabase local (migrations sem reset e zero resíduos), negativos de autorização (`AMB-07`/`AMB-09`/`AMB-10`), isolamento, concorrência e rollback de reemissão, regressão (sessão PR #1, clientes, jornadas/P2-1–P2-7, `F01–F06`, navegação `4.1B`) e responsividade/acessibilidade `360 px`/`1280 px` (híbrida automatizada + manual). | Rodada independente exclusivamente pela interface com dados sintéticos (sem expor tokens/senhas) e **aceite humano explícito obrigatório `T151`** (distinto de `T141`, versionamento, CI e publicação). |
