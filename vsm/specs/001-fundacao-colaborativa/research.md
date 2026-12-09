# Pesquisa técnica

**Data:** 2026-12-09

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

## Decisão: Render para backend

- Decisão: usar Render apenas para validação inicial do backend.
- Racional: compatibilidade com Python/FastAPI.
- Limitações críticas:
  - serviço gratuito hiberna após 15 minutos sem requisição;
  - processo pode levar aproximadamente um minuto para voltar;
  - sistema de arquivos é efêmero;
  - 750 horas gratuitas por workspace por mês;
  - Postgres gratuito expira após 30 dias e não oferece backups;
  - não há discos persistentes no plano gratuito.
- Evidência: https://render.com/docs/free
- Consequência: banco de produção não pode depender do Free Render Postgres.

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
- Render Postgres gratuito como banco persistente: inadequado para validação com usuários reais
  por expiração em 30 dias e ausência de backup.
- Render backend Free como produção: inadequado pela hibernação e pelos limites de uso.
- LangGraph, LiteLLM e provedores de IA neste incremento: fora do escopo, não implementados.

## Pendências não resolvidas

- Política central de retenção e períodos por categoria.
- Procedimento excepcional sem outro consultor elegível.
- Limites mensuráveis de volume e carga.
- Dados reais de custos dos provedores externos.

As pendências não serão tratadas como já resolvidas.
