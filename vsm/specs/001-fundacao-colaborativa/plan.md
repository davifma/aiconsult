# Plano de Implementação: Fundação Colaborativa da Plataforma VSM

**Branch da funcionalidade**: não criada

**Data**: 2026-12-09

**Atualização de planejamento (Constituição 1.2.0)**: 2026-12-10 — adequação incremental para incorporar os Princípios XVIII e XIX (`NFR-022` a `NFR-030`, `AC77` a `AC85`, `SC-017` a `SC-020`), preservando integralmente as decisões arquiteturais e técnicas aprovadas.

**Atualização de hospedagem e publicação (Northflank)**: 2026-12-11 — substituição aprovada do Render pelo **Northflank** como plataforma definitiva do backend Python/FastAPI (em container Docker portável), definição dos dois ambientes operacionais iniciais (`DEV` local e ambiente online definitivo inicialmente restrito à equipe), estratégia de publicação contínua e sequência mínima até a primeira publicação com custo mensal zero priorizado.

**Sincronização de planejamento (Constituição 1.3.0)**: 2026-12-11 — incorporação da obrigatoriedade de revisão arquitetural proporcional diante de falhas nos Princípios II e XIX (`INC-004`), preservando integralmente as decisões arquiteturais, técnicas e de negócio aprovadas.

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

| Princípio | Aplicável | Decisão de planejamento | Evidência esperada | Verificação |
|---|---|---|---|---|
| I. Especificação antes da implementação | Sim | O plano deriva exclusivamente da especificação aprovada | Matriz FR/AC → dados → contratos → testes | Revisão de rastreabilidade |
| II. Testes | Sim | Test-first, Vitest, Playwright e Pytest; exceções documentadas; diante de falhas, regressão cobrindo a falha original e cenários relacionados da mesma classe, reconhecendo que testes automatizados isolados não comprovam consistência arquitetural (Constituição 1.3.0) | Suites executáveis, cobertura de cenários negativos e regressão vinculada à revisão arquitetural | CI, relatório de testes e registro de revisão arquitetural |
| III. Mudanças pequenas e revisáveis | Sim | Incrementar fundações sem funcionalidades metodológicas | Commits posteriores por história; revisão de escopo | Análise de diff e plano de tarefas |
| IV. Observabilidade | Sim | Logs estruturados sem dados pessoais desnecessários | Registro de eventos relevantes e testes de vazamento | Teste de logs e auditoria |
| V. Segurança | Sim | Backend autoriza toda operação, RLS como defesa adicional | Matrizes RLS e testes positivos/negativos | Supabase test db e testes backend |
| VI. Colaboração desde a fundação | Sim | Identidade, cliente, jornada e os três perfis no modelo inicial | Migrações, políticas e testes de isolamento | Testes integração/e2e |
| VII. Facilitador Digital | Não neste incremento | Não implementar; manter extensibilidade explícita sem antecipar infraestrutura | Escopo fora da especificação | Análise de escopo |
| VIII. Controle humano/IA | Não neste incremento | Não implementar agentes; preservar apenas fronteiras futuras | Nenhuma decisão adicional neste incremento | Revisão de escopo |
| IX. Independência de fornecedores | Não neste incremento | Não integrar provedores neste incremento | Nenhuma credencial de IA requerida | Revisão de dependências |
| X. Integridade metodológica | Não neste incremento | Jornadas futuras fora do escopo | Nenhuma regra metodológica antecipada | Revisão de escopo |
| XI. Inteligência coletiva | Não neste incremento | Nenhum mapa ou contribuição metodológica | Regras fora do presente incremento | Revisão de escopo |
| XII. Visibilidade e integridade | Parcial | Não tratar mapas neste incremento; planejar acesso e integridade da fundação | Autorizações e auditoria do incremento | Testes de acesso |
| XIII. Experiência centrada no humano | Sim | Interfaces claras, acessíveis e internacionalizadas | Critérios UX, i18n e testes Playwright | Testes de acessibilidade e e2e |
| XIV. Sustentabilidade econômica | Sim | Priorizar planos gratuitos (`Cloudflare Pages Free`, `Northflank Developer Sandbox`, `Supabase Free`, `GitHub Actions Free`) com custo mensal zero na experimentação restrita, alertas de faturamento e nenhuma contratação automática; upgrade pago somente com aprovação explícita | Registro de limites oficiais, alertas de custo e revisão financeira antes de qualquer gasto ou abertura comercial | Revisão financeira e gate `T117` antes da publicação |
| XV. Incremento orientado por especificações | Sim | Plano rastreável à especificação ratificada para planejamento | Matriz FR/AC/NFR → artefatos de design | Análise de consistência |
| XVI. Internacionalização | Sim | i18next, pt-BR padrão, catálogos, fallback e formatos regionais | Catálogos e testes i18n | Unit/integration/e2e i18n |
| XVII. Privacidade | Sim | Política central futura como condição de publicação, minimização e segurança desde agora | Matriz de dados e retenção, políticas RLS | Revisão de segurança, LGPD e testes |
| XVIII. Identidade Visual e Coerência Semântica | Sim | Design Tokens centralizados com paleta institucional (`#3997F0` como referência principal), variantes acessíveis WCAG 2.2 AA, cores independentes para estados funcionais e evolução incremental do Design System somente para interface existente e Clientes/Jornadas (Alpha proMpto fora de escopo neste incremento sem impedimento estrutural) | Arquivo central de tokens, primitivos reutilizáveis sob demanda, razão de contraste ≥ 4,5:1 / ≥ 3,0:1 e ausência de cores legadas dispersas | Testes unitários de contraste/tokens (Vitest), verificação E2E de foco/teclado/ARIA/responsividade (Playwright) e revisão manual de acessibilidade e coerência visual |
| XIX. Aceite Incremental e Continuidade do Desenvolvimento | Sim | Decomposição em recortes verticais pequenos e aceitáveis independentemente (1. Design Tokens + adequação visual da UI existente; 2. Clientes; 3. Jornadas; 4. Convites de consultores), classificação proporcional em 3 níveis, revisão arquitetural obrigatória e proporcional diante de falhas em qualquer componente (sem exigir refatoração quando a arquitetura for adequada e vedado o acúmulo de correções pontuais sem avaliação arquitetural — Constituição 1.3.0), continuidade em `AGENTS.md`/`HANDOFF.md`/`TEST-STATUS.md`/`TECHNICAL-DEBT.md`, uso das 9 skills oficiais sem modificação e convergência integral antes do encerramento | Registros de aceite humano por recorte, decisões de revisão arquitetural diante de falhas, evidências automatizadas/manuais proporcionais e relatório `/speckit-converge` | Revisão de rastreabilidade, revisão arquitetural diante de falhas, controle de regressão seletiva e verificação `/speckit-converge` |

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
4. **Recorte 4 (mínimo para primeira publicação online restrita) — Convites de plataforma para novos consultores (`US3`)**: hierarquia/aciclicidade (`T016`, `T051`, `T054`), migrations de revogação e convite de plataforma (`T026`, parcela `platform_invitation` de `T027`), concessão/revogação e emissão/aceitação/revogação de convites (`T052–T053`, `T055–T058`), garantindo controle de ingresso fechado no ambiente online.
5. **Trilha paralela de infraestrutura e publicação contínua (preparada em paralelo aos Recortes 3 e 4)**: container Docker portável do backend (`backend/Dockerfile`), identificação de versão e `/health`, headers/CORS restritivo (`T111`), redação segura de logs (`T038`), secret scan no CI (`T084`/`T112`), revisão de limites gratuitos (`T117`), workflow controlado de deploy/migrations no GitHub Actions e smoke tests reais pós-publicação. Detalhamento completo em [deployment.md](./deployment.md).

### Ambientes operacionais e fronteira entre experimentação restrita e abertura comercial

- **DEV (local)**: ambiente existente (`Vite` + `FastAPI` + `Supabase local`) com dados sintéticos.
- **Ambiente online definitivo**: provisionado uma única vez sobre `Cloudflare Pages + Northflank + Supabase` para evoluir futuramente ao uso comercial sem troca planejada de fornecedor, banco de dados ou endereço público. Inicia em modo de **experimentação restrita às pessoas envolvidas no desenvolvimento do produto**, com clientes e jornadas exclusivamente fictícios.
- **Separação futura de ambientes adicionais** (ex.: homologação/staging): planejada via projetos/branches independentes nos mesmos provedores, sem obrigar migração do ambiente online inicial.
- **Distinção normativa obrigatória**: infraestrutura definitiva **não** equivale a autorização para abertura comercial ou usuários reais externos. A abertura comercial permanece condicionada ao cumprimento integral dos requisitos constitucionais (política central de retenção aprovada, exclusão automatizada, sucessão segura, backups/restauração validados, WCAG 2.2 AA integral, `/speckit-converge` e upgrade autorizado dos planos gratuitos). Ver [deployment.md](./deployment.md) e [risks-and-decisions.md](./risks-and-decisions.md).

### Continuidade, proporcionalidade e convergência

- Priorizar exclusivamente as nove skills oficiais do Spec Kit (`.agents/skills/speckit-*`), sem modificá-las e sem criar skill personalizada de aceite incremental.
- Classificar pendências de forma proporcional em: (1) impedimentos reais para a entrega atual, (2) dívidas técnicas que permitem continuidade (preservando as dívidas locais já registradas e a situação conhecida do pipeline remoto `VSM CI`) e (3) requisitos obrigatórios antes da publicação.
- Diante de qualquer falha identificada (em desenvolvimento, testes automatizados/exploratórios, Code Review ou uso), em qualquer componente (frontend, backend, banco de dados, integrações, segurança, infraestrutura ou agentes de IA), executar revisão arquitetural proporcional (8 passos previstos na Constituição 1.3.0, Princípios II e XIX): tratar a causa raiz sem acumular correções pontuais não avaliadas, admitindo correção localizada quando a arquitetura existente se mostrar adequada e cobrindo a falha original e cenários relacionados em testes de regressão.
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
- O Constitution Check contempla integralmente os 19 princípios da Constituição 1.3.0 (incluindo a obrigatoriedade de revisão arquitetural proporcional diante de falhas nos Princípios II e XIX, preservando a conformidade histórica ratificada sob a versão 1.2.0).
- O Design System incremental centraliza tokens e primitivos apenas para a UI existente e Clientes/Jornadas, sem antecipar componentes de incrementos futuros e sem novas dependências obrigatórias.
- A estratégia de testes diferencia verificações automatizadas e manuais de WCAG 2.2 nível AA e respeita a não repetição injustificada de testes aprovados.
- Os três recortes planejados preservam o aceite funcional da primeira entrega, mantêm as pendências registradas (incluindo o CI remoto) e preveem convergência integral antes do encerramento do incremento.
