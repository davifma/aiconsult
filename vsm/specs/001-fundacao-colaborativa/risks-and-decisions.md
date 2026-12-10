# Riscos e decisões técnicas

## Decisões registradas

### ADR-01: frontend e backend separados

Decisão: React/Vite no frontend e FastAPI no backend.

Racional:

- separação de responsabilidades;
- autorização verificável no backend;
- publicação independente.

Alternativa rejeitada: lógica crítica exclusivamente em componentes frontend.

### ADR-02: Supabase como banco e identidade

Decisão: PostgreSQL/Supabase com Supabase Auth.

Racional:

- integração de identidade e RLS;
- migrações PostgreSQL;
- plano gratuito suficiente para validação inicial, sujeito a limites.

Alternativa rejeitada: banco local ou arquivo como persistência da aplicação publicada.

### ADR-03: backend independente

Decisão: regras complexas de convite, sucessão e exclusão no backend.

Racional:

- evita decisões críticas dependentes da interface;
- facilita teste e auditoria.

Alternativa rejeitada: usar apenas políticas RLS para toda lógica transacional.

### ADR-04: Render para validação inicial

Decisão: usar Render como candidato ao backend de validação.

Racional:

- plano gratuito disponível para MVP;
- execução Python compatível.

Risco:

- backend Free hiberna após 15 minutos;
- Postgres Free expira em 30 dias;
- Free Postgres não oferece backups;
- filesystem e limitações operacionais impedem produção no plano Free.

Alternativa não adotada: Render Postgres gratuito para dados reais.

### ADR-05: Cloudflare Pages para frontend

Decisão: publicar frontend estático na Cloudflare Pages.

Racional:

- CDN global;
- gratuita para o volume inicial.

Limite: 500 builds mensais, 20.000 arquivos por site e retenção de implantações.

### ADR-06: i18next

Decisão: i18next para catálogos e fallback.

Racional:

- separação de textos;
- preferência por usuário;
- suporte incremental.

### ADR-07: testes oficiais

Decisão: Vitest, Playwright e Pytest com GitHub Actions.

Racional:

- cobertura frontend, backend e ponta a ponta;
- gates negativos de autorização.

### ADR-08: Design System incremental com Design Tokens centralizados (Tailwind CSS v4)

Decisão: centralizar Design Tokens em `frontend/src/styles/tokens.css` (CSS custom properties / `@theme`) e espelhá-los em registro tipado `frontend/src/styles/tokens.ts`, evoluindo primitivos reutilizáveis em `frontend/src/components/ui/` apenas sob demanda para a interface existente e para Clientes e Jornadas, reutilizando as dependências já instaladas (`tailwindcss` v4, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`).

Racional:

- atende ao Princípio XVIII sem introduzir novas dependências ou componentes antecipados;
- preserva `#3997F0` como referência institucional principal e permite validação matemática objetiva de contraste WCAG 2.2 AA sobre as variantes acessíveis e sobre as cores independentes de estados funcionais;
- elimina valores cromáticos dispersos (`teal`) na interface existente sem reabrir o aceite funcional já aprovado.

Alternativa rejeitada: adotar biblioteca externa pesada de componentes ou criar antecipadamente componentes de mapas/Alpha proMpto fora de escopo do incremento 001.

### ADR-09: Verificação híbrida (automatizada + manual) de WCAG 2.2 nível AA

Decisão: combinar verificações automatizadas com as ferramentas já instaladas (cálculo de contraste e auditoria de tokens em Vitest + testes de teclado, `:focus-visible`, ARIA e responsividade em Playwright) com revisão manual obrigatória de legibilidade, ordem de foco, independência de cor e usabilidade.

Racional:

- atende proporcionalmente ao Princípio XVIII e ao Princípio XIX sem instalar dependências sem justificativa demonstrada;
- explicita que ausência de violações automatizadas não equivale à comprovação integral de conformidade WCAG 2.2 nível AA.

Alternativa adiada: inclusão de `@axe-core/playwright` como scanner suplementar apenas se justificada e aprovada em etapa posterior (`T121`).

## Riscos

| ID | Risco | Impacto | Mitigação planejada |
|---|---|---|---|
| R01 | Pausa de projeto Supabase no plano Free | Indisponibilidade | Monitoramento e decisão antes de usuários reais |
| R02 | Hibernação Render | Latência inicial | Planejar desativação/hospedagem adequada antes da produção |
| R03 | Expiração do banco Free | Perda/indisponibilidade | Não usar Render Postgres gratuito para dados reais |
| R04 | Ausência de backup no Supabase Free | Recuperação limitada | Validar exportações próprias e política aprovada |
| R05 | Cascata incorreta | Elevação ou revogação indevida | Transação, aciclicidade e testes concorrentes |
| R06 | Sucessão sem elegível | Impossibilidade temporária de continuidade | Procedimento excepcional aprovado antes da publicação |
| R07 | Dados pessoais em logs | Violação | Logging mínimo, mascaramento e testes |
| R08 | Exclusão parcialmente concluída | Dados residuais | Estados duráveis e retomada idempotente |
| R09 | Uso indevido de convite | Acesso indevido | Destinatário, autenticidade, validade e revogação |
| R10 | Escala inadequada | Degradação | Monitoramento e limiares; sem metas inventadas |
| R11 | Contraste insuficiente ao aplicar `#3997F0` diretamente em texto normal/botões brancos (`3,06:1`) | Falha de acessibilidade WCAG 2.2 AA | Manter `#3997F0` como referência institucional gráfica e usar variantes acessíveis verificadas (`#1269BC` `5,57:1` / `#0E5499` `7,65:1`) para texto e ações primárias |
| R12 | Falha no pipeline remoto `VSM CI` (Run #3: `backend` sem container PostgreSQL no runner e `frontend` E2E sem variáveis sintéticas de Supabase) | Perda de sinal automático no CI remoto | Preservada como dívida técnica que permite continuidade local (Princípio XIX); corrigir com autorização antes de considerar CI verde/publicação |

## Decisões ainda dependentes de aprovação

1. Política central de retenção por categoria e período.
2. Procedimento excepcional de sucessão sem elegível.
3. Política de segurança de backups e exportações.
4. Planos pagos ou alternativos antes de publicação real, caso os limites gratuitos não sejam adequados.

Nenhuma contratação ou serviço pago é recomendado como ação automática nesta fase.
