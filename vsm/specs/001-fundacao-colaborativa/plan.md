# Plano de Implementação: Fundação Colaborativa da Plataforma VSM

**Branch da funcionalidade**: `feat/vsm-inclusao-consultores` (ativa para o Recorte 4; incrementos anteriores integrados à `main`)

**Data**: 2026-12-09

**Atualização de planejamento (Constituição 1.2.0)**: 2026-12-10 — adequação incremental para incorporar os Princípios XVIII e XIX (`NFR-022` a `NFR-030`, `AC77` a `AC85`, `SC-017` a `SC-020`), preservando integralmente as decisões arquiteturais e técnicas aprovadas.

**Atualização de hospedagem e publicação (Northflank)**: 2026-12-11 — substituição aprovada do Render pelo **Northflank** como plataforma definitiva do backend Python/FastAPI (em container Docker portável), definição dos dois ambientes operacionais iniciais (`DEV` local e ambiente online definitivo inicialmente restrito à equipe), estratégia de publicação contínua e sequência mínima até a primeira publicação com custo mensal zero priorizado.

**Sincronização de planejamento (Constituição 1.3.0)**: 2026-12-11 — incorporação da obrigatoriedade de revisão arquitetural proporcional diante de falhas nos Princípios II e XIX (`INC-004`), preservando integralmente as decisões arquiteturais, técnicas e de negócio aprovadas.

**Atualização de planejamento (Recorte 4 expandido — Entregas 4.1A a 4.3)**: 2026-12-12 — incorporação técnica e complementação da correção das falhas `F01–F03` sob revisão arquitetural obrigatória (`INC-004`), da organização da Área da Consultoria em 5 telas independentes (`FR-035`–`FR-035B`), do detalhamento e geração atômica de novo link preservando a validade original (`FR-031C`–`FR-031F`), da fonte única de verdade (`permission_grant`) para o mecanismo comum das duas permissões adicionais (`4.2A` e `4.2B`), do ciclo de vida de desativação, autodesativação, transferência de responsabilidade e reativação com reavaliação atômica do impacto confirmado (`4.2C`), e da validação integrada com aceite humano obrigatório `T151` (`4.3`), preservando `DP-001`, `DP-002`, `SUC-01`–`SUC-03`, a estratégia Northflank/Cloudflare Pages/Supabase, a pendência `P2-3` em US5 e todas as entregas e dados existentes.

**Atualização de planejamento (Constituição 1.4.0 — Camadas, Tela Consultores Unificada e Convidar novamente)**: 2026-12-12 — adequação integral aos 21 princípios da Constituição `1.4.0` (Princípios XX e XXI e complementações dos Princípios II e XIX), planejamento da listagem principal unificada e detalhes da tela **Consultores** com consolidação contextual no servidor (`AMB-08`, `AMB-09`, `FR-035C`–`FR-035G`, sem alterar o modelo de dados por razões visuais), separação contratual e transacional entre **Gerar novo link** (`FR-031D`) e **Convidar novamente** (`FR-031G`–`FR-031I`, `AMB-10`) com preservação do convite anterior em caso de falha, atualização da matriz de autorização, estratégia de testes por camada, rastreabilidade (`124 FR / 41 NFR / 120 AC / 27 SC`) e tratamento dos achados pertinentes `A1`, `A2`, `A3` e `A5` (preservando `A4`/`SUC-01`–`SUC-03` para US10, `A6` resolvido e `A7`/`F4` para `T106`).

**Especificação**: [spec.md](./spec.md)

**Status da especificação**: aprovada pelo responsável pelo produto para início do planejamento técnico.
As condições futuras de implementação e publicação não foram consideradas atendidas.

## Resumo

Esta fase define a solução técnica da Fundação Colaborativa sem implementar funcionalidades:

- frontend React/TypeScript/Vite, Tailwind CSS e shadcn/ui;
- backend Python/FastAPI (empacotado em container Docker portável, preparado para futura expansão agêntica);
- PostgreSQL, Supabase Auth e Supabase Storage;
- autorização no backend e Row Level Security como defesa adicional;
- CI/CD controlado com GitHub Actions;
- arquitetura definitiva de publicação: **Cloudflare Pages** (frontend) + **Northflank** (backend) + **Supabase** (banco, autenticação e armazenamento);
- testes Vitest, Playwright e Pytest;
- internacionalização com i18next desde a fundação;
- abstrações mínimas suficientes para futura integração de LangGraph, LiteLLM e provedores de IA.

As decisões metodológicas futuras permanecem fora deste incremento.

## Contexto técnico

**Versões mínimas**: a versão exata será definida durante pesquisa e setup do primeiro incremento.
Não se presume compatibilidade sem validação de documentação oficial.

**Dependências principais**:

- React, TypeScript e Vite;
- Tailwind CSS e shadcn/ui;
- i18next;
- FastAPI e Pydantic;
- PostgreSQL, Supabase Auth e SDK de integração;
- Vitest, Playwright e Pytest;
- GitHub Actions.

**Armazenamento**: PostgreSQL relacional no Supabase.
Backups, retenção e tratamento de arquivos externos permanecem dependentes da política central aprovada.

**Testes**: testes automatizados são planejados para todas as regras verificáveis.
Exceções exigem justificativa e aprovação do responsável pelo produto.

**Plataforma alvo**: navegador moderno, frontend estático publicado na **Cloudflare Pages**, API Python/FastAPI em container Docker portável hospedada no **Northflank**, e dados/autenticação/armazenamento no **Supabase**.

**Tipo de projeto**: aplicação web com frontend e backend separados.

**Metas iniciais**: validar operação por usuários reais, sem metas de volume ainda comprometidas.
Não serão inventadas metas de capacidade até receber dados operacionais.

**Restrições**:

- português brasileiro como idioma inicial;
- UTF-8;
- menor privilégio e isolamento entre clientes e jornadas;
- dados sintéticos em desenvolvimento e testes;
- nenhum contrato de produção pode depender de recursos gratuitos irreversíveis;
- nenhuma integração futura de IA é implementada neste incremento.

**Escala inicial**: MVP de fundação colaborativa, com múltiplos usuários, clientes e jornadas.
A escala exata será definida após medição.

## Constitution Check

GATE antes da implementação. Reavaliação obrigatória após o desenho.

| Princípio | Aplicável | Decisão de planejamento | Evidência esperada | Verificação / Restrições |
|---|---|---|---|---|
| I. Especificação antes da implementação | Sim | Plano deriva estritamente de `spec.md` esclarecida (`FR-001`–`FR-036F`, `RD01`–`RD14`, `AMB-01`–`AMB-10`, `F01`–`F06`, `DP-001`–`DP-002`) | Matriz `124 FR / 41 NFR / 120 AC / 27 SC` → dados → OpenAPI → testes | Revisão de rastreabilidade; `SUC-01`–`SUC-03` bloqueiam apenas US10 (`T100–T101`) |
| II. Testes | Sim | Test-first (`RED → GREEN → REFACTOR`) com testabilidade independente por camada (Dados/RLS, Negócio/Pytest, Apresentação/Vitest+Playwright) e contratos entre camadas; regressão na camada responsável pela causa raiz cobrindo falha original e cenários relacionados; aprovação isolada de testes não comprova consistência arquitetural (Constituição `1.4.0`) | Suítes independentes por camada, testes de contrato, negativos, concorrência, rollback em falha e registros de revisão arquitetural | CI, relatório da Entrega 4.3 e revisão arquitetural obrigatória (`INC-004`) |
| III. Mudanças pequenas e revisáveis | Sim | Recorte 4 particionado em `4.1A`, `4.1B`, `4.1C`, `4.2A`, `4.2B`, `4.2C` e `4.3`, evitando dependências desnecessárias e sem antecipar capacidades metodológicas | Diffs isolados por entrega, código modular e zero novas dependências no frontend | Análise de diff e decomposição futura em `/speckit-tasks` |
| IV. Observabilidade | Sim | Logs estruturados e trilhas `platform_invitation_event`, `permission_revocation` e `consultant_lifecycle_event` sem credenciais, tokens brutos ou PII desnecessária | Eventos auditáveis de emissão, renovação, revogação, cascata, desativação e reativação | Testes de auditoria e ausência de vazamento em logs/respostas |
| V. Segurança | Sim | Backend autoriza toda operação; `permission_grant` como SSOT + RLS; tokens apenas como hash SHA-256; reavaliação atômica do `impact_fingerprint` na desativação; sem superadministrador implícito | Matrizes RLS, testes negativos positivos/negativos e concorrência transacional | Supabase local real + Pytest/RLS; **restrição**: `DP-002` (política de senhas) bloqueia abertura comercial/usuários externos |
| VI. Colaboração desde a fundação | Sim | Preservação dos 3 perfis (`Consultoria`, `Governança`, `Operacional`), isolamento por cliente/jornada e preservação de participações não-Consultoria na desativação (`AMB-06`) | Migrações incrementais, políticas RLS e testes de isolamento | Testes integração/E2E; **restrição**: validação exploratória `P2-3` permanece transferida para US5 (`FR-018`) |
| VII. Facilitador Digital | Não neste incremento | Não implementar; manter fronteiras limpas sem antecipar infraestrutura | Escopo fora da especificação preservado | Análise de escopo |
| VIII. Controle humano/IA | Não neste incremento | Não implementar agentes; preservar fronteiras futuras | Nenhuma decisão adicional neste incremento | Revisão de escopo |
| IX. Independência de fornecedores | Não neste incremento | Não integrar provedores de IA neste incremento | Nenhuma credencial de IA requerida | Revisão de dependências |
| X. Integridade metodológica | Não neste incremento | Jornadas metodológicas futuras fora do escopo | Nenhuma regra metodológica antecipada | Revisão de escopo |
| XI. Inteligência coletiva | Não neste incremento | Nenhum mapa ou contribuição metodológica | Regras fora do presente incremento | Revisão de escopo |
| XII. Visibilidade e integridade | Parcial | Integridade dos dados da fundação: preservação histórica de clientes, jornadas, convites e auditoria (`RD10`, `FR-031F`) sem mapas metodológicos | Trilhas imutáveis, bloqueio de reuso de convites e continuidade de clientes/jornadas ativos (`AMB-03`) | Testes de integridade e histórico |
| XIII. Experiência centrada no humano | Sim | 5 telas claras e responsivas (`360 px`–desktop), navegação acessível, aviso prévio explícito de autoperda (`AMB-05`), correção estrutural de `F01–F06` sem ocultar conteúdo | Critérios UX, i18n, teclado, foco visível e validação independente pela UI | Playwright `360 px`/`1280 px` + testes independentes + `T151` |
| XIV. Sustentabilidade econômica | Sim | Manter estratégia **Cloudflare Pages Free + Northflank Developer Sandbox + Supabase Free + GitHub Actions Free** com custo mensal zero na Experimentação Online Restrita e zero contratação automática | Registro de limites oficiais, alertas de faturamento e gate `T117` | Revisão financeira; **restrição**: upgrade pago exige aprovação humana explícita antes de uso comercial |
| XV. Incremento orientado por especificações | Sim | Plano rastreável à especificação e decisões `AMB-01`–`AMB-10`, sem resolver `SUC-01`–`SUC-03` unilateralmente | Matriz FR/AC/NFR/SC → `data-model.md` → `openapi.yaml` → `test-strategy.md` | `/speckit-analyze` após `/speckit-tasks` |
| XVI. Internacionalização | Sim | i18next, pt-BR padrão, todos os novos textos de navegação, detalhes de convite, permissões e desativação/reativação em catálogos traduzíveis | Catálogos `pt-BR.json` sem strings fixas no código e formatos regionais | Unit/integration/E2E i18n |
| XVII. Privacidade | Sim | Minimização em auditoria e listagens, distinção desativação vs exclusão (`RD12`), retenção central obrigatória pré-comercial e `NFR-017F` na Experimentação Online Restrita | RLS, testes de minimização, preservação do acesso à exclusão (`AMB-06`) e política provisória `T149` | Revisão LGPD/segurança; **restrição**: `DP-001`, `DP-002` e política central de retenção bloqueiam abertura comercial |
| XVIII. Identidade Visual e Coerência Semântica | Sim | Reuso exclusivo dos Design Tokens (`#3997F0` referência principal) e primitivos aprovados no Recorte 1 em `ConsultancyShell` e nas 5 telas; contraste WCAG 2.2 AA e comunicação independente de cor | Auditoria `tokens.test.ts`, contraste `≥ 4,5:1`/`≥ 3,0:1`, `360 px` sem overflow (`F01`) e feedback claro (`F03`) | Vitest + Playwright + revisão manual; **restrição**: conformidade integral WCAG 2.2 AA permanece sujeita a `T121` |
| XIX. Aceite Incremental e Continuidade do Desenvolvimento | Sim | Entregas verticais `4.1A`–`4.3`, revisão arquitetural obrigatória de 9 passos orientada à camada responsável diante de falhas (`INC-004`, Constituição `1.4.0`, sem refatoração generalizada nem acúmulo de correções pontuais), continuidade nos documentos canônicos, 9 skills oficiais preservadas e aceite humano obrigatório `T151` | Evidências automatizadas, integração real, justificativas por camada em correções de falhas, testes independentes e aprovação explícita `T151` + `/speckit-converge` (`T141`) | Revisão arquitetural, regressão seletiva e `/speckit-converge`; aceite `T151` não equivale a conclusão integral do incremento nem a publicação |
| XX. Separação de responsabilidades e arquitetura em camadas | Sim | Arquitetura delimitada explicitamente em **Dados** (PostgreSQL/RLS/RPCs transacionais), **Negócio** (FastAPI/serviços/autorização/orquestração) e **Apresentação** (React/TS/Design System), com contratos explícitos (`openapi.yaml`, `authorization-matrix.md`), testabilidade independente por camada, nenhuma regra crítica só na apresentação, zero alteração de dados por motivo visual e justificativa técnica explícita para qualquer mudança em múltiplas camadas (`ADR-14`) | Contratos OpenAPI/SQL, matriz de autorização, testes independentes por camada e justificativa explícita por camada afetada | Revisão arquitetural de fronteiras; vedada transferência indevida de responsabilidades entre camadas |
| XXI. Independência e organização contextual da apresentação | Sim | Entidades por chave única exibidas uma única vez nas listagens principais (iniciando pela tela unificada **Consultores** com chave provisória por e-mail normalizado antes do cadastro → `identity_id` após cadastro, precedência puramente visual `AMB-08`, filtros/paginação/contadores no servidor restritos ao escopo autorizado `AMB-09` e histórico completo nos detalhes), sem alterar modelo de dados por razões visuais, sem eliminar histórico e sem inventar identidades ou estados (`FR-035C`–`FR-035G`) | Contratos `GET /api/consultants` e `GET /api/consultants/{entryKey}`, testes de consolidação, precedência, filtros, paginação e isolamento de visibilidade | Verificação de camadas Negócio/Dados + UI; interfaces específicas de eventos/auditoria preservam a exceção da Diretriz 9 |

## Arquitetura em camadas e contratos entre responsabilidades (Princípio XX — Constituição 1.4.0)

Toda a evolução do incremento — em especial as Entregas `4.1A` a `4.3` — segue estritamente três camadas com contratos explícitos e testabilidade independente (`NFR-031`–`NFR-035`, `ADR-14`):

| Camada | Responsabilidades exclusivas | Fronteiras e contratos | Verificação independente |
|---|---|---|---|
| **Dados** (`supabase/migrations/`, RLS, RPCs transacionais PostgreSQL) | Persistência, integridade referencial, restrições de unicidade (ex.: índice parcial de convite pendente por e-mail e de concessão ativa por `(grantee_identity_id, permission_kind)`), isolamento via RLS, travas transacionais (`pg_advisory_xact_lock`, `FOR UPDATE`), rollback atômico e recuperação. | Expõe tabelas protegidas por RLS e RPCs tipadas consumidas exclusivamente pelo backend com token do usuário + `anon` (exceto bootstrap inicial). **Nunca** é alterada apenas para acomodar organização visual (`NFR-034`). | Testes SQL/RLS transacionais (`ROLLBACK`) em `supabase/tests/` validando integridade, isolamento, atomicidade e negação direta sem depender do frontend. |
| **Negócio** (`backend/app/security/`, `backend/app/services/`, `backend/app/main.py`) | Regras de negócio, fluxos, validações, matriz de autorização (`AMB-07`, `AMB-09`, `AMB-10`), elegibilidade, cálculo de impacto pós-cascata, orquestração de consultas consolidadas/filtradas/paginadas no servidor e mapeamento explícito de conflitos (`403`/`409`). | Consome RPCs/consultas da Camada de Dados e expõe contratos HTTP/JSON versionados em `contracts/openapi.yaml`. Garante que nenhuma regra crítica ou de visibilidade dependa da interface (`FR-028`, `NFR-031`). | Testes unitários puros (ex.: hierarquias, matriz `authorization.py`, elegibilidade, precedência) e testes de integração FastAPI em `backend/tests/` sem depender do navegador. |
| **Apresentação** (`frontend/src/components/`, `frontend/src/pages/`, `frontend/src/lib/`, `frontend/src/i18n/`) | Interação, navegação (`ConsultancyShell`, `consultancyNavigation.ts`), organização contextual centrada no usuário, preservação de filtros/paginação na navegação, acessibilidade WCAG 2.2 AA, responsividade (`360 px`–desktop), i18n e representação visual via Design System. | Consome exclusivamente os contratos HTTP/JSON da Camada de Negócio. **Não** implementa decisões críticas de segurança/autorização, **não** carrega todos os registros no navegador para consolidar/filtrar e **não** inventa identidades, vínculos ou estados de negócio (`NFR-035`). | Testes unitários Vitest (componentes, reducers, tokens) e E2E Playwright (`360 px`/`1280 px`, teclado, fluxos e regressão) com contratos mockados + validação integrada real. |

- **Regra de intervenção em falhas (`INC-004` / `NFR-033`)**: toda investigação reproduz a falha, identifica causa raiz e **camada responsável** (sem presumir que a camada de manifestação seja a da causa raiz), avalia contratos/interações entre camadas e outras manifestações da mesma classe, corrige na camada responsável, **justifica explicitamente qualquer alteração em camada adicional** e demonstra preservação das responsabilidades arquiteturais sem refatoração generalizada.
- **Regra de alteração de dados (`NFR-034`)**: alterações no modelo de dados exigem necessidade efetiva de dados, integridade, persistência, segurança ou estrutura (ex.: trilha de auditoria `platform_invitation_event`, SSOT `permission_grant`, `consultant_lifecycle_event`). A consolidação visual da tela **Consultores** (`AMB-08`, `AMB-09`) e os filtros/paginação **não** criam novas tabelas nem alteram estados armazenados.

Nenhuma exceção foi aprovada. Evidências futuras não são declaradas existentes.

## Arquitetura do Design System incremental (Princípio XVIII)

A arquitetura aproveita integralmente a stack já instalada em `frontend/` (React 19, TypeScript, Tailwind CSS v4, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` e configuração `components.json`), **sem exigir novas dependências** nesta etapa.

### Design Tokens centralizados

Os atributos visuais compartilhados serão centralizados em `frontend/src/styles/tokens.css` (importado por `frontend/src/styles.css` com diretiva `@theme` do Tailwind CSS v4 e custom properties CSS) e espelhados em um registro tipado em `frontend/src/styles/tokens.ts` para verificação automatizada objetiva de contraste e integridade:

- **Paleta institucional de referência (preservada sem alteração)**:
  - Gestão e Governança (cor principal): `#3997F0`;
  - Criatividade: `#FACC15`;
  - Tarefas: `#808080`;
  - Educação: `#FFFFFF`;
  - Pessoas: `#F97316`.
- **Variantes acessíveis verificadas objetivamente (WCAG 2.2 nível AA — ≥ 4,5:1 texto normal e ≥ 3,0:1 componentes gráficos/foco)**:
  - Gestão e Governança (referência `#3997F0` = `3,06:1` em `#FFFFFF` para marca/ícones/bordas gráficas; `5,83:1` com texto `#0F172A`): variante primária AA `#1269BC` (`5,57:1` com `#FFFFFF` para botões primários, links e rótulos), hover `#0E5499` (`7,65:1`), superfície suave `#EBF5FE` com texto `#0B4177` (`9,34:1`);
  - Criatividade (referência `#FACC15` = `11,66:1` com `#0F172A`): superfície suave `#FEFCE8` com texto `#854D0E` (`6,62:1`);
  - Tarefas (referência `#808080` = `3,95:1` sobre `#FFFFFF` para ícones/elementos gráficos): variante texto AA `#595959` (`7,00:1` sobre `#FFFFFF`);
  - Educação (referência `#FFFFFF`): superfície base com bordas estruturais `#CBD5E1` e texto `#0F172A` (`16,60:1`);
  - Pessoas (referência `#F97316`): variante acessível AA `#C2410C` (`5,18:1` com `#FFFFFF`), superfície suave `#FFF7ED` com texto `#9A3412` (`6,88:1`).
- **Cores independentes para estados funcionais** (claramente diferenciadas da paleta semântica institucional e sempre acompanhadas de ícone/texto/papel ARIA):
  - Sucesso: verde (`#15803D`, texto `#166534` sobre `#F0FDF4` — `6,81:1`);
  - Erro: vermelho (`#B91C1C`, texto `#991B1B` sobre `#FEF2F2` — `7,60:1`, `role="alert"`);
  - Alerta: âmbar escuro (`#92400E` sobre `#FFFBEB` — `6,84:1`, distinto do amarelo Criatividade);
  - Informação: índigo (`#3730A3` sobre `#EEF2FF` — `8,88:1`, distinto do azul institucional `#3997F0`, `role="status"`);
  - Indisponibilidade: ardosia frio (`#334155` sobre `#F1F5F9` — `9,45:1`, distinto do cinza Tarefas, com rótulo e ícone dedicados).
- **Demais tokens centralizados**:
  - Tipografia: família `Inter, system-ui, ...`, escala de tamanhos/pesos/alturas de linha para títulos, corpo, rótulos e mensagens;
  - Espaçamentos e alinhamentos: escala consistente para containers, formulários, cards e listas;
  - Superfícies e bordas: fundo da aplicação (`#F4F7FA`), superfícies elevadas (`#FFFFFF`), texto primário (`#0F172A`, `16,60:1`) e secundário (`#475569`, `7,58:1` em branco / `7,05:1` em fundo), bordas (`#CBD5E1` / `#94A3B8`) e raios padronizados;
  - Estados de interação e foco: `:focus-visible` com anel de foco `#1269BC` (`5,57:1` contra `#FFFFFF`), estados `hover`, `active` e `disabled` com contraste e cursor explícitos.

### Componentes reutilizáveis mínimos planejados (sob demanda)

Serão criados **somente** os primitivos necessários para adequar a interface existente (substituindo os valores `teal` dispersos em `styles.css` e `App.tsx`) e construir as telas de **Gerenciamento de Clientes** e **Gerenciamento de Jornadas**:

- `frontend/src/lib/utils.ts`: utilitário `cn` (`clsx` + `tailwind-merge`);
- `frontend/src/components/ui/Button.tsx`: ações primárias, secundárias e neutras com variantes, estado de carregamento/desabilitado e foco acessível;
- `frontend/src/components/ui/FormField.tsx`: rótulo associado, campo de entrada/área de texto, texto auxiliar e mensagem de erro vinculada (`aria-invalid`/`aria-describedby`);
- `frontend/src/components/ui/Card.tsx`: contêiner de superfície estruturada para autenticação, Área da Consultoria, cartões/listas de clientes e jornadas;
- `frontend/src/components/ui/StatusBanner.tsx`: mensagens de estados funcionais (sucesso, erro, alerta, informação e indisponibilidade) com ícone e texto obrigatórios;
- `frontend/src/components/ui/Badge.tsx`: indicadores contextuais (ex.: permissão de inclusão, situação de cliente/jornada) sempre combinando rótulo textual + indicador visual/ícone, nunca cor isolada.

**Explicitamente não antecipados nesta etapa**: representações gráficas de mapas VSM/IA, componentes de Alpha proMpto (Tarefeiro/Conselheiro/Criativo), painel do Facilitador Digital, gráficos analíticos, exportação visual de relatórios ou importação especulativa de componentes não utilizados.

## Estratégia de entrega incremental e continuidade (Princípio XIX)

A execução das próximas entregas seguirá três recortes verticais pequenos, test-first (`RED → GREEN → REFACTOR`) e com aceite humano independente:

1. **Recorte 1 — Design Tokens iniciais e adequação visual da interface existente**: centralização de tokens (`tokens.css`/`tokens.ts`), criação apenas dos primitivos usados pela tela inicial/Área da Consultoria, remoção dos `teal` dispersos em `styles.css` e `App.tsx`, testes unitários de tokens/contraste e regressão focalizada de UI/E2E. **Preserva integralmente o aceite funcional da primeira entrega**, exigindo aceite visual próprio sem repetir testes não afetados.
2. **Recorte 2 — Gerenciamento de clientes**: `RED` de isolamento e criação (`T059`), schema/RLS de clientes (parcela de `T024`), núcleo de autorização de cliente (`T030`), serviço/API (`T062`) e interface reutilizando o Design System (`T065` parte clientes), com aceite humano independente.
3. **Recorte 3 — Gerenciamento de jornadas**: `RED` de jornadas e igualdade administrativa (`T060`), schema/RLS de jornadas/participações (conclusão de `T024`), autorização de jornada (`T030` Parcela B), serviços/API (`T063–T064`) e interface reutilizando/evoluindo o Design System (`T065` Parcela B), com aceite humano independente (`T140`).
4. **Recorte 4 (mínimo para primeira publicação online restrita — decomposto em sete entregas intermediárias controladas na branch `feat/vsm-inclusao-consultores`) — Inclusão, organização contextual, convites e governança de consultores (`US3`, `FR-031C`–`FR-031I`, `FR-035`–`FR-035G`, `FR-036`–`FR-036F`, `RD01`–`RD14`, `AMB-01`–`AMB-10`)**:
   - **Entrega 4.1 (implementada em código local)**: base de convites individuais de plataforma (`T027` Parcela A, `T030` parcial, `T052`/`T053` parcial, `T057`, `T058` parcial).
   - **Entrega 4.1A — Conclusão das ocorrências `F01` a `F06` sob revisão arquitetural obrigatória (`INC-004`)**: `T152` e `T167` concluídas; `T153` implementada e validada tecnicamente GREEN na Camada de Apresentação (`F01`–`F05` corrigidas + `F06` validada/corrigida com controle de tempo sem alterar opções de validade do usuário), aguardando aceite humano explícito.
   - **Entrega 4.1B — Separação das 5 telas da Área da Consultoria e organização contextual unificada da tela Consultores (`FR-035`–`FR-035G`, `AMB-08`, `AMB-09`)**: navegação compartilhada leve sem novas dependências, carregamento sob demanda com `React.lazy`, acesso direto/`F5`/Voltar-Avançar/`?invite=`, paginação retrocompatível nas listagens (`/api/clients`, `/api/journeys`, `/api/invitations/platform`), e **listagem principal unificada + visualização de detalhes da tela Consultores** (`GET /api/consultants` e `GET /api/consultants/{entryKey}`) consolidando no servidor cada pessoa uma única vez com precedência puramente visual (`AMB-08`), filtros por situação atual, paginação e visibilidade estrita por permissão (`AMB-07`, `AMB-09`), sem alterar o modelo de dados por razões visuais.
   - **Entrega 4.1C — Detalhes de convites, `Gerar novo link` e `Convidar novamente` (`FR-031C`–`FR-031I`, `AMB-07`, `AMB-10`)**: evolução incremental da trilha `platform_invitation_event`, consulta de detalhes de convite restrita ao próprio emissor (`GET /api/invitations/platform/{id}`), **Gerar novo link** preservando `expires_at` original (`POST .../regenerate-link`) e **Convidar novamente** (`POST /api/invitations/platform/reissue`) com nova validade configurável, revogação atômica apenas de eventual pendente do próprio emissor, preservação do convite anterior caso a nova emissão falhe, bloqueio de ativo/desativado/pendente de outro emissor sem vazamento e manutenção do painel do novo link visível (sem envio de e-mails — `DP-001`).
   - **Entrega 4.2A — Mecanismo comum de permissões adicionais e permissão de incluir consultores (`permission_grant` SSOT)**: evolução incremental de `permission_grant`, criação de `permission_revocation`, motor comum de hierarquias/ciclos/cascata, concessão/delegação/revogação de `inclusion_consultants` com invalidação de convites pendentes e enriquecimento do detalhe da tela **Consultores** com histórico de concessões/revogações de `inclusion_consultants` (restrito a titulares ativos dessa permissão — `AMB-09`).
   - **Entrega 4.2B — Permissão independente de desativar consultores (`RD01`–`RD05`)**: habilitação da hierarquia independente `deactivate_consultants` sobre o mecanismo comum da `4.2A` (backfill idempotente da origem no consultor inicial, concessão, delegação, revogação pelo concedente e proteção pós-cascata do último titular sem superadministrador implícito) e enriquecimento do detalhe da tela **Consultores** com histórico de concessões/revogações de `deactivate_consultants` (restrito a titulares ativos dessa permissão — `AMB-09`).
   - **Entrega 4.2C — Desativação, autodesativação, transferência de responsabilidade e reativação (`RD06`–`RD14`, `AMB-01`–`AMB-06`)**: pré-avaliação de impacto (`impact_fingerprint`), transferência prévia de clientes ativos e jornadas ativas, reavaliação atômica obrigatória na operação definitiva (`409 deactivation_impact_changed` se alterado), aviso prévio de autoperda, perda imediata restrita ao perfil Consultoria, auditoria em `consultant_lifecycle_event`, reativação sem restauração automática e enriquecimento da tela **Consultores** com ações Desativar/Reativar, filtro `Consultor desativado` populado e histórico de desativação/reativação + justificativas (restrito a titulares ativos de `deactivate_consultants` — `AMB-09`).
   - **Entrega 4.3 — Validação integrada e aceite humano obrigatório (`T151`)**: testes independentes por camada, contratos entre camadas, integração com Supabase real, negativos de autorização, isolamento, concorrência, rollback de reemissão, regressão, responsividade/acessibilidade, rodada independente pela interface e aceite humano explícito `T151`.
5. **Trilha paralela de infraestrutura e publicação contínua (preparada em paralelo aos Recortes 3 e 4)**: container Docker portável do backend (`backend/Dockerfile`), identificação de versão e `/health`, headers/CORS restritivo (`T111`), redação segura de logs (`T038`), secret scan no CI (`T084`/`T112`), revisão de limites gratuitos (`T117`), workflow controlado de deploy/migrations no GitHub Actions e smoke tests reais pós-publicação (**Cloudflare Pages + Northflank + Supabase**, preservando `P2-3` exploratório transferido para US5 `FR-018`/`T066–T073`). Detalhamento completo em [deployment.md](./deployment.md).

## Arquitetura detalhada das entregas do Recorte 4 (4.1A a 4.3)

### 1. Entrega 4.1A — Revisão arquitetural e tratamento das ocorrências `F01` a `F06` (`INC-004`)

Cada ocorrência é investigada **independentemente** (sem presumir causa raiz compartilhada nem presumir que a camada de manifestação seja a da causa raiz), seguindo os **9 passos da Constituição `1.4.0`**:

- **`F01` — Rolagem horizontal em largura útil de `360 px` (`AC96`)**:
  - **Diagnóstico obrigatório**: inspecionar dimensões intrínsecas em `App.tsx`, `Card.tsx`, `Badge.tsx`, `Button.tsx`, `FormField.tsx`, `StatusBanner.tsx`, `PlatformInvitationsSection.tsx`, `ClientsSection.tsx` e `JourneysSection.tsx` (incluindo `min-w-0` em containers `grid`/`flex`, quebra de e-mails/URLs longos com `break-words`/`break-all`/`overflow-wrap: anywhere`, `flex-wrap` em barras de ação e espaçamentos horizontais em telas estreitas).
  - **Restrição arquitetural**: **é vedado** aplicar ocultação indiscriminada de overflow (`overflow-x-hidden` no container raiz ou cartões) como contorno para esconder conteúdo truncado; a solução deve eliminar o excedente real de largura preservando legibilidade WCAG 2.2 AA.
  - **Cenários correlatos**: verificar simultaneamente autenticação, configuração inicial, edição de clientes/jornadas e cartões com textos/e-mails longos em `360x800`.
- **`F02` — Painel de link individual permanece disponível após revogação (`AC97`)**:
  - **Diagnóstico obrigatório**: revisar o acoplamento entre o estado efêmero do link recém-emitido (`ephemeralLink`) e a lista persistida de convites em `PlatformInvitationsSection.tsx`.
  - **Solução orientada à causa**: vincular o ciclo de vida do link exibido ao estado efetivo do convite correspondente — limpando/invalidando o painel sempre que aquele convite deixar de estar `pending` (revogação manual, reconciliação `409`, expiração/aceite observado em recarga ou substituição por novo link em `4.1C`), preservando o painel caso a revogação tenha sido sobre *outro* convite distinto.
- **`F03` — Mensagens de feedback anteriores permanecem empilhadas e desatualizadas (`AC98`)**:
  - **Diagnóstico obrigatório**: auditar o modelo de estados de feedback em `PlatformInvitationsSection.tsx` e verificar manifestações correlatas em `ClientsSection.tsx` e `JourneysSection.tsx`.
  - **Solução orientada à causa**: separar claramente (a) **feedback da ação sequencial mais recente** (que substitui o banner de sucesso/informação anterior ao concluir nova emissão, revogação, expiração ou regeneração de link, eliminando mensagens contraditórias empilhadas) de (b) **falhas ativas ou erros concorrentes em segundo plano** (que permanecem visíveis com identificação clara do alvo até resolução ou descarte explícito).
- **`F04` — Processamento indefinido no aceite com e-mail incorreto (`AC98`, `AC109`)**:
  - **Camada responsável**: Apresentação (`frontend/src/App.tsx`; Dados e Negócio já retornam `403 invitation_recipient_mismatch` corretamente).
  - **Solução orientada à causa**: substituir trava pré-conclusão e dependência no objeto `consultant` por `AbortController`, sequência monotônica (`inviteAcceptSeqRef`), marcação de conclusão apenas após resposta (`inviteAcceptCompletedKeyRef`), dependência primitiva (`hasValidatedSession`), reset explícito de `acceptingInvite` em signout/dismiss/early-return e ocultação do bloco `Configuração inicial concluída` quando há erro de convite.
- **`F05` — Mensagens contraditórias após aceite correto (`AC98`, `AC109`)**:
  - **Camada responsável**: Apresentação (`frontend/src/App.tsx`).
  - **Solução orientada à causa**: sincronizar imediatamente `consultant` a partir do payload `PlatformInvitationAcceptResponse` (`is_consultant`, `can_invite_consultants`), impedir flash de `showSetupClosed` antes do aceite automático (`pendingAutoInviteAccept`), cancelar aceites duplicados via `AbortController`, limpar `inviteError` em nova autenticação e apresentar `inviteAcceptedNotice` com `StatusBanner state="success"`.
- **`F06` — Painel de link durante expiração do convite com a página aberta (`AC97`, `AC109`)**:
  - **Camada responsável**: Apresentação (`frontend/src/pages/consultants/PlatformInvitationsSection.tsx` + `pt-BR.json`).
  - **Solução orientada à causa (validada sob controle de tempo sem alterar opções `24 h`/`72 h`/`168 h`/`720 h`)**: agendar temporizador único até a expiração mais próxima com teto seguro 32-bit (`MAX_SAFE_TIMEOUT_MS`), listener `visibilitychange` e guarda anti-loop `expiredReloadedIdsRef`, ocultando automaticamente o painel de link, atualizando o status para `Expirado` sem botão de revogação e exibindo feedback não empilhado.

### 2. Entrega 4.1B — Organização da Área da Consultoria em 5 telas independentes e tela unificada Consultores (`FR-035`–`FR-035G`, `AMB-08`, `AMB-09`)

- **Avaliação de roteamento e dependências**: **não adicionar novas bibliotecas de roteamento** (`react-router-dom` ou similares) nesta etapa, pois o escopo possui 5 telas planas autenticadas e a instalação de nova dependência não apresenta justificativa demonstrada. Utilizar a History API nativa (`window.history.pushState` / `popstate`) encapsulada em `frontend/src/lib/consultancyNavigation.ts`, preservando integralmente o fluxo `/?invite=<token>` e prevendo fallback SPA para Cloudflare Pages (`frontend/public/_redirects` ou configuração equivalente).
- **Telas independentes e fronteiras de dados**:
  - `OverviewPage` (`/`, `/visao-geral`): contexto autenticado, situação das permissões adicionais e atalhos para as áreas autorizadas; **sem** novos indicadores analíticos ou gráficos (`FR-035B`) e **zero** requisições automáticas de listagens de outras telas.
  - `ConsultantsPage` (`/consultores`): **listagem principal unificada** consumindo `GET /api/consultants` (consolidada, filtrada e paginada no servidor — **sem** separar consultores cadastrados e convidados em listagens principais independentes e **sem** carregar integralmente todos os registros no navegador) e visualização de detalhes sob demanda via `GET /api/consultants/{entryKey}` (`FR-035C`–`FR-035G`, `AMB-08`, `AMB-09`). Ações administrativas e blocos de histórico aparecem progressivamente conforme a entrega implementada e as permissões efetivas do operador.
  - `ClientsPage` (`/clientes`): encapsula `ClientsSection.tsx` com paginação e filtros preservados.
  - `JourneysPage` (`/jornadas`): encapsula `JourneysSection.tsx` preservando **integralmente** o modelo canônico `journeysState.ts` (`useReducer`, `persistedById`, `version`, `dirty`/`baseVersion` e invariantes P2-1 a P2-7 aprovadas no PR #2), carregando apenas os contextos de clientes necessários quando a tela é acessada.
  - `ProfilePage` (`/meu-perfil`): dados básicos da identidade autenticada (`FR-005`), autodesativação do cadastro de consultor na Entrega 4.2C (`FR-036B`) e futura integração com edição de perfil/preferências (`T044`/`T046`) e exclusão de conta (`US9`).
- **Desenho da consolidação contextual, filtros, paginação e privacidade na tela Consultores (`AMB-08`, `AMB-09`, Princípio XXI)**:
  - **Reuso integral das estruturas existentes (zero novas tabelas para visualização)**: consulta consolidada (RPC PostgreSQL somente leitura protegida por autorização + serviço backend `consultant_directory_service.py`) sobre `identity`, `consultant_registration`, `platform_invitation` (filtrada por `issuer_identity_id = caller` somente se o operador possuir `inclusion_consultants` ativo), `permission_grant` (a partir de `4.2A`/`4.2B`) e `consultant_lifecycle_event` (a partir de `4.2C`).
  - **Chave única de consolidação sem inventar identidades (`AMB-08`)**:
    - Pessoas já cadastradas como consultoras: consolidadas por `identity_id` (`entry_key = "consultant:<identity_id>"`), vinculando apenas registros históricos comprovadamente associados (`invited_identity_id = identity_id`, ou convite aceito vinculado à mesma identidade).
    - Pessoas convidadas ainda não cadastradas (apenas quando o operador tem `inclusion_consultants` ativo e foi o emissor): consolidadas provisoriamente por `lower(trim(invited_email))` — **sem criar linha em `identity` nem associar registros sem vínculo comprovado** — expostas em URL por `entry_key = "invite:<latest_invitation_id>"` (nunca expondo e-mail bruto na URL de rota para cumprir `NFR-013`/`PRIV-007`).
  - **Precedência puramente visual da situação atual (`AMB-08`, sem alterar estados armazenados)**:
    1. `consultant_active` ou `consultant_deactivated` (se existir `consultant_registration`);
    2. `invite_pending` (se não cadastrada e houver convite pendente dentro da validade emitido pelo operador);
    3. situação do convite encerrado mais recente emitido pelo operador (`invite_revoked` ou `invite_expired`).
  - **Visibilidade granular garantida nas camadas de Negócio e Dados (`AMB-07`, `AMB-09`, `FR-035F`, `FR-035G`)**:
    - **Qualquer consultor ativo** (mesmo sem permissões adicionais): visualiza na listagem principal **apenas `display_name` e `current_status`** (`consultant_active` | `consultant_deactivated`) dos consultores cadastrados — **sem** e-mail privado, sem permissões administrativas, sem acesso a clientes/jornadas e sem entradas de convidados não cadastrados.
    - **Titular ativo de `inclusion_consultants`**: visualiza adicionalmente as pessoas convidadas por ele ainda não cadastradas (com `invited_email` no corpo JSON), resumos/contadores dos **seus próprios** convites e, nos detalhes, o `invitation_history` restrito exclusivamente aos convites que ele próprio emitiu (`AMB-07`) + `permission_history` de `inclusion_consultants` (a partir da `4.2A`).
    - **Titular ativo de `deactivate_consultants`** (a partir da `4.2B`/`4.2C`): visualiza adicionalmente a titularidade de `deactivate_consultants`, o `permission_history` de `deactivate_consultants` (`4.2B`) e o `lifecycle_history` (desativações, reativações e justificativas obrigatórias — `4.2C`), **sem** ver convites de outros emissores nem convidados não cadastrados caso não detenha `inclusion_consultants`.
    - **Filtros, resumos, contadores (`status_counts`) e paginação (`page`, `page_size`, `total`, `has_more`)** são calculados **exclusivamente sobre o conjunto já filtrado pela autorização efetiva do operador no servidor**, garantindo que contadores, filtros ou páginas nunca revelem a existência de convidados ou eventos não autorizados.
  - **Dependências progressivas entre entregas na tela Consultores**:
    - Em **`4.1B`**: a listagem unificada, filtros por situação atual, paginação e painel de detalhes entram em operação com `consultant_active` e convites emitidos pelo operador (`invite_pending`/`invite_revoked`/`invite_expired`); filtros/blocos de `consultant_deactivated`, permissões e lifecycle existem no contrato, mas ficam vazios/indisponíveis até suas entregas respectivas;
    - Em **`4.1C`**: o detalhe passa a exibir a trilha completa `platform_invitation_event` e habilita **Gerar novo link** e **Convidar novamente** conforme `AMB-10`;
    - Em **`4.2A` / `4.2B`**: habilitam gestão e histórico de `inclusion_consultants` (`4.2A`) e `deactivate_consultants` (`4.2B`) sobre `permission_grant` SSOT;
    - Em **`4.2C`**: habilita ações de Desativar/Reativar, popula `consultant_deactivated` e expõe `lifecycle_history` + justificativas aos titulares de `deactivate_consultants`.
- **Estrutura compartilhada, code splitting e ciclo de vida de requisições**:
  - `ConsultancyShell` (`frontend/src/components/layout/ConsultancyShell.tsx`): navegação compartilhada responsiva (desktop lateral + menu/tabs acessíveis sem overflow em `360 px`), `aria-current="page"`, gerenciamento de foco por teclado e reuso exclusivo dos Design Tokens e componentes aprovados no Recorte 1.
  - **Carregamento de código sob demanda**: `React.lazy` + `Suspense` por tela com fallback acessível (`StatusBanner state="info"`), reduzindo o bundle inicial (atualmente `612,67 kB`).
  - **Carregamento de dados sob demanda e preservação de estados**: estado leve de filtros/paginação por área mantido em nível do `ConsultancyShell`; requisições disparadas apenas para a tela ativa, com `AbortController` na saída/mudança de filtro e descarte de respostas fora de ordem.
  - **Invariantes obrigatórias de navegação (`4.1B`)**:
    1. **Acesso direto às rotas**: abrir diretamente `/visao-geral`, `/consultores`, `/clientes`, `/jornadas` ou `/meu-perfil` funciona tanto no servidor de desenvolvimento Vite quanto em produção via fallback SPA na Cloudflare Pages (`frontend/public/_redirects` com `/* /index.html 200`); rotas desconhecidas redirecionam com segurança para `/visao-geral` (quando autenticado) ou tela de login.
    2. **Atualização da página com `F5`**: recarregar qualquer uma das 5 rotas restaura/valida a sessão e permanece na mesma tela solicitada (sem descartar a rota ativa de volta para `/`).
    3. **Botões Voltar e Avançar do navegador**: listener `popstate` em `consultancyNavigation.ts` sincroniza o histórico do navegador com a tela ativa, cancela requisições obsoletas da tela anterior e reposiciona o foco de acessibilidade.
    4. **Preservação do fluxo de aceite de convites**: URLs `/?invite=<token>` (ou `?invite=` em qualquer rota) preservam o parâmetro durante validação de preview, criação de conta/login e aceite automático, limpando exclusivamente o parâmetro `invite` via `window.history.replaceState` após aceite bem-sucedido.
    5. **Controle de acesso às rotas**: usuários não autenticados nunca renderizam telas da Área da Consultoria (vendo apenas login/aceite); consultores desativados perdem acesso imediato a todas as 5 rotas da Área da Consultoria (`RD07`, preservando `Meu perfil`/exclusão e participações `Governança`/`Operacional` em `AMB-06`); a tela **Consultores** expõe a listagem autorizada e somente ações/blocos compatíveis com as permissões efetivas do operador, com validação autoritativa sempre nas camadas de Negócio e Dados (`FR-028`).
    6. **Cancelamento de requisições obsoletas**: troca rápida de telas, `popstate` ou mudança de filtro/página aborta chamadas anteriores via `AbortController` e ignora respostas com sequência anterior.
    7. **Preservação dos mecanismos de consistência de jornadas**: `JourneysPage` preserva integralmente [journeysState.ts](../../frontend/src/pages/management/journeysState.ts) (`useReducer`, `persistedById`, versionamento lógico `version`, `dirty`/`baseVersion`, alerta de base obsoleta e todas as invariantes P2-1 a P2-7).
  - **Paginação retrocompatível (`A1`)**: evoluir listagens (`GET /api/clients`, `GET /api/journeys`, `GET /api/invitations/platform` e `GET /api/consultants`) com parâmetros opcionais `page` e `page_size` e metadados opcionais (`total`, `page`, `page_size`, `has_more`), mantendo `items` inalterado para preservar contratos e testes já aprovados.
  - **Autorização nas camadas responsáveis**: a visibilidade de itens de navegação e ações reflete `/api/session` e as respostas do servidor, mas toda operação e consulta permanece obrigatoriamente validada na Camada de Negócio e na Camada de Dados/RLS (`FR-028`, `NFR-031`).

### 3. Entrega 4.1C — Detalhes de convites, `Gerar novo link` e `Convidar novamente` (`FR-031C`–`FR-031I`, `AMB-07`, `AMB-10`)

- **Evolução incremental de persistência (justificada exclusivamente por necessidade de dados/auditoria, reutilizando `platform_invitation` sem novas tabelas para reemissão)**:
  - Em `public.platform_invitation`: adicionar colunas incrementais `link_generation integer NOT NULL DEFAULT 1` e `last_link_generated_at timestamptz` (já previstas para rotação de link).
  - Criar tabela de trilha imutável `public.platform_invitation_event` (`issued`, `link_regenerated`, `accepted`, `revoked`, `expired` — com coluna opcional `reason` padronizada como `manual`, `superseded_by_reissue`, `issuer_permission_revoked`, `issuer_deactivated` — sem armazenar tokens brutos nem PII excessiva). **Nenhuma nova tabela é criada para `Convidar novamente`**: a reemissão reutiliza `platform_invitation` e o índice único parcial existente `(invited_email) WHERE status = 'pending'`.
- **Operação 1 — `Gerar novo link` (`FR-031D`, `FR-031F`)**:
  - Endpoint: `POST /api/invitations/platform/{invitationId}/regenerate-link` → RPC `regenerate_platform_invitation_link`.
  - Opera exclusivamente sobre o **mesmo convite pendente** emitido pelo operador (`issuer_identity_id = caller`, `403` se outro emissor ou sem permissão).
  - Sob `SELECT ... FOR UPDATE`, rejeita com `409` convites aceitos (`invitation_already_accepted`), revogados (`invitation_already_revoked`) ou expirados (`invitation_expired`, atualizando `status = 'expired'` se `expires_at <= now()`).
  - Substitui atomicamente `token_hash` pelo hash SHA-256 do novo token (invalidando imediatamente o token anterior), **preserva integralmente `expires_at` original** (sem prorrogação automática), incrementa `link_generation`, grava evento `link_regenerated` e retorna o novo token **uma única vez** no corpo da resposta.
- **Operação 2 — `Convidar novamente` (`FR-031G`, `FR-031H`, `FR-031I`, `AMB-10`)**:
  - Endpoint dedicado: `POST /api/invitations/platform/reissue` (corpo: `{ invited_email, expires_in_hours }`) → RPC transacional `reissue_platform_invitation` (sem `service_role`, Bearer JWT + `anon`).
  - Executa **inteiramente dentro de uma única transação PostgreSQL serializada por `pg_advisory_xact_lock` sobre o e-mail normalizado**:
    1. Valida consultor ativo + permissão ativa `inclusion_consultants` (`403` caso ausente).
    2. Verifica cadastro existente para o e-mail normalizado: se **consultor ativo** → `409 already_active_consultant`; se **consultor desativado** → `409 deactivated_consultant_requires_reactivation` (exige reativação conforme `FR-036A`/`AMB-01`, sem novo convite).
    3. Localiza e trava (`FOR UPDATE`) eventual convite `pending` para o e-mail normalizado:
       - Se `expires_at <= now()`: transita para `expired` (gravando evento `expired`) e prossegue;
       - Se pendente ativo e **`issuer_identity_id <> caller`**: aborta com **`409 pending_invitation_by_another_issuer`** com mensagem genérica segura que **não revela identidade, e-mail ou metadados do outro emissor** (`FR-031`, `AMB-07`, `AMB-10`);
       - Se pendente ativo e **`issuer_identity_id = caller`**: revoga o pendente anterior (`status = 'revoked'`, `revoked_at = now()`) e registra evento `revoked` (`reason = 'superseded_by_reissue'`) **dentro da mesma transação**.
    4. Insere o **novo convite** com nova validade `expires_at = now() + expires_in_hours`, novo `token_hash` SHA-256 e `link_generation = 1`, gravando evento `issued`.
    5. **Garantia de rollback atômico (`AMB-10`)**: se qualquer passo da nova emissão falhar (erro de validação, restrição ou falha interna), toda a transação PostgreSQL sofre `ROLLBACK` automático — garantindo que **o convite pendente anterior do operador NÃO seja revogado indevidamente**.
    6. Retorna `201 Created` com o novo convite, `superseded_invitation_id` (quando houve revogação de pendente próprio) e o novo `invitation_token` **uma única vez**.
- **Consulta de detalhes (`FR-031C`, `AMB-07`)**:
  - `GET /api/invitations/platform/{invitationId}` → `get_platform_invitation_detail`: valida permissão ativa `inclusion_consultants` + `issuer_identity_id = caller` (`403` para outros titulares); retorna detalhes e `platform_invitation_event` em qualquer estado sem token recuperável (`A5`).
- **Apresentação, concorrência e ausência de e-mail automático (`DP-001`)**:
  - A UI diferencia visual e textualmente **Gerar novo link** (sobre pendente próprio, mantendo validade original) de **Convidar novamente** (disponível em pendente próprio, revogado ou expirado, com seleção de nova validade; oculto/bloqueado para consultor ativo ou desativado).
  - Após **Convidar novamente**, o painel do novo link permanece aberto e disponível para cópia manual (ligado ao `invitationId` do novo convite criado, substituindo qualquer painel anterior obsoleto — preservando integralmente a correção `F02` da `4.1A`).
  - Nenhuma das duas operações dispara envio automático de e-mails (`FR-031E`, `DP-001`).

### 4. Entregas 4.2A, 4.2B e 4.2C — Fonte única de verdade de permissões adicionais e ciclo de vida de consultores (`FR-036`–`FR-036F`, `RD01`–`RD14`, `AMB-01`–`AMB-06`)

- **Fonte única de verdade (`permission_grant` — eliminando fontes concorrentes e duplicação de estado)**:
  - **Avaliação das estruturas existentes**: na migration já aplicada `20261210102000_inclusion_permission.sql`, `public.permission_grant` já possui `id`, `grantor_identity_id`, `grantee_identity_id`, `permission_kind`, `status` (`active`/`revoked`), `granted_at`, `revoked_at`, `cascade_root_grant_id`, `revoked_reason` e o índice `permission_grant_single_active_origin (permission_kind) WHERE status = 'active' AND grantor_identity_id IS NULL`. Criar uma terceira tabela `additional_permission` coexistindo com `permission_grant` e `inclusion_permission` introduziria fontes de verdade concorrentes e risco de divergência de autorização.
  - **Decisão definitiva (`ADR-12` refinada)**: **`public.permission_grant` é a fonte única de verdade (SSOT)** tanto do estado vigente quanto do histórico completo de concessões das duas permissões adicionais (`inclusion_consultants` e `deactivate_consultants`). **Nenhuma tabela paralela `additional_permission` será criada.**
    - Titularidade vigente de uma permissão `K` = existência da linha única ativa em `public.permission_grant` onde `grantee_identity_id = X AND permission_kind = K AND status = 'active'`, garantida por índice único parcial `(grantee_identity_id, permission_kind) WHERE status = 'active'` (substituindo o índice anterior apenas por `grantee_identity_id`).
    - Concedente ativo atual = `grantor_identity_id` dessa linha ativa (`NULL` exclusivamente para origem inicial ou sucessor independente).
  - **Estratégia de migração incremental e descontinuação controlada da tabela legada `public.inclusion_permission` (*Expand → Migrate Readers → Contract*)**:
    1. **Expand (Entrega 4.2A)**: ampliar `CHECK (permission_kind IN ('inclusion_consultants', 'deactivate_consultants'))` e substituir o índice único parcial para `(grantee_identity_id, permission_kind) WHERE status = 'active'`; criar `public.permission_revocation` (`T026`) referenciando `permission_grant (id)`.
    2. **Migrate Readers (Entrega 4.2A)**: migrar **todas** as RPCs de autorização (`get_consultant_session`, `_require_inclusion_permission_identity_id`, `list/create/revoke/regenerate_platform_invitation` e novas RPCs de permissões/desativação) para consultar **exclusivamente** `public.permission_grant` (zero consultas de autorização em `inclusion_permission`). Durante a transição, manter `public.inclusion_permission` somente como projeção de compatibilidade atualizada exclusivamente por função/trigger interno derivado de `permission_grant` (nunca escrita diretamente por serviços nem usada para decidir autorização), preservando integralmente os registros e testes legados sem reset do banco.
    3. **Contract (descontinuação posterior controlada)**: após migrar eventuais asserções legadas (`first_consultant.sql`) para `permission_grant`, converter `inclusion_permission` em `VIEW` derivada de `permission_grant` ou removê-la em migration futura expressamente autorizada — eliminando definitivamente o resquício legado sem downtime ou perda de dados.
- **Núcleo puro de domínio no backend** (`backend/app/services/additional_permission_service.py` + `authorization.py`):
  - Único conjunto de funções puras parametrizado por `AdditionalPermissionKind` (`inclusion_consultants` | `deactivate_consultants`) para: verificação de titularidade ativa, detecção de ciclos em grafo dirigido, unicidade de concedente ativo, cálculo de subárvore em cascata e avaliação **pós-cascata** de proteção do último titular em **ambas** as permissões (`FR-011C`, `RD05`, `AMB-05`), sem duplicar regras e sem criar superadministrador implícito.
  - `/api/session` evolui de forma retrocompatível para retornar `can_deactivate_consultants: boolean` ao lado de `can_invite_consultants: boolean`, consultando sempre o estado vigente em `permission_grant` (`FR-030C`).
- **Entrega 4.2A — Mecanismo comum e gerenciamento de `inclusion_consultants`**:
  - `GET /api/consultants` (paginado, dados mínimos conforme autorização);
  - `GET /api/permissions/grants` (consulta de concessões vigentes/histórico autorizados por `permission_kind`);
  - `POST /api/permissions/grants` e `POST /api/permissions/grants/{grant_id}/revoke` operando sobre o mecanismo comum (`permission_grant` + `permission_revocation`), inicialmente exercitados ponta a ponta para `inclusion_consultants` (incluindo cascata de dependentes, bloqueio de último titular pós-cascata e invalidação automática de convites pendentes de plataforma ao perder `inclusion_consultants` — `FR-031A`).
- **Entrega 4.2B — Gerenciamento da permissão `deactivate_consultants` (`RD01`–`RD05`)**:
  - Backfill idempotente garantindo ao consultor inicial ativo a linha de origem em `permission_grant` para `deactivate_consultants` (`grantor_identity_id IS NULL`, `RD01`), mantendo novos consultores sem essa permissão (`RD02`);
  - Habilitação da concessão, delegação e revogação pelo concedente da hierarquia independente `deactivate_consultants` sobre exatamente o mesmo motor e endpoints `/api/permissions/grants*` da 4.2A (verificando independência estrita: titular de `inclusion_consultants` não concede/revoga `deactivate_consultants` e vice-versa).
- **Entrega 4.2C — Desativação, autodesativação, transferência de responsabilidade e reativação (`RD06`–`RD14`, `AMB-01`–`AMB-06`)**:
  - Nova tabela de auditoria `public.consultant_lifecycle_event` (`actor_identity_id`, `target_identity_id`, `event_type` in `['deactivated', 'self_deactivated', 'reactivated']`, `reason`, `self_permission_loss_acknowledged`, `effects_summary`, `occurred_at` — sem credenciais nem PII excessiva).
  - **Pré-avaliação de impacto NÃO é autorização definitiva (`impact_fingerprint` + reavaliação atômica obrigatória)**:
    - `POST /api/consultants/{identity_id}/deactivation-impact` (e `POST /api/consultants/me/deactivation-impact` para autodesativação) calcula o impacto atual sem alterar dados: bloqueios (`last_inclusion_holder_after_cascade`, `last_deactivation_holder_after_cascade`, `orphan_active_clients`, `orphan_active_journeys`), listas de clientes/jornadas ativos que exigem transferência prévia (`AMB-03`/`RD11`), permissões afetadas em cascata nas duas hierarquias, `operator_will_lose_permissions` (`AMB-05`) e um **`impact_fingerprint`** determinístico (hash do snapshot de impacto apresentado ao operador).
    - `POST /api/consultants/{identity_id}/deactivate` e `POST /api/consultants/me/deactivate` exigem `confirmed: true`, `reason` obrigatório (`RD06`), `impact_fingerprint` confirmado pelo operador e `acknowledge_self_permission_loss: true` quando `operator_will_lose_permissions` não for vazio (`AMB-05`).
    - Dentro da transação serializada no PostgreSQL (advisory lock de governança + `FOR UPDATE`), **todas** as condições de autorização, continuidade de clientes/jornadas ativos, proteção pós-cascata dos últimos titulares de ambas as permissões e consequências da cascata são **reavaliadas atomicamente**. **Se o impacto recalculado divergir do `impact_fingerprint` confirmado pelo operador** (ex.: houve nova delegação, novo cliente/jornada atribuído ou o operador passou a perder uma permissão própria desde a pré-avaliação), **a operação é imediatamente interrompida com HTTP `409 Conflict` (`deactivation_impact_changed`)**, retornando o impacto atualizado e exigindo nova avaliação e confirmação explícita!
  - **Transferência prévia de responsabilidade (`AMB-03`, `RD11`)**:
    - Endpoints dedicados `POST /api/clients/{client_id}/consultants` (associar outro consultor ativo ao cliente ativo) e `POST /api/journeys/{journey_id}/consultants` (associar outro consultor ativo à jornada ativa) para garantir continuidade antes da desativação sem conceder acesso lateral automático e preservando todo o histórico (`RD10`).
  - **Efeitos atômicos da desativação/autodesativação**:
    - Altera exclusivamente `consultant_registration.status = 'deactivated'` (bloqueio imediato da Área da Consultoria em sessões ativas e novas requisições `RD07`, **sem** alterar `identity.status`, participações `Governança`/`Operacional`, `Meu perfil` ou exclusão de conta `RD12`/`AMB-06`), remove vínculos ativos de Consultoria preservando clientes/jornadas/contribuições/histórico (`RD10`), invalida convites pendentes do consultor (`RD08`), revoga suas concessões em `permission_grant` e dependentes em cascata nas duas hierarquias gravando `permission_revocation` (`RD09`), e registra evento auditável em `consultant_lifecycle_event` (`RD13`).
  - **Reativação (`AMB-01`, `RD14`)**:
    - `POST /api/consultants/{identity_id}/reactivate`: acessível a qualquer titular ativo de `deactivate_consultants`, exigindo `confirmed: true` e `reason` obrigatório; altera `consultant_registration.status` para `'active'` sem novo convite e **sem** restaurar permissões adicionais, vínculos com clientes ou participações de Consultoria anteriores, registrando auditoria em `consultant_lifecycle_event`.
  - **Convite excepcional de sucessão (`FR-036D` / `AMB-04`)**: fronteira preservada em `data-model.md`, mantida estritamente diferida para **US10 (`T100–T101`)** após deliberação humana de `SUC-01`, `SUC-02` e `SUC-03`.

### 5. Entrega 4.3 — Validação integrada e aceite humano obrigatório (`T151`)

Antes do encerramento do Recorte 4, a Entrega 4.3 consolida evidências verificáveis em nove dimensões complementares:

1. **Testes automatizados completos do recorte**: Pytest (unitário de hierarquias/ciclos/cascata + integração das APIs), SQL/RLS transacional (`ROLLBACK`), Vitest (unitário de tokens, `App`, `JourneysSection`/`journeysState`, `ConsultancyShell`, convites e consultores), build TypeScript/Vite e Playwright E2E.
2. **Integração real com Supabase local**: execução contra stack real (`Vite 5173 → FastAPI 8000 → Supabase Auth/PostgREST 54321 → PostgreSQL 54322`) com todas as migrations aplicadas incrementalmente sem reset (`supabase migration list` igual) e zero dados residuais/alteração dos registros existentes.
3. **Testes negativos de autorização (backend + banco/RLS)**: bloqueio `401`/`403` para não autenticados, não consultores, consultores desativados em sessão ativa, acesso cruzado entre emissores de convite (`AMB-07`), elevação entre `inclusion_consultants` e `deactivate_consultants` (`FR-036`), revogação por não-concedente (`FR-011A`, `RD04`) e tentativas diretas via PostgREST/SQL.
4. **Testes de isolamento**: não herança de clientes/jornadas/permissões em novo consultor (`AC13`), isolamento de convites por emissor (`AMB-07`), preservação de participações `Governança`/`Operacional` e `Meu perfil`/exclusão após desativação do cadastro de consultor (`AMB-06`), e reativação sem restauração de acessos/permissões anteriores (`RD14`).
5. **Testes de concorrência**: regeneração de link × aceite × revogação × segunda regeneração (`409` consistente), concessões/revogações simultâneas, e desativação com mudança de estado entre pré-avaliação e confirmação (`impact_fingerprint` divergente → `409 deactivation_impact_changed` exigindo nova confirmação).
6. **Testes de regressão**: autenticação/restauração de sessão (PR #1), gerenciamento de clientes (Recorte 2), gerenciamento de jornadas e invariantes P2-1 a P2-7 (Recorte 3), correções de `F01` a `F06` (`4.1A`) e navegação direta/`F5`/voltar-avançar/`?invite=` (`4.1B`).
7. **Responsividade e acessibilidade (híbrida automatizada + manual)**: viewport `360x800` e `1280x800` com `scrollWidth <= innerWidth` sem mascaramento indevido, navegação por teclado (`Tab`/`Shift+Tab`/`Enter`/`Escape`), `:focus-visible`, comunicação independente de cor e aderência aos critérios aplicáveis da WCAG 2.2 AA (mantendo `T121` para revisão integral futura).
8. **Testes independentes pela interface**: rodada exploratória/funcional executada exclusivamente via navegador com contas/dados sintéticos exclusivos, sem expor senhas ou tokens em capturas ou relatórios.
9. **Aceite humano obrigatório (`T151`)**: apresentação das evidências consolidadas, limitações conhecidas e aprovação humana explícita do responsável pelo produto — distinta da conclusão integral do incremento (`T141` `/speckit-converge`), do versionamento, do CI e da autorização de publicação.

### 6. Governança preservada (`DP-001`, `DP-002`, `SUC-01`–`SUC-03`, Northflank e `P2-3`)

- **`DP-001`** (envio/reenvio automático de convites por e-mail) e **`DP-002`** (revisão e aprimoramento da política de segurança das senhas) permanecem registradas como dívidas do produto aprovadas, **sem implementação nesta etapa**, preservando todos os controles vigentes e condicionando a abertura comercial/usuários reais externos.
- **`SUC-01` a `SUC-03`** permanecem como decisões pendentes específicas de **US10 (`T100–T101`)**, sem resolução unilateral.
- A estratégia de publicação **Cloudflare Pages + Northflank + Supabase** (`ADR-04`, `ADR-05`, `ADR-10`, `deployment.md`) e a transferência da validação exploratória de **`P2-3`** para **US5 (`FR-018` / `T066–T073`)** permanecem integralmente preservadas.

### Ambientes operacionais e fronteira entre experimentação restrita e abertura comercial

- **DEV (local)**: ambiente existente (`Vite` + `FastAPI` + `Supabase local`) com dados sintéticos.
- **Ambiente online definitivo**: provisionado uma única vez sobre `Cloudflare Pages + Northflank + Supabase` para evoluir futuramente ao uso comercial sem troca planejada de fornecedor, banco de dados ou endereço público. Inicia em modo de **experimentação restrita às pessoas envolvidas no desenvolvimento do produto**, com clientes e jornadas exclusivamente fictícios.
- **Separação futura de ambientes adicionais** (ex.: homologação/staging): planejada via projetos/branches independentes nos mesmos provedores, sem obrigar migração do ambiente online inicial.
- **Distinção normativa obrigatória**: infraestrutura definitiva **não** equivale a autorização para abertura comercial ou usuários reais externos. A abertura comercial permanece condicionada ao cumprimento integral dos requisitos constitucionais (política central de retenção aprovada, exclusão automatizada, sucessão segura, backups/restauração validados, WCAG 2.2 AA integral, `/speckit-converge` e upgrade autorizado dos planos gratuitos). Ver [deployment.md](./deployment.md) e [risks-and-decisions.md](./risks-and-decisions.md).

### Continuidade, proporcionalidade e convergência

- Priorizar exclusivamente as nove skills oficiais do Spec Kit (`.agents/skills/speckit-*`), sem modificá-las e sem criar skill personalizada de aceite incremental.
- Classificar pendências de forma proporcional em: (1) impedimentos reais para a entrega atual, (2) dívidas técnicas que permitem continuidade (preservando as dívidas locais já registradas e a situação conhecida do pipeline remoto `VSM CI`) e (3) requisitos obrigatórios antes da publicação.
- Diante de qualquer falha identificada (em desenvolvimento, testes automatizados/exploratórios, Code Review ou uso), em qualquer componente (frontend, backend, banco de dados, integrações, segurança, infraestrutura ou agentes de IA), executar revisão arquitetural proporcional de 9 passos (Constituição `1.4.0`, Princípios II, XIX e XX): identificar causa raiz e camada responsável, revisar contratos entre camadas e cenários correlatos, corrigir na camada responsável, justificar explicitamente alterações em outras camadas, demonstrar preservação das responsabilidades arquiteturais sem refatoração generalizada nem acúmulo de correções pontuais, e cobrir falha original, cenários relacionados e contratos afetados em testes de regressão.
- Atualizar seletivamente `tasks.md`, `HANDOFF.md`, `TEST-STATUS.md` e `TECHNICAL-DEBT.md` ao final de cada recorte, mantendo aceite funcional, versionamento, CI e publicação como eventos distintos.
- Executar `/speckit-converge` antes do encerramento definitivo do incremento `001-fundacao-colaborativa`.

## Estrutura do projeto planejada

```text
specs/001-fundacao-colaborativa/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── openapi.yaml
│   ├── authorization-matrix.md
│   ├── test-strategy.md
│   └── traceability-matrix.md
├── quickstart.md
├── risks-and-decisions.md
├── deployment.md
└── async-messaging.md
```

No código-futuro, a estrutura só deverá ser criada no incremento de implementação:

```text
frontend/
backend/
supabase/migrations/
supabase/tests/
.github/workflows/
```

## Rastreabilidade

Os artefatos preservam os identificadores FR/NFR/AC/SC da especificação.
O planejamento não cria requisitos de negócio novos; pendências continuam pendentes.

## Complexity Tracking

Nenhuma exceção constitucional está registrada como aceita. O produto deve aprovar qualquer desvio.

## Reavaliação pós-design

- O plano não implementa capacidades metodológicas futuras.
- O modelo separa identidade, cadastro consultor, participação e permissão.
- Os contratos incluem convites e exclusão sem implementar código.
- Os testes cobrem autorização negativa, cascata, concorrência e recuperação.
- A política central de retenção permanece pendente e bloqueia publicação real.
- Os planos gratuitos (`Cloudflare Pages Free`, `Northflank Developer Sandbox` e `Supabase Free`) foram verificados em documentação oficial e **não** são considerados garantia de produção ou uso comercial.
- O backend em container Docker portável no Northflank evita dependências proprietárias desnecessárias e suporta ampliação in-place para futuro processamento agêntico.
- O Constitution Check contempla integralmente os **21 princípios da Constituição 1.4.0** (incluindo separação em três camadas com contratos explícitos e testabilidade independente, revisão arquitetural orientada à camada responsável e independência contextual da apresentação nos Princípios II, XIX, XX e XXI, preservando integralmente a conformidade histórica das versões `1.0.0`–`1.3.0`).
- O Design System incremental centraliza tokens e primitivos apenas para a UI existente e Clientes/Jornadas/Consultores, sem antecipar componentes de incrementos futuros e sem novas dependências obrigatórias.
- A estratégia de testes garante testabilidade independente por camada (Dados, Negócio, Apresentação), contratos entre camadas, consolidação contextual, rollback atômico na reemissão de convites, diferencia verificações automatizadas e manuais de WCAG 2.2 nível AA e respeita a não repetição injustificada de testes aprovados.
- Os recortes planejados preservam os aceites anteriores (1ª entrega, Recortes 1, 2 e 3, `T142–T144`), os dados locais existentes e as alterações da Entrega `4.1A`, detalham as Entregas `4.1A` a `4.3` com tela **Consultores** unificada por chave única no servidor (`AMB-08`, `AMB-09`, zero alterações no modelo de dados por razões visuais), diferenciação atômica entre **Gerar novo link** (`expires_at` preservado) e **Convidar novamente** (nova validade + revogação de pendente próprio + rollback seguro em falha — `AMB-10`), `permission_grant` como SSOT, reavaliação atômica do `impact_fingerprint`, zero novas dependências no frontend e sem superadministrador implícito, mantêm `DP-001`/`DP-002`, `SUC-01`–`SUC-03`, estratégia Northflank/Cloudflare Pages/Supabase e `P2-3` em US5 devidamente governadas e preveem convergência integral antes do encerramento do incremento.
