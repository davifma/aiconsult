# Plano de Implementação: Fundação Colaborativa da Plataforma VSM

**Branch da funcionalidade**: não criada

**Data**: 2026-12-09

**Especificação**: [spec.md](./spec.md)

**Status da especificação**: aprovada pelo responsável pelo produto para início do planejamento técnico.
As condições futuras de implementação e publicação não foram consideradas atendidas.

## Resumo

Esta fase define a solução técnica da Fundação Colaborativa sem implementar funcionalidades:

- frontend React/TypeScript/Vite, Tailwind CSS e shadcn/ui;
- backend Python/FastAPI;
- PostgreSQL hospedado no Supabase, com Supabase Auth;
- autorização no backend e Row Level Security como defesa adicional;
- CI com GitHub Actions;
- publicação inicial prevista para Cloudflare Pages e Render;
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

**Plataforma alvo**: navegador moderno, frontend estático publicado na Cloudflare Pages e API pública hospedada no Render.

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
| II. Testes | Sim | Test-first, Vitest, Playwright e Pytest; exceções documentadas | Suites executáveis e cobertura de cenários negativos | CI e relatório de testes |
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
| XIV. Sustentabilidade econômica | Sim | Priorizar planos gratuitos durante validação, sem contrato automático | Registro de limites e custos potenciais | Revisão financeira antes da publicação |
| XV. Incremento orientado por especificações | Sim | Plano rastreável à especificação ratificada para planejamento | Matriz FR/AC/NFR → artefatos de design | Análise de consistência |
| XVI. Internacionalização | Sim | i18next, pt-BR padrão, catálogos, fallback e formatos regionais | Catálogos e testes i18n | Unit/integration/e2e i18n |
| XVII. Privacidade | Sim | Política central futura como condição de publicação, minimização e segurança desde agora | Matriz de dados e retenção, políticas RLS | Revisão de segurança, LGPD e testes |

Nenhuma exceção foi aprovada. Evidências futuras não são declaradas existentes.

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
- Os planos gratuitos foram avaliados e não são considerados garantia de produção.
