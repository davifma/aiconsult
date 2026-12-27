# VSM — Passagem de conhecimento e transferência de orquestração

## 1. Missão do Codex

Assumir a continuidade da orquestração do desenvolvimento da aplicação VSM, substituindo o trabalho de acompanhamento, planejamento, questionamento, revisão e orientação anteriormente realizado pelo ChatGPT em conjunto com Davi.

O Codex deverá atuar como orquestrador. O Antigravity deverá atuar como agente implementador.

O Spec Kit continuará sendo o processo oficial de desenvolvimento.

A missão não consiste em recomeçar o desenvolvimento, revisar indiscriminadamente toda a aplicação ou substituir decisões anteriormente aprovadas. Consiste em compreender o estado atual, preservar as decisões existentes e conduzir a evolução incremental do produto.

### Distribuição de responsabilidades

| Participante | Responsabilidade |
|---|---|
| Davi | Responsável pelo produto, decisões de negócio, aprovação de requisitos e aceite humano |
| Codex | Orquestração gerencial, priorização no escopo autorizado, delegação, avaliação dos relatórios e preparação do aceite |
| Antigravity | Spec Kit, análise técnica e arquitetural, implementação, validação técnica completa, correções, retestes, documentação e evidências |
| Spec Kit | Processo oficial de desenvolvimento orientado por especificações |
| GitHub | Fonte oficial do código, versionamento e integração |
| Codex Code Review | Revisão técnica de PR em atividade separada da orquestração |
| Consultor Tester de Davi no ChatGPT | Testes exploratórios e validação funcional complementar, quando Davi decidir acioná-lo |

Se a integração falhar, o Codex recupera o canal de delegação ou comunica o impedimento. A implementação permanece com o Antigravity. Davi não precisa transportar instruções ou relatórios.

---

# 2. Classificação das informações deste documento

Utilizar as seguintes classificações:

- **APROVADO:** decisão explicitamente aprovada pelo responsável pelo produto.
- **ENTREGUE:** implementação cuja conclusão foi registrada.
- **VALIDADO:** comportamento sustentado por testes ou aceite humano.
- **PROPOSTA:** recomendação ainda não formalmente aprovada.
- **CONFERIR:** informação histórica que precisa ser confrontada com o estado atual do repositório.
- **DÍVIDA:** trabalho conscientemente adiado.
- **PENDENTE:** atividade necessária ainda sem evidência suficiente de conclusão.

Não converter propostas em requisitos aprovados.

Não interpretar uma implementação tecnicamente concluída como aceite humano.

---

# 3. Identificação do produto e ambientes

## Repositório

- GitHub: `davifma/aiconsult`
- Diretório da aplicação: `vsm`
- Branch principal: `main`

## Ambiente local

Diretório anteriormente utilizado:

`C:\Users\davif\OneDrive\Documentos\GitHub\aiconsult`

A localização no OneDrive foi uma decisão consciente do responsável pelo produto.

Scripts de inicialização e encerramento:

- `vsm/scripts/Iniciar-VSM.cmd`
- `vsm/scripts/Encerrar-VSM.cmd`

Existem scripts PowerShell associados.

A inicialização deverá ser idempotente e o encerramento deverá preservar os dados e afetar somente os serviços do VSM.

Portas historicamente utilizadas:

| Serviço | Porta |
|---|---:|
| Frontend | 5173 |
| Backend | 8000 |
| Supabase API | 54321 |
| PostgreSQL | 54322 |
| Supabase Studio | 54323 |
| Mailpit | 54324 |

Conferir os scripts atuais antes de modificar o ambiente.

## Ambiente online

- Frontend: `https://vsm-bky.pages.dev/`
- Backend: Northflank.
- Banco de dados e autenticação: Supabase.
- Frontend hospedado no Cloudflare Pages.
- Publicação controlada pelo GitHub Actions.
- Ambiente: `online-restricted`.

O ambiente online foi disponibilizado e o responsável pelo produto relatou ter conseguido entrar na aplicação após o processo de configuração inicial da Consultoria.

A publicação online não representa autorização para operação comercial.

O ambiente deverá permanecer restrito à experimentação enquanto os controles necessários não forem formalmente aprovados.

---

# 4. Visão do produto

## APROVADO

O VSM é uma aplicação colaborativa para levantamento, compreensão e representação de fluxos de valor, incluindo a identificação de oportunidades de utilização de inteligência artificial.

A proposta não é simplesmente digitalizar um mapa de fluxo de valor.

A aplicação deverá facilitar a construção colaborativa do conhecimento, apoiar a compreensão do fluxo real e identificar oportunidades de aplicação de IA sem impor soluções prematuras.

## Hipótese central do MVP

Organizações conseguem compreender seus fluxos de valor e identificar oportunidades de utilização de IA de forma colaborativa, com menor esforço e maior clareza, utilizando a aplicação e seu Facilitador Digital.

A aplicação deverá permitir avaliar essa hipótese.

---

# 5. Perfis e responsabilidades

## APROVADO

Existem três perfis fundamentais desde o primeiro incremento:

1. Consultoria.
2. Governança.
3. Operacional.

Não criar um quarto perfil de superadministrador por conveniência técnica.

Uma mesma identidade poderá participar de diferentes jornadas com responsabilidades distintas.

O acesso deverá respeitar o contexto da jornada, o cliente e as permissões efetivamente concedidas.

O cadastro de uma identidade não concede automaticamente acesso a clientes ou jornadas.

---

# 6. Fluxo funcional previsto

## APROVADO como direção de produto

A jornada contempla:

1. Preparação.
2. Discovery.
3. Levantamento individual.
4. Consolidação.
5. Avaliação colaborativa das contribuições.
6. Validação pela Governança.
7. Disponibilização dos mapas finais.

A Consultoria poderá realizar curadoria quando necessário.

O Facilitador Digital deverá apoiar todas as fases, inclusive após a consolidação dos resultados.

O mapa final aprovado deverá permanecer estável, com possibilidade de reabertura controlada.

A nomenclatura exata, os estados e as transições deverão ser confrontados com as especificações vigentes antes da implementação.

## Representações finais

Deverão existir três perspectivas sobre a mesma base de informações:

- Mapa do fluxo de valor.
- Mapa de oportunidades de utilização de IA.
- Mapa integrado.

Não criar três estruturas independentes de dados apenas porque existem três representações visuais.

---

# 7. Metodologia de inteligência artificial

## APROVADO

A identificação de oportunidades deverá respeitar a metodologia Alpha proMpto.

Fontes de referência:

- `https://davifma.github.io/prompto/conceitos/jornada/`
- `https://davifma.github.io/prompto/tipos-de-prompt/`

Consultar as fontes originais antes de especificar as funcionalidades correspondentes.

Os tipos de utilização são:

- Tarefeiro.
- Conselheiro.
- Criativo.

Também deverá existir a possibilidade de não identificar uma aplicação pertinente de IA.

A investigação deverá considerar:

- Se a IA pode apoiar ou realizar determinada atividade.
- Qual tipo de utilização é pertinente.
- Como a IA poderia contribuir.
- Quais benefícios seriam esperados.
- Se a IA pode errar.
- Quais seriam as consequências do erro.

Não introduzir escalas arbitrárias de percentual de delegação ou níveis de autonomia que não tenham sido aprovados.

Quando as consequências de um erro forem inaceitáveis, a realização integral da atividade pela IA não deverá ser considerada automaticamente adequada.

O diagnóstico da utilização atual de IA deverá ser separado da investigação de oportunidades futuras.

A contribuição individual deverá preservar sua origem e seu conteúdo original, mesmo quando houver consolidação semântica.

A autoria individual deverá respeitar as regras de visibilidade de cada perfil.

---

# 8. Facilitador Digital

## APROVADO

O Facilitador Digital não deverá ser tratado como um chatbot acessório.

Ele deverá participar ativamente da construção do fluxo de valor e apoiar a jornada de ponta a ponta.

Diretrizes:

- Presença ao longo das fases.
- Interação contextual.
- Capacidade de apoiar a estruturação das informações.
- Controle compartilhado entre humano e IA.
- Validação das mudanças pelo backend.
- Alterações consistentes e recuperáveis.
- Preservação da responsabilidade humana.

O Facilitador Digital não deverá alterar livremente o estado da aplicação sem passar pelos contratos e pelas regras de negócio.

A implementação deverá considerar operações atômicas, recuperação de falhas e transições de estado explicitamente permitidas.

## Arquitetura de IA aprovada como direção

- LangGraph.
- LiteLLM.
- Ollama.
- Suporte a múltiplos provedores.
- Possibilidade de utilização de chaves fornecidas pelo usuário ou organização.
- Controle de custos.
- Ausência de fallback pago sem autorização.

A implementação efetiva dessas tecnologias deverá ser conferida no repositório.

---

# 9. Arquitetura tecnológica

## APROVADO

| Camada ou finalidade | Tecnologia |
|---|---|
| Frontend | React, TypeScript e Vite |
| Estilização | Tailwind CSS |
| Componentes | shadcn/ui e Design System próprio |
| Interações visuais | dnd-kit |
| Representação de fluxos | React Flow |
| Backend | Python e FastAPI |
| Persistência | PostgreSQL |
| Autenticação | Supabase Auth |
| Armazenamento | Supabase Storage, quando necessário |
| Testes frontend | Vitest e Playwright |
| Testes backend | Pytest e testes SQL |
| Versionamento | GitHub |
| Containers | Docker |
| Publicação frontend | Cloudflare Pages |
| Publicação backend | Northflank |

A escolha do Northflank substituiu a alternativa anteriormente considerada de utilização do Render.

A decisão foi motivada pela necessidade de disponibilizar um ambiente online controlado, reutilizável e compatível com a restrição de custos.

---

# 10. Constituição do produto

## APROVADO

A última versão constitucional conhecida nesta passagem de conhecimento é a **1.4.0**, contendo 21 princípios.

Localização esperada:

`.specify/memory/constitution.md`

Conferir se existe uma versão posterior.

A Constituição prevalece sobre instruções históricas deste documento quando houver divergência devidamente ratificada.

Entre os princípios estabelecidos estão:

- Especificação antes da implementação.
- Test-first.
- Incrementos pequenos e verificáveis.
- Observabilidade.
- Segurança.
- Isolamento entre clientes e jornadas.
- Facilitador Digital presente em todas as fases.
- Controle compartilhado entre humano e IA.
- Controle de custos de provedores.
- Preservação das contribuições originais.
- Experiência centrada no humano.
- Acessibilidade.
- Internacionalização.
- Privacy by Design.
- Privacy by Default.
- Security by Design.
- Utilização das habilidades oficiais do Spec Kit.
- Aceite humano explícito.
- Separação arquitetural de responsabilidades.
- Independência entre apresentação e armazenamento.

## Decisão constitucional importante: revisão arquitetural diante de erros

A versão 1.3.0 foi motivada por sucessivas correções pontuais que produziram novos problemas relacionados.

O responsável pelo produto determinou:

> Sempre que encontrar um erro, executar a revisão arquitetural, não apenas corrigir o erro pontualmente.

A decisão não significa refatorar toda a aplicação a cada defeito.

Significa:

1. Reproduzir o erro.
2. Identificar sua causa raiz.
3. Identificar a camada responsável.
4. Investigar dependências e interações relevantes.
5. Verificar a existência de problemas semelhantes.
6. Corrigir a causa, não apenas o sintoma.
7. Executar testes de regressão pertinentes.
8. Registrar as evidências.

O commit histórico de ratificação informado foi `29f302d`.

## Decisão constitucional importante: separação entre arquitetura e apresentação

A versão 1.4.0 acrescentou princípios relacionados à separação de responsabilidades e à organização da experiência do usuário.

A aplicação deverá distinguir, no mínimo:

- Dados.
- Regras de negócio.
- Apresentação.

Camadas intermediárias poderão existir quando justificadas.

Uma necessidade visual não deverá provocar automaticamente mudanças no modelo de persistência.

Problemas de apresentação deverão ser tratados na camada apropriada.

A arquitetura deverá ser alterada quando existir uma necessidade efetiva de integridade, segurança, persistência, estrutura ou responsabilidade de negócio.

---

# 11. Decisão transversal: uma entidade aparece uma única vez

## APROVADO — especialmente importante

Esta decisão surgiu durante a discussão sobre a apresentação dos consultores e dos convites.

O responsável pelo produto estabeleceu:

> A pessoa aparece uma vez só e apresenta o seu histórico resumido na tela principal e o histórico completo na tela de detalhes.

A decisão deverá ser aplicada transversalmente quando a aplicação apresentar:

- Pessoas.
- Clientes.
- Jornadas.
- Outras entidades com identidade única.

A tela principal deverá representar a situação atual da entidade e apresentar um resumo pertinente de seu histórico.

A tela de detalhes deverá apresentar o histórico completo permitido ao usuário.

Não duplicar uma pessoa porque ela possui múltiplos eventos, convites ou mudanças de situação.

Não criar novas tabelas desnormalizadas somente para reproduzir a apresentação desejada.

A consolidação visual poderá ser realizada por consultas, projeções e composição de dados existentes.

A regra não impede a existência de telas específicas de auditoria ou eventos.

A visibilidade deverá continuar respeitando as permissões e as políticas de privacidade.

---

# 12. Design System e identidade visual

## APROVADO

Paleta semântica:

| Significado | Cor |
|---|---|
| Gestão e Governança | `#3997F0` |
| Criatividade | `#FACC15` |
| Tarefas | `#808080` |
| Educação | `#FFFFFF` |
| Pessoas | `#F97316` |

Correspondência com os tipos de utilização de IA:

- Tarefeiro: cinza.
- Conselheiro: azul.
- Criativo: amarelo.

O azul é a referência primária da interface.

Variantes acessíveis deverão ser utilizadas quando necessário.

A cor não deverá ser o único mecanismo de comunicação de estados.

Referências técnicas historicamente utilizadas:

- `tokens.css`
- `tokens.ts`
- `Button`
- `FormField`
- `Card`
- `StatusBanner`
- `Badge`

Conferir os caminhos atuais.

A referência de experiência e interface é o protótipo HTML P13. Ele não deverá ser tratado como código obrigatório da aplicação.

---

# 13. Processo de desenvolvimento com Spec Kit

## APROVADO

Utilizar as habilidades oficiais do Spec Kit.

Fluxo principal:

1. `/speckit-constitution`
2. `/speckit-specify`
3. `/speckit-plan`
4. `/speckit-tasks`
5. `/speckit-implement`
6. `/speckit-converge`

Habilidades complementares:

- `/speckit-clarify`
- `/speckit-analyze`
- `/speckit-checklist`

Esses comandos representam etapas oficiais de trabalho:

| Comando | Finalidade |
|---|---|
| `/speckit-constitution` | Estabelecer ou atualizar princípios constitucionais |
| `/speckit-specify` | Especificar requisitos e comportamentos |
| `/speckit-clarify` | Resolver ambiguidades relevantes |
| `/speckit-plan` | Elaborar o plano técnico |
| `/speckit-tasks` | Decompor o plano em tarefas executáveis |
| `/speckit-analyze` | Analisar consistência e rastreabilidade |
| `/speckit-checklist` | Verificar qualidade e completude dos requisitos |
| `/speckit-implement` | Executar tarefas aprovadas |
| `/speckit-converge` | Consolidar a implementação e suas evidências |

O Antigravity lê e executa as skills oficiais em `.agents/skills/speckit-*/SKILL.md` pela [integração local](./scripts/README.md#cli-autenticado-pela-conta). O Codex seleciona a etapa e avalia o resultado.

Não criar habilidades alternativas que substituam silenciosamente as oficiais.

Prompts diretos poderão ser utilizados para investigação, revisão, testes independentes, coleta de evidências, configuração externa e versionamento.

Alterações de código, correções de defeitos e implementação de requisitos deverão respeitar o fluxo oficial.

## Diretriz de execução

Não reiniciar todas as etapas do Spec Kit para cada pequena correção.

Identificar qual artefato precisa ser atualizado e utilizar a etapa apropriada.

---

# 14. Arquivos obrigatórios de continuidade

Consultar antes de iniciar qualquer implementação:

- `vsm/AGENTS.md`
- `vsm/HANDOFF.md`
- `vsm/TEST-STATUS.md`
- `vsm/TECHNICAL-DEBT.md`

Consultar também:

- `.specify/memory/constitution.md`
- `.specify/templates/overrides/spec-template.md`
- `.specify/templates/overrides/plan-template.md`
- `.specify/templates/overrides/tasks-template.md`
- `.specify/templates/overrides/checklist-template.md`

Esses arquivos deverão ser atualizados conforme as decisões, implementações e evidências produzidas.

A continuidade do desenvolvimento não deverá depender exclusivamente da memória de uma conversa com uma IA.

---

# 15. Incremento 001 — Fundação colaborativa

## Objetivo aprovado

Estabelecer a fundação necessária para:

- Autenticação.
- Identidades.
- Clientes.
- Jornadas.
- Consultores.
- Convites.
- Participações.
- Permissões.
- Persistência.
- Isolamento.
- Testes.
- Publicação controlada.

Diretório histórico:

`specs/001-fundacao-colaborativa/`

Artefatos relevantes:

- `spec.md`
- `plan.md`
- `tasks.md`
- `research.md`
- `data-model.md`
- `quickstart.md`
- `deployment.md`
- `risks-and-decisions.md`
- `contracts/openapi.yaml`
- `authorization-matrix.md`
- `test-strategy.md`
- `traceability-matrix.md`
- `checklists/requirements.md`

Conferir a localização atual e o estado de cada artefato.

---

# 16. Entregas conhecidas

## 16.1 Fundação técnica

**ENTREGUE E VALIDADO HISTORICAMENTE**

- Ambiente local funcional.
- Inicialização e encerramento automatizados.
- Frontend e backend integrados.
- Supabase local.
- Pipeline de integração contínua.
- Testes de backend.
- Testes frontend.
- Testes SQL.
- Build Docker.
- Design System inicial.

## 16.2 Autenticação e primeiro consultor

**ENTREGUE**

- Login por e-mail e senha.
- Sessão.
- Logout.
- Identidade.
- Configuração protegida do primeiro consultor.
- Restrição de cadastro espontâneo de consultores.
- Permissão inicial de inclusão de consultores.

**VALIDADO HISTORICAMENTE**

- Login local.
- Senha incorreta.
- Logout.
- Persistência de sessão após atualização da página.
- Criação do primeiro consultor local.

**CONFERIR**

- Google OAuth.
- Recuperação de senha.
- Fluxos completos de confirmação de e-mail.
- Tratamento específico de mensagens de autenticação.

## 16.3 Gerenciamento de clientes

**ENTREGUE E ACEITO**

Tarefa de aceite histórico: `T139`.

Referências:

- `20261210170000_clients.sql`
- `client_service.py`
- `authorization.py`
- `ClientsSection.tsx`
- `/api/clients`

PR histórico: `#1`.

Commit de integração informado:

`ccc88f395d13bef38efc595a342c3762d212676a`

Foram implementados mecanismos de autorização, persistência e isolamento.

Problemas relacionados à sessão, atualização de token e recuperação de falhas foram tratados.

## 16.4 Gerenciamento de jornadas

**ENTREGUE E ACEITO**

Tarefa de aceite histórico: `T140`.

Referências:

- `20261211150000_journeys.sql`
- `JourneysSection.tsx`
- `journeysState.ts`
- `/api/journeys`

PR histórico: `#2`.

Commit de integração informado: `e557669`.

Foi realizada uma revisão arquitetural do gerenciamento de estado frontend após problemas sucessivos de concorrência e respostas assíncronas.

A abordagem passou a utilizar um reducer com controle explícito de estado, revisões, respostas desatualizadas e operações em andamento.

A intenção foi evitar a acumulação de correções isoladas.

## 16.5 Convites de consultores — Recorte 4.1A

**ENTREGUE E VALIDADO HISTORICAMENTE**

Referências:

- `20261211223000_platform_invitations.sql`
- `platform_invitation_service.py`
- `PlatformInvitationsSection.tsx`
- `App.tsx`
- `pt-BR.json`

Endpoints historicamente implementados:

- `POST /api/invitations/platform`
- `GET /api/invitations/platform`
- `POST /api/invitations/platform/{invitationId}/revoke`
- `POST /api/invitations/platform/preview`
- `POST /api/invitations/platform/accept`

O convite utiliza um token aleatório cujo valor original não deverá permanecer recuperável no banco.

A aceitação exige identidade compatível com o destinatário.

A aceitação de um convite de plataforma não concede automaticamente clientes, jornadas ou permissões adicionais.

Foram realizados testes técnicos e testes humanos de emissão, revogação e aceitação.

A conclusão formal de `T153` deverá ser conferida.

---

# 17. Problemas encontrados durante os testes do Recorte 4.1A

## Evidências históricas

| Identificação | Problema observado | Situação histórica |
|---|---|---|
| F01 | Rolagem horizontal em tela de 360 px | Corrigido |
| F02 | Painel de link permanecia após revogação | Corrigido |
| F03 | Mensagens de feedback acumuladas indevidamente | Corrigido |
| F04 | Aceitação com e-mail incorreto permanecia em processamento | Corrigido |
| F05 | Aceitação correta apresentava mensagens contraditórias | Corrigido |
| F06 | Expiração não atualizava imediatamente a apresentação | Corrigido tecnicamente |
| F07 | Mensagem pouco clara ao informar senha curta | Conferir implementação |

A revisão arquitetural dos problemas F04 a F06 foi associada à tarefa `T167`.

Os problemas envolveram principalmente gerenciamento de estado, ciclo de vida de efeitos assíncronos e atualização da apresentação.

A investigação histórica não indicou necessidade de alterar a persistência para corrigir esses comportamentos.

## Evidências de testes registradas naquele momento

- Vitest: 51 de 51.
- Playwright: 10 de 10.
- Build frontend concluído.
- Testes humanos dos dois cenários principais de aceitação confirmados pelo responsável pelo produto.

Esses números são históricos.

Não utilizá-los como comprovação do estado atual sem conferir os resultados mais recentes.

---

# 18. Regras de inclusão de consultores

## APROVADO

A permissão de incluir consultores é independente do perfil Consultoria.

Regras:

- O primeiro consultor recebe essa permissão.
- Novos consultores não a recebem automaticamente.
- Um titular autorizado pode concedê-la a outros consultores.
- Um destinatário autorizado poderá realizar novas concessões.
- A revogação deverá respeitar a autoridade do concedente.
- O último titular deverá ser protegido.
- A perda definitiva da autoridade do concedente deverá produzir os efeitos de revogação previstos para as concessões dependentes.
- A perda de uma permissão adicional não deverá apagar a identidade ou o histórico do consultor.
- Convites pendentes deverão respeitar a situação atual da autoridade do emissor.

A hierarquia de concessões representa autoridade sobre uma permissão específica.

Não representa hierarquia profissional entre consultores.

---

# 19. Decisões aprovadas para reorganização da Consultoria

## APROVADO — próximo recorte funcional encaminhado

A interface da Consultoria deverá possuir áreas distintas:

1. Visão geral.
2. Consultores.
3. Clientes.
4. Jornadas.
5. Meu perfil.

A Visão geral não deverá receber novos indicadores inventados pelo implementador.

A navegação deverá preservar o contexto relevante do usuário.

A aplicação deverá considerar carregamento sob demanda, paginação quando pertinente, responsividade, acessibilidade e internacionalização.

## Diretório unificado de consultores

O responsável pelo produto rejeitou a apresentação separada de consultores cadastrados e convidados como entidades duplicadas.

A apresentação deverá consolidar a pessoa e seu histórico.

### Identidade

- Antes do cadastro, utilizar o e-mail normalizado como referência provisória.
- Após a aceitação, utilizar a identidade registrada.
- Associar eventos somente quando houver evidência de pertencimento à mesma pessoa.

### Apresentação da situação atual

Precedência aprovada:

1. Consultor ativo ou desativado.
2. Convite pendente.
3. Convite revogado ou expirado mais recente.

Essa precedência é uma regra de apresentação.

Não criar estados persistidos artificiais somente para atender à precedência visual.

### Visibilidade

As informações disponíveis deverão respeitar o perfil e as permissões.

Consultores ativos poderão visualizar informações básicas de outros consultores registrados.

Históricos de convites, concessões e eventos administrativos deverão respeitar as regras específicas de autorização.

Não ampliar o acesso a clientes e jornadas como consequência da criação do diretório.

---

# 20. Renovação de convites

## APROVADO

Existem duas operações diferentes.

### Gerar novo link

- Disponível para convite pendente elegível.
- Invalida o link anterior.
- Preserva a validade original do convite.
- Preserva o histórico.
- Apresenta o novo link apenas no momento da geração.

### Convidar novamente

- Cria um novo período de validade.
- Preserva o histórico anterior.
- Quando existir convite pendente elegível do mesmo emissor, substitui-o conforme as regras aprovadas.
- Não equivale à recuperação do link anterior.

As operações deverão ser consistentes e atômicas.

O sistema não deverá recuperar tokens originais armazenados de maneira reversível apenas para permitir copiar novamente um link.

Não implementar envio automático de e-mail neste recorte.

---

# 21. Permissão de desativar consultores

## APROVADO

O responsável pelo produto aprovou expressamente as regras `RD01` a `RD14`.

Trata-se de uma permissão adicional independente da permissão de incluir consultores.

| Regra | Decisão |
|---|---|
| RD01 | O primeiro consultor recebe a permissão |
| RD02 | Novos consultores não a recebem automaticamente |
| RD03 | Titulares autorizados podem concedê-la |
| RD04 | Somente o concedente ainda autorizado pode revogar sua concessão |
| RD05 | O último titular deverá ser protegido |
| RD06 | Desativação exige confirmação e justificativa |
| RD07 | Acesso à Consultoria deverá ser encerrado |
| RD08 | Convites pendentes pertinentes deverão ser invalidados |
| RD09 | Permissões adicionais e concessões dependentes deverão ser tratadas |
| RD10 | Clientes, jornadas, contribuições e histórico deverão ser preservados |
| RD11 | Jornadas não poderão ficar sem responsável ativo |
| RD12 | Desativação não equivale à exclusão da conta |
| RD13 | A operação deverá ser auditável |
| RD14 | Reativação não restaura automaticamente permissões e acessos anteriores |

### Complementações aprovadas

- Reativação poderá ser realizada por titular autorizado.
- Reativação exige confirmação, justificativa e registro.
- Consultores poderão solicitar a própria desativação.
- Clientes e jornadas ativos não deverão ficar sem consultor responsável.
- A sucessão de permissões deverá ser tratada independentemente para cada tipo.
- Desativação da Consultoria não deverá eliminar participações legítimas em Governança ou Operacional.
- A reativação não deverá restaurar automaticamente permissões adicionais, vínculos anteriores ou participações de Consultoria.

O modelo deverá reutilizar mecanismos comuns de concessão, revogação e tratamento de dependências.

Não implementar uma figura implícita de superadministrador.

---

# 22. Exclusão de conta e sucessão

## APROVADO

A exclusão de conta deverá ser prevista desde o primeiro incremento.

Não deverá depender de atendimento manual ordinário da Consultoria.

A exclusão deverá considerar:

- Confirmação segura da identidade.
- Encerramento das sessões.
- Tratamento das credenciais.
- Exclusão, anonimização ou retenção legítima das informações.
- Preservação das obrigações legais.
- Continuidade das responsabilidades.
- Registro do processamento.
- Recuperação de falhas.

Estados históricos previstos:

1. Solicitação recebida.
2. Aguardando sucessão.
3. Em processamento.
4. Falha recuperável.
5. Concluída.

A proteção do último titular de uma permissão não poderá transformar-se em impedimento indefinido ao exercício do direito de exclusão.

## PROPOSTAS E PENDÊNCIAS

Os detalhes operacionais de sucessão excepcional ainda exigem especificação e validação.

Referências históricas:

- `SUC01`
- `SUC02`
- `SUC03`
- `T100`
- `T101`

Entre os assuntos pendentes estão a validade de convites excepcionais, o cancelamento de uma saída, a confirmação reforçada da identidade e a transferência consistente de responsabilidades.

Não considerar esses detalhes automaticamente aprovados.

---

# 23. Arquitetura encaminhada para os próximos recortes

## CONFERIR NOS ARTEFATOS APROVADOS

O planejamento histórico indicava:

- `permission_grant` como fonte única das concessões adicionais.
- Independência entre tipos de permissão.
- Migração gradual da estrutura legada `inclusion_permission`.
- Projeções de leitura para o diretório de consultores.
- Reutilização das estruturas normalizadas existentes.
- Identificadores opacos para navegação até detalhes.
- Paginação autorizada no backend.
- Preservação do histórico.
- Operações administrativas consistentes.
- Contratos explícitos de API.
- Navegação frontend utilizando a History API.
- Carregamento sob demanda das áreas da Consultoria.

Referências de planejamento:

- `consultant_directory_service.py`
- `consultancyNavigation.ts`
- `ConsultancyShell`
- `permission_grant`
- `consultant_lifecycle_event`
- `permission_revocation`
- `impact_fingerprint`

A existência desses nomes no planejamento não comprova que já estejam implementados.

Conferir a situação de cada elemento.

---

# 24. Próximos recortes do Incremento 001

A decomposição histórica chegou a 168 tarefas.

A contagem atual deverá ser recuperada de `tasks.md`.

## Recorte 4.1B — Organização da Consultoria e diretório unificado

**ENCAMINHADO**

Referências:

- `T154`: testes iniciais.
- `T168`: projeção autorizada do diretório.
- `T155`: paginação backend.
- `T156`: organização da navegação e das áreas da Consultoria.

Resultado esperado:

- Consultoria organizada em áreas.
- Pessoa representada uma única vez.
- Histórico resumido na listagem.
- Histórico detalhado conforme autorização.
- Independência entre apresentação e persistência.

## Recorte 4.1C — Gestão do ciclo de vida dos convites

**ENCAMINHADO**

Referências:

- `T157`
- `T158`
- `T159`
- `T027A2`
- `T030C1`

Resultado esperado:

- Detalhamento.
- Geração de novo link.
- Novo convite com nova validade.
- Preservação do histórico.
- Tratamento consistente das operações.

## Recorte 4.2A — Permissão de incluir consultores

**ENCAMINHADO**

Referências:

- `T016`
- `T020`
- `T051`
- `T052A`
- `T026A`
- `T054`
- `T055A`
- `T056A`
- `T057`
- `T058B1`

## Recorte 4.2B — Permissão de desativar consultores

**ENCAMINHADO**

Referências:

- `T052B`
- `T053B`
- `T026B`
- `T055B`
- `T056B`
- `T058B2`

## Recorte 4.2C — Ciclo de vida dos consultores

**ENCAMINHADO**

Referências:

- `T160`
- `T161`
- `T162`
- `T163`
- `T164`
- `T165`

## Recorte 4.3 — Validação integrada

Referências:

- `T166`: validação técnica integrada.
- `T151`: aceite humano final.

Conferir o grafo atual de dependências antes de orientar a implementação.

Não iniciar automaticamente o Recorte 4.1B se ele já tiver sido concluído posteriormente.

---

# 25. Publicação online antecipada

## APROVADO

O responsável pelo produto manifestou insatisfação com a quantidade de trabalho local sem que outras pessoas pudessem experimentar a aplicação.

Foi decidido antecipar a disponibilização online antes da conclusão integral do Incremento 001.

A publicação antecipada tem finalidade de experimentação.

Não representa encerramento do incremento nem autorização comercial.

A infraestrutura online deverá evoluir junto com o produto, evitando a criação de um ambiente descartável que precise ser substituído integralmente depois.

## Arquivos relevantes

- `.github/workflows/vsm-ci.yml`
- `.github/workflows/vsm-deploy.yml`
- `vsm/docs/online-deployment-runbook.md`
- `vsm/docs/restricted-experimentation-controls.md`
- `vsm/backend/Dockerfile`

Referências de scripts:

- `check_free_limits.py`
- `secret_scan.py`
- `smoke_online.py`

## Tarefas relacionadas

| Tarefa | Finalidade histórica |
|---|---|
| T038A | Tratamento adequado dos logs |
| T084 | Verificação de segredos no repositório |
| T111A | Configuração de CORS e controles associados |
| T117A | Gate de custo zero |
| T142–T144 | Preparação técnica da publicação |
| T145 | Runbook |
| T146 | Configurações externas |
| T147 | Workflow controlado |
| T148 | Smoke tests online |
| T149 | Controles de experimentação restrita |
| T150 | Primeira publicação |

Conferir a nomenclatura exata e a situação atual das tarefas.

---

# 26. Evidências da publicação online

## VALIDADO POR RESPOSTA REAL DO BACKEND

O endpoint `/health` apresentou:

```json
{
  "status": "ok",
  "version": "64519faca6af211c6f1fc8e0f054a4db833f0478",
  "environment": "online-restricted"
}
```

O endpoint `/api/consultant/setup-status` apresentou, antes da criação do primeiro consultor:

```json
{
  "available": true
}
```

O responsável pelo produto realizou o cadastro online, passou pela etapa de configuração protegida da Consultoria e posteriormente informou que conseguiu entrar.

## PENDENTE DE CONFIRMAÇÃO

- Remoção do código temporário de configuração inicial.
- Reinicialização do backend após a remoção.
- Resposta `{"available": false}`.
- Ausência da opção de cadastro inicial na interface.
- Novo login após encerramento da sessão.
- Testes reais de clientes.
- Testes reais de jornadas.
- Testes reais de convites.
- Registro consolidado das evidências.
- Aprovação formal dos controles de experimentação restrita.
- Situação atual do custo dos provedores.

Não assumir que essas atividades foram concluídas apenas porque a aplicação está acessível.

---

# 27. Problema observado na primeira autenticação online

## VALIDADO

Durante a criação da primeira conta online, a aplicação apresentou:

> Não foi possível autenticar. Confira os dados e tente novamente.

A investigação demonstrou que:

- A identidade havia sido criada no Supabase.
- A confirmação do e-mail estava pendente.
- Ainda não existia registro de login bem-sucedido.

Posteriormente, o responsável pelo produto avançou até a configuração protegida da Consultoria e informou que conseguiu entrar.

## PROPOSTA DE MELHORIA

Revisar o fluxo de comunicação de cadastro, confirmação de e-mail e autenticação.

A aplicação deverá orientar adequadamente o usuário quando existir uma confirmação pendente, respeitando as regras de privacidade.

A mensagem genérica dificultou a identificação da ação necessária.

Não existe nesta passagem de conhecimento evidência de que essa melhoria tenha sido implementada.

A causa raiz completa deverá ser conferida antes de alterar o código.

---

# 28. Compatibilidade das chaves do Supabase

## CONFERIR

Um relatório técnico anterior, associado à branch `main` no commit `87231ef`, identificou incompatibilidade com os novos formatos de chaves do Supabase em três chamadas:

- Consulta da disponibilidade de configuração inicial.
- Configuração do primeiro consultor.
- Pré-visualização de convite.

O relatório indicava diferenças entre o tratamento das chaves legadas JWT e das novas chaves de API.

Durante a configuração externa foram utilizadas chaves legadas compatíveis com a implementação existente.

O ambiente online posteriormente apresentou uma versão mais recente.

Portanto:

- Não assumir que a incompatibilidade permanece.
- Não assumir que já foi corrigida.
- Conferir o código atual, os testes e os PRs posteriores.
- Não substituir as chaves em funcionamento sem validar a compatibilidade.

Nenhuma credencial deverá ser incluída em relatórios ou arquivos de continuidade.

---

# 29. Dívidas de produto aprovadas

## DP001 — Envio automático de convites por e-mail

**DÍVIDA APROVADA**

O responsável pelo produto decidiu adiar o envio automático dos e-mails de convite para acelerar a disponibilização das funcionalidades.

A emissão e o compartilhamento manual dos links permanecem como solução temporária.

A dívida deverá continuar registrada.

Não implementar o envio automático sem incluir o trabalho no planejamento aprovado.

## DP002 — Revisão e fortalecimento da política de senhas

**DÍVIDA APROVADA**

O responsável pelo produto decidiu adiar a evolução da política de senhas.

Essa decisão não autoriza remover os controles existentes nem operar comercialmente com uma política inadequada.

A melhoria das mensagens relacionadas às regras atuais de senha é distinta da revisão da política propriamente dita.

---

# 30. Outros pontos de atenção e pendências

## CONFERIR

- Concorrência de alterações entre diferentes usuários.
- Comportamento de atualização de sessão.
- Filtros contextuais de jornadas.
- Crescimento do bundle frontend.
- Tratamento de falhas transitórias.
- Recuperação de senha.
- Google OAuth.
- Exclusão automatizada de conta.
- Política de retenção.
- Backups e recuperação.
- Acessibilidade completa.
- Testes integrados entre os três perfis.
- Convergência final do incremento.

Esses assuntos possuem registros históricos em diferentes momentos do desenvolvimento.

Não classificá-los automaticamente como defeitos atuais.

Consultar `TECHNICAL-DEBT.md`, `TEST-STATUS.md`, `tasks.md` e os PRs correspondentes.

---

# 31. Evidências históricas de integração

| PR | Evidência histórica |
|---|---|
| #1 | Gerenciamento de clientes integrado |
| #2 | Gerenciamento de jornadas integrado |
| #5 | Commit informado `f1eb701`, CI verde e revisões concluídas |
| #6 | Commit informado `87231ef`, CI verde e revisões concluídas |

Execuções históricas do GitHub Actions:

- `48812697365`
- `48895229751`
- `49015264702`
- `49017201072`

O último commit efetivamente observado no backend online foi:

`64519faca6af211c6f1fc8e0f054a4db833f0478`

Conferir:

- PRs posteriores.
- Estado atual da branch principal.
- Execuções recentes de CI.
- Revisões pendentes.
- Diferenças entre a versão online e a branch principal.
- Alterações locais não integradas.

Não utilizar evidências antigas como substituição de verificações atuais.

---

# 32. Estratégia de testes

## APROVADO

O desenvolvimento deverá respeitar o princípio test-first.

Para cada comportamento novo ou correção relevante:

1. Definir o comportamento esperado.
2. Produzir um teste que demonstre a ausência do comportamento ou reproduza o defeito.
3. Implementar a alteração.
4. Demonstrar a aprovação do teste.
5. Executar regressões pertinentes.
6. Registrar evidências.
7. Solicitar aceite humano quando previsto.

Diferenciar:

- Testes unitários.
- Testes de integração.
- Testes SQL.
- Testes de contrato.
- Testes de interface.
- Testes ponta a ponta.
- Testes exploratórios independentes, a critério de Davi.
- Testes humanos.
- Smoke tests online.

Não repetir indiscriminadamente todas as suítes quando uma execução proporcional for suficiente.

Não considerar um teste simulado equivalente a uma integração real.

## Testes independentes online — registro histórico

O responsável pelo produto solicitou que o Consultor Tester realizasse testes no ambiente online.

Foi autorizada a utilização de serviços de e-mail temporário para facilitar a criação de identidades fictícias de teste, desde que não sejam enviados dados reais ou informações confidenciais a esses serviços.

Essa autorização não deverá ser estendida automaticamente à utilização de e-mails temporários para contas administrativas ou usuários reais.

Essa solicitação anterior não autoriza o acionamento automático de um Tester em novas entregas.

---

# 33. Testes prioritários antes de avançar

## PENDENTE DE CONFERÊNCIA

Verificar se já existem evidências recentes dos seguintes comportamentos:

| Cenário | Resultado esperado |
|---|---|
| Login online | Acesso com identidade confirmada |
| Logout | Encerramento da sessão |
| Atualização da página | Preservação adequada da sessão |
| Cadastro inicial encerrado | Indisponibilidade após bootstrap |
| Criação de cliente fictício | Persistência e apresentação corretas |
| Criação de jornada fictícia | Associação correta ao cliente |
| Edição de jornada | Persistência consistente |
| Emissão de convite | Geração de link válido |
| Aceitação de convite | Participação correspondente |
| Revogação de convite | Atualização coerente do estado |
| Confirmação de e-mail | Orientação adequada ao usuário |
| Responsividade | Interface utilizável em telas menores |
| Controle de custos | Permanência nos limites autorizados |

Executar apenas os cenários ainda sem evidência adequada ou cuja implementação tenha sido alterada.

---

# 34. Próximo incremento de produto

## DIREÇÃO APROVADA

Após a conclusão da fundação colaborativa, o próximo incremento deverá concentrar-se na **Preparação da jornada e na introdução efetiva do Facilitador Digital**.

Não antecipar a implementação integral das demais fases.

A sequência geral de evolução prevista é:

| Incremento | Foco |
|---|---|
| 001 | Fundação colaborativa |
| 002 | Preparação e Facilitador Digital |
| Posteriores | Discovery e levantamento |
| Posteriores | Consolidação e validação colaborativa |
| Posteriores | Oportunidades de IA e mapas |
| Posteriores | Validação integrada da hipótese do MVP |

## PENDENTE DE ESPECIFICAÇÃO

O Incremento 002 ainda deverá passar pelo processo oficial do Spec Kit, caso não tenha sido especificado posteriormente.

Não inventar:

- Novos campos obrigatórios.
- Novos papéis.
- Novas etapas.
- Novas regras de negócio.
- Novas escalas de avaliação.
- Novas permissões.
- Novas tecnologias pagas.

O Codex deverá conduzir a especificação com o responsável pelo produto antes de orientar o Antigravity a implementar.

---

# 35. Decisões que podem ter ficado apenas nas conversas

Verificar se os seguintes pontos foram incorporados aos artefatos oficiais:

1. A aplicação precisa evoluir funcionalmente, sem consumir tempo excessivo em estabilização local.
2. A disponibilização online foi antecipada para permitir experimentação por outras partes envolvidas.
3. A publicação restrita não representa aceite comercial.
4. Todo erro exige revisão arquitetural proporcional.
5. A apresentação não deverá determinar a arquitetura de dados.
6. Entidades únicas deverão aparecer uma única vez nas listagens principais.
7. O histórico resumido pertence à listagem e o detalhado à tela de detalhes.
8. Inclusão e desativação de consultores são permissões independentes.
9. Não deverá existir um superadministrador implícito.
10. Reativação não restaura automaticamente acessos anteriores.
11. Gerar novo link e convidar novamente são operações distintas.
12. Envio automático de e-mails de convite foi adiado.
13. Evolução da política de senhas foi adiada.
14. Mensagens inadequadas sobre as regras atuais de senha deverão ser tratadas separadamente.
15. A exclusão de conta deverá ser automatizada desde o primeiro incremento.
16. A sucessão não poderá impedir indefinidamente a exclusão de uma conta.
17. A criação de diagramas Mermaid e a revisão transversal completa foram adiadas em favor da continuidade funcional.
18. O Codex deverá assumir a orquestração, preservando o Antigravity como implementador.
19. O Facilitador Digital deverá permanecer ativo ao longo da jornada.
20. Não contratar serviços pagos sem autorização.

Quando uma decisão aprovada ainda não estiver documentada, apresentar a divergência e propor sua incorporação pelo mecanismo apropriado do Spec Kit.

---

# 36. Preferências do responsável pelo produto

A comunicação deverá ser objetiva, questionadora e orientada a resultados.

Evitar:

- Aprovações automáticas de propostas da IA.
- Discussões técnicas desnecessariamente longas.
- Reinício de planejamento sem justificativa.
- Correções repetitivas de sintomas.
- Refatorações generalizadas sem necessidade.
- Solicitações de confirmação para decisões operacionais triviais.
- Implementações que extrapolem os requisitos aprovados.

Sempre que indicar um comando, explicar o que ele faz.

Sempre que apresentar código, explicar:

- A lógica geral.
- A finalidade das instruções.
- As linhas de comando.
- Os efeitos esperados.

O responsável pelo produto deverá compreender as decisões relevantes sem precisar assumir a implementação.

Utilizar português brasileiro.

Preferir o termo equipes.

---

# 37. Protocolo de orquestração do Codex

Siga as [instruções permanentes](./AGENTS.md#orquestração-do-desenvolvimento-com-codex-e-antigravity). Use o repositório para retomar o trabalho. Consulte apenas as seções pertinentes e prefira caminhos e identificadores a reproduções de documentos ou logs.

## Antes da execução

O Codex confirma o recorte autorizado e envia ao Antigravity uma única instrução com objetivo, tarefas e dependências, skill aplicável, referências aos requisitos, limites de escrita e execução, critérios de aceite, testes e condições de interrupção. Resolva questões técnicas rotineiras pelos artefatos já aprovados.

## Durante a execução

O Antigravity conduz o ciclo na cópia isolada, incluindo RED e GREEN em sequência, análise arquitetural das falhas, correções, regressões e documentação. O Codex aguarda a conclusão ou um bloqueio real. Se o executor exigir retomada, continue a mesma sessão com o contexto que faltou. Preserve as autorizações humanas e os controles do executor.

## Relatório único do Antigravity

- Identifique as skills executadas, tarefas atendidas e arquivos alterados por camada.
- Relacione cada critério ao resultado e à localização da evidência. Para mudanças de comportamento, indique a causa observada em RED e o resultado GREEN.
- Resuma ambiente, comandos, códigos de saída, contagens e bloqueios. Distinga dados simulados de integrações reais. Mantenha os registros detalhados saneados disponíveis para consulta sob demanda.
- Registre falhas, causas, correções, riscos residuais, documentos atualizados e o que ainda exige validação humana.

## Revisão e aceite

O Codex avalia o relatório do Antigravity frente aos critérios de aceite. Encaminha evidências insuficientes, inconsistências e falhas ao próprio Antigravity, responsável por corrigir e revalidar os casos afetados. Testes aprovados só devem ser repetidos com justificativa técnica registrada. O Codex não implementa, executa testes ou builds, investiga logs técnicos ou revisa código e diffs durante a orquestração.

Davi decide quando acionar seu Consultor Tester no ChatGPT. O relatório complementar é opcional. Quando disponível, o Codex incorpora os achados à avaliação da entrega. O Consultor Tester de Davi é distinto dos subagentes do Codex. Acionar qualquer subagente do Codex para testes exige autorização explícita de Davi para essa finalidade.

Apresente a Davi o resultado, as limitações e o roteiro de aceite. Só avance dentro da autorização vigente. O aceite parcial não encerra o incremento. O Antigravity executa a convergência integral antes do encerramento definitivo.

---

# 38. Primeira atividade do Codex ao receber esta passagem

Esta etapa descreve a transferência inicial, já realizada. Nas retomadas, siga a seção 37 e consulte o [estado atual](./HANDOFF.md). Use o roteiro abaixo apenas se precisar reconstruir a continuidade.

### Consultar

- Constituição atual.
- `AGENTS.md`.
- `HANDOFF.md`.
- `TEST-STATUS.md`.
- `TECHNICAL-DEBT.md`.
- Especificação do Incremento 001.
- Plano técnico.
- Tarefas.
- Contratos.
- PRs recentes.
- Histórico de integração.
- Situação da publicação online.

### Identificar

- Branch atual.
- Commit atual.
- Alterações locais pendentes.
- Última tarefa concluída.
- Último aceite humano.
- Recorte em andamento.
- Próximo recorte elegível.
- Diferenças entre o ambiente online e o código atual.
- Decisões desta passagem ainda não registradas.
- Mecanismo disponível para delegar tarefas ao Antigravity.

### Entregar

Um relatório inicial contendo:

| Informação | Resultado esperado |
|---|---|
| Estado atual | Confirmado por evidências |
| Entregas concluídas | Identificadas |
| Aceites humanos | Diferenciados dos testes técnicos |
| Dívidas | Classificadas |
| Impedimentos | Justificados |
| Divergências documentais | Identificadas |
| Próximo recorte | Recomendado |
| Decisões humanas necessárias | Apresentadas |
| Próxima instrução ao Antigravity | Preparada |

Não executar uma revisão generalizada de todo o código como condição para continuar.

Não iniciar uma nova Constituição.

Não reiniciar a especificação do Incremento 001.

Não implementar diretamente o próximo recorte.

Primeiro, demonstre que compreendeu o estado atual e apresente o encaminhamento adequado para o Antigravity.

**A partir desse momento, assuma a continuidade da orquestração do VSM.**
