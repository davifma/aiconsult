# Runbook de Implantação Online Restrita — Plataforma VSM (`T145`)

**Atualizado:** 2026-12-12  
**Modalidade:** Experimentação Online Restrita (equipe autorizada do desenvolvimento, dados 100% fictícios, custo mensal alvo **\$0**).  
**Referências normativas:** [deployment.md](../specs/001-fundacao-colaborativa/deployment.md), [restricted-experimentation-controls.md](./restricted-experimentation-controls.md) (`T149` / `NFR-017F`), [tasks.md](../specs/001-fundacao-colaborativa/tasks.md).

> **Aviso obrigatório:** Provisionar e publicar a arquitetura definitiva **não autoriza** abertura comercial nem cadastro de usuários reais externos. A liberação de acesso em `T150` depende da aprovação explícita dos controles de `T149` e da conferência de custo mensal zero (`T146`, `T117` Parcela A).

---

## 1. Arquitetura definitiva aprovada (custo mensal zero)

| Camada | Provedor / Plano | Parâmetros obrigatórios |
|---|---|---|
| Frontend | **Cloudflare Pages (Free)** | Build `vsm/frontend` (`npm ci && npm run build`), saída `dist`, HTTPS automático. |
| Backend | **Northflank (`Developer Sandbox`)** | Serviço `vsm-backend`, repo `davifma/aiconsult`, branch `main`, build context `/vsm/backend`, Dockerfile `/vsm/backend/Dockerfile`, porta `8000`, health check `/health`, **CI automático desativado**, **1 serviço `nf-compute-20` (0,2 vCPU / 512 MB RAM)**, **0 volumes NVMe**, **0 addons**, **sem Egress Gateway**, **billing alerts ativos**. |
| Banco e Auth | **Supabase (Free)** | PostgreSQL com RLS + Supabase Auth; migrations incrementais via `supabase db push` (**jamais** `db reset`). |
| CI/CD | **GitHub Actions** | `VSM CI` obrigatório no SHA alvo + workflow manual `vsm-deploy.yml` no Environment `online-restricted`. |

---

## 2. Configuração externa assistida (`T146` — ação humana)

### 2.1. Supabase online (plano Free)
1. Crie um projeto dedicado no Supabase no plano **Free** (região mais próxima da equipe, ex.: South America — São Paulo).
2. Anote de forma segura (nunca versione no Git nem cole em chat/documentos):
   - `SUPABASE_PROJECT_REF` (Project ID em *Project Settings → General*)
   - `VSM_SUPABASE_URL` / `VITE_SUPABASE_URL` (`https://<ref>.supabase.co`)
   - `VSM_SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY` (chave pública `anon` / publishable)
   - `VSM_SUPABASE_SERVICE_ROLE_KEY` (**exclusiva do backend**; jamais no frontend)
   - `SUPABASE_DB_PASSWORD` (senha do PostgreSQL para migrations incrementais)
   - `SUPABASE_ACCESS_TOKEN` (Personal Access Token da conta Supabase para `supabase db push` no GitHub Actions)
3. Em **Authentication → URL Configuration**:
   - Defina **Site URL** como a URL HTTPS final do Cloudflare Pages (`https://<seu-projeto>.pages.dev`);
   - Adicione `https://<seu-projeto>.pages.dev` e `https://<seu-projeto>.pages.dev/**` em **Redirect URLs** (permitindo retorno da confirmação de e-mail preservando `?invite=<token>`).
4. **Gate de segurança M3 (obrigatório antes de liberar acesso em `T150`)**:
   - Em **Authentication → Providers → Email**, mantenha **Confirm email = ON** (`enable_confirmations = true`) para exigir comprovação de posse do e-mail no cadastro por convite individual e impedir sequestro de link interceptado;
   - Em **Authentication → Sign In / Providers**, não habilite provedores não autorizados neste recorte (ex.: login anônimo deve permanecer desativado).
5. **Atenção operacional (Supabase Free)**: projetos Free podem pausar após 7 dias de inatividade; acompanhe alertas do painel ou retome pelo painel Supabase caso pause.

### 2.2. Northflank (`Developer Sandbox` — serviço `vsm-backend`)
1. Cadastre/verifique a conta no Northflank (a plataforma solicita cartão via Stripe para verificação antifraude, sem cobrança no `Developer Sandbox`).
2. **Conferência financeira obrigatória (`T117` Parcela A)**:
   - Confirme em **Billing → Plans** que a conta está travada em **`Developer Sandbox`** (não ativar `Pay-as-you-go`);
   - Ative **Billing Alerts** no menor valor disponível.
3. Crie um projeto (ex.: `vsm-online`) e um serviço **Combined / Deployment Service** chamado **`vsm-backend`**:
   - **Repository**: `davifma/aiconsult`
   - **Branch**: `main`
   - **Build Type**: `Dockerfile` (`Repository`)
   - **Build Context**: `/vsm/backend`
   - **Dockerfile Location**: `/vsm/backend/Dockerfile`
   - **Automatic CI / Build on push**: **DESATIVADO** (builds acionados apenas pelo workflow controlado `vsm-deploy.yml` após `VSM CI` verde)
   - **Compute Plan**: **`nf-compute-20`** (0,2 vCPU, 512 MB RAM), **1 instância**, **0 volumes NVMe**, **0 addons**, **sem Egress Gateway**
   - **Networking / Port**: porta `8000`, pública HTTPS
   - **Health Check**: HTTP `GET /health` na porta `8000`
4. Configure **Environment Variables / Secrets** no serviço `vsm-backend`:

| Variável | Tipo | Valor esperado |
|---|---|---|
| `VSM_ENV` | Env | `online-restricted` |
| `VSM_APP_VERSION` | Env (opcional) | **Deixar não definida no Northflank** para que o `NF_GIT_SHA` injetado automaticamente em cada build/deploy seja retornado em `/health` sem atualização manual (em outros hosts OCI sem `NF_GIT_SHA`, defina com o SHA publicado) |
| `VSM_SUPABASE_URL` | Env | `https://<ref>.supabase.co` |
| `VSM_SUPABASE_ANON_KEY` | Secret | Chave `anon` do projeto Supabase online |
| `VSM_SUPABASE_SERVICE_ROLE_KEY` | Secret | Chave `service_role` do projeto Supabase online |
| `VSM_CORS_ALLOWED_ORIGINS` | Env | Origem exata do Cloudflare Pages (ex.: `https://<seu-projeto>.pages.dev`) — **nunca `*`** |
| `VSM_INITIAL_CONSULTANT_CODE` | Secret temporário | Código aleatório forte (mín. 32 bytes hex/base64) — **REMOVER imediatamente após bootstrap** |

5. Gere um **Northflank API Token** com menor privilégio (restrito ao projeto/serviço `vsm-backend`) e anote `NORTHFLANK_PROJECT_ID` e `NORTHFLANK_SERVICE_ID`.

### 2.3. Cloudflare Pages (plano Free)
1. Crie o projeto no **Cloudflare Pages** (modo **Direct Upload** gerenciado pelo GitHub Actions `vsm-deploy.yml`, evitando builds duplicados não controlados).
2. Anote:
   - `CLOUDFLARE_ACCOUNT_ID`
   - `CLOUDFLARE_PAGES_PROJECT_NAME` (ex.: `vsm-platform`)
   - `CLOUDFLARE_API_TOKEN` (menor privilégio: `Cloudflare Pages: Edit`)
3. URL pública resultante: `https://<CLOUDFLARE_PAGES_PROJECT_NAME>.pages.dev`.
4. Atualize `VSM_CORS_ALLOWED_ORIGINS` no Northflank e **Site URL / Redirect URLs** no Supabase com essa URL exata (sem barra `/` ao final).

### 2.4. GitHub Environment `online-restricted`
1. No repositório `davifma/aiconsult`, acesse **Settings → Environments** e crie o environment **`online-restricted`**.
2. Em repositório público, habilite **Required reviewers** indicando o responsável pelo produto (se o repositório passar a privado no plano gratuito, o disparo manual `workflow_dispatch` permanece sob controle exclusivo do responsável).
3. Cadastre no environment `online-restricted`:
   - **Variables (não sensíveis)**:
     - `VSM_FRONTEND_URL` (`https://<projeto>.pages.dev`)
     - `VSM_BACKEND_URL` (`https://<servico>.code.run`)
     - `VITE_SUPABASE_URL` (`https://<ref>.supabase.co`)
     - `CLOUDFLARE_PAGES_PROJECT_NAME`
     - `SUPABASE_PROJECT_REF`
     - `NORTHFLANK_PROJECT_ID`
     - `NORTHFLANK_SERVICE_ID`
     - **Declarações obrigatórias do gate de custo zero (`T117` Parcela A — `--require-explicit-env`)**:
       - `VSM_GATE_NORTHFLANK_PLAN=developer_sandbox`
       - `VSM_GATE_NORTHFLANK_COMPUTE_PLAN=nf-compute-20`
       - `VSM_GATE_NORTHFLANK_SERVICES=1`
       - `VSM_GATE_NORTHFLANK_VOLUMES=0`
       - `VSM_GATE_NORTHFLANK_ADDONS=0`
       - `VSM_GATE_NORTHFLANK_EGRESS_GATEWAY=false`
       - `VSM_GATE_NORTHFLANK_AUTO_CI=false`
       - `VSM_GATE_BILLING_ALERTS=true`
       - `VSM_GATE_SUPABASE_PLAN=free`
       - `VSM_GATE_CLOUDFLARE_PLAN=free`
       - `VSM_GATE_COMMERCIAL_AUTHORIZED=false`
   - **Secrets (sensíveis)**:
     - `VITE_SUPABASE_ANON_KEY`
     - `SUPABASE_ACCESS_TOKEN`
     - `SUPABASE_DB_PASSWORD`
     - `CLOUDFLARE_API_TOKEN`
     - `CLOUDFLARE_ACCOUNT_ID`
     - `NORTHFLANK_API_TOKEN`

---

## 3. Primeira publicação controlada e bootstrap seguro (`T150`)

1. Confirme aprovação formal da política provisória de retenção e dos controles de [restricted-experimentation-controls.md](./restricted-experimentation-controls.md) (`T149`).
2. Confirme `VSM CI` **verde** no commit alvo em `main` (incluindo `secret-scan` `T084`, `frontend`, `backend` e `Validate backend Docker image build` `T143`).
3. No GitHub Actions, execute manualmente **VSM Controlled Deploy (`vsm-deploy.yml`)** apontando para `main`:
   - O workflow valida o CI verde no SHA, executa `secret_scan.py` e `check_free_limits.py`, aplica migrations pendentes via `supabase db push` (sem reset), implanta backend Northflank + frontend Cloudflare Pages e executa `scripts/publication/smoke_online.py` (`T148`).
4. **Bootstrap único do primeiro consultor online**:
   - Acesse `VSM_FRONTEND_URL`, confirme que o cadastro inicial está disponível (`setup-status: true`), crie a conta do primeiro consultor autorizado e conclua a configuração inicial com `VSM_INITIAL_CONSULTANT_CODE`.
5. **Remoção obrigatória pós-bootstrap (executar imediatamente)**:
   - No painel do Northflank (`vsm-backend → Environment`), **remova** (ou rotacione para vazio) a variável `VSM_INITIAL_CONSULTANT_CODE` e reinicie o serviço;
   - Confirme via `GET <VSM_BACKEND_URL>/api/consultant/setup-status` que a resposta é `{"available": false}`;
   - Confirme na tela de acesso que a opção de cadastro espontâneo não aparece mais.
6. Execute a validação real ponta a ponta com dados fictícios (login, clientes fictícios, jornadas fictícias, emissão/aceite/revogação de convite individual) e confira custo **\$0** nos painéis Northflank, Supabase e Cloudflare.

---

## 4. Evolução segura de banco e Rollback (*expand-and-contract*)

### Regra obrigatória para migrations
- Toda migration em `vsm/supabase/migrations/` deve ser **incremental e retrocompatível** com a revisão imediatamente anterior do backend (*expand-and-contract*):
  - **Nunca** execute `DROP COLUMN`, `DROP TABLE` ou renomeações destrutivas no mesmo deploy que remove leituras no backend;
  - **Nunca** execute `supabase db reset` nem reescreva migrations já aplicadas.

### Procedimento de rollback
1. **Frontend (Cloudflare Pages)**: em *Pages → Deployments*, clique em **Rollback to this deployment** na última revisão verde anterior (reversão instantânea).
2. **Backend (Northflank)**: em *vsm-backend → Deployments*, reimplante a revisão/imagem anterior aprovada (compatível com o banco por força da regra *expand-and-contract*).
3. **Banco de dados (Supabase)**: se uma migration falhar durante `vsm-deploy.yml`, o job `apply-migrations` aborta automaticamente antes dos jobs de deploy. Caso uma correção pós-deploy seja necessária, aplique uma **nova migration corretiva incremental** (nunca apague o histórico de `supabase_migrations.schema_migrations`).
