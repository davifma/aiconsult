# Pesquisa técnica

**Data:** 2026-12-09 (atualizada em 2026-12-11 com pesquisa oficial do Northflank)

**Objetivo:** registrar decisões compatíveis com documentação oficial atual e o plano gratuito.

## Decisão: React, TypeScript e Vite

- Decisão: usar React com TypeScript e Vite.
- Racional: combinação adequada para SPA internacionalizável, tipagem e build rápido.
- Alternativas: Next.js seria mais complexo para uma SPA inicial.
- Evidências:
  - https://vite.dev/guide/
  - https://react.dev/

## Decisão: Tailwind CSS e shadcn/ui

- Decisão: usar Tailwind CSS e componentes shadcn/ui como padrões de interface.
- Racional: componentes acessíveis e composição local; não exige base única de código.
- Alternativas: CSS próprio tem maior custo de manutenção inicial.
- Evidência: https://tailwindcss.com/docs/installation/using-vite

## Decisão: FastAPI com PostgreSQL/Supabase

- Decisão: backend FastAPI e persistência PostgreSQL no Supabase.
- Racional: Python mantém uma fronteira clara para regras de autorização e integração futura.
- Alternativas consideradas: usar apenas Supabase Data API; não basta para todas as regras
  complexas de convite, exclusão e revogação centralizada.
- Evidências:
  - https://supabase.com/docs/guides/auth
  - https://supabase.com/docs/guides/database/postgres/row-level-security

## Decisão: Supabase Auth

- Decisão: Supabase Auth para e-mail/senha, recuperação e Google.
- Racional: integração nativa com PostgreSQL e RLS.
- Limitações: 50.000 MAU no plano Free conforme a documentação consultada; projeto gratuito
  pode ser pausado após uma semana de inatividade.
- Evidências:
  - https://supabase.com/pricing
  - https://supabase.com/docs/guides/auth

## Decisão: defesa em profundidade de autorização

- Decisão: validar autorização no backend em toda operação sensível e usar RLS também no banco.
- Racional: UI não é controle de segurança; RLS protege dados alcançados pelo Data API.
- Evidência: https://supabase.com/docs/guides/database/postgres/row-level-security

## Decisão: Cloudflare Pages

- Decisão: publicar o frontend no Cloudflare Pages para validação.
- Racional: distribuição global e plano gratuito adequado para assets estáticos.
- Limitações verificadas:
  - 500 builds por mês no Free;
  - 20.000 arquivos por site;
  - 100 projetos por conta;
  - retenção limitada de implantações.
- Evidências:
  - https://developers.cloudflare.com/pages/platform/limits/
  - https://www.cloudflare.com/products/pages/

## Decisão: Northflank para backend (atualizada em 2026-12-11)

- Decisão: adotar **Northflank** como plataforma definitiva de hospedagem do backend Python/FastAPI em container Docker portável, substituindo a decisão anterior pelo Render.
- Racional:
  - execução **always-on** (sem hibernação por inatividade) já no plano gratuito `Developer Sandbox`;
  - execução padrão via container OCI/Docker (sem lock-in proprietário) e evolução *in-place* para futuras cargas de processamento agêntico (workers/LangGraph/LiteLLM) na mesma conta/projeto/endereço.
- Limitações e condições verificadas na documentação oficial:
  - `Developer Sandbox`: até 2 serviços, 2 jobs, 1 addon/banco, 2 projetos e 1 cluster BYOC (até \$20/mês equivalentes na Northflank Cloud), com perfil típico pequeno `nf-compute-20` (0,2 vCPU e 512 MB RAM) e armazenamento efêmero (~1 GB);
  - exige método de pagamento válido (cartão via Stripe) na criação de recursos para verificação de identidade e prevenção de abuso, sem cobrança recorrente dentro do Sandbox;
  - não é destinado a produção/uso comercial no plano gratuito;
  - nos planos pagos (`Pay-as-you-go`), usa cobrança por segundo (ex.: CPU \$0,01667/vCPU-h, RAM \$0,00833/GB-h, egress \$0,06/GB, disco NVMe ~\$0,11657–\$0,15/GiB/mês) com *billing thresholds* (padrão \$50) e *billing alerts*, sem hard cap nativo de \$0 — exigindo permanência estrita no Sandbox durante a experimentação a custo zero.
- Evidências:
  - https://northflank.com/pricing
  - https://northflank.com/docs/v1/application/account-and-billing/plans
  - https://northflank.com/docs/v1/application/account-and-billing/billing
- Consequência: viável a custo zero para experimentação restrita (1 serviço stateless `nf-compute-20`, banco no Supabase); abertura comercial exigirá upgrade autorizado *in-place* para plano pago.

## Decisão: CI com GitHub Actions

- Decisão: usar GitHub Actions para testes, migrations dry-run e gates antes da publicação.
- Racional: integração direta com o repositório e ambientes separados.
- Evidência:
  - https://docs.github.com/en/actions
  - https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets

## Decisão: internacionalização

- Decisão: i18next com catálogos pt-BR e fallback.
- Racional: separação de textos, carregamento incremental e preferência individual.
- Evidência oficial da biblioteca: https://www.i18next.com/

## Alternativas rejeitadas

- Backend serverless específico do Supabase para todas as regras: rejeitado porque o
  processamento de sucessão, convite e exclusão exige fronteira operacional rastreável.
- Render Free (backend e Postgres): substituído pelo Northflank devido à hibernação em 15 minutos, cold start elevado, expiração do Postgres gratuito em 30 dias e menor aderência à futura expansão agêntica em containers.
- Banco/addon do Northflank para dados da plataforma: não adotado, mantendo o Supabase (PostgreSQL + Auth + RLS) como fonte única de dados.
- LangGraph, LiteLLM e provedores de IA neste incremento: fora do escopo, não implementados.

## Pendências não resolvidas

- Política central de retenção e períodos por categoria.
- Procedimento excepcional sem outro consultor elegível.
- Limites mensuráveis de volume e carga.
- Dados reais de custos dos provedores externos.

As pendências não serão tratadas como já resolvidas.
