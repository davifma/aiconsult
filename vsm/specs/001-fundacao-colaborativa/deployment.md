# Estratégia de ambientes e publicação

**Atualizado:** 2026-12-11 (adoção aprovada do Northflank para hospedagem do backend, substituindo o Render).

## 1. Arquitetura definitiva aprovada

| Camada | Plataforma aprovada | Escopo atual e evolução planejada |
|---|---|---|
| Frontend | **Cloudflare Pages** | SPA React, TypeScript, Vite, Tailwind CSS e i18next; distribuição global HTTPS com domínio próprio futuro sem troca de provedor. |
| Backend | **Northflank** | API Python/FastAPI em **container Docker portável** (`backend/Dockerfile`, imagem não-root, sem lock-in proprietário), preparado para futura expansão de processamento agêntico (workers/LangGraph/LiteLLM) na mesma infraestrutura. |
| Banco, Auth e Storage | **Supabase** | PostgreSQL com RLS, Supabase Auth e Supabase Storage; migrations incrementais versionadas em `supabase/migrations/`. |
| CI/CD | **GitHub Actions** | Testes automatizados (Vitest, Pytest, Playwright, SQL/RLS), validação de build/imagem Docker, secret scan e publicação controlada somente após aprovação de gates. |

Nenhum serviço externo foi criado, configurado ou contratado nesta etapa de planejamento.

---

## 2. Estratégia de ambientes operacionais

### 2.1. Dois ambientes iniciais

1. **DEV (desenvolvimento local existente)**
   - Frontend Vite (`127.0.0.1:5173`), backend FastAPI (`127.0.0.1:8000`) e stack Supabase local (`127.0.0.1:54321`/`54322`).
   - Dados exclusivamente sintéticos; segredos fora do Git (`.vsm-runtime/`, `frontend/.env.local`).
   - Migrations incrementais aplicadas sem reset.

2. **Ambiente online definitivo (inicialmente em modo de experimentação restrita)**
   - Provisionado diretamente na arquitetura definitiva (**Cloudflare Pages + Northflank + projeto Supabase dedicado**).
   - **Fase inicial — Experimentação restrita**: acesso fechado exclusivamente às pessoas envolvidas no desenvolvimento do produto; **clientes e jornadas obrigatoriamente fictícios**; dados pessoais mínimos limitados ao necessário para autenticação segura da equipe autorizada.
   - **Evolução sem migração planejada**: projetado para evoluir ao uso comercial na mesma conta/infraestrutura, mesmo banco Supabase e mesmo endereço público (ou domínio customizado apontado para a mesma stack), mediante upgrade autorizado de planos e cumprimento integral dos gates comerciais.
   - **Distinção normativa obrigatória**: provisionar a infraestrutura definitiva **não autoriza** uso comercial imediato nem abertura a usuários externos.

### 2.2. Separação futura de ambientes adicionais (sem migrar o ambiente inicial)

Quando o produto evoluir para operação comercial contínua, um ambiente adicional de **Homologação / Staging** poderá ser criado em paralelo sem migrar o ambiente online inicial:
- Cloudflare Pages: preview/branch dedicada ou projeto separado de homologação;
- Northflank: projeto ou serviço separado consumindo imagem da branch de homologação;
- Supabase: segundo projeto independente com dados exclusivamente sintéticos;
- GitHub Actions: `Environments` distintos (`online-restricted` / `production` e futuro `staging`) com segredos e regras de aprovação isolados.

---

## 3. Política financeira, viabilidade do plano gratuito e limites verificados

Prioridade: **custo mensal zero** na experimentação restrita. Nenhum gasto ou upgrade poderá ser contratado sem autorização explícita do responsável pelo produto.

### 3.1. Northflank — Developer Sandbox (plano gratuito)

Verificado na documentação oficial do Northflank (`northflank.com/pricing` e `northflank.com/docs`):

- **Cotas do Sandbox**: até **2 serviços**, **2 jobs**, **1 addon/banco** (não utilizado, pois o banco fica no Supabase), até **2 projetos** e **1 cluster BYOC** (limite equivalente a até \$20/mês de recursos na Northflank Cloud dentro do Sandbox).
- **Disponibilidade contínua**: **always-on, sem hibernação/sleep por inatividade** (elimina o cold start de ~1 min do Render Free).
- **CPU e memória**: perfil pequeno compartilhado típico `nf-compute-20` (**0,2 vCPU** e **512 MB RAM**) — suficiente para o backend FastAPI stateless na experimentação restrita com poucos usuários internos.
- **Armazenamento**: armazenamento efêmero gratuito no runtime (~1 GB, descartado ao reiniciar — adequado porque o backend é stateless); volumes persistentes NVMe não devem ser criados no modo gratuito (tarifados em planos pagos a partir de ~\$0,11657–\$0,15/GiB/mês).
- **Tráfego (bandwidth)**: **ingress gratuito**; no modelo pago o **egress é tarifado** (~\$0,06/GB) e Egress Gateway dedicado custa \$15/mês (não utilizar).
- **Cartão de crédito e faturamento**:
  - O Northflank exige **cadastro de método de pagamento válido (cartão via Stripe)** para verificação de identidade e prevenção de abuso, mesmo no `Developer Sandbox`.
  - Não há cobrança recorrente enquanto a conta permanecer no plano `Developer Sandbox` dentro dos limites gratuitos.
- **Risco de cobrança automática e mitigação obrigatória**:
  - Em planos `Pay-as-you-go`, o Northflank **não oferece um hard spending cap nativo de \$0**: usa *billing thresholds* (fatura automática ao atingir \$50 por padrão) e *billing alerts* por e-mail (informativos, sem corte automático de serviços).
  - **Controles obrigatórios para manter custo zero**: (1) manter a conta estritamente no plano **Developer Sandbox** sem ativar upgrade pago; (2) configurar **billing alerts** no menor valor disponível; (3) provisionar apenas **1 serviço `nf-compute-20`** sem réplicas extras, sem volumes NVMe, sem addons e sem Egress Gateway; (4) construir a imagem Docker no GitHub Actions (ou limitar builds no Northflank apenas a releases aprovadas em `main`) para preservar cota de build.
- **Uso comercial**: a documentação oficial declara explicitamente que o `Developer Sandbox` **não se destina a cargas de produção/uso comercial**. Para abertura comercial será obrigatório upgrade autorizado.
- **Ampliação na mesma infraestrutura**: upgrade `in-place` (*Billing → Plans*) de `Developer Sandbox` para `Pay-as-you-go` (e escalonamento de vCPU/RAM/réplicas/workers/BYOC) preservando projeto, serviço, variáveis e endereço.

### 3.2. Limites dos demais provedores gratuitos

- **Cloudflare Pages Free**: até 500 builds/mês, 20.000 arquivos por site, 100 projetos por conta, retenção limitada de deploys; HTTPS e CDN global inclusos.
- **Supabase Free**: até 50.000 MAU no Auth; limites de tamanho de banco, egress e storage; **pode pausar projeto após 7 dias de inatividade**; não oferece backup gerenciado suficiente para produção comercial.
- **GitHub Actions Free**: cota mensal gratuita de minutos em repositórios privados/públicos (uso enxuto e cacheado).

---

## 4. Publicação contínua (CI/CD controlado)

### 4.1. Fluxo de publicação

1. **Integração com GitHub**: código-fonte e migrations versionados em `main`; deploy disparado **exclusivamente** por versões aprovadas com `VSM CI` verde (ex.: workflow manual aprovado em GitHub Environment `online` ou tag de release).
2. **Container Docker portável (`backend/Dockerfile`)**:
   - Imagem multi-stage enxuta (`python:3.12-slim`), usuário não-root, dependências travadas via `uv.lock`, porta configurável por `PORT` (padrão `8000`) e comando padrão `uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}`.
   - Zero dependência proprietária do Northflank no código ou no container (portável para qualquer host OCI/Kubernetes).
3. **Configuração independente do ambiente local**:
   - **Frontend (Cloudflare Pages)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_BASE_URL` (URL HTTPS pública do backend Northflank — sem proxy Vite em produção), `VITE_APP_VERSION` (SHA/tag).
   - **Backend (Northflank Secrets/Env)**: `VSM_SUPABASE_URL`, `VSM_SUPABASE_ANON_KEY`, `VSM_SUPABASE_SERVICE_ROLE_KEY` (exclusiva do backend), `VSM_CORS_ALLOWED_ORIGINS` (lista estrita contendo somente a origem HTTPS do Cloudflare Pages), `VSM_APP_VERSION` (SHA/tag), `VSM_ENV` (`online-restricted` / `production`), `VSM_INITIAL_CONSULTANT_CODE` (segredo temporário **removido ou rotacionado imediatamente após concluir o bootstrap único do primeiro consultor**).
4. **HTTPS e CORS restritivo (`T111`)**:
   - TLS/HTTPS gerenciado na Cloudflare Pages e no Northflank;
   - CORS no FastAPI explicitamente restrito a `VSM_CORS_ALLOWED_ORIGINS` (proibido wildcard `*` com credenciais), métodos e headers mínimos necessários (`GET, POST, PATCH, OPTIONS`, `Authorization, Content-Type`), além de headers defensivos (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Strict-Transport-Security`).
5. **Migrations incrementais e persistência entre publicações**:
   - Toda alteração de banco entra via arquivo versionado em `supabase/migrations/`.
   - O workflow de deploy aplica apenas migrations pendentes (`supabase db push` / `migration up` contra o projeto Supabase online) — **jamais reset ou recriação de banco**, preservando integralmente os dados entre publicações.
   - Em caso de falha na migration, o deploy da nova imagem é abortado antes de trocar o tráfego.
6. **Identificação da versão publicada e Health Checks**:
   - `/health` retorna `{"status": "ok", "version": "<git-sha-ou-tag>", "environment": "<env>"}` sem expor credenciais, chaves ou dados pessoais.
   - Northflank executa HTTP readiness/liveness probe em `/health` antes de promover o container e antes de retirar a revisão anterior (zero-downtime rolling update quando suportado).
7. **Logs e monitoramento (`T038`, `T122`)**:
   - Logs estruturados em `stdout`/`stderr` capturados pelo Northflank, com redação/bloqueio explícito de tokens `Bearer`, senhas, chaves Supabase, `bootstrap_code` e PII desnecessária.
   - Monitorar: disponibilidade (`/health`), taxa de erros 4xx/5xx sem PII, latência, falhas de autenticação/autorização, alertas de pausa do Supabase Free e alertas de uso/faturamento no Northflank/Cloudflare/Supabase.
8. **Rollback compatível com migrations**:
   - **Regra obrigatória de evolução de schema (*expand-and-contract*)**: toda migration aplicada ao ambiente online deve ser retrocompatível com a versão imediatamente anterior do backend (evitar `DROP COLUMN`/renomeações destrutivas no mesmo deploy).
   - **Rollback de frontend**: reativação imediata do deployment anterior na Cloudflare Pages.
   - **Rollback de backend**: reimplantação da imagem/revisão anterior no Northflank (sem precisar reverter dados quando mantida compatibilidade *expand-and-contract*); scripts de mitigação/backup lógico planejados antes de qualquer mudança destrutiva.
9. **Testes reais pós-publicação (smoke checks automatizados + verificação manual)**:
   - Após cada deploy, job pós-publicação no GitHub Actions valida: `GET <frontend>` (HTTP 200), `GET <backend>/health` (HTTP 200 + `version` igual ao SHA publicado), `GET <backend>/api/consultant/setup-status` (HTTP 200), `GET <backend>/api/session` sem token (HTTP 401), `GET <backend>/api/clients` sem token (HTTP 401), e cabeçalho CORS rejeitando origem não autorizada.
   - Sem criação de usuários residuais no banco online pelos smoke checks automatizados.
10. **Controle de custos**:
    - Gate de revisão de limites gratuitos (`T117`) + alertas de faturamento no Northflank, Supabase e Cloudflare + verificação periódica de que nenhum recurso pago foi ativado sem autorização explícita.

---

## 5. Sequência mínima até a primeira publicação (com trilhas paralelas)

### 5.1. Escopo funcional mínimo da primeira publicação

1. Autenticação real (e-mail/senha, sessão, renovação/recuperação, logout) — **já entregue e aceita** (`T039, T041, T045`).
2. Configuração protegida do primeiro consultor — **já entregue e aceita** (`T047–T050`).
3. Identidade visual institucional e Design System aprovado — **já entregue e aceito** (`T133–T138`).
4. Gerenciamento de clientes — **já entregue e aceito** (`T059, T062, T139` + Parcela A de `T024, T030, T061, T065`).
5. **Gerenciamento de jornadas (Recorte 3)** — **pendente**: `T060`, `T061` (Parcela B), `T024` (Parcela B), `T030` (Parcela B), `T063`, `T064`, `T065` (Parcela B), `T140`.
6. **Convites de plataforma para novos consultores (Recorte 4 — US3 mínimo para acesso fechado online)** — **pendente**: `T016`, `T026`, `T027` (Parcela A — `platform_invitation` com RLS), `T051`, `T052`, `T053`, `T054`, `T055`, `T056` (com revogação manual/cascata de `T036`), `T057`, `T058` + aceite humano independente.

*(Convites de jornada para Governança/Operacional — US5 —, OAuth Google, recuperação de senha, exclusão automatizada completa e sucessão automatizada ficam fora do corte mínimo de experimentação restrita, mas são obrigatórios antes da abertura comercial.)*

### 5.2. Trilha paralela de infraestrutura e segurança (pode rodar junto aos Recortes 3 e 4)

- **Tarefas existentes reaproveitadas**:
  - `T038` (redação segura de logs sem credenciais/PII);
  - `T084` / `T112` (secret scan no CI);
  - `T111` (CORS restritivo e headers de segurança no backend);
  - `T117` (verificação formal de limites gratuitos e controle de custos).
- **Novas tarefas planejadas (estritamente necessárias, a incorporar via `/speckit-tasks` após aprovação)**:
  - `P-INF-01`: criar `backend/Dockerfile` portável (multi-stage, não-root) e `.dockerignore` + validação de build Docker no `VSM CI`.
  - `P-INF-02`: enriquecer `/health` com versão publicada (`VSM_APP_VERSION`) e ambiente sem dados sensíveis + teste unitário correspondente.
  - `P-INF-03`: criar workflow de publicação controlada no GitHub Actions (gates CI + aplicação incremental de migrations no Supabase online + deploy Cloudflare Pages e Northflank + smoke tests reais pós-publicação).
  - `P-INF-04`: documentar runbook operacional de provisionamento externo (Cloudflare Pages, Northflank Developer Sandbox com alertas, Supabase online, GitHub Environments), rotação/remoção de `VSM_INITIAL_CONSULTANT_CODE`, rollback *expand-and-contract* e remoção controlada de contas de teste da equipe.
  - `P-INF-05`: executar validação real e registrar aceite humano independente da primeira publicação online restrita.

---

## 6. Segurança, privacidade e governança constitucional dos dois marcos de liberação

### 6.1. Enquadramento constitucional e aprovação da modalidade (2026-12-11)

A Constituição 1.2.0 (Princípios IV, V, XIV, XV, XVII e XIX) permanece preservada sem emenda. Em 2026-12-11, o responsável pelo produto aprovou formalmente a modalidade **Experimentação Online Restrita** no ambiente online definitivo e o ajuste pontual correspondente em `NFR-017F` (`spec.md`), **sem dispensa de nenhuma obrigação constitucional, legal ou definitiva do incremento**.

- **Experimentação Online Restrita** (aprovada como etapa intermediária distinta): condicionada ao cumprimento cumulativo dos 8 controles obrigatórios definidos em `NFR-017F` e validados em `T149` antes da liberação do acesso (`T150`).
- **Abertura Comercial / Usuários Reais Externos**: permanece estritamente proibida até o cumprimento integral de `US1–US10`, política central definitiva de retenção (`T104`, `T115`), sucessão segura (`T116`), backups/restauração validados (`T119–T120`, `T129–T131`), WCAG 2.2 AA integral (`T121`), integração real sem mocks (`T126`), `/speckit-converge` (`T141`) e upgrade pago autorizado.

### 6.2. Critérios de liberação para Experimentação Online Restrita

1. Recortes 3 (Jornadas — `T140`) e 4 (Convites/revogação de consultores — `T151`) concluídos e aceitos localmente.
2. `VSM CI` verde em todas as suítes (`Vitest`, `Pytest`, `Playwright`, `SQL/RLS`, build Docker `T143` e secret scan `T084`).
3. HTTPS ativo no frontend e backend; CORS restrito exclusivamente à origem do Cloudflare Pages (`T111` Parcela A); headers de segurança validados.
4. `service_role` restrito ao backend; zero credenciais no repositório, frontend ou logs (`T038` Parcela A); `VSM_INITIAL_CONSULTANT_CODE` removido/rotacionado imediatamente após o bootstrap do primeiro consultor online.
5. **Controles obrigatórios de `NFR-017F` (`T149`) atendidos integralmente**:
   - participação exclusiva de pessoas autorizadas e envolvidas no desenvolvimento;
   - contas individuais e revogáveis (cadastro espontâneo bloqueado após bootstrap; ingresso via convite individual e revogação funcional);
   - clientes e jornadas exclusivamente fictícios e ausência de dados comerciais sensíveis;
   - **política provisória de retenção explicitamente aprovada antes da liberação do acesso**;
   - **procedimento seguro, verificável e auditável de exclusão completa de contas** (Supabase Auth + PostgreSQL);
   - proteção dos dados pessoais mínimos dos participantes;
   - proibição expressa de abertura comercial antes do atendimento integral dos requisitos definitivos.
6. Proteção de custo zero verificada nos painéis externos (`T146`, `T117` Parcela A): Northflank estritamente em `Developer Sandbox` (`1` serviço `nf-compute-20`, sem volumes/addons/egress gateway) com *billing alerts* ativos; Supabase Free e Cloudflare Pages Free conferidos.
7. Smoke tests reais pós-publicação (`T148`) aprovados + aceite humano explícito (`T150`).

### 6.3. Critérios obrigatórios para futura Abertura Comercial

1. Todas as histórias `US1–US10` implementadas e testadas (incluindo OAuth Google, recuperação de senha, convites de jornada, perfis Governança e Operacional, revogação em cascata com concorrência, exclusão automatizada nos 5 estados e sucessão segura do último titular).
2. Política central de retenção e descarte seguro formalmente aprovada (`T104`, `T115`) e procedimento excepcional de sucessão sem elegível formalmente aprovado (`T116`).
3. Backup criptografado e restauração testados com comprovação de que dados de contas excluídas não são reintroduzidos (`T119`, `T120`, `T129`, `T130`, `T131`).
4. Revisão integral de acessibilidade WCAG 2.2 nível AA automatizada e manual em todas as telas (`T121`), observabilidade sem PII (`T122`), testes cross-profile (`T107`), integração real sem mocks (`T126`) e convergência integral via `/speckit-converge` (`T141`).
5. **Upgrade formalmente autorizado pelo responsável pelo produto** para planos adequados à produção comercial no **Northflank** (saindo do `Developer Sandbox` para `Pay-as-you-go` ou superior na mesma infraestrutura, com alertas/limiares financeiros aprovados) e no **Supabase** (saindo do plano Free sujeito a pausa em 7 dias e sem backups de produção), além de revisão de limites na Cloudflare Pages e definição de domínio próprio e monitoramento contínuo.
6. Autorização explícita de abertura comercial concedida pelo responsável pelo produto.
