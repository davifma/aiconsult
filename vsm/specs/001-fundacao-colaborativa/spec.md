# Especificação da Fundação Colaborativa da Plataforma VSM

**Branch da funcionalidade**: não criada

**Created**: 2026-12-09

**Status**: Aprovada pelo responsável pelo produto para planejamento técnico (condições futuras de publicação permanecem pendentes)

**Input**: Incremento 01 - Fundação Colaborativa da Plataforma VSM

**Emenda transversal (Constituição 1.2.0)**: 2026-12-10 — incorporação dos requisitos transversais dos Princípios XVIII e XIX, preservando integralmente requisitos, identificadores, decisões de negócio, evidências e aceites anteriores.

**Sincronização constitucional (Constituição 1.3.0)**: 2026-12-11 — alinhamento aos Princípios II e XIX quanto à obrigatoriedade de revisão arquitetural proporcional diante de falhas (`INC-004`), sem alterar requisitos funcionais, regras de negócio, critérios de aceitação aprovados ou evidências históricas anteriores.

**Emenda funcional e operacional (Decisões humanas pós-Entrega 4.1)**: 2026-12-12 — incorporação da organização da Área da Consultoria em cinco telas independentes (`FR-035` a `FR-035B`), detalhamento e renovação segura de links de convites (`FR-031C` a `FR-031F`), permissão adicional independente de desativar consultores com regras `RD01` a `RD14` (`FR-036` e `FR-036-RD01` a `FR-036-RD14`), registro formal das falhas confirmadas na Entrega 4.1 (`F01`, `F02`, `F03`) sob revisão arquitetural obrigatória (Constituição `1.3.0`) e registro das dívidas do produto aprovadas (`DP-001`, `DP-002`), preservando integralmente todos os requisitos, identificadores, critérios de aceitação, evidências e aceites anteriores.

**Esclarecimentos aprovados (`AMB-01` a `AMB-07`)**: 2026-12-12 — incorporação das decisões humanas sobre reativação de consultores (`FR-036A`), autodesativação (`FR-036B`), continuidade de clientes e jornadas ativas (`FR-036C`), sucessão independente por permissão com convite excepcional restrito (`FR-036D`), interação entre as duas hierarquias com proteção pós-cascata e aviso prévio de autoperda (`FR-036E`), preservação de participações Governança/Operacional e acesso ao perfil/exclusão (`FR-036F`) e visibilidade de convites restrita ao próprio emissor (`FR-031C`), mantendo registradas as decisões complementares de segurança do convite excepcional de sucessão (`SUC-01` a `SUC-03`).

**Emenda constitucional e funcional (Constituição 1.4.0 — Arquitetura em Camadas, Organização Contextual e Convidar novamente)**: 2026-12-12 — incorporação dos Princípios XX e XXI e das complementações dos Princípios II e XIX (`NFR-031` a `NFR-035`, `ARCH-001`, `PRES-001`, atualização de `INC-004`), requisito transversal de exibição única por chave identificadora nas listagens principais aplicado inicialmente à tela unificada **Consultores** (`FR-035C` a `FR-035G`), acréscimo e diferenciação explícita da ação **Convidar novamente** frente a **Gerar novo link** (`FR-031D`, `FR-031G`, `FR-031H`, `FR-031I`), critérios `AC107` a `AC120` e `SC-025` a `SC-027`, preservando integralmente todos os requisitos, regras `RD01` a `RD14`, dívidas `DP-001`/`DP-002`, falhas da Entrega 4.1A, evidências e aceites anteriores.

**Esclarecimentos aprovados (`AMB-08` a `AMB-10`)**: 2026-12-12 — incorporação das decisões humanas sobre identificação/consolidação provisória e definitiva com precedência puramente visual na tela **Consultores** (`AMB-08` / `FR-035D`), matriz de visibilidade de consultores cadastrados, pessoas convidadas e históricos granulares garantindo reforço nas camadas responsáveis e preservação integral de `AMB-07` (`AMB-09` / `FR-035F`, `FR-035G`), e elegibilidade/atomicidade com preservação do convite anterior em caso de falha na operação **Convidar novamente** (`AMB-10` / `FR-031G`, `FR-031I`), encerrando todas as marcações `[NEEDS CLARIFICATION]` da especificação.

## Clarifications

### Session 2026-12-09

- Q: Quem pode revogar a permissão adicional de incluir consultores? → A: Somente o consultor que a concedeu, desde que continue autorizado a realizá-la.
- Q: Como preservar o histórico da concessão da permissão? → A: Cada concessão deve manter sua origem, identificando concedente, destinatário e instante.
- Q: Como proteger o último titular da permissão adicional? → A: Revogações, desativações e exclusões não podem deixar a plataforma sem pelo menos um consultor ativo com essa permissão.
- Q: Como administrar uma jornada com vários consultores? → A: Todos os consultores associados possuem direitos iguais de administração, sem privilégio exclusivo do criador ou acesso lateral automático.
- Q: Quem pode criar uma jornada? → A: Apenas o consultor responsável; Governança e Operacional não precisam existir no momento da criação.
- Q: Como configurar a validade dos convites? → A: A Consultoria autorizada pode configurar o prazo de validade.
- Q: Como reutilizar links compartilháveis? → A: Identidades autenticadas podem usar links ativos dentro do prazo, sem participações duplicadas pela mesma identidade.
- Q: Como aprovar participantes por link compartilhável? → A: A Consultoria pode escolher ingresso automático ou aprovação individual; o candidato aguardará sem acessar dados protegidos até ser aprovado.
- Q: Quem pode revogar convites de jornada? → A: Qualquer consultor autorizado a administrar a jornada, independentemente de quem criou o convite.
- Q: Como tratar exclusão de contas? → A: Dados somente podem ser preservados quando houver necessidade legítima comprovada; a proteção do último titular não pode impedir indefinidamente o direito à exclusão.
- Q: Como tratar retenção de dados? → A: Uma política centralizada considera finalidade, necessidade, obrigações, segurança, descarte e direitos dos titulares, sem prazos inventados neste incremento.
- Q: Qual é o critério negativo de autorização? → A: Todas as tentativas negativas previstas nos cenários devem ser bloqueadas; isso aprova cenários de teste, não garante ausência absoluta de vulnerabilidades.
- Q: Como separar os conceitos associados à Consultoria? → A: Usuário é a identidade individual persistente; cadastro como consultor representa o cadastro da pessoa na plataforma como Consultor, independentemente de participar de jornadas ou possuir a permissão adicional; participação com perfil Consultoria é uma associação específica a uma jornada; a permissão adicional de incluir consultores é uma autorização independente.
- Q: Quando uma permissão concedida deve ser revogada automaticamente? → A: Quando o concedente perder definitivamente a autorização para incluir consultores ou deixar de estar disponível de forma definitiva.
- Q: Como tratar revogação em cascata? → A: Permissões que dependam exclusivamente da autorização revogada devem ser revogadas em cascata, preservando consultor cadastrado, participações legítimas e histórico.
- Q: Encerramento de sessão ou inatividade configura perda definitiva? → A: Não. A ausência temporária, encerramento de sessão e inatividade momentânea não constituem perda definitiva de disponibilidade.
- Q: Quem revoga convites de novos consultores manualmente? → A: Somente o consultor que emitiu o convite. Convites pendentes deixam de permitir ingresso quando o emissor perde a autorização necessária.
- Q: Como excluir contas? → A: Exclusão integralmente automatizada, com identidade confirmada, tratamento de permissões e participações, revogação de acessos, invalidação de sessões e credenciais, tratamento de dados externos e backups e comunicação ao titular.
- Q: Como reter dados após exclusão? → A: Somente dados cuja retenção seja legitimamente necessária podem ser preservados; a seleção deve seguir categoria, finalidade, fundamentação e política central aprovada.
- Q: Como tratar o último titular na exclusão da conta? → A: Deve existir procedimento seguro de sucessão antes da conclusão, preservando pelo menos um titular autorizado, sem elevação indevida ou transferência automática.
- Q: Como é organizada a política de retenção? → A: Por categoria e finalidade, incluindo identidade, perfil, autenticação, convites, participações, concessões, auditoria, logs, backups, serviços externos e dados anonimizados ou pseudonimizados.
- Q: Cada consultor pode possuir quantos concedentes ativos da permissão adicional? → A: Apenas um concedente ativo. Concessões anteriores devem permanecer no histórico.
- Q: Como podem ser dependências entre concessões? → A: Não são permitidas dependências circulares. A estrutura é hierárquica exclusivamente para fins de autorização, sem hierarquia profissional ou privilégios adicionais sobre clientes e jornadas.
- Q: Quais eventos representam perda definitiva de disponibilidade do concedente? → A: Exclusão da conta, desativação definitiva da conta e revogação da permissão adicional. Inatividade, ausência temporária e encerramento de sessão não representam perda definitiva.
- Q: O que acontece em revogação em cascata? → A: Todas as permissões adicionais dependentes da autorização revogada são revogadas automaticamente, preservando cadastro de consultor, participações legítimas nas jornadas e histórico.

### Session 2026-12-12 (Decisões humanas pós-Entrega 4.1)

- Q: Como a Área da Consultoria deve ser organizada? → A: Em cinco telas independentes com navegação compartilhada (**Visão geral**, **Consultores**, **Clientes**, **Jornadas** e **Meu perfil**), carregamento sob demanda por área, preservação de filtros/estados relevantes, paginação quando aplicável e sem novos indicadores analíticos na Visão geral neste momento.
- Q: Como administrar convites existentes e renovação de link? → A: Permitir consultar detalhes dos convites em qualquer situação e disponibilizar **Gerar novo link** exclusivamente para convites pendentes, invalidando imediatamente o token anterior com atomicidade, sem armazenar tokens brutos recuperáveis e sem envio automático de e-mail nesta etapa; o aceite é evento histórico imutável e convites aceitos, revogados ou expirados não podem ser reutilizados.
- Q: Como governar a desativação de consultores? → A: Por meio de uma permissão adicional independente da permissão de incluir consultores (sem criar superadministrador implícito), regida integralmente pelas regras `RD01` a `RD14`, podendo reutilizar mecanismo comum de concessão, delegação, revogação e cascata; ambiguidades residuais ficam bloqueadas aguardando decisão humana explícita.
- Q: Como tratar envio automático de e-mails de convite e revisão da política de senhas neste momento? → A: Registrados como dívidas do produto aprovadas (`DP-001` e `DP-002`), postergadas para acelerar entregas funcionais, sem reduzir controles existentes nem autorizar disponibilização insegura a usuários reais.
- Q: (`AMB-01`) Quem pode reativar um consultor desativado e sob quais condições? → A: Qualquer titular ativo da permissão de desativar consultores pode reativar um consultor, mediante justificativa obrigatória, confirmação explícita e registro de auditoria, sem exigir novo convite e sem restaurar automaticamente permissões adicionais, vínculos com clientes ou participações de Consultoria em jornadas.
- Q: (`AMB-02`) Um consultor pode solicitar a autodesativação do próprio cadastro? → A: Sim. Qualquer consultor ativo pode solicitar a desativação do próprio cadastro, independentemente de possuir a permissão de desativar outros consultores, respeitando a proteção pós-cascata dos últimos titulares e a continuidade de clientes e jornadas ativas; a autodesativação não equivale à exclusão da conta.
- Q: (`AMB-03`) Como garantir continuidade para clientes além de jornadas na desativação? → A: Nenhum cliente ativo nem nenhuma jornada ativa pode ficar sem pelo menos um consultor ativo responsável; quando necessário, a transferência prévia de responsabilidade deve ocorrer antes da desativação, preservando registros e históricos.
- Q: (`AMB-04`) Como funciona a sucessão do último titular com duas permissões adicionais independentes? → A: A sucessão ocorre de forma independente para cada permissão adicional. Quando o último titular precisar sair sem outro consultor elegível, permite-se procedimento excepcional de sucessão capaz de emitir convite específico de sucessão — sem conceder ao emissor a permissão geral de incluir consultores — restrito, seguro, auditável, condicionado à transferência efetiva da responsabilidade, bloqueado contra contorno das regras ordinárias de inclusão e sem impedir indefinidamente a exclusão da conta.
- Q: (`AMB-05`) Como interagem as duas hierarquias na desativação de um titular de outra permissão ou do próprio concedente? → A: Um titular da permissão de desativar consultores pode desativar tanto um titular da permissão de incluir consultores quanto seu próprio concedente direto ou indireto (a hierarquia é de autorização, não profissional). Antes de efetivar, avalia-se atomicamente toda a cascata nas duas hierarquias, protege-se o último titular de ambas no estado resultante pós-cascata e informa-se previamente o operador caso a desativação também provoque a perda de suas próprias permissões.
- Q: (`AMB-06`) A desativação de consultor afeta participações de Governança/Operacional ou o acesso ao perfil/exclusão? → A: Não. A desativação afeta exclusivamente o cadastro e os acessos relacionados ao perfil Consultoria, preservando participações legítimas da mesma identidade nos perfis Governança e Operacional, bem como o acesso ao próprio perfil e à solicitação de exclusão da conta.
- Q: (`AMB-07`) Qual o escopo de visibilidade na consulta de convites de plataforma? → A: Cada titular da permissão de incluir consultores pode consultar somente os convites que ele próprio emitiu; a permissão não concede acesso irrestrito às atividades dos demais titulares.

### Session 2026-12-12 (Constituição 1.4.0, organização contextual em Consultores e Convidar novamente)

- Q: Como aplicar os Princípios XX e XXI e as complementações dos Princípios II e XIX ao Incremento 01? → A: Exigir delimitação explícita entre Camada de Dados, Camada de Negócio e Camada de Apresentação, testabilidade independente por camada, correção de falhas na camada responsável pela causa raiz com justificativa explícita para alterações em múltiplas camadas, proibição de alterações no modelo de dados motivadas exclusivamente pela apresentação e organização contextual das interfaces independente do armazenamento.
- Q: Como organizar entidades por chave única nas listagens principais e, inicialmente, na tela Consultores? → A: Toda entidade identificável por chave única deve aparecer uma única vez nas listagens principais do respectivo contexto (priorizando situação atual e histórico resumido, com histórico completo nos detalhes respeitando permissões, privacidade e retenção). Na tela **Consultores**, consultores cadastrados (ativos e desativados) e convidados (pendentes, revogados e expirados) devem compor uma única listagem principal com filtros por situação atual, sem separação em listagens principais independentes e sem alterar o modelo de dados apenas por razões visuais.
- Q: Como diferenciar **Gerar novo link** e **Convidar novamente**? → A: **Gerar novo link** aplica-se exclusivamente a um convite **Pendente**, preservando sua validade original e invalidando o link anterior; **Convidar novamente** emite um novo convite individual para pessoa elegível, com nova validade configurável, revogando atomicamente eventual convite pendente anterior, preservando o histórico, mantendo o painel do novo link disponível após a emissão e sem envio automático de e-mails (`DP-001`).
- Q: (`AMB-08`) Como identificar, consolidar e priorizar a situação atual de pessoas ainda não cadastradas na tela Consultores? → A: Opção A aprovada: antes do cadastro utiliza-se o e-mail normalizado como referência provisória de consolidação; após o cadastro utiliza-se o identificador único da pessoa, preservando vínculos históricos comprovados, sem inventar identidades nem associar registros sem vínculo comprovado e sem alterar o modelo de dados exclusivamente para consolidação visual. A precedência de apresentação da situação atual na listagem principal é: (1) Consultor ativo ou desativado; (2) Convite pendente; (3) Situação do convite encerrado mais recente (revogado ou expirado) — determinando exclusivamente a exibição, sem modificar estados armazenados.
- Q: (`AMB-09`) Quem visualiza consultores cadastrados, convidados e cada bloco do histórico na tela Consultores frente a `AMB-07`? → A: Opção B aprovada com complementações preservando integralmente `AMB-07`: todos os consultores ativos podem consultar nome e situação dos consultores cadastrados (sem ganhar permissões administrativas nem acesso a clientes, jornadas ou dados privados dessas pessoas); pessoas convidadas ainda não cadastradas e o histórico de convites permanecem restritos ao respectivo emissor, enquanto autorizado; o histórico de desativação e reativação e as justificativas de desativação são visíveis aos titulares da permissão de desativar consultores; o histórico de concessão e revogação de permissões é visível aos titulares da respectiva permissão; toda consolidação visual (resumos, contadores, filtros e detalhes) considera exclusivamente dados autorizados ao operador, garantidos pelas camadas responsáveis (não exclusivamente pela interface).
- Q: (`AMB-10`) Qual a elegibilidade e o alcance da ação **Convidar novamente** diante de consultores ativos/desativados e convites pendentes de outro operador? → A: Opção A aprovada: consultor ativo não pode ser convidado novamente; consultor desativado deve passar por reativação (`FR-036A`), sem novo convite; convite pendente emitido pelo próprio operador permite **Gerar novo link** ou **Convidar novamente**; convite pendente emitido por outro operador bloqueia nova emissão sem revelar informações privadas sobre o outro emissor; convites revogados ou expirados permitem **Convidar novamente** respeitando permissões e elegibilidade. A operação revoga atomicamente apenas eventual convite pendente emitido pelo próprio operador e cria o novo convite com nova validade; caso a nova emissão falhe, o convite anterior não é revogado.

## Cenários de usuário e testes *(obrigatório)*

As histórias abaixo são independentes, priorizadas e verificáveis.

### História de usuário 1 - Configuração segura da Consultoria inicial (Prioridade: P1)

Um responsável autorizado precisa configurar a primeira identidade de Consultoria, impedir
cadastro espontâneo e impedir que a identidade inicial conceda automaticamente acesso a
clientes ou jornadas.

**Por que esta prioridade**: Sem identidade inicial confiável não é possível iniciar
convites, criar clientes ou estabelecer a separação de acesso.

**Teste independente**: Configurar o primeiro consultor em ambiente novo e verificar login,
convite autorizado e ausência de acesso a dados inexistentes.

**Cenários de aceitação**:

1. **Dado** que não existe consultor na plataforma, **quando** o fluxo inicial protegido
   é concluído, **então** uma única identidade recebe o perfil Consultoria.
2. **Dado** que já existe o primeiro consultor, **quando** outra pessoa tenta executar
   o fluxo inicial, **então** a configuração é bloqueada.
3. **Dado** um novo consultor sem clientes associados, **quando** ele entra pela plataforma,
   **então** nenhum cliente ou jornada é herdado do consultor que o convidou.

### História de usuário 2 - Inclusão delegada de consultores (Prioridade: P1)

Um consultor autorizado precisa convidar novos consultores e delegar a permissão adicional
de inclusão de consultores, enquanto usuários não autorizados ficam bloqueados.

**Por que esta prioridade**: A inclusão segura de novas pessoas é requisito fundacional
e não pode depender de alteração manual fora dos controles da plataforma.

**Teste independente**: Executar convites e concessões com dois consultores autorizados
e dois consultores sem a permissão adicional.

**Cenários de aceitação**:

1. **Dado** um consultor com permissão de inclusão, **quando** convida outro usuário,
   **então** o convite identifica plataforma, identidade de ingresso e ausência de
   autorização automática para clientes.
2. **Dado** um consultor sem a permissão, **quando** tenta convidar ou conceder a
   permissão, **então** a operação é rejeitada.
3. **Dado** um consultor autorizado que recebeu a delegação, **quando** concede a permissão
   a outro consultor, **então** a concessão é registrada com concedente, destinatário e instante.
4. **Dado** uma permissão concedida por um consultor, **quando** outro consultor tenta revogá-la,
   **então** a revogação é rejeitada.
5. **Dado** uma operação de revogação, desativação ou exclusão, **quando** ela deixaria a
   plataforma sem pelo menos um consultor ativo com a permissão adicional, **então** a operação
   é bloqueada até que haja esclarecimento excepcional aprovado pelo responsável pelo produto.

### História de usuário 3 - Gestão de clientes e jornadas (Prioridade: P1)

Consultores autorizados precisam cadastrar clientes independentes e criar múltiplas jornadas
dentro de clientes aos quais possuem acesso.

**Por que esta prioridade**: Clientes e jornadas são os limites centrais de autorização
desde o primeiro incremento.

**Teste independente**: Criar dois clientes e duas jornadas em um cliente e verificar
acessos por consultores com e sem autorização.

**Cenários de aceitação**:

1. **Dado** um consultor autorizado, **quando** cadastra um cliente, **então** o cliente
   permanece associado ao contexto autorizado sem acesso automático a outros clientes.
2. **Dado** um cliente existente, **quando** um consultor autorizado cria duas jornadas,
   **então** ambas são vinculadas ao cliente e podem possuir participantes distintos.
3. **Dado** um usuário participante de uma jornada, **quando** tenta acessar outra jornada
   do mesmo cliente, **então** o acesso é rejeitado sem autorização específica.
4. **Dado** uma jornada com vários consultores associados, **quando** cada consultor administra
   a jornada, **então** todos possuem os mesmos direitos administrativos.
5. **Dado** o consultor criador, **quando** outra pessoa administra a jornada,
   **então** o criador não possui privilégio exclusivo.
6. **Dado** um consultor associado a uma jornada, **quando** tenta acessar outra jornada,
   outro cliente ou a permissão adicional, **então** o acesso não é concedido apenas pela
   associação à jornada.
7. **Dado** a solicitação de criação, **quando** um consultor responsável inicia uma jornada,
   **então** a jornada é criada sem exigir participantes de Governança ou Operacional.

### História de usuário 4 - Participação por convite (Prioridade: P2)

Uma pessoa precisa ingressar em uma jornada por convite individual ou, para Governança e
Operacional, por link compartilhável associado ao contexto correto.

**Por que esta prioridade**: Convites são o mecanismo principal de participação colaborativa
e representam uma superfície sensível de elevação de privilégio.

**Teste independente**: Criar convites individualizados e compartilháveis, autenticar
participantes distintos e testar reutilização, revogação e contexto incorreto.

**Cenários de aceitação**:

1. **Dado** um convite individual, **quando** a pessoa autenticada o aceita, **então** recebe
   somente o perfil e a jornada definidos no convite.
2. **Dado** um link compartilhável de Governança ou Operacional, **quando** um usuário o aceita,
   **então** recebe somente o perfil e a jornada associados.
3. **Dado** qualquer convite, **quando** é usado fora de seu contexto autorizado,
   **então** o acesso é rejeitado.
4. **Dado** um link compartilhável ativo, **quando** múltiplas identidades autenticadas o utilizam
   dentro da validade, **então** cada identidade recebe uma única participação no perfil correspondente.
5. **Dado** um link configurado para aprovação, **quando** uma identidade solicita ingresso,
   **então** permanece pendente sem acesso aos dados protegidos até aprovação individual.
6. **Dado** um convite de jornada, **quando** qualquer consultor administrador revoga o convite,
   **então** ele deixa de conceder novas autorizações.
7. **Dado** uma participação previamente autorizada, **quando** o convite correspondente é revogado,
   **então** a participação já concedida não é removida automaticamente.

### História de usuário 5 - Identidade e perfil em diferentes jornadas (Prioridade: P1)

Uma pessoa autenticada precisa manter identidade persistente e assumir perfis diferentes
em jornadas diferentes sem que uma associação conceda acesso adicional.

**Teste independente**: Vincular uma pessoa como Consultoria em uma jornada, como
Governança em outra e como Operacional em uma terceira.

**Cenários de aceitação**:

1. **Dado** uma identidade existente, **quando** ela participa de jornadas diferentes,
   **então** o perfil é aplicado por jornada.
2. **Dado** um usuário em Governança em uma jornada, **quando** tenta executar ação de
   Consultoria em outra jornada, **então** a operação é rejeitada.
3. **Dado** uma alteração de perfil ou autorização, **quando** o usuário inicia uma nova
   sessão, **então** as permissões vigentes são preservadas.

### História de usuário 6 - Experiência autenticada e internacionalizável (Prioridade: P2)

Usuários precisam acessar áreas compatíveis com suas permissões e preferências de idioma,
com português brasileiro como padrão inicial.

**Teste independente**: Simular diferentes perfis e preferência de idioma em interfaces,
mensagens, notificações e convites.

**Cenários de aceitação**:

1. **Dado** um usuário em pt-BR, **quando** acessa sua área autenticada, **então** interfaces
   e mensagens são apresentadas em português brasileiro.
2. **Dado** uma preferência individual configurada, **quando** uma tradução estiver ausente,
   **então** um fallback claramente definido é utilizado.
3. **Dado** uma interface, mensagem ou convite, **quando** textos são alterados,
   **então** regras de negócio e código funcional não precisam ser reimplementados.

### História de usuário 7 - Proteção e rastreabilidade (Prioridade: P1)

A plataforma precisa proteger dados e credenciais, registrar operações relevantes e impedir
tentativas diretas de acesso indevido.

**Teste independente**: Exercitar chamadas diretas a serviços com perfis diferentes,
dados sintéticos e diferentes jornadas.

**Cenários de aceitação**:

1. **Dado** uma tentativa direta a dados de outro cliente, **quando** a autorização não existe,
   **então** o acesso é rejeitado.
2. **Dado** uma tentativa de elevação de privilégio, **quando** o usuário não possui a
   permissão correspondente, **então** a operação é rejeitada e rastreada.
3. **Dado** logs e relatórios operacionais, **quando** são consultados,
   **então** não expõem credenciais, segredos ou dados pessoais desnecessários.

### História de usuário 8 - Revogação automática e em cascata (Prioridade: P1)

O sistema precisa invalidar efetivamente permissões adicionais quando seu concedente perde
definitivamente a autorização ou disponibilidade, sem alterar as participações legítimas
do consultor ou o histórico.

**Teste independente**: Revogar uma cadeia de concessões em operações sequenciais e
simultâneas e verificar efeito imediato em novas operações.

**Cenários de aceitação**:

1. **Dado** um concedente que perde definitivamente a autorização, **quando** a revogação
   é processada, **então** suas concessões da permissão adicional são automaticamente revogadas.
2. **Dado** uma concessão dependente exclusivamente de outra concessão revogada,
   **quando** ocorre revogação em cascata, **então** a dependência é revogada sem remover
   participações ou perfil Consultoria legítimos.
3. **Dado** uma sessão ativa do consultor afetado, **quando** ele tenta uma nova operação,
   **então** a nova operação é bloqueada pela autorização atualizada.
4. **Dado** encerramento de sessão, inatividade momentânea ou ausência temporária,
   **quando** não existe perda definitiva de disponibilidade, **então** a autorização não é revogada.
5. **Dado** uma operação simultânea ou falha de processamento, **quando** a revogação ocorre,
   **então** o estado final permanece íntegro, rastreável e consistente.

### História de usuário 9 - Exclusão integralmente automatizada (Prioridade: P1)

Um titular precisa solicitar a exclusão da própria conta por um fluxo seguro e automatizado,
sem depender de intervenção manual regular da Consultoria.

**Teste independente**: Solicitar exclusão com identidade válida e inválida, acompanhar
processamento, recuperar falhas e verificar invalidação e dados remanescentes.

**Cenários de aceitação**:

1. **Dado** um titular autenticado, **quando** solicita exclusão e confirma explicitamente,
   **então** o sistema inicia o processamento automatizado.
2. **Dado** uma solicitação sem verificação segura da identidade, **quando** tenta ser confirmada,
   **então** o processamento não inicia.
3. **Dado** uma solicitação legítima, **quando** o processamento prossegue,
   **então** acessos, sessões e credenciais pertinentes são revogados.
4. **Dado** dados em armazenamento interno, serviços externos ou backups,
   **quando** a política aplicável exige exclusão ou anonimização, **então** o tratamento ocorre.
5. **Dado** uma falha ou interrupção, **quando** o processamento é retomado,
   **então** nenhuma operação legítima é perdida e o estado permanece recuperável.
6. **Dado** uma solicitação indevida ou fraudulenta, **quando** o titular não confirma ou a
   identidade não é válida, **então** a solicitação é bloqueada.

### História de usuário 10 - Sucessão segura do último titular (Prioridade: P1)

O último consultor titular da permissão adicional precisa excluir a própria conta sem deixar
a plataforma sem titular autorizado.

**Teste independente**: Disponibilizar outro consultor elegível, recusá-lo sem autorização
legítima e testar a inexistência de sucessor elegível.

**Cenários de aceitação**:

1. **Dado** outro consultor elegível e legitimamente autorizado, **quando** aceita a sucessão,
   **então** a plataforma mantém pelo menos um titular antes da conclusão da exclusão.
2. **Dado** inexistência de sucessor elegível, **quando** o titular solicita exclusão,
   **então** o fluxo excepcional é apresentado de forma segura e não transfere autoridade
   automaticamente a pessoa não autorizada.
3. **Dado** uma tentativa de sucessão ou elevação indevida, **quando** não existe autorização
   legítima, **então** a operação é bloqueada e rastreada.
4. **Dado** conclusão da sucessão legítima, **quando** a exclusão ocorre,
   **então** concessões revogadas em cascata são preservadas no histórico.


### Casos-limite

- Primeiro consultor ausente ou já configurado.
- Última identidade com permissão especial em operações excepcionais que ainda exigem
  procedimento aprovado sem criar sucessão automática.
- Indisponibilidade, exclusão de conta ou perda de autorização do consultor que concedeu uma
  permissão especial; estes casos permanecem para procedimento excepcional aprovado.
- Convite expirado, revogado, reutilizado ou associado a identidade incorreta.
- Usuário participante de múltiplas jornadas e perfis.
- Remoção ou alteração de autorização durante uma sessão ativa.
- Tradução indisponível ou preferência regional não suportada.
- Tentativa direta de acesso por API ou URL sem passagem pela interface.
- Dados sintéticos incorretamente configurados em ambiente de teste.
- Solicitação de exclusão de conta por titular que seja o último consultor com a permissão
  adicional; o procedimento excepcional não pode bloquear indefinidamente o direito à exclusão.
- Expiração, revogação ou reutilização indevida de convites compartilháveis.
- Concessões sucessivas permanecem no histórico; somente o concedente ativo atual é associado
  à autorização vigente.
- O exercício de resolver conflitos futuros fora da estrutura hierárquica não foi aprovado.
- Sucessão do último titular sem outro consultor cadastrado ou elegível.
- Ausência temporária versus perda definitiva de disponibilidade em situações excepcionais.
- Navegação entre telas independentes da Área da Consultoria com filtros ativos, paginação e largura útil reduzida (`360 px`), sem carregamento simultâneo desnecessário.
- Operações concorrentes sobre um mesmo convite pendente: geração de novo link simultânea a aceite, revogação, expiração ou segunda geração de novo link.
- Tentativa de desativação ou autodesativação de consultor que deixaria algum cliente ativo ou jornada ativa sem consultor ativo responsável (`RD11`, `FR-036C`) ou deixaria a plataforma sem titular ativo da permissão de incluir ou de desativar consultores no estado resultante pós-cascata (`FR-011C`, `RD05`, `FR-036E`).
- Desativação pelo consultor de seu próprio concedente direto ou indireto na hierarquia de permissões (com aviso prévio sobre perda das próprias permissões e execução atômica da cascata).
- Consultor desativado que mantém participações legítimas como Governança ou Operacional em jornadas distintas e acesso a `Meu perfil`/exclusão de conta (`FR-036F`), bem como reativação posterior sem restauração automática de permissões ou acessos (`RD14`, `FR-036A`).
- Tentativa de uso indevido do convite excepcional de sucessão para contornar as regras ordinárias de inclusão de consultores (`FR-008`, `FR-009`, `FR-036D`).
- Pessoa ainda não cadastrada com múltiplos convites históricos (ex.: convites revogados ou expirados anteriores e um convite pendente atual) exibida uma única vez na listagem principal da tela **Consultores**, com histórico completo preservado na visualização de detalhes (`FR-035C`, `FR-035D`, `FR-035F`).
- Operação **Convidar novamente** executada para destinatário elegível que já possui convite pendente (exigindo revogação atômica do convite pendente anterior e emissão do novo convite com nova validade sem permitir dois pendentes simultâneos) ou sob concorrência com aceite, revogação, expiração ou geração de novo link (`FR-031G`, `FR-031H`).
- Tentativa de alteração exclusivamente visual ou de correção de falha que proponha mudança injustificada na Camada de Dados ou transfira regras críticas de negócio/autorização exclusivamente para a Camada de Apresentação (`NFR-031` a `NFR-035`).

## Requisitos funcionais

- **FR-001**: O sistema DEVE autenticar por e-mail e senha.
- **FR-002**: O sistema DEVE autenticar por conta Google.
- **FR-003**: O sistema DEVE permitir recuperação de senha.
- **FR-004**: O sistema DEVE permitir encerramento de sessão.
- **FR-005**: O sistema DEVE permitir consulta e atualização dos dados básicos próprios.
- **FR-006**: O sistema DEVE manter identidade individual persistente.
- **FR-007**: O sistema DEVE configurar o primeiro consultor por fluxo protegido.
- **FR-007-01**: O primeiro consultor DEVE receber a permissão adicional de incluir consultores
  pelo procedimento inicial protegido, sem concedente ativo obrigatório.
- **FR-007-02**: Novos consultores NÃO DEVEM receber a permissão adicional automaticamente.
- **FR-007-03**: Consultores titulares DA permissão DEVEM poder concedê-la a outros consultores.
- **FR-007-04**: Consultores que recebem a permissão DEVEM poder concedê-la posteriormente,
  mantendo exatamente um concedente ativo.
- **FR-007-05**: Consultores sem a permissão NÃO DEVEM incluir novos consultores na plataforma
  nem conceder essa autorização.
- **FR-007-06**: O primeiro titular e os sucessores legitimamente estabelecidos como origem
  da cadeia de autorização NÃO precisam possuir concedente ativo.
- **FR-008**: O cadastro espontâneo de consultores DEVE ser bloqueado.
- **FR-009**: Somente convite individual de consultor autorizado DEVE permitir ingresso
  de novo consultor na plataforma.
- **FR-010**: A permissão de incluir consultores DEVE ser distinta do perfil Consultoria.
- **FR-011**: O sistema DEVE rastrear concessões da permissão adicional com concedente,
  destinatário e instante.
- **FR-011-01**: Cada consultor DEVE possuir apenas um concedente ativo da permissão adicional.
- **FR-011-02**: Concessões anteriores DEVEM permanecer registradas no histórico.
- **FR-011-03**: Dependências circulares entre concessões NÃO DEVEM ser permitidas.
- **FR-011-04**: A estrutura hierárquica das concessões DEVE servir exclusivamente à autorização,
  sem representar hierarquia profissional, subordinação ou privilégios adicionais sobre clientes e jornadas.
- **FR-011A**: Somente o consultor que concedeu a permissão adicional DEVE poder revogá-la,
  desde que continue autorizado a realizar essa operação.
- **FR-011B**: O sistema DEVE preservar o histórico completo da concessão e da revogação,
  incluindo origem, situação e instante.
- **FR-011C**: Operações de revogação, desativação ou exclusão DEVEM ser bloqueadas quando
  deixariam a plataforma sem pelo menos um consultor ativo com a permissão adicional.
- **FR-012**: Consultores autorizados DEVEM poder convidar consultores existentes para
  jornadas específicas.
- **FR-013**: O sistema DEVE cadastrar clientes associados ao contexto autorizado.
- **FR-014**: Consultores autorizados DEVEM consultar e atualizar somente os clientes
  que administram.
- **FR-015**: Um cliente DEVE poder possuir múltiplas jornadas.
- **FR-016**: O sistema DEVE criar jornadas vinculadas a clientes autorizados.
- **FR-016A**: Uma jornada DEVE ser criada apenas por um consultor responsável.
- **FR-016B**: Governança e Operacional NÃO precisam existir na jornada no momento da criação.
- **FR-016C**: Todos os consultores associados a uma jornada DEVEM possuir os mesmos direitos
  de administração dessa jornada.
- **FR-016D**: A associação administrativa a uma jornada NÃO DEVE conceder acesso automático
  a outras jornadas, outros clientes ou à permissão adicional.
- **FR-017**: Jornadas DEVEM possuir identificação, nome, descrição e situação.
- **FR-018**: Consultores autorizados DEVEM incluir outros consultores em uma jornada.
- **FR-019**: Consultores autorizados DEVEM incluir participantes da Governança e
  Operacional em jornadas.
- **FR-020**: Uma pessoa DEVE poder possuir perfis diferentes em jornadas diferentes.
- **FR-021**: Convites individuais por e-mail DEVEM ser associados à jornada e ao perfil.
- **FR-022**: Links compartilháveis DEVEM ser associados à jornada e ao perfil
  Governança ou Operacional.
- **FR-023**: Participação em convite DEVE exigir autenticação individual.
- **FR-024**: Convites DEVEM bloquear acesso a cliente, jornada ou perfil não autorizado.
- **FR-024A**: O prazo de validade dos convites DEVE ser configurável pela Consultoria autorizada.
- **FR-024B**: Convites expirados ou revogados NÃO devem conceder novas autorizações.
- **FR-024C**: Links compartilháveis de Governança e Operacional DEVEM permitir múltiplas pessoas,
  exigindo identidade autenticada e impedindo participações duplicadas da mesma identidade.
- **FR-024D**: A Consultoria DEVE poder configurar ingressos automáticos ou com aprovação individual.
- **FR-024E**: Participantes aguardando aprovação NÃO devem acessar dados protegidos da jornada.
- **FR-024F**: Consultores administradores DEVEM poder administrar solicitações pendentes.
- **FR-024G**: Qualquer consultor administrador DEVE poder revogar convites da jornada,
  independentemente de quem criou o convite.
- **FR-024H**: Revogação de convite NÃO deve remover automaticamente participação já autorizada.
- **FR-025**: A área autenticada DEVE apresentar funcionalidades conforme identidade,
  cliente, jornada, perfil e autorizações adicionais.
- **FR-026**: Participantes da Governança e Operacional DEVEM visualizar somente suas
  jornadas autorizadas e administrar seus dados básicos.
- **FR-027**: O sistema DEVE persistir usuários, clientes, jornadas, convites,
  associações e permissões entre sessões.
- **FR-028**: O sistema DEVE rejeitar operações incompatíveis com perfil ou autorização,
  inclusive em chamadas diretas aos serviços.
- **FR-029**: Usuários DEVEM poder solicitar exclusão de suas contas.
- **FR-029A**: Dados DEVEM ser preservados após solicitação de exclusão somente quando
  legitimamente necessários por finalidade, obrigação legal ou rastreabilidade aplicável.
- **FR-029B**: A proteção do último titular NÃO deve impedir indefinidamente o atendimento
  ao direito à exclusão.
- **FR-029C**: Procedimentos excepcionais envolvendo indisponibilidade, exclusão ou perda
  de autorização do concedente da permissão especial DEVEM ser esclarecidos antes da implementação.
- **FR-029D**: Procedimentos excepcionais de exclusão e retenção DEVEM ser esclarecidos antes
  da implementação quando afetarem direitos dos titulares.
- **FR-030**: Quando o concedente perder definitivamente a autorização para incluir consultores
  ou deixar de estar disponível de forma definitiva, suas concessões DEVEM ser automaticamente
  revogadas em cascata quando houver dependência exclusiva.
- **FR-030-01**: Exclusão da conta, desativação definitiva da conta e revogação da permissão
  adicional DEVEM ser tratados como perda definitiva de disponibilidade.
- **FR-030-02**: Inatividade, ausência temporária e encerramento de sessão NÃO DEVEM provocar
  revogação automática.
- **FR-030-03**: Todas as permissões adicionais que dependam da autorização revogada DEVEM
  ser revogadas automaticamente em cascata.
- **FR-030A**: A revogação automática NÃO DEVE alterar o cadastro do consultor, suas participações
  legítimas nem suas permissões legítimas em jornadas.
- **FR-030B**: Revogações automáticas DEVEM registrar origem, situação, instante e dependências
  afetadas sem exposição desnecessária.
- **FR-030C**: Revogações DEVEM produzir efeito em operações novas e sessões ativas.
- **FR-030D**: Ausência temporária, encerramento de sessão e inatividade momentânea NÃO DEVEM
  ser interpretados como perda definitiva de disponibilidade.
- **FR-030E**: Revogações simultâneas ou com falhas DEVEM preservar integridade e permitirem
  recuperação ou continuidade segura.
- **FR-031**: Somente o consultor que emitiu um convite para ingresso de novo consultor na
  plataforma DEVE poder revogá-lo manualmente.
- **FR-031A**: Convites pendentes de novo consultor NÃO DEVEM permitir ingresso quando o
  emissor perder a autorização necessária.
- **FR-031B**: Convites de novo consultor expirados ou revogados NÃO devem conceder acesso.
- **FR-031C**: Cada consultor titular da permissão adicional de incluir consultores DEVE poder
  consultar os detalhes exclusivamente dos convites individuais de plataforma que ele próprio
  emitiu, independentemente de sua situação (`Pendente`, `Aceito`, `Expirado` ou `Revogado`), sem
  armazenar ou expor tokens brutos recuperáveis e sem conceder acesso às atividades ou convites dos
  demais titulares (`AMB-07`).
- **FR-031D**: Para convites de plataforma em situação **Pendente**, o emissor autorizado DEVE
  dispor da ação **Gerar novo link**, que DEVE atomicamente invalidar de imediato o token anterior,
  **preservar a validade original do convite** (sem prorrogação automática), gerar um novo token
  seguro não recuperável posteriormente, disponibilizar o novo link para cópia e compartilhamento,
  preservar o histórico do convite e garantir consistência diante de operações concorrentes
  (aceite, revogação, expiração ou nova geração simultânea).
- **FR-031E**: A emissão, a geração de novo link e a reemissão (**Convidar novamente**) de convite
  NÃO DEVEM disparar envio automático de e-mail nesta etapa (em alinhamento à dívida do produto
  `DP-001`), mantendo o compartilhamento controlado do link individual.
- **FR-031F**: Convites de plataforma em situação **Aceito**, **Revogado** ou **Expirado** NÃO PODEM
  ser reutilizados nem receber geração de novo link; o aceite de um convite constitui evento histórico
  imutável que NÃO PODE ser revogado retroativamente.
- **FR-031G**: O sistema DEVE disponibilizar ao consultor titular da permissão adicional de incluir
  consultores a operação **Convidar novamente**, que DEVE: (1) permitir a emissão de um **novo convite
  individual** para a mesma pessoa quando elegível (`FR-031I`); (2) permitir definir uma **nova
  validade** configurável (`FR-024A`); (3) **revogar atomicamente** apenas eventual convite pendente
  anterior emitido pelo **próprio operador** (nunca revogando convite pendente de outro operador);
  (4) garantir que, **caso a nova emissão falhe, o convite pendente anterior NÃO seja revogado**;
  (5) preservar integralmente o histórico dos convites anteriores; (6) garantir atomicidade e
  consistência diante de operações concorrentes (impedindo mais de um convite pendente ativo
  simultâneo para o mesmo destinatário); (7) apresentar o novo link individual para compartilhamento
  manual sem armazenar tokens brutos recuperáveis; (8) manter o painel do novo link disponível após a
  emissão até ocultação explícita, invalidação ou substituição por nova emissão; e (9) não disparar
  envio automático de e-mails (`DP-001`, `AMB-10`).
- **FR-031H**: O sistema DEVE diferenciar claramente, nas regras de negócio, nos registros históricos
  e na interface, as operações **Gerar novo link** (`FR-031D` — exclusiva de convite **Pendente**,
  mantendo o mesmo convite e sua **validade original**, apenas invalidando o link anterior e gerando
  novo token) e **Convidar novamente** (`FR-031G` — emissão de um **novo convite** para pessoa elegível
  com **nova validade** e revogação atômica de eventual convite pendente anterior emitido pelo próprio
  operador), preservando a proibição de reutilização de convites aceitos, revogados ou expirados
  (`FR-031F`) e sem envio automático de e-mails (`DP-001`).
- **FR-031I** (`AMB-10`): A elegibilidade da operação **Convidar novamente** DEVE obedecer
  estritamente às seguintes regras de negócio (garantidas pelas camadas responsáveis, não apenas pela
  interface):
  - **Consultor ativo**: NÃO pode ser convidado novamente (operação bloqueada);
  - **Consultor desativado**: NÃO pode ser convidado novamente (deve passar pelo processo de
    reativação conforme `FR-036A`/`AMB-01`, sem novo convite);
  - **Convite pendente emitido pelo próprio operador**: permite escolher entre **Gerar novo link**
    (`FR-031D`) ou **Convidar novamente** (`FR-031G`);
  - **Convite pendente emitido por outro operador**: bloqueia nova emissão (preservando `FR-031` e
    `AMB-07`) sem revelar informações privadas sobre o outro emissor;
  - **Convite revogado**: permite **Convidar novamente**, respeitando permissões vigentes e demais
    condições de elegibilidade;
  - **Convite expirado**: permite **Convidar novamente**, respeitando permissões vigentes e demais
    condições de elegibilidade.
- **FR-032**: O fluxo regular de solicitação e processamento de exclusão de conta DEVE ser
  integralmente automatizado desde o primeiro incremento.
- **FR-032-01**: O estado da solicitação de exclusão DEVE assumir somente os estados aprovados:
  Solicitação recebida, Aguardando sucessão, Em processamento, Falha recuperável e Concluída.
- **FR-032-02**: Alterações entre estados DEVEM ser rastreáveis e protegidas contra operações indevidas.
- **FR-032A**: Solicitação de exclusão DEVE exigir identidade segura, confirmação explícita
  e proteção contra solicitações indevidas ou fraudulentas.
- **FR-032B**: O processamento DEVE tratar permissões, participações, acessos, sessões,
  credenciais, dados internos, serviços externos e backups.
- **FR-032C**: O sistema DEVE comunicar ao titular a situação da solicitação e preservar
  rastreabilidade sem exposição pessoal desnecessária.
- **FR-032D**: Falhas no processamento de exclusão DEVEM permitir recuperação e retomada segura.
- **FR-033**: Dados preservados após exclusão DEVEM corresponder somente a retenção legitimamente
  necessária por finalidade, obrigação aplicável ou rastreabilidade legítima.
- **FR-033A**: O fluxo regular de exclusão NÃO DEVE depender de intervenção manual da Consultoria.
- **FR-034**: Caso o último titular solicite exclusão, a plataforma DEVE acionar procedimento
  seguro de sucessão que preserve pelo menos um titular autorizado.
- **FR-034-01**: O sucessor legitimamente autorizado DEVE receber autoridade independente da
  autorização do titular anterior.
- **FR-034-02**: A exclusão do titular anterior NÃO DEVE provocar revogação automática da
  autorização do sucessor legitimamente estabelecido.
- **FR-034-03**: Quando não existir outro consultor elegível, o último titular DEVE poder
  convidar um novo consultor para assumir a responsabilidade.
- **FR-034-04**: O novo consultor convidado DEVE aceitar o convite e concluir o procedimento
  seguro de sucessão antes da exclusão do titular anterior.
- **FR-034-05**: Nenhuma operação DEVE deixar a plataforma sem titular autorizado.
- **FR-034-06**: O procedimento NÃO DEVE impedir indefinidamente o exercício dos direitos
  do titular dos dados.
- **FR-034A**: Sucessão DEVE exigir autorização legítima, preservar rastreabilidade, considerar
  revogação em cascata e não transferir autoridade automaticamente.
- **FR-034B**: O procedimento de sucessão NÃO DEVE impedir indefinidamente o direito à exclusão.
- **FR-035**: A Área da Consultoria DEVE ser organizada em cinco telas independentes com estrutura
  de navegação compartilhada: **Visão geral**, **Consultores**, **Clientes**, **Jornadas** e
  **Meu perfil**, respeitando autorizações vigentes (`FR-025`), responsividade, acessibilidade
  WCAG 2.2 nível AA (`NFR-025`), internacionalização (`NFR-001` a `NFR-006`) e reutilização do
  Design System aprovado (`NFR-022` a `NFR-026`).
- **FR-035A**: Cada tela da Área da Consultoria DEVE carregar seus dados sob demanda, evitando
  requisições desnecessárias e o carregamento simultâneo de todos os registros de outras áreas;
  as telas DEVEM preservar filtros e estados relevantes durante a navegação e prever paginação
  nas listagens aplicáveis.
- **FR-035B**: A tela **Visão geral** da Área da Consultoria NÃO DEVE incluir novos indicadores
  analíticos ou funcionalidades fora do escopo aprovado neste incremento, restringindo-se ao
  contexto autenticado e ao acesso estruturado às áreas autorizadas.
- **FR-035C**: Como requisito transversal da Camada de Apresentação (Princípio XXI), entidades
  identificáveis por uma chave única — incluindo pessoas, clientes e jornadas — DEVEM aparecer uma
  única vez nas listagens principais do respectivo contexto, privilegiando a **situação atual**,
  as **informações relevantes** e o **histórico resumido**, enquanto a visualização de **detalhes**
  DEVE apresentar o **histórico completo disponível** respeitando permissões de acesso, privacidade
  e políticas de retenção (ressalvadas interfaces dedicadas especificamente à consulta de eventos,
  análise histórica ou auditoria). A consolidação visual NÃO DEVE eliminar registros históricos,
  comprometer a rastreabilidade, substituir mecanismos de integridade e autorização, inventar
  identidades, relações ou estados de negócio nem determinar alterações injustificadas no modelo
  de dados.
- **FR-035D** (`AMB-08`): Aplicando inicialmente `FR-035C`, a tela **Consultores** (`FR-035`) DEVE
  consolidar consultores cadastrados e pessoas convidadas em uma **única listagem principal** por
  chave única (sem separar consultores cadastrados e convidados em listagens principais independentes),
  utilizando o **e-mail normalizado** como referência provisória de consolidação **antes do cadastro**
  e o **identificador único da pessoa** **após o cadastro**, preservando os vínculos históricos
  comprovados sem inventar identidades, sem associar registros sem vínculo comprovado e sem alterar o
  modelo de dados exclusivamente para atender à consolidação visual. A situação atual exibida na
  listagem principal DEVE seguir a precedência puramente visual (sem modificar os estados armazenados):
  (1) **Consultor ativo** ou **Consultor desativado**; (2) **Convite pendente**; (3) situação do
  convite encerrado mais recente (**Convite revogado** ou **Convite expirado**), apresentando
  situação atual, informações relevantes, histórico resumido e ações compatíveis com a situação atual
  e com as permissões efetivas do operador.
- **FR-035E**: A tela **Consultores** DEVE oferecer filtros por **situação atual** (incluindo
  consultores ativos, consultores desativados, convites pendentes, convites revogados, convites
  expirados e visão consolidada conforme o escopo autorizado), preservando filtros e paginação
  durante a navegação (`FR-035A`), como responsabilidade da apresentação e dos mecanismos de consulta
  que a atendem, sem exigir alterações no modelo de dados exclusivamente em função da organização
  visual.
- **FR-035F** (`AMB-09`): A visualização de detalhes na tela **Consultores** DEVE apresentar o
  histórico completo disponível autorizado ao operador para a entidade selecionada, preservando os
  registros históricos, a integridade das informações, a privacidade e as políticas de retenção, com
  segregação rigorosa de visibilidade:
  - **Histórico de convites** (emissões, gerações de novo link, reemissões via **Convidar novamente**,
    revogações, expirações e aceite imutável, sem tokens brutos recuperáveis): visível exclusivamente
    ao respectivo emissor, enquanto autorizado (`FR-031C`, `AMB-07` preservado integralmente);
  - **Histórico de desativação e reativação e justificativas de desativação**: visíveis exclusivamente
    aos titulares ativos da permissão adicional de desativar consultores;
  - **Histórico de concessão e revogação de permissões adicionais**: visível exclusivamente aos
    titulares ativos da respectiva permissão adicional (`incluir consultores` ou `desativar
    consultores`).
- **FR-035G** (`AMB-09`): Na tela **Consultores**, todos os consultores ativos PODEM consultar o
  **nome** e a **situação** dos consultores cadastrados, sem que essa consulta conceda permissões
  administrativas nem acesso aos clientes, jornadas ou demais informações privadas dessas pessoas.
  Pessoas convidadas ainda não cadastradas DEVEM ser visíveis exclusivamente ao respectivo emissor,
  enquanto autorizado (`AMB-07`). Toda consolidação visual — incluindo resumos, contadores, filtros e
  detalhes — DEVE considerar exclusivamente informações que o operador está autorizado a consultar,
  sendo todas as autorizações garantidas pelas camadas responsáveis (Negócio e Dados), nunca
  exclusivamente pela Camada de Apresentação (`NFR-031`, `FR-028`).
- **FR-036**: O sistema DEVE prover uma **permissão adicional de desativar consultores** independente
  da permissão adicional de incluir consultores (`FR-010`) e do perfil Consultoria, evitando a criação
  de um superadministrador implícito; as duas permissões adicionais DEVEM poder reutilizar um mecanismo
  comum de concessão, delegação, revogação, proteção do último titular e cascata, preservando suas
  hierarquias e efeitos de forma independente.
- **FR-036-RD01** (`RD01`): O consultor inicial DEVE receber a permissão adicional de desativar
  consultores no fluxo inicial protegido, sem concedente ativo obrigatório.
- **FR-036-RD02** (`RD02`): Novos consultores NÃO DEVEM receber automaticamente a permissão adicional
  de desativar consultores.
- **FR-036-RD03** (`RD03`): Consultores titulares da permissão adicional de desativar consultores
  DEVEM poder concedê-la a outros consultores ativos, com rastreabilidade de concedente, destinatário
  e instante, concedente ativo único e proibição de dependências circulares.
- **FR-036-RD04** (`RD04`): Somente o concedente ainda autorizado DEVE poder revogar a permissão
  adicional de desativar consultores que concedeu.
- **FR-036-RD05** (`RD05`): O último titular ativo da permissão adicional de desativar consultores
  DEVE ser protegido, bloqueando revogações, desativações ou exclusões que deixariam a plataforma
  sem pelo menos um consultor ativo titular dessa permissão.
- **FR-036-RD06** (`RD06`): A desativação de um consultor DEVE exigir confirmação explícita e
  justificativa obrigatória.
- **FR-036-RD07** (`RD07`): O consultor desativado DEVE perder imediatamente o acesso à Área da
  Consultoria, inclusive em sessões ativas e novas operações.
- **FR-036-RD08** (`RD08`): Todos os convites pendentes emitidos pelo consultor desativado DEVEM
  ser imediatamente invalidados no ato da desativação.
- **FR-036-RD09** (`RD09`): Todas as permissões adicionais do consultor desativado (incluir
  consultores e desativar consultores) DEVEM ser revogadas na desativação, incluindo a revogação em
  cascata de concessões dependentes conforme as regras de cascata (`FR-030` a `FR-030E`).
- **FR-036-RD10** (`RD10`): Clientes, jornadas, contribuições e histórico DEVEM ser integralmente
  preservados após a desativação de um consultor.
- **FR-036-RD11** (`RD11`): Jornadas que ficariam sem consultores ativos DEVEM exigir transferência
  prévia de responsabilidade para outro consultor ativo antes que a desativação possa ser concluída.
- **FR-036-RD12** (`RD12`): A desativação de um consultor NÃO equivale à exclusão da conta ou dos
  dados pessoais (`FR-029`, `FR-032`), preservando intacto o direito autônomo do titular à exclusão.
- **FR-036-RD13** (`RD13`): Toda desativação de consultor DEVE ser auditável, registrando autor,
  consultor desativado, justificativa, instante e efeitos associados sem exposição desnecessária de
  dados pessoais ou credenciais (`NFR-013`, `NFR-016`).
- **FR-036-RD14** (`RD14`): A eventual reativação de um consultor previamente desativado NÃO DEVE
  restaurar automaticamente permissões adicionais nem acessos anteriores a clientes ou jornadas.
- **FR-036A** (`AMB-01`): Qualquer titular ativo da permissão adicional de desativar consultores
  DEVE poder reativar um consultor previamente desativado, mediante justificativa obrigatória,
  confirmação explícita e registro de auditoria (`RD13`), sem exigir novo convite e sem restaurar
  automaticamente permissões adicionais, vínculos com clientes ou participações de Consultoria em
  jornadas (`RD14`).
- **FR-036B** (`AMB-02`): Qualquer consultor ativo DEVE poder solicitar a desativação do próprio
  cadastro como consultor, independentemente de possuir a permissão adicional de desativar outros
  consultores, respeitando integralmente a confirmação explícita com justificativa (`RD06`), a
  proteção pós-cascata dos últimos titulares de ambas as permissões adicionais (`FR-011C`, `RD05`),
  a continuidade de clientes e jornadas ativas (`RD11`, `FR-036C`) e a distinção frente à exclusão
  de conta (`RD12`).
- **FR-036C** (`AMB-03`): Nenhum cliente ativo nem nenhuma jornada ativa PODE ficar sem pelo menos
  um consultor ativo responsável em razão de desativação ou autodesativação; quando necessário, a
  transferência prévia de responsabilidade para outro consultor ativo DEVE ocorrer antes da
  desativação, preservando integralmente os registros e históricos existentes (`RD10`, `RD11`).
- **FR-036D** (`AMB-04`): A sucessão do último titular DEVE ocorrer de forma independente para cada
  permissão adicional (`incluir consultores` e `desativar consultores`), preservando a autoridade
  independente do sucessor (`FR-034-01`, `FR-034-02`). Quando o último titular precisar deixar a
  plataforma e não existir outro consultor elegível, o procedimento excepcional de sucessão DEVE
  permitir a emissão de um convite específico de sucessão — sem conceder ao emissor a permissão
  geral de incluir consultores — restrito à finalidade de sucessão, seguro, auditável, condicionado
  à transferência efetiva da responsabilidade, protegido contra utilização para contornar as regras
  ordinárias de inclusão (`FR-008`, `FR-009`) e sem impedir indefinidamente o exercício do direito à
  exclusão da conta (`FR-029B`, `FR-034-06`).
- **FR-036E** (`AMB-05`): A hierarquia de concessões representa exclusivamente estrutura de
  autorização, não hierarquia profissional (`FR-011-04`). Um titular ativo da permissão de
  desativar consultores DEVE poder desativar tanto um titular da permissão de incluir consultores
  quanto seu próprio concedente direto ou indireto. Antes de efetivar a desativação, o sistema DEVE
  avaliar atomicamente todas as consequências da cascata nas duas hierarquias, proteger os últimos
  titulares de ambas as permissões considerando o estado resultante pós-cascata (`FR-011C`, `RD05`),
  informar previamente ao responsável pela operação caso a desativação também provoque a perda de
  suas próprias permissões e garantir atomicidade e consistência da operação.
- **FR-036F** (`AMB-06`): A desativação ou autodesativação DEVE afetar exclusivamente o cadastro e
  os acessos relacionados ao perfil **Consultoria**, preservando eventuais participações legítimas
  da mesma identidade nos perfis **Governança** e **Operacional** (`FR-020`), bem como o acesso ao
  próprio perfil (`Meu perfil` / `FR-005`) e à solicitação de exclusão da conta (`FR-029`, `FR-032`).

## Requisitos não funcionais

- **NFR-001**: A interface e as comunicações DEVEM utilizar português brasileiro como padrão
  inicial e permitir preferência individual.
- **NFR-002**: Textos traduzíveis DEVEM estar separados das regras de negócio e do código funcional.
- **NFR-003**: A arquitetura DEVE permitir novos idiomas sem reimplementação das funcionalidades.
- **NFR-004**: Mensagens, validações, notificações e convites DEVEM ser internacionalizáveis.
- **NFR-005**: O sistema DEVE suportar Unicode, formatos regionais e fusos horários.
- **NFR-006**: Traduções ausentes DEVEM usar fallback definido.
- **NFR-007**: Dados pessoais DEVEM ser coletados e utilizados somente quando necessários.
- **NFR-008**: Dados DEVEM ser protegidos em trânsito e armazenamento.
- **NFR-009**: Credenciais, tokens e segredos DEVEM permanecer protegidos.
- **NFR-010**: Senhas NÃO DEVEM ser armazenadas em texto puro.
- **NFR-011**: Autorização DEVE seguir o menor privilégio.
- **NFR-012**: Dados DEVEM permanecer isolados entre clientes e jornadas.
- **NFR-013**: Logs NÃO DEVEM expor informações pessoais ou confidenciais desnecessárias.
- **NFR-014**: Dados coletivos DEVEM ser anonimizados, pseudonimizados ou mascarados conforme
  a finalidade. Nos contextos constitucionalmente previstos, a Consultoria autorizada DEVE
  preservar acesso à autoria e à rastreabilidade das contribuições originais. Governança e
  Operacional DEVEM receber resultados coletivos sem identificação da autoria das contribuições.
  Essas regras NÃO antecipam a implementação dos mapas ou funcionalidades metodológicas.
- **NFR-015**: Ambientes de desenvolvimento e testes DEVEM usar dados sintéticos.
- **NFR-016**: Operações relevantes DEVEM possuir rastreabilidade sem exposição excessiva.
- **NFR-017**: O sistema DEVE preparar atendimento aos direitos dos titulares e requisitos da LGPD.
- **NFR-017A**: A política centralizada de retenção DEVE considerar finalidade, necessidade,
  obrigações legais, segurança, descarte e direitos dos titulares.
- **NFR-017B**: Neste incremento NÃO DEVE haver configuração de retenção independente por cliente.
- **NFR-017C**: Prazos legais e períodos de retenção NÃO devem ser inventados sem fundamentação.
- **NFR-017D**: A política central de retenção DEVE ser organizada por categoria e finalidade e
  DEVE cobrir identidade, perfil, autenticação, convites, participações, concessões,
  auditoria, logs, backups, serviços externos e dados anonimizados ou pseudonimizados.
- **NFR-017E**: Para cada categoria da política central, a especificação futura DEVE definir
  finalidade, necessidade, fundamentação, período, exclusão, anonimização, exceções e descarte seguro.
- **NFR-017F**: A aprovação da política central definitiva de retenção DEVE ser condição
  obrigatória para publicação comercial ou abertura a usuários reais externos. Como etapa
  intermediária distinta, mediante aprovação explícita do responsável pelo produto (2026-12-11),
  admite-se a modalidade **Experimentação Online Restrita** no ambiente online definitivo, sem
  dispensa das obrigações constitucionais, legais ou definitivas do incremento, sujeita
  cumulativamente a: (1) participação exclusiva de pessoas autorizadas e envolvidas no
  desenvolvimento; (2) contas individuais e revogáveis; (3) clientes e jornadas exclusivamente
  fictícios; (4) ausência de dados comerciais sensíveis; (5) política provisória de retenção
  explicitamente aprovada antes da liberação do acesso; (6) procedimento seguro, verificável e
  auditável de exclusão de contas; (7) proteção dos dados pessoais mínimos dos participantes; e
  (8) proibição de abertura comercial antes do atendimento integral dos requisitos definitivos.
- **NFR-018**: Testes automatizados DEVEM cobrir autorização negativa, i18n e privacidade
  quando tecnicamente viáveis.
- **NFR-019**: O incremento DEVE ser publicado em ambiente acessível pela internet,
  utilizável simultaneamente por usuários distintos.
- **NFR-020**: Serviços pagos NÃO DEVEM ser contratados automaticamente.
- **NFR-021**: Limitações de planos gratuitos DEVEM ser documentadas.
- **NFR-022**: As interfaces do incremento — incluindo a adequação incremental da interface
  existente (autenticação, configuração inicial e Área da Consultoria) e as próximas
  funcionalidades de gerenciamento de clientes, jornadas, convites e áreas por perfil — DEVEM
  aplicar a identidade cromática institucional aprovada (Azul `#3997F0` como cor principal
  para Gestão e Governança; Amarelo `#FACC15` para Criatividade; Cinza `#808080` para Tarefas;
  Branco `#FFFFFF` para Educação; Laranja `#F97316` para Pessoas), preservando o significado
  semântico das cores sem antecipar elementos metodológicos do Alpha proMpto pertencentes a
  incrementos futuros.
- **NFR-023**: Cores institucionais, variantes acessíveis de contraste, cores de estados
  funcionais, tipografia, espaçamentos e demais atributos visuais compartilhados DEVEM ser
  mantidos em Design Tokens centralizados, evitando valores visuais dispersos ou inconsistentes
  entre telas e componentes.
- **NFR-024**: As interfaces do incremento DEVEM reutilizar e evoluir incrementalmente um
  Design System compartilhado (abrangendo tokens, paleta institucional e variantes funcionais,
  tipografia, espaçamentos, componentes reutilizáveis, iconografia, formulários, mensagens,
  estados de interação, responsividade e acessibilidade), criando exclusivamente os componentes
  com necessidade funcional identificada no recorte em execução, sem antecipar componentes para
  incrementos futuros.
- **NFR-025**: Todas as interfaces adequadas ou entregues no incremento DEVEM atender aos
  critérios aplicáveis da WCAG 2.2 nível AA, garantindo legibilidade, contraste mínimo adequado
  (permitindo variações de luminosidade, saturação, transparência e contraste que preservem as
  cores institucionais como referência), navegação integral por teclado, foco visível e
  usabilidade.
- **NFR-026**: A cor NÃO DEVE ser o único recurso para comunicar significado, classificação,
  estado ou disponibilidade; as cores semânticas institucionais DEVEM ser claramente
  diferenciadas das cores de estados funcionais (sucesso, erro, alerta, informação e
  indisponibilidade), sempre acompanhadas de texto, rótulo ou indicador acessível equivalente.
- **NFR-027**: O incremento DEVE avançar por recortes verticais pequenos, coerentes, testáveis
  e perceptíveis pelo usuário, cada qual com critérios de aceite identificáveis, evidências
  automatizadas e manuais proporcionais ao escopo e aprovação humana explícita do responsável
  pelo produto, distinguindo o aceite de um recorte da conclusão integral de história de usuário,
  fase ou incremento.
- **NFR-028**: Pendências identificadas ao longo do incremento DEVEM ser classificadas
  proporcionalmente em (1) impedimentos reais para a entrega atual, (2) dívidas técnicas que
  permitem a continuidade e (3) requisitos obrigatórios antes da publicação; testes já aprovados
  NÃO DEVEM ser repetidos sem justificativa técnica, necessidade de regressão ou alteração
  relevante no comportamento validado.
- **NFR-029**: O desenvolvimento do incremento DEVE preservar continuidade independente do
  agente, mantendo o repositório versionado como fonte de verdade, os documentos de continuidade
  (`AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md` e `TECHNICAL-DEBT.md`) coerentes com os artefatos
  oficiais do Spec Kit e priorizando as nove skills oficiais sem modificá-las nem criar skill
  personalizada de aceite incremental.
- **NFR-030**: Antes do encerramento definitivo do incremento, DEVE ser executada avaliação de
  convergência integral frente à especificação, ao planejamento e às tarefas, tratando aceite
  funcional, versionamento, aprovação de CI e autorização de publicação como eventos distintos.
- **NFR-031**: A arquitetura do incremento DEVE manter separação explícita em no mínimo três camadas
  com responsabilidades delimitadas e contratos de comunicação bem definidos (Princípio XX):
  **Camada de Dados** (persistência, integridade, relacionamentos, consistência, segurança e
  recuperação), **Camada de Negócio** (regras de negócio, processos, fluxos, validações,
  autorizações e orquestração) e **Camada de Apresentação** (interação, organização contextual,
  navegação, acessibilidade, responsividade e representação visual), admitindo camadas intermediárias
  adicionais apenas quando tecnicamente justificadas e vedando que qualquer regra crítica de negócio,
  integridade ou segurança dependa exclusivamente da Camada de Apresentação.
- **NFR-032**: Cada camada arquitetural (`Dados`, `Negócio`, `Apresentação` e eventuais camadas
  intermediárias justificadas) DEVE ser testável de forma independente, incluindo verificação dos
  contratos e interações entre camadas quando aplicável, preservando sempre que possível os contratos
  e o funcionamento das demais camadas ao evoluir uma camada específica (Princípios II e XX).
- **NFR-033**: Diante de qualquer falha identificada, a revisão arquitetural obrigatória DEVE
  reproduzir o problema, identificar a causa raiz e a **camada responsável pela causa raiz** (sem
  presumir que a camada de manifestação seja a camada da causa raiz), investigar outras manifestações
  da mesma classe e contratos entre camadas, corrigir a causa raiz na camada responsável (apresentação
  na Apresentação; processos/regras/orquestração nas camadas intermediárias responsáveis; dados na
  Dados), demonstrar preservação das responsabilidades arquiteturais sem transferência indevida de
  responsabilidades entre camadas, executar testes de regressão pertinentes e manter intervenção
  proporcional sem refatoração generalizada (Princípios II, XIX e XX).
- **NFR-034**: A arquitetura e o modelo de dados somente PODEM ser alterados quando houver necessidade
  efetiva relacionada aos dados, à sua integridade, persistência, segurança ou estrutura — nunca
  exclusivamente por organização visual — e toda alteração que envolva múltiplas camadas DEVE
  registrar justificativa técnica explícita para cada camada afetada (Princípios XX e XXI).
- **NFR-035**: A Camada de Apresentação DEVE permanecer independente da estrutura de armazenamento
  dos dados e da implementação das regras de negócio, assumindo (com os mecanismos de consulta que a
  atendem) filtros, agrupamentos, ordenações e consolidações contextuais sem ditar o modelo de dados,
  sem forçar alterações desnecessárias nas regras de negócio ou nos dados, sem eliminar histórico ou
  substituir integridade/autorização e sem inventar identidades, relações ou estados de negócio
  (Princípio XXI).

## Entidades conceituais

- **Usuário**: identidade individual persistente, dados básicos próprios e preferência de idioma.
- **Cadastro de consultor**: condição independente da pessoa cadastrada na plataforma como
  consultora, sem exigir participação em jornada ou posse da permissão adicional.
- **Participação de Consultoria**: associação entre identidade de usuário e perfil Consultoria
  em uma jornada; não inclui automaticamente a permissão adicional.
- **Consultor**: pessoa cadastrada na plataforma como consultora, independentemente de
  participação em jornadas ou da posse da permissão adicional.
- **Autorização adicional de inclusão de consultores**: privilégio independente do perfil
  Consultoria, delegável, concedível e revogável conforme origem, histórico e proteção do último titular.
- **Concessão de autorização adicional**: registro completo do concedente, destinatário,
  instante, situação atual e evento de revogação, quando ocorrer. Somente uma concessão
  ativa pode representar o concedente atual de cada consultor.
- **Cliente**: entidade administrada por Consultoria autorizada e limite de isolamento.
- **Jornada**: entidade vinculada a um cliente, com situação e participantes.
- **Participação**: associação entre usuário, cliente, jornada e perfil.
- **Convite**: associação individual ou compartilhável a usuário pretendido, jornada e perfil.
- **Convite de jornada**: vínculo individual ou compartilhável com jornada, perfil, validade,
  modo de ingresso e situação.
- **Solicitação de ingresso**: identidade aguardando aprovação individual da Consultoria,
  sem acesso aos dados protegidos da jornada.
- **Convite de novo consultor**: convite emitido por consultor autorizado para ingresso
  na plataforma, distinto de convite de participação em jornada.
- **Solicitação de exclusão**: processo iniciado pelo titular, com confirmação, tratamento de
  dados e rastreabilidade. Os estados aprovados são: Solicitação recebida, Aguardando sucessão,
  Em processamento, Falha recuperável e Concluída.
- **Política central de retenção**: regras por categoria e finalidade para retenção,
  exclusão, anonimização, pseudonimização, descarte seguro e exceções.
- **Sucessão do último titular**: procedimento excepcional que estabelece legitimamente
  outro titular antes da exclusão, sem criar novo perfil de acesso.
- **Revogação em cascata**: invalidação dependente de uma autorização revogada, preservando
  cadastro e participações legítimas e registrando todo o histórico.
- **Estrutura hierárquica de concessão**: relacionamento utilizado exclusivamente para
  autorização da permissão adicional, sem efeito profissional, hierárquico sobre jornadas
  ou privilégios adicionais sobre clientes.
- **Autorização adicional de desativar consultores**: privilégio independente do perfil Consultoria
  e da permissão adicional de incluir consultores, delegável, concedível e revogável pelo concedente
  autorizado, com proteção do último titular e cascata (`RD01` a `RD05`, `RD09`), sem criar
  superadministrador implícito.
- **Evento de desativação de consultor**: registro auditável contendo autor (ou o próprio titular em autodesativação), consultor afetado, tipo de operação (desativação ou reativação), justificativa obrigatória, instante e efeitos colaterais aplicados (perda imediata de acesso exclusivamente ao perfil Consultoria, invalidação de convites pendentes e revogação/cascata de permissões adicionais), distinto de solicitação de exclusão de conta (`RD06` a `RD14`, `FR-036A` a `FR-036F`).
- **Convite excepcional de sucessão**: convite individual de finalidade estritamente vinculada à sucessão independente de uma permissão adicional cujo último titular precisa deixar a plataforma sem outro consultor elegível, sem conceder permissão geral de incluir consultores ao emissor e condicionado à transferência efetiva de responsabilidade (`FR-036D`).
- **Histórico de renovação de link de convite**: trilha associada a um convite individual de
  plataforma registrando emissão inicial, eventuais gerações de novo link (com invalidação imediata
  do token anterior e sem retenção de tokens brutos recuperáveis), revogação, expiração ou aceite
  imutável (`FR-031C` a `FR-031F`).
- **Área da Consultoria estruturada**: organização autenticada da Consultoria em cinco telas
  independentes com navegação compartilhada (**Visão geral**, **Consultores**, **Clientes**,
  **Jornadas** e **Meu perfil**), carregamento sob demanda, preservação de filtros/estados e
  paginação aplicável (`FR-035` a `FR-035B`).
- **Visão consolidada de Consultor ou Convidado**: projeção contextual da Camada de Apresentação na
  tela **Consultores** que exibe cada entidade uma única vez na listagem principal — usando e-mail
  normalizado como referência provisória antes do cadastro e o identificador único da pessoa após o
  cadastro (`AMB-08`) — aplicando precedência puramente visual (`Consultor ativo/desativado` >
  `Convite pendente` > `Convite revogado/expirado mais recente`) sem modificar estados armazenados,
  restrita estritamente aos dados autorizados ao operador em listagens, resumos, contadores, filtros e
  detalhes (`AMB-09`), sem alterar o armazenamento nem criar identidades fictícias (`FR-035C` a
  `FR-035G`).
- **Reemissão de convite (`Convidar novamente`)**: operação atômica pela qual um titular da permissão
  de incluir consultores emite um novo convite individual com nova validade configurável para pessoa
  elegível (`FR-031I`), revogando atomicamente apenas eventual convite pendente anterior emitido pelo
  próprio operador — mantendo intacto o convite anterior caso a nova emissão falhe — e preservando o
  histórico, claramente distinta da rotação de link (**Gerar novo link**) sobre convite pendente com
  validade original preservada (`FR-031D`, `FR-031G`, `FR-031H`, `FR-031I`, `AMB-10`).

## Aplicabilidade constitucional *(obrigatório)*

| ID | Requisito transversal | Aplicabilidade | Evidência | Verificação/teste |
|---|---|---|---|---|
| I18N-001 | i18n desde a concepção e pt-BR como padrão | Aplicável | Uso de catálogo de textos e preferência individual | Teste automatizado de idioma padrão e ausência de impedimento estrutural |
| I18N-002 | Preferência regional e formatos | Aplicável | Planejamento da apresentação regional | Teste de formatos e fusos horários |
| I18N-003 | Unicode, fallback e preservação de conteúdo original | Aplicável | Definição do mecanismo de fallback e armazenamento original | Teste de Unicode e fallback |
| I18N-004 | Separação entre textos traduzíveis e código funcional | Aplicável | Identificação de recursos traduzíveis | Revisão e teste de alteração de texto |
| PRIV-001 | Minimização e finalidades definidas | Aplicável | Inventário de dados pessoais necessários | Teste de ausência de dados desnecessários |
| PRIV-002 | Proteção em trânsito, armazenamento, backups e exportações | Aplicável | Controles de proteção previstos no planejamento | Testes de segurança e inspeção de artefatos |
| PRIV-003 | Anonimização, pseudonimização e risco de reidentificação | Aplicável | Definição de dados identificadores e mascaramento | Teste de reidentificação e acesso autorizado |
| PRIV-003A | Política central de retenção, exclusão, descarte seguro e direitos dos titulares | Aplicável | Categoria, finalidade, fundamentação, período e exceções antes da publicação | Revisão da política e teste do processamento de exclusão |
| PRIV-004 | Controle por perfil | Aplicável | Participação associada a perfil, cliente e jornada | Testes positivos e negativos por perfil |
| PRIV-005 | Isolamento entre clientes e jornadas | Aplicável | Verificação em todos os serviços | Testes de acesso direto cruzado |
| PRIV-006 | Autoria e resultado conforme o princípio XI | Não aplicável neste incremento | A função metodológica de mapas e contribuições não integra este incremento | Justificação registrada no requisito de escopo |
| PRIV-007 | Proteção de credenciais e segredos | Aplicável | Configuração segura e exclusão de logs | Teste de exposição e armazenamento |
| PRIV-008 | Compartilhamento externo apenas minimizado | Aplicável | Dados compartilhados com autenticação, hospedagem, armazenamento e envio de convites devem ser mínimos e protegidos | Teste de minimização, proteção e recusa de dados desnecessários |
| VIS-001 | Identidade cromática institucional (`#3997F0`, `#FACC15`, `#808080`, `#FFFFFF`, `#F97316`), preservação semântica e associação Alpha proMpto | Aplicável (Alpha proMpto não aplicável neste incremento) | Paleta institucional aplicada na adequação da interface existente e nas telas de clientes, jornadas e demais áreas deste incremento; associação cromática de tipos de uso de IA do Alpha proMpto permanece fora de escopo neste incremento sem criar impedimento estrutural | Revisão visual/tokens e testes de interface |
| VIS-002 | Reutilização e evolução incremental do Design System compartilhado com Design Tokens centralizados | Aplicável | Design Tokens centralizados e componentes reutilizáveis criados apenas conforme necessidade funcional da interface existente adequada e das próximas telas (incluindo clientes e jornadas) | Revisão de tokens/componentes e testes de interface |
| VIS-003 | Conformidade aplicável com WCAG 2.2 nível AA, contraste, navegação por teclado e não dependência exclusiva de cor | Aplicável | Critérios verificáveis de contraste, legibilidade, teclado, foco visível e alternativas textuais/icônicas em todas as telas do incremento | Testes automatizados de acessibilidade e validação aplicável |
| VIS-004 | Diferenciação entre cores semânticas institucionais e cores de estados funcionais | Aplicável | Separação explícita entre paleta institucional e estados funcionais (sucesso, erro, alerta, informação e indisponibilidade) em formulários, alertas e indicadores | Revisão de tokens e testes de interface/estados |
| INC-001 | Entregas verticais incrementais com critérios de aceite identificáveis, evidências proporcionais e aprovação humana explícita | Aplicável | Decomposição por recortes verticais com evidências automatizadas/manuais e aprovação explícita, preservando o aceite da primeira entrega e diferenciando-o de conclusão integral | Registro de evidências e aceite nos artefatos e documentos de continuidade |
| INC-002 | Classificação proporcional de pendências e não repetição injustificada de testes aprovados | Aplicável | Separação em impedimentos reais, dívidas técnicas que permitem continuidade e requisitos pré-publicação, mantendo conformidade constitucional no escopo em execução | Revisão dos documentos de continuidade e histórico de verificações |
| INC-003 | Continuidade independente do agente, priorização das nove skills oficiais do Spec Kit e convergência integral | Aplicável | Repositório versionado e documentos de continuidade alinhados aos artefatos do Spec Kit, sem modificar skills oficiais e com verificação de convergência integral antes do encerramento | Auditoria documental e execução da verificação de convergência integral |
| INC-004 | Revisão arquitetural obrigatória e proporcional diante de falhas orientada à camada responsável (Princípios II, XIX e XX — Constituição 1.4.0), sem autorizar refatoração generalizada | Aplicável | Toda falha identificada (desenvolvimento, testes automatizados/exploratórios, Code Review ou uso) em qualquer componente passa pela revisão arquitetural de 9 passos: reproduzir, investigar causa raiz e camada responsável, avaliar contratos/interações entre camadas e manifestações correlatas, corrigir na camada responsável, justificar explicitamente alterações em outras camadas, demonstrar preservação de responsabilidades e validar por regressão — vedado o acúmulo de correções pontuais ou transferência indevida de responsabilidades entre camadas | Testes de regressão na camada responsável e contratos afetados + registro das decisões arquiteturais e justificativas por camada |
| ARCH-001 | Separação de responsabilidades e arquitetura em no mínimo três camadas (Dados, Negócio e Apresentação) com testabilidade independente e justificativa explícita para alterações em múltiplas camadas ou no modelo de dados (Princípio XX — Constituição 1.4.0) | Aplicável | Responsabilidades e contratos explícitos entre Dados (PostgreSQL/RLS/integridade), Negócio (serviços/autorização/orquestração) e Apresentação (UI/navegação/organização contextual); nenhuma regra crítica dependente exclusivamente da apresentação; mudanças no modelo de dados restritas a necessidade efetiva de dados | Revisão arquitetural de fronteiras, testes independentes por camada (`Dados`, `Negócio`, `Apresentação`) e registro explícito de justificativa por camada afetada |
| PRES-001 | Independência e organização contextual da apresentação com exibição única por chave identificadora nas listagens principais e histórico completo nos detalhes (Princípio XXI — Constituição 1.4.0) | Aplicável | Entidades identificáveis por chave única (pessoas, clientes e jornadas) exibidas uma única vez nas listagens principais — iniciando pela tela unificada **Consultores** (`FR-035C` a `FR-035F`) — com situação atual, histórico resumido, filtros contextuais e histórico completo nos detalhes respeitando permissões, privacidade e retenção, sem ditar armazenamento nem eliminar histórico/integridade/autorização | Revisão de contratos de consulta/apresentação e testes automatizados/manuais de consolidação contextual, filtros, detalhes e isolamento de acesso |

## Critérios de aceitação mínimos

Os cenários abaixo exigem critérios objetivos e testes automatizados quando tecnicamente viáveis:

1. E-mail/senha autentica somente uma identidade válida.
2. Conta Google autentica uma identidade persistente.
3. Recuperação de senha exige confirmação válida e segue parâmetros seguros.
4. Primeiro consultor é configurado uma única vez por fluxo protegido.
5. Somente consultor com a permissão adicional pode emitir convite para ingresso de novo consultor na plataforma.
6. Somente o destinatário legítimo e autenticado pode aceitar o convite individual correspondente.
7. Emissão, aceitação e revogação de convite são operações distintas e rastreáveis.
8. Consultor não autorizado não consegue emitir convite de novo consultor.
9. Consultor titular concede a permissão adicional a outro consultor.
10. Consultor que recebe a permissão pode concedê-la posteriormente.
11. Consultor sem a permissão não pode incluir consultores nem concedê-la.
12. Tentativa de auto-concessão ou elevação indevida é rejeitada.
13. Novo consultor não herda clientes ou jornadas do responsável pelo convite.
14. Dois clientes independentes são isolados.
15. Múltiplas jornadas pertencem ao mesmo cliente sem herdar autorização entre si.
16. Múltiplos consultores podem participar da mesma jornada.
17. Consultor existente pode ser convidado individualmente para uma jornada.
18. Participantes da Governança são convidados individualmente ou por link autorizado.
19. Participantes de Operacional são convidados individualmente ou por link autorizado.
20. Uma pessoa pode possuir perfis diferentes em jornadas diferentes.
21. Usuário visualiza somente clientes e jornadas autorizados.
22. Acesso direto cruzado entre clientes é bloqueado.
23. Acesso direto cruzado entre jornadas é bloqueado.
24. Operações incompatíveis com perfil ou autorização são bloqueadas.
25. Informações e permissões persistem entre sessões.
26. Convites e concessões são rastreáveis.
27. Arquitetura permite inclusão adicional de idioma e preserva regras de negócio.
28. Idioma padrão, preferência individual e fallback são verificados.
29. Credenciais e dados pessoais não são expostos em serviços, interfaces ou logs.
30. Logs não incluem informações confidenciais desnecessárias.
31. Usuários distintos utilizam simultaneamente a aplicação publicada.
32. Somente o concedente autorizado consegue revogar uma concessão da permissão adicional.
33. Outra pessoa não consegue revogar uma concessão que não realizou.
34. Revogação, desativação ou exclusão não deixa a plataforma sem o último titular ativo.
35. Todos os consultores associados a uma jornada possuem os mesmos direitos administrativos.
36. O criador não possui privilégio exclusivo sobre a jornada.
37. Associação administrativa a uma jornada não concede acesso lateral a outras jornadas ou clientes.
38. Uma jornada pode ser criada sem participantes de Governança ou Operacional.
39. Convite expira no prazo configurado pela Consultoria autorizada.
40. Link compartilhável permite múltiplas identidades autenticadas sem participação duplicada.
41. Solicitação pendente não acessa dados protegidos até aprovação.
42. Consultor administrador aprova ou rejeita solicitações pendentes.
43. Qualquer consultor administrador pode revogar convites da jornada.
44. Revogação de convite não remove participação anteriormente concedida.
45. Solicitação de exclusão preserva somente dados legitimamente necessários.
46. Proteção do último titular não bloqueia indefinidamente a exclusão.
47. Retenção permanece centralizada e não varia por cliente neste incremento.
48. O concedente que perde definitivamente a autorização tem suas concessões revogadas automaticamente.
49. Concessões dependentes exclusivamente de autorização revogada são revogadas em cascata.
50. Revogação em cascata preserva consultor, participações legítimas e histórico.
51. Encerramento de sessão ou inatividade momentânea não revoga autorização definitivamente.
52. Uma revogação simultânea ou com falha mantém estado íntegro e recuperável.
53. Cada consultor possui somente um concedente ativo da permissão adicional.
54. Concessões anteriores permanecem disponíveis no histórico.
55. A plataforma rejeita tentativas de criação de dependências circulares.
56. Exclusão da conta, desativação definitiva ou revogação da permissão ativa dispara revogação em cascata.
57. A hierarquia da concessão não concede privilégios profissionais ou adicionais sobre clientes e jornadas.
58. Somente o emissor revoga manualmente o convite de novo consultor.
59. Convite expirado ou revogado de novo consultor não permite ingresso.
60. Convite de novo consultor pendente deixa de valer quando o emissor perde autorização.
61. Solicitação legítima de exclusão inicia processamento automatizado integral.
62. Exclusão exige identidade verificável e confirmação explícita.
63. Excluir uma conta revoga acessos, participações, sessões e credenciais pertinentes.
64. Dados de serviços externos e backups são tratados pela política aplicável.
65. Falha no processamento de exclusão permite retomada segura sem acesso indevido.
66. Solicitação fraudulenta ou indevida de exclusão é bloqueada.
67. Dados preservados após exclusão são exclusivamente legitimamente necessários.
68. Exclusão do último titular inicia sucessão segura antes da conclusão.
69. Sucessor legitimamente autorizado recebe autoridade independente da autorização do titular anterior.
70. Exclusão do titular anterior não revoga automaticamente a autorização do sucessor legitimamente estabelecido.
71. Quando não houver outro consultor elegível, o último titular pode convidar um novo consultor.
72. O novo consultor convidado aceita o convite e conclui a sucessão antes da exclusão do titular anterior.
73. Nenhuma operação deixa a plataforma sem titular autorizado.
74. Sucessão não impede indefinidamente o direito à exclusão.
75. Solicitação de exclusão pode estar em Solicitação recebida, Aguardando sucessão,
    Em processamento, Falha recuperável ou Concluída.
76. Transições entre estados de exclusão são rastreáveis e protegidas contra operação indevida.
77. A interface existente (autenticação, configuração inicial e Área da Consultoria) e as novas interfaces de gerenciamento de clientes e jornadas utilizam a paleta institucional aprovada tendo o azul `#3997F0` como referência principal de Gestão e Governança, sem cores legadas dispersas fora dos padrões aprovados.
78. Cores institucionais, variantes acessíveis de contraste, estados funcionais, tipografia e espaçamentos compartilhados são providos por Design Tokens centralizados.
79. Novas interfaces do incremento, começando por gerenciamento de clientes e jornadas, reutilizam e evoluem incrementalmente os componentes compartilhados do Design System, sem antecipar componentes sem necessidade funcional identificada.
80. As interfaces existentes adequadas e as novas interfaces do incremento atendem aos critérios aplicáveis da WCAG 2.2 nível AA, incluindo contraste mínimo adequado, legibilidade, navegação integral por teclado e foco visível.
81. Nenhum significado, classificação, estado ou disponibilidade nas interfaces do incremento é comunicado exclusivamente por cor, dispondo sempre de texto, rótulo ou indicador acessível equivalente.
82. Cores semânticas institucionais permanecem visual e semanticamente diferenciadas das cores de estados funcionais (sucesso, erro, alerta, informação e indisponibilidade).
83. Cada recorte vertical concluído apresenta critérios de aceite identificáveis, evidências automatizadas e manuais proporcionais, limitações conhecidas e aprovação explícita do responsável pelo produto, distinta da conclusão integral de história de usuário, fase ou incremento.
84. Pendências do incremento permanecem classificadas em impedimentos reais para a entrega atual, dívidas técnicas que permitem continuidade e requisitos obrigatórios antes da publicação, mantendo os documentos de continuidade atualizados e coerentes com os artefatos oficiais do Spec Kit.
85. A convergência integral do incremento frente à especificação, ao planejamento e às tarefas é verificada antes do encerramento definitivo, mantendo aceite funcional, versionamento, aprovação de CI e autorização de publicação como eventos distintos.
86. A Área da Consultoria apresenta navegação compartilhada entre as cinco telas independentes (**Visão geral**, **Consultores**, **Clientes**, **Jornadas** e **Meu perfil**), respeitando autorizações vigentes, responsividade, acessibilidade WCAG 2.2 nível AA, internacionalização e o Design System aprovado, sem incluir novos indicadores analíticos na Visão geral.
87. Cada tela da Área da Consultoria carrega seus dados sob demanda (sem carregar simultaneamente registros de áreas não abertas), preserva filtros e estados relevantes durante a navegação e oferece paginação quando aplicável.
88. Cada consultor titular da permissão de incluir consultores consegue consultar os detalhes exclusivamente dos convites individuais de plataforma que ele próprio emitiu, em qualquer situação (`Pendente`, `Aceito`, `Expirado` ou `Revogado`), sem exposição de tokens brutos recuperáveis e sem acesso aos convites de outros titulares (`AMB-07`).
89. Para convite individual de plataforma em situação **Pendente**, a ação **Gerar novo link** invalida imediatamente o token anterior, gera um novo token seguro para cópia e compartilhamento, preserva o histórico do convite, mantém consistência diante de operações concorrentes e não dispara envio automático de e-mail nesta etapa.
90. Convites de plataforma em situação **Aceito**, **Revogado** ou **Expirado** não podem ser reutilizados nem receber geração de novo link, e o aceite permanece evento histórico imutável que não pode ser revogado retroativamente.
91. A permissão adicional de desativar consultores é independente da permissão de incluir consultores e do perfil Consultoria: o consultor inicial a recebe no fluxo protegido (`RD01`), novos consultores não a recebem automaticamente (`RD02`) e nenhuma das duas cria superadministrador implícito.
92. Titulares da permissão adicional de desativar consultores conseguem concedê-la a outros consultores (`RD03`), somente o concedente ainda autorizado consegue revogar a permissão que concedeu (`RD04`) e nenhuma operação deixa a plataforma sem pelo menos um titular ativo dessa permissão (`RD05`).
93. A desativação de um consultor exige confirmação explícita e justificativa obrigatória (`RD06`), revoga imediatamente o acesso à Área da Consultoria inclusive em sessões ativas (`RD07`), invalida seus convites pendentes (`RD08`), revoga suas permissões adicionais e concessões dependentes em cascata (`RD09`) e gera registro auditável sem exposição indevida (`RD13`).
94. A desativação de um consultor preserva clientes, jornadas, contribuições e histórico (`RD10`), é bloqueada enquanto existir jornada que ficaria sem consultores ativos até a transferência prévia de responsabilidade (`RD11`) e permanece distinta da exclusão de conta e dados pessoais (`RD12`).
95. A eventual reativação de um consultor previamente desativado não restaura automaticamente permissões adicionais nem acessos anteriores a clientes ou jornadas (`RD14`).
96. (`F01`) A Área da Consultoria não apresenta rolagem horizontal indevida em largura útil de `360 px` (nem nas demais larguras responsivas suportadas), com causa raiz investigada independentemente por revisão arquitetural proporcional (Constituição `1.3.0`) e regressão automatizada/visual.
97. (`F02`) Ao revogar um convite pendente, o painel com link individual e botão de copiar referente ao convite revogado é imediatamente ocultado/limpo, impedindo indução ao compartilhamento de link invalidado, com regressão cobrindo revogação e cenários relacionados (como expiração e geração de novo link).
98. (`F03`) Mensagens de feedback na seção de convites e áreas da Consultoria refletem com clareza a operação atual e o estado vigente, sem empilhamento conflitante ou desatualizado de banners de ações anteriores, com regressão cobrindo sequências de emissão, revogação, renovação de link e erro/recuperação.
99. As dívidas do produto aprovadas `DP-001` (envio/reenvio automático de convites por e-mail) e `DP-002` (revisão e aprimoramento da política de segurança das senhas) permanecem formalmente registradas com critérios de resolução e condições para Experimentação Online Restrita e publicação comercial, preservando integralmente os controles de segurança e privacidade vigentes.
100. (`AMB-01`) Qualquer titular ativo da permissão adicional de desativar consultores consegue reativar um consultor desativado mediante justificativa obrigatória, confirmação explícita e registro de auditoria, sem exigir novo convite e sem restaurar automaticamente permissões adicionais, vínculos com clientes ou participações de Consultoria em jornadas.
101. (`AMB-02`) Qualquer consultor ativo consegue solicitar a autodesativação do próprio cadastro como consultor independentemente de possuir a permissão de desativar outros consultores, respeitando a proteção pós-cascata dos últimos titulares, a continuidade de clientes e jornadas ativas e sem equivaler à exclusão da conta.
102. (`AMB-03`) A desativação ou autodesativação é bloqueada quando qualquer cliente ativo ou jornada ativa ficaria sem pelo menos um consultor ativo responsável, exigindo transferência prévia de responsabilidade e preservando integralmente registros e históricos.
103. (`AMB-04`) A sucessão ocorre de forma independente para cada permissão adicional; quando o último titular precisa deixar a plataforma sem outro consultor elegível, o procedimento excepcional pode emitir convite específico de sucessão — sem conceder ao emissor a permissão geral de incluir consultores — restrito, seguro, auditável, condicionado à transferência efetiva de responsabilidade, protegido contra contorno das regras ordinárias de inclusão e sem impedir indefinidamente a exclusão da conta.
104. (`AMB-05`) Um titular da permissão de desativar consultores consegue desativar tanto um titular da permissão de incluir consultores quanto seu próprio concedente direto ou indireto; o sistema avalia previamente todas as consequências da cascata nas duas hierarquias, protege os últimos titulares no estado resultante pós-cascata, avisa previamente o responsável pela operação se ele também perderá suas próprias permissões e garante atomicidade e consistência.
105. (`AMB-06`) A desativação ou autodesativação revoga exclusivamente o cadastro e os acessos do perfil Consultoria, preservando participações legítimas da mesma identidade nos perfis Governança e Operacional, o acesso a `Meu perfil` e o direito de solicitar exclusão de conta.
106. (`AMB-07`) Na consulta de convites de plataforma, cada titular da permissão de incluir consultores visualiza somente os convites que ele próprio emitiu, sendo bloqueado o acesso a convites emitidos por outros titulares.
107. (`ARCH-001` / Princípio XX) As camadas de **Dados**, **Negócio** e **Apresentação** possuem responsabilidades e contratos claramente delimitados, nenhuma regra crítica de negócio, integridade ou segurança depende exclusivamente da Camada de Apresentação e mudanças exclusivamente visuais não provocam alterações injustificadas nas regras de negócio ou na arquitetura de dados.
108. (`ARCH-001` / Princípios II e XX) Cada camada arquitetural (`Dados`, `Negócio`, `Apresentação` e eventuais camadas intermediárias justificadas) é testável e verificada de forma independente, acompanhada de testes de contrato/interação entre camadas quando aplicável.
109. (`INC-004` / Princípios II, XIX e XX) Diante de falhas em qualquer componente, a investigação identifica a causa raiz e a camada responsável, corrige a causa raiz na camada responsável, justifica explicitamente eventuais alterações em outras camadas, demonstra preservação das responsabilidades arquiteturais (sem transferência indevida entre camadas nem refatoração generalizada) e valida com testes de regressão pertinentes.
110. (`PRES-001` / Princípio XXI) Entidades identificáveis por chave única (pessoas, clientes e jornadas) aparecem uma única vez nas listagens principais do respectivo contexto com situação atual e histórico resumido, apresentando o histórico completo disponível na visualização de detalhes conforme permissões, privacidade e retenção, sem eliminar histórico, inventar identidades/relações/estados de negócio nem substituir integridade ou autorização (ressalvadas interfaces dedicadas a eventos ou auditoria).
111. (`FR-035D`, `AMB-08`) A tela **Consultores** apresenta uma única listagem principal unificada (sem separar consultores cadastrados e convidados em listagens principais independentes), exibindo cada pessoa ou destinatário uma única vez segundo a chave aplicável (e-mail normalizado antes do cadastro; identificador único da pessoa após o cadastro) e a precedência puramente visual (`Consultor ativo/desativado` > `Convite pendente` > `Convite revogado/expirado mais recente`), com histórico resumido e ações compatíveis com a situação atual e as permissões efetivas do operador.
112. (`FR-035E`) A tela **Consultores** disponibiliza filtros por situação atual (ativos, desativados, convites pendentes, revogados e expirados), preservando filtros e paginação durante a navegação, sem exigir alterações no modelo de dados exclusivamente para atender à organização visual.
113. (`FR-035F`, `AMB-09`) A visualização de detalhes de cada item na tela **Consultores** exibe o histórico completo disponível exclusivamente dentro do escopo autorizado ao operador (convites apenas ao próprio emissor enquanto autorizado; desativações, reativações e justificativas apenas a titulares de desativar consultores; concessões e revogações de permissões apenas aos titulares da respectiva permissão), sem tokens brutos recuperáveis e respeitando privacidade e políticas de retenção.
114. (`FR-031G`, `AMB-10`) A operação **Convidar novamente** permite a consultor titular da permissão de incluir consultores emitir um novo convite individual para pessoa elegível com nova validade configurável, revogando atomicamente apenas eventual convite pendente anterior emitido pelo próprio operador, mantendo intacto o convite anterior caso a nova emissão falhe, preservando integralmente o histórico, exibindo o novo link individual para compartilhamento manual, mantendo o painel do novo link disponível após a emissão e sem enviar e-mails automaticamente (`DP-001`).
115. (`FR-031H`) A aplicação e os registros históricos diferenciam claramente **Gerar novo link** (sobre convite **Pendente**, mantendo sua validade original e invalidando o token anterior) de **Convidar novamente** (emissão de novo convite para pessoa elegível com nova validade e revogação atômica de eventual pendente anterior do próprio operador), impedindo reutilização de convites aceitos, revogados ou expirados e preservando o aceite como evento histórico imutável.
116. (`FR-031G` / concorrência) Operações concorrentes envolvendo **Convidar novamente** (simultânea a aceite, revogação, expiração, geração de novo link ou nova tentativa de convidar novamente para o mesmo destinatário) garantem atomicidade, impedem a coexistência de mais de um convite pendente ativo para o mesmo destinatário e preservam a integridade dos dados e do histórico.
117. (`AMB-08` / `FR-035D`) Pessoas ainda não cadastradas com múltiplos convites históricos são consolidadas provisoriamente pelo e-mail normalizado sem criação de identidade fictícia nem associação sem vínculo comprovado; após o aceite e cadastro, passam a ser consolidadas pelo identificador único da pessoa preservando vínculos históricos comprovados, sendo que a precedência de situação atual afeta exclusivamente a apresentação sem modificar estados armazenados nem exigir alteração do modelo de dados por razões visuais.
118. (`AMB-09` / `FR-035G`) Todos os consultores ativos conseguem consultar apenas nome e situação dos consultores cadastrados sem receber permissões administrativas nem acesso a clientes, jornadas ou demais dados privados; pessoas convidadas ainda não cadastradas permanecem visíveis exclusivamente ao respectivo emissor enquanto autorizado (`AMB-07`); resumos, contadores, filtros e detalhes consideram exclusivamente dados autorizados ao operador, com autorização aplicada pelas camadas de Negócio e Dados (inclusive diante de chamadas diretas).
119. (`AMB-09` / `FR-035F`) Tentativas de consulta ao histórico de convites por outro titular que não o emissor (ou após perda de autorização), às justificativas ou histórico de desativação/reativação por quem não possui a permissão de desativar consultores, ou ao histórico de concessão/revogação de uma permissão por quem não é titular da respectiva permissão são rejeitadas pelas camadas responsáveis sem vazamento de dados.
120. (`AMB-10` / `FR-031I`) A operação **Convidar novamente** é bloqueada para consultor ativo, para consultor desativado (exigindo reativação sem novo convite) e quando houver convite pendente emitido por outro operador (sem revelar informações privadas sobre o outro emissor); é permitida para convite revogado, convite expirado e convite pendente emitido pelo próprio operador (coexistindo com **Gerar novo link**), garantindo que falha na nova emissão nunca revogue indevidamente o convite pendente anterior.

## Critérios de sucesso mensuráveis

- **SC-001**: 100% dos cenários mínimos de aceitação possuem resultado esperado e evidência verificável.
- **SC-002**: 100% das tentativas negativas de autorização previstas nos cenários de teste são
  bloqueadas e registradas sem vazamento. Esta meta valida os cenários aprovados e não constitui
  garantia absoluta de inexistência de vulnerabilidades.
- **SC-003**: 100% das sessões independentes mantêm identidade e perfil associados aos contextos autorizados.
- **SC-004**: 100% dos dados sintéticos utilizados em testes não representam pessoas reais.
- **SC-005**: Pelo menos 90% dos participantes elegíveis concluem autenticação e acesso à jornada no primeiro uso.
- **SC-006**: Toda mensagem e interface internacionalizável utiliza recurso traduzível ou justificativa N/A.
- **SC-007**: 100% das revogações automáticas previstas nos testes preservam consultor cadastrado,
  participações legítimas e histórico.
- **SC-008**: 100% das tentativas de revogação em cascata e operações simultâneas mantêm estado
  íntegro e recuperável.
- **SC-009**: 100% das solicitações legítimas de exclusão completam ou retomam o processamento
  automatizado, sem intervenção manual regular.
- **SC-010**: 100% das solicitações indevidas ou fraudulentas de exclusão são bloqueadas.
- **SC-011**: Nenhum dado preservado após exclusão fica sem categoria, finalidade, fundamento
  ou condição definida pela política central.
- **SC-012**: O processo do último titular preserva pelo menos um titular autorizado antes da
  conclusão ou identifica explicitamente uma exceção aprovada.
- **SC-013**: 100% das estruturas testadas possuem no máximo um concedente ativo por consultor.
- **SC-014**: 100% das tentativas de dependência circular são rejeitadas.
- **SC-015**: 100% dos eventos de exclusão, desativação definitiva e revogação iniciam a
  revogação em cascata prevista.
- **SC-016**: 100% das revogações em cascata preservam cadastro, participações legítimas e histórico.
- **SC-017**: 100% das telas entregues ou adequadas no incremento utilizam Design Tokens centralizados e a paleta institucional aprovada, sem cores legadas dispersas fora da paleta ou dos estados funcionais.
- **SC-018**: 100% das telas avaliadas no incremento atendem aos critérios aplicáveis da WCAG 2.2 nível AA (contraste, navegação por teclado, foco visível e comunicação independente de cor), sem violações críticas ou sérias em verificação automatizada e revisão aplicável.
- **SC-019**: 100% dos recortes verticais aceitos possuem evidências rastreáveis, aprovação humana explícita registrada e delimitação clara frente às histórias de usuário e pendências remanescentes.
- **SC-020**: 100% dos encerramentos definitivos de incremento são precedidos de verificação de convergência integral frente à especificação, ao planejamento e às tarefas.
- **SC-021**: 100% das transições entre as cinco telas independentes da Área da Consultoria carregam dados sob demanda apenas da área ativa, preservam filtros relevantes, suportam paginação nas listagens aplicáveis e mantêm zero rolagem horizontal em largura útil de `360 px`.
- **SC-022**: 100% das gerações de novo link sobre convites pendentes invalidam imediatamente o token anterior, preservam integridade sob concorrência, não mantêm tokens brutos recuperáveis e preservam a imutabilidade histórica de convites aceitos, revogados ou expirados.
- **SC-023**: 100% dos cenários de teste das regras `RD01` a `RD14` passam com evidência verificável antes do aceite do recorte correspondente, mantendo independência entre as duas permissões adicionais.
- **SC-024**: 100% das ocorrências da Entrega 4.1A — falhas comprovadas `F01` a `F05` e comportamento `F06` (expiração com a página aberta validada sob controle de tempo) — têm causa raiz e camada responsável investigadas independentemente por revisão arquitetural proporcional (Constituição `1.4.0`) e testes de regressão cobrindo falha original, cenários relacionados e contratos afetados.
- **SC-025**: 100% das entregas e investigações de falhas evidenciam delimitação explícita entre as camadas de Dados, Negócio e Apresentação, testabilidade independente por camada afetada, correção na camada responsável pela causa raiz e justificativa técnica explícita para qualquer alteração em múltiplas camadas ou no modelo de dados.
- **SC-026**: 100% das listagens principais de entidades identificáveis por chave única (iniciando pela tela unificada **Consultores**) exibem cada entidade uma única vez com situação atual, resumo e filtros contextuais, preservando 100% do histórico disponível íntegro na visualização de detalhes segundo permissões, privacidade e retenção, sem alterações de armazenamento motivadas apenas por layout.
- **SC-027**: 100% das operações **Gerar novo link** e **Convidar novamente** respeitam sua semântica distinta (validade original preservada vs. novo convite com nova validade e revogação atômica de pendente anterior), mantêm atomicidade sob concorrência, mantêm o painel do novo link disponível após emissão sem tokens recuperáveis posteriormente e preservam integralmente o histórico sem envio automático de e-mails.

## Ocorrências da Entrega 4.1A (tratamento sob Constituição 1.4.0)

As ocorrências abaixo (falhas comprovadas `F01`–`F05` e comportamento `F06` validado sob controle de tempo) exigem **revisão arquitetural proporcional obrigatória orientada à camada responsável** (Princípios II, XIX e XX — Constituição `1.4.0`, `INC-004`). **Não se deve presumir que possuam a mesma causa raiz**; cada ocorrência deve ser investigada independentemente quanto à causa raiz, camada responsável, interações entre camadas, cenários correlatos da mesma classe e testes de regressão:

| ID | Ocorrência / Classificação | Critério verificável de correção e regressão |
|---|---|---|
| **F01** | *(Falha comprovada)* Rolagem horizontal indevida na Área da Consultoria em largura útil de `360 px`. | Eliminar overflow horizontal em `360 px` em toda a Área da Consultoria (incluindo cartões, cabeçalhos, badges, listas, botões, formulários e endereços longos), mantendo legibilidade WCAG 2.2 AA (`NFR-025`, `AC96`) com teste automatizado de regressão em viewport `360 px` sem mascaramento por `overflow-x-hidden` e validação visual. |
| **F02** | *(Falha comprovada)* Painel com link individual e botão de copiar permanece disponível após a revogação do convite correspondente. | Garantir que a revogação (ou invalidação equivalente, como conflito `409`, expiração confirmada ou geração de novo link) limpe/substitua imediatamente o link do convite invalidado na interface (`AC97`), impedindo cópia ou compartilhamento de link revogado, sem fechar link válido de outro convite, com testes de regressão para o caso original e cenários correlatos. |
| **F03** | *(Falha comprovada)* Mensagens de feedback de operações anteriores permanecem empilhadas, produzindo informações conflitantes ou desatualizadas. | Estabelecer ciclo de vida claro e não conflitante para banners de feedback nas operações de convites e demais áreas (`AC98`), evitando acúmulo contraditório de mensagens sucessivas sem ocultar erros ativos de operações concorrentes em segundo plano, com testes de regressão para sequências de ações e concorrência. |
| **F04** | *(Falha comprovada)* Processamento indefinido no aceite de convite utilizando e-mail incorreto. | Garantir que a rejeição por divergência de destinatário (`403 invitation_recipient_mismatch`) conclua o estado de carregamento sem travamento (inclusive sob `StrictMode`, reexecução de efeito ou encerramento de sessão), apresentando mensagem clara de bloqueio e ação de encerrar sessão sem exibir avisos conflitantes (`AC98`, `AC109`). |
| **F05** | *(Falha comprovada)* Mensagens contraditórias após aceite correto do convite individual. | Garantir transição consistente para a Área da Consultoria após `200 OK` no aceite, atualizando o estado de consultor e exibindo apenas a confirmação de aceite sem apresentar simultaneamente avisos de configuração inicial fechada/ausência do perfil Consultoria nem erros residuais de tentativas anteriores (`AC98`, `AC109`). |
| **F06** | *(Comportamento validado sob controle de tempo — defeito confirmado e corrigido em `4.1A`)* Painel de link individual durante a expiração do convite com a página aberta. | Validar com relógio controlado (sem espera real de `24 h`/`72 h` e sem alterar as opções de validade do usuário `24 h`, `72 h`, `168 h`, `720 h`) que, ao cruzar `expires_at` com a página aberta, o painel de link e o botão de copiar são ocultados automaticamente, o item na lista atualiza para `Expirado` sem botão de revogação e é exibido feedback não empilhado (`AC97`, `AC109`). |

## Dívidas do produto aprovadas

As dívidas abaixo foram formalmente postergadas por decisão humana em 2026-12-12 para acelerar a entrega de funcionalidades, **não** devem ser implementadas nesta etapa e **não** reduzem os controles de segurança/privacidade vigentes nem autorizam disponibilizar uma aplicação insegura a usuários reais:

| ID | Descrição | Condições na Experimentação Online Restrita | Critério de resolução e condição para disponibilização comercial |
|---|---|---|---|
| **DP-001** | Envio automático e reenvio de convites por e-mail. | Admitida entrega assistida por link individual seguro (`FR-031D`/`FR-031E`) exclusivamente entre pessoas autorizadas do desenvolvimento, sem exposição de tokens em logs ou repositório, mantendo validade, revogação e vínculo de destinatário. | Implementar envio/reenvio transacional minimizado (`PRIV-008`, `NFR-004`, `NFR-020`), com testes de falha/retentativa sem exposição de segredos e aprovação humana; eventual manutenção de entrega manual na abertura comercial exige decisão humana expressa. |
| **DP-002** | Revisão e aprimoramento da política de segurança das senhas. | Mantidos integralmente os controles atuais (hash seguro sem texto puro `NFR-010`, transporte protegido `NFR-008`, bloqueio de cadastro espontâneo `FR-008`, contas individuais revogáveis e ausência de dados comerciais/usuários externos). **Atenção constitucional (Princípios V e XVII)**: não libera acesso a usuários reais externos sem avaliação prévia de suficiência. | Definir e aprovar política formal de senhas (comprimento mínimo, entropia/bloqueio de senhas comprometidas e proteção contra força bruta/rate limiting), implementar validações e testes negativos correspondentes e aprovar revisão de segurança antes de qualquer abertura comercial ou a usuários reais externos. |

## Decisões pendentes de esclarecimento

### Decisões necessárias antes do planejamento técnico

1. Detalhes técnicos de segurança e implementação do procedimento de sucessão.
2. Mecanismos seguros de transição, recuperação e proteção dos estados da exclusão.
3. Como tratar o período e o estado intermediário entre solicitação de exclusão confirmada
   e conclusão integral do processamento.
4. **SUC-01 — Limite, validade e cancelamento do convite excepcional de sucessão (`FR-036D`)** *(gate específico para planejamento/implementação de US10 — Sucessão; não bloqueia o planejamento de Área da Consultoria, convites de plataforma nem desativação/reativação de consultores)*: definir quantos convites excepcionais podem existir pendentes simultaneamente por permissão em sucessão (ex.: no máximo um pendente por vez), prazo máximo de validade e invalidação imediata caso o titular desista/cancele sua saída antes do aceite, impedindo uso como convite ordinário disfarçado.
5. **SUC-02 — Vínculo atômico entre aceite do convite excepcional e efetivação da saída do emissor (`FR-036D`)** *(gate específico para US10)*: definir se o aceite do convite excepcional efetiva a saída/desativação ou o ingresso no fluxo irreversível de exclusão do titular anterior de forma atomicamente vinculada (ou qual tratamento aplicar caso a saída/exclusão do emissor falhe ou seja cancelada após o aceite do sucessor, para evitar burla de `FR-008`/`FR-009`).
6. **SUC-03 — Verificação reforçada de legitimidade e escopo mínimo do sucessor excepcional (`FR-034A`, `FR-036D`)** *(gate específico para US10)*: confirmar quais mecanismos adicionais de verificação de identidade/autenticação recente do último titular e do sucessor serão exigidos no convite excepcional (para prevenir tomada de controle de conta do último titular) e confirmar que o sucessor excepcional recebe exclusivamente o cadastro de consultor + a permissão específica sucedida (sem clientes, jornadas ou a outra permissão adicional).

*(Nota: as ambiguidades `AMB-01` a `AMB-07` foram deliberadas e incorporadas em 2026-12-12 em `FR-031C`, `FR-036A` a `FR-036F` e `AC100` a `AC106`; as ambiguidades `AMB-08` a `AMB-10` foram integralmente deliberadas e incorporadas em 2026-12-12 em `FR-031G`, `FR-031I`, `FR-035D`, `FR-035F`, `FR-035G` e `AC111`, `AC113`, `AC114`, `AC117` a `AC120`. Nenhum marcador `[NEEDS CLARIFICATION]` permanece pendente na especificação.)*

### Condições obrigatórias antes da publicação

1. Aprovação da política central de retenção para todas as categorias exigidas, incluindo
   períodos, fundamentos, exceções, anonimização e descarte seguro.
2. Aprovação dos procedimentos excepcionais de exclusão, indisponibilidade e sucessão.
3. Tratamento aprovado da situação excepcional sem outro consultor cadastrado ou elegível.
4. Verificação da proteção de dados em serviços externos e backups.
5. Evidência de testes automatizados para revogação em cascata, exclusão, sucessão,
   concorrência e recuperação de falhas.
6. Resolução formal das dívidas do produto aprovadas `DP-001` (envio/reenvio automático de convites por e-mail, ou aprovação explícita de alternativa) e `DP-002` (revisão e aprimoramento da política de segurança das senhas) antes da disponibilização comercial ou abertura a usuários reais externos.

## Fora do escopo

- Facilitador Digital funcional.
- Integração com modelos de inteligência artificial.
- Preparação metodológica das jornadas.
- Descoberta, levantamento, consolidação e votação.
- Validação e identificação de oportunidades de IA.
- Curadoria e mapas de fluxo de valor.
- Mapas de oportunidades de IA e mapas integrados.
- Comercialização, cobrança e assinaturas.
- Perfis de acesso personalizados.

Nenhuma decisão deste incremento poderá impedir a implementação futura dessas capacidades.
