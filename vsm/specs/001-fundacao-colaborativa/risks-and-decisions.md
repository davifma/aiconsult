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

### ADR-04: Northflank como plataforma definitiva do backend (substituindo Render)

Decisão (atualizada em 2026-12-11 por aprovação do responsável pelo produto): substituir o Render pelo **Northflank** como plataforma definitiva de hospedagem do backend Python/FastAPI, empacotado em container Docker portável (`backend/Dockerfile`).

Racional:

- execução **always-on** (sem hibernação/cold start de 15 min) mesmo no plano gratuito `Developer Sandbox`;
- suporte nativo a containers Docker padrão (OCI), evitando lock-in proprietário;
- capacidade de ampliação *in-place* na mesma infraestrutura (de `Developer Sandbox` para `Pay-as-you-go`, mais vCPU/RAM, workers assíncronos e futuro processamento agêntico com LangGraph/LiteLLM) sem trocar fornecedor, banco Supabase ou endereço público;
- banco de dados permanece integralmente no Supabase (sem usar addon de banco no Northflank).

Riscos e restrições verificadas:

- `Developer Sandbox` exige cartão de crédito (Stripe) para verificação de identidade/anti-abuso e **não se destina a aplicações em produção/uso comercial**;
- recursos gratuitos são limitados (até 2 serviços, 2 jobs, 1 addon, 1 BYOC; típico `nf-compute-20` com 0,2 vCPU e 512 MB RAM; armazenamento efêmero ~1 GB);
- em planos pagos (`Pay-as-you-go`), o Northflank utiliza *billing thresholds* (padrão \$50) e *billing alerts* em vez de hard cap nativo de \$0 — exigindo disciplina estrita de permanência no `Developer Sandbox` durante a experimentação com custo zero e aprovação explícita antes de qualquer upgrade.

Alternativa substituída: Render Free (rejeitado por hibernação após 15 minutos, cold start elevado, filesystem efêmero com limitações operacionais e menor aderência à futura expansão agêntica em containers).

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

### ADR-10: Modalidade Experimentação Online Restrita e ajuste pontual em NFR-017F (2026-12-11)

Decisão (aprovada pelo responsável pelo produto em 2026-12-11): formalizar a modalidade **Experimentação Online Restrita** no ambiente online definitivo mediante ajuste pontual em `NFR-017F` (`spec.md`), sem alterar a Constituição `1.2.0` e sem dispensar nenhuma obrigação constitucional, legal ou definitiva do incremento.

Condições cumulativas obrigatórias:

- participação exclusiva de pessoas autorizadas e envolvidas no desenvolvimento;
- contas individuais e revogáveis;
- clientes e jornadas exclusivamente fictícios e ausência de dados comerciais sensíveis;
- política provisória de retenção explicitamente aprovada antes da liberação do acesso (`T149`);
- procedimento seguro, verificável e auditável de exclusão de contas (`T149`);
- proteção dos dados pessoais mínimos dos participantes;
- proibição expressa de abertura comercial antes do atendimento integral dos requisitos definitivos (`US1–US10`, `T104–T132`, `T141`).

Conformidade constitucional verificada: compatível com os Princípios V, XIV, XV, XVII (incluindo item 16) e XIX da Constituição `1.2.0`.

### ADR-11: Navegação compartilhada das 5 telas da Área da Consultoria sem novas dependências + code splitting sob demanda (2026-12-12)

Decisão: implementar a navegação entre **Visão geral**, **Consultores**, **Clientes**, **Jornadas** e **Meu perfil** (`FR-035`–`FR-035B`) por meio de um encapsulamento mínimo sobre a History API nativa (`frontend/src/lib/consultancyNavigation.ts`), `ConsultancyShell` reutilizando o Design System aprovado e `React.lazy` + `Suspense` por tela, sem adicionar bibliotecas externas de roteamento.

Racional:
- evita nova dependência sem necessidade demonstrada para 5 rotas planas autenticadas;
- garante carregamento sob demanda de código (reduzindo o chunk principal acima de 500 kB) e de dados (zero requisições de áreas não acessadas);
- preserva integralmente `journeysState.ts` (`useReducer`, invariantes P2-1 a P2-7) e o fluxo `/?invite=<token>`;
- mantém ponto único de abstração caso um roteador dedicado seja justificado em incrementos futuros.

Alternativa rejeitada neste incremento: instalar `react-router-dom` ou carregar todas as seções simultaneamente em uma única página monolítica.

### ADR-12: `permission_grant` como fonte única de verdade (SSOT) do mecanismo comum de permissões adicionais (2026-12-12)

Decisão: consolidar `public.permission_grant` como **fonte única de verdade (SSOT)** para titularidade vigente e histórico completo de ambas as permissões adicionais independentes (`inclusion_consultants` e `deactivate_consultants`), acompanhada por `public.permission_revocation` (`T026`) e `public.consultant_lifecycle_event` (`RD13`), **sem criar tabela concorrente `additional_permission`** e seguindo migração incremental *Expand → Migrate Readers → Contract* para a tabela legada `public.inclusion_permission` (`FR-036`–`FR-036F`, `RD01`–`RD14`, `AMB-01`–`AMB-06`).

Racional:
- elimina fontes de verdade concorrentes, duplicação de estado e risco de divergência entre tabelas de autorização;
- reutiliza um único motor puro de domínio no backend e RPCs transacionais serializadas no PostgreSQL (concessão, delegação, revogação pelo concedente, prevenção de ciclos, proteção pós-cascata do último titular e auditoria) sem criar superadministrador implícito;
- preserva integralmente os registros locais existentes e a compatibilidade com testes legados durante a transição (sem reset do banco), prevendo substituição futura de `inclusion_permission` por `VIEW` derivada ou remoção autorizada na fase *Contract*;
- garante reavaliação atômica de todas as pré-condições e do `impact_fingerprint` na desativação/autodesativação definitiva (`409` se o impacto tiver mudado desde a confirmação).

Alternativa rejeitada: criar uma terceira tabela `additional_permission` paralela a `permission_grant` e `inclusion_permission`, duplicar serviços por permissão ou introduzir um superadministrador implícito.

### ADR-13: Governança das dívidas do produto aprovadas DP-001 e DP-002 (2026-12-12)

Decisão: manter `DP-001` (envio/reenvio automático de convites por e-mail) e `DP-002` (revisão e aprimoramento da política de segurança das senhas) formalmente postergadas nas Entregas `4.1A–4.3` por decisão humana, preservando todos os controles vigentes e exigindo resolução/aprovação formal antes de usuários reais externos ou abertura comercial.

Racional:
- acelera a entrega segura das capacidades fundacionais na Experimentação Online Restrita sem reduzir controles existentes (`NFR-008`–`NFR-010`, `FR-008`, hash SHA-256);
- mantém aderência aos Princípios V e XVII ao bloquear abertura comercial ou a usuários externos enquanto `DP-002` não for resolvida e validada.

### ADR-14: Arquitetura em três camadas, consolidação contextual da tela Consultores no servidor e reemissão transacional de convites (Constituição 1.4.0 — 2026-12-12)

Decisão: formalizar a fronteira entre **Camada de Dados** (PostgreSQL/RLS/RPCs), **Camada de Negócio** (FastAPI/serviços/matriz de autorização) e **Camada de Apresentação** (React/TS/Design System), atendendo a tela unificada **Consultores** (`AMB-08`, `AMB-09`, `FR-035C`–`FR-035G`) via consulta consolidada, filtrada e paginada no servidor sobre as tabelas normalizadas existentes (**sem** alterar o modelo de dados por razões visuais e **sem** carregar integralmente todos os registros no navegador) e implementando **Convidar novamente** (`AMB-10`, `FR-031G`–`FR-031I`) em endpoint/RPC dedicados (`POST /api/invitations/platform/reissue`) dentro de uma única transação serializada, distinto de **Gerar novo link** (`POST .../regenerate-link`).

Racional:
- cumpre integralmente os Princípios XX e XXI (testabilidade independente por camada, nenhuma regra crítica só na apresentação, nenhuma tabela/identidade inventada para consolidação visual e nenhuma alteração de dados sem necessidade efetiva de dados);
- garante que resumos, contadores (`status_counts`), filtros, paginação e histórico detalhado respeitem estritamente `AMB-07` e `AMB-09` nas camadas de Negócio e Dados;
- garante que falha na criação do novo convite em **Convidar novamente** faça rollback completo sem revogar indevidamente o convite pendente anterior do operador (`AMB-10`) e evita expor e-mails brutos em parâmetros de URL (`entry_key` opaco por UUID).

Alternativas rejeitadas: criar tabela de visualização/desnormalização para Consultores; consolidar/filtrar/paginar integralmente no navegador; executar revogação e reemissão em duas requisições separadas do frontend; expor e-mail em segmento de rota URL.

## Riscos

| ID | Risco | Impacto | Mitigação planejada |
|---|---|---|---|
| R01 | Pausa de projeto Supabase no plano Free após 7 dias de inatividade | Indisponibilidade do ambiente online | Monitoramento na experimentação restrita e upgrade autorizado antes da abertura comercial |
| R02 | Limites do Northflank Developer Sandbox (0,2 vCPU / 512 MB RAM, restrição a uso não comercial) | Saturação em cargas maiores ou impedimento contratual para abertura comercial | Manter backend stateless enxuto na experimentação restrita e aprovar upgrade *in-place* para `Pay-as-you-go` antes da abertura comercial |
| R03 | Risco de cobrança acidental no Northflank após cartão cadastrado (ausência de hard cap nativo de \$0 em planos pagos) | Despesa não autorizada (Princípio XIV) | Permanecer estritamente no plano `Developer Sandbox`, usar apenas 1 serviço `nf-compute-20` sem volumes NVMe/addons/egress gateway, configurar *billing alerts* no menor limiar e exigir aprovação explícita antes de qualquer upgrade |
| R04 | Ausência de backup gerenciado adequado no Supabase Free | Recuperação limitada | Exportações criptografadas e validação de restauração (`T119–T120`, `T129–T131`) + upgrade autorizado antes da abertura comercial |
| R05 | Cascata incorreta | Elevação ou revogação indevida | Transação, aciclicidade e testes concorrentes |
| R06 | Sucessão sem elegível | Impossibilidade temporária de continuidade | Procedimento excepcional aprovado antes da publicação |
| R07 | Dados pessoais em logs | Violação | Logging mínimo, mascaramento e testes |
| R08 | Exclusão parcialmente concluída | Dados residuais | Estados duráveis e retomada idempotente |
| R09 | Uso indevido de convite | Acesso indevido | Destinatário, autenticidade, validade e revogação |
| R10 | Escala inadequada | Degradação | Monitoramento e limiares; sem metas inventadas |
| R11 | Contraste insuficiente ao aplicar `#3997F0` diretamente em texto normal/botões brancos (`3,06:1`) | Falha de acessibilidade WCAG 2.2 AA | Manter `#3997F0` como referência institucional gráfica e usar variantes acessíveis verificadas (`#1269BC` `5,57:1` / `#0E5499` `7,65:1`) para texto e ações primárias |
| R12 | Falha no pipeline remoto `VSM CI` (Run #3) — **mitigado em 2026-12-10 (`VSM CI #6` aprovado em `ff765d1`)** | Perda de sinal automático no CI remoto | Corrigido com `postgres:17` descartável + variáveis sintéticas de Supabase no workflow; manter compatibilidade de novos testes e build Docker no CI |
| R13 | Confusão entre infraestrutura online definitiva e autorização de abertura comercial (Princípios XIV e XVII) | Exposição prematura a usuários reais sem retenção/exclusão/sucessão/planos pagos | Separar formalmente os critérios de **Experimentação Online Restrita** (equipe interna + clientes/jornadas fictícios) dos critérios obrigatórios de **Abertura Comercial** em `deployment.md` |
| R14 | Correções apressadas de `F01–F06` tratarem sintomas (ex.: `overflow-x-hidden` indiscriminado), ocultarem erros concorrentes ou travarem o estado de aceite | Recorrência de regressões de layout, compartilhamento de link revogado/expirado, processamento indefinido ou mensagens contraditórias | Revisão arquitetural proporcional independente orientada à camada responsável (`INC-004`, Entrega `4.1A`, Constituição `1.4.0`) com regressão RED → GREEN para falha original, controle de tempo em `F06` e cenários correlatos |
| R15 | Desativação em cadeia (inclusive do próprio concedente) zerar titulares ativos de uma das permissões, deixar cliente/jornada ativa órfã ou sofrer alteração de impacto entre pré-avaliação e confirmação | Perda de governança, perda de continuidade operacional ou confirmação desatualizada (`FR-011C`, `RD05`, `RD11`, `AMB-03`, `AMB-05`) | Pré-avaliação com `impact_fingerprint` + reavaliação transacional atômica obrigatória pós-cascata sob trava de serialização no PostgreSQL, interrompendo com `409` (`deactivation_impact_changed`) e exigindo nova confirmação se o impacto mudar |
| R16 | Postergação de `DP-002` (política de senhas) ser interpretada como dispensa pré-comercial | Conflito com os Princípios V e XVII diante de usuários reais externos | Manter todos os controles vigentes na Experimentação Online Restrita e bloquear formalmente abertura comercial/usuários externos até resolução e aprovação de segurança de `DP-002` |
| R17 | Divergência de autorização caso `inclusion_permission` legada volte a ser escrita ou lida diretamente em paralelo a `permission_grant` | Inconsistência de permissão entre endpoints | Tornar `permission_grant` a única fonte lida pelas RPCs de autorização na Entrega `4.2A`, manter `inclusion_permission` como projeção passiva somente durante a transição e removê-la/convertê-la em `VIEW` na fase *Contract* |
| R18 | Vazamento indireto de dados não autorizados em contadores (`status_counts`), paginação, filtros ou resumos da tela unificada **Consultores** (`AMB-07`, `AMB-09`) | Exposição indevida de convidados de outros emissores, justificativas de desativação ou e-mails privados a consultores sem permissão | Calcular projeção, filtros, contadores e paginação estritamente sobre o conjunto já filtrado pelas regras de autorização nas camadas de Dados e Negócio, com testes negativos por perfil e chamadas diretas |
| R19 | Revogação indevida de convite pendente anterior caso a criação do novo convite falhe durante **Convidar novamente** ou exposição de dados de outro emissor em conflito `409` (`AMB-10`) | Perda de convite válido ou quebra de isolamento `AMB-07` | Executar revogação do pendente próprio e criação do novo convite em uma única transação PostgreSQL serializada por `pg_advisory_xact_lock` (garantindo rollback integral em falha) e retornar `409 pending_invitation_by_another_issuer` sem metadados de terceiros |
| R20 | Acoplamento indevido entre consolidação visual de entidades e estrutura de armazenamento ou correção de falha na camada incorreta (Princípios XX e XXI) | Migrações desnecessárias, vazamento de lógica de negócio para a UI ou regressões recorrentes | Aplicar revisão arquitetural orientada à camada responsável (`INC-004`), exigir justificativa explícita por camada afetada e manter testes independentes por camada (Dados, Negócio, Apresentação) |

## Decisões ainda dependentes de aprovação

1. Aprovação explícita da **política provisória de retenção** para a Experimentação Online Restrita antes da liberação do acesso online (`T149`).
2. Política central definitiva de retenção por categoria e período (obrigatória antes da abertura comercial — `T104`, `T115`).
3. Procedimento excepcional de sucessão sem elegível e decisões complementares de segurança do convite excepcional de sucessão (`SUC-01`, `SUC-02`, `SUC-03` — obrigatórias antes do planejamento/implementação de US10 `T100–T101` e da abertura comercial `T116`).
4. Política definitiva de segurança de backups e exportações (obrigatória antes da abertura comercial — `T119`, `T129`).
5. Resolução formal das dívidas do produto aprovadas `DP-001` (envio/reenvio automático de convites por e-mail, ou aprovação explícita de alternativa) e `DP-002` (revisão e aprimoramento da política de segurança das senhas) antes de usuários reais externos ou abertura comercial.
6. Autorização explícita para eventual upgrade de planos pagos (Northflank e Supabase) somente quando for decidida a abertura comercial ou superação dos limites gratuitos.

Nenhuma contratação ou serviço pago é recomendado como ação automática nesta fase.
