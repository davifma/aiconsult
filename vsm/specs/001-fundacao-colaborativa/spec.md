# Especificação da Fundação Colaborativa da Plataforma VSM

**Branch da funcionalidade**: não criada

**Created**: 2026-12-09

**Status**: Aprovada pelo responsável pelo produto para planejamento técnico (condições futuras de publicação permanecem pendentes)

**Input**: Incremento 01 - Fundação Colaborativa da Plataforma VSM

**Emenda transversal (Constituição 1.2.0)**: 2026-12-10 — incorporação dos requisitos transversais dos Princípios XVIII e XIX, preservando integralmente requisitos, identificadores, decisões de negócio, evidências e aceites anteriores.

**Sincronização constitucional (Constituição 1.3.0)**: 2026-12-11 — alinhamento aos Princípios II e XIX quanto à obrigatoriedade de revisão arquitetural proporcional diante de falhas (`INC-004`), sem alterar requisitos funcionais, regras de negócio, critérios de aceitação aprovados ou evidências históricas anteriores.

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
| INC-004 | Revisão arquitetural obrigatória e proporcional diante de falhas (Princípios II e XIX — Constituição 1.3.0), sem exigir refatoração sem justificativa técnica | Aplicável | Toda falha identificada (desenvolvimento, testes automatizados/exploratórios, Code Review ou uso) em qualquer componente passa pelos 8 passos de revisão arquitetural proporcional, vedado o acúmulo de correções pontuais sem avaliação arquitetural e reconhecida a insuficiência isolada de testes automatizados para comprovar consistência arquitetural | Testes de regressão para a falha original e cenários relacionados + registro das decisões arquiteturais e evidências de validação |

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

## Decisões pendentes de esclarecimento

### Decisões necessárias antes do planejamento técnico

1. Detalhes técnicos de segurança e implementação do procedimento de sucessão.
2. Mecanismos seguros de transição, recuperação e proteção dos estados da exclusão.
3. Como tratar o período e o estado intermediário entre solicitação de exclusão confirmada
   e conclusão integral do processamento.

### Condições obrigatórias antes da publicação

1. Aprovação da política central de retenção para todas as categorias exigidas, incluindo
   períodos, fundamentos, exceções, anonimização e descarte seguro.
2. Aprovação dos procedimentos excepcionais de exclusão, indisponibilidade e sucessão.
3. Tratamento aprovado da situação excepcional sem outro consultor cadastrado ou elegível.
4. Verificação da proteção de dados em serviços externos e backups.
5. Evidência de testes automatizados para revogação em cascata, exclusão, sucessão,
   concorrência e recuperação de falhas.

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
