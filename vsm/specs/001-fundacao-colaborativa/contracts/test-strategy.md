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
- aceite simultâneo da mesma identidade.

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
