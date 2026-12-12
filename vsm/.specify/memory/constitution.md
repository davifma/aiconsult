<!--
Sync Impact Report
- Version change: 1.3.0 -> 1.4.0 (MINOR: incorporação dos Princípios XX e XXI e complementação dos Princípios II e XIX com arquitetura em camadas, revisão arquitetural orientada à camada responsável e independência contextual da apresentação)
- Modified principles:
  - II. Verificação orientada por testes (complementado com testabilidade independente por camada, validação de contratos entre camadas e regressão na camada responsável pela causa raiz)
  - XIX. Aceite Incremental e Continuidade do Desenvolvimento (complementado na subseção "Revisão arquitetural obrigatória diante de falhas" com identificação da camada responsável, avaliação de contratos entre camadas, justificativa explícita para alterações em múltiplas camadas, demonstração de preservação das responsabilidades arquiteturais e proporcionalidade sem refatoração generalizada)
  - Demais 17 princípios (I, III–XVIII) preservados integralmente sem alteração
- Added sections:
  - XX. Separação de responsabilidades e arquitetura em camadas (Camada de Dados, Camada de Negócio, Camada de Apresentação e 13 diretrizes obrigatórias)
  - XXI. Independência e organização contextual da apresentação (11 diretrizes obrigatórias)
- Removed sections: nenhuma
- Templates and governance docs synchronized:
  - AGENTS.md
  - .specify/templates/overrides/spec-template.md
  - .specify/templates/overrides/plan-template.md
  - .specify/templates/overrides/tasks-template.md
  - .specify/templates/overrides/checklist-template.md
- Follow-up TODOs:
  - Sincronizar posteriormente (quando autorizado pelo responsável pelo produto) os artefatos ativos do incremento 001-fundacao-colaborativa (spec.md, plan.md, tasks.md, data-model.md, contracts/traceability-matrix.md, contracts/test-strategy.md, checklists/requirements.md, risks-and-decisions.md) e os documentos de continuidade (HANDOFF.md, TEST-STATUS.md, TECHNICAL-DEBT.md) com a Constituição 1.4.0, sem alterar código de aplicação, banco de dados, aceites humanos ou contagem de tarefas concluídas nesta etapa.
  - Preservar este Sync Impact Report para revisão humana da emenda (removível antes do commit definitivo, se desejado).
-->

# Constituição da Plataforma VSM

## Propósito do produto

A plataforma VSM é uma solução de consultoria agêntica destinada ao mapeamento colaborativo de fluxos de valor e à identificação de oportunidades de utilização de inteligência artificial, com a participação ativa de um Facilitador Digital.

O produto deve empoderar pessoas, tornar processos visíveis e apoiar decisões humanas.
O português brasileiro será o idioma inicial e padrão das interfaces e comunicações,
respeitando a preferência de idioma dos usuários e a internacionalização da plataforma.
A documentação de desenvolvimento e as especificações permanecerão inicialmente em
português brasileiro. O código-fonte poderá utilizar inglês.
Esse padrão não limita a capacidade futura de internacionalizar o produto conforme o
princípio XVI.

## Princípios fundamentais

### I. Especificação antes da implementação
Toda funcionalidade deve começar com uma especificação escrita que defina intenção,
cenários de aceitação, restrições e resultados mensuráveis. A implementação deve
permanecer rastreável à especificação, e mudanças de escopo não documentadas não podem
prosseguir. Esse princípio mantém as alterações intencionais e auditáveis.

As especificações devem considerar internacionalização, privacidade e proteção de dados
desde o início. Nenhuma especificação ou implementação pode introduzir impedimentos
estruturais à adição de idiomas ou às proteções obrigatórias.

### II. Verificação orientada por testes
Mudanças comportamentais devem ser acompanhadas por testes que falhem antes da
implementação e passem depois dela. Os testes devem cobrir cenários de aceitação e
casos-limite relevantes, e uma mudança não deve ser considerada concluída enquanto a
verificação direcionada falhar.

A aprovação de testes automatizados, isoladamente, NÃO comprova a consistência
arquitetural da solução. Cada camada arquitetural (Dados, Negócio, Apresentação e eventuais
camadas intermediárias tecnicamente justificadas) DEVE ser testável de forma independente,
incluindo a verificação dos contratos e interações entre camadas quando aplicável. Diante de
qualquer falha identificada, os testes de regressão DEVEM cobrir a correção na camada
responsável pela causa raiz, os cenários relacionados da mesma classe de problema e a
preservação das responsabilidades arquiteturais previstas nos Princípios XIX e XX.

### III. Mudanças pequenas, independentes e revisáveis
A implementação deve preferir a menor mudança coerente que satisfaça a especificação.
Módulos e funcionalidades devem possuir responsabilidades claras e permanecer
independentemente compreensíveis e testáveis. Edições não relacionadas, abstrações
especulativas e migrações fora da especificação devem ser excluídas.

### IV. Observabilidade e qualidade diagnóstica
Comportamentos visíveis, falhas operacionais e transições importantes de estado devem
fornecer diagnóstico suficiente para identificar causa e impacto. Logs e mensagens de
erro devem ser acionáveis e não podem expor segredos, dados pessoais, dados sensíveis
ou outras informações confidenciais. A rastreabilidade deve ser suficiente para operação
e auditoria sem coletar ou revelar dados além do necessário.

### V. Segurança e confiabilidade por projeto
A implementação deve aplicar privilégio mínimo, validar entradas externas, proteger
credenciais e evitar padrões inseguros. O tratamento de erros deve ser explícito, e os
caminhos de falha devem preservar a integridade dos dados e oferecer recuperação segura
e compreensível.

Privacy by Design, Privacy by Default e Security by Design são requisitos obrigatórios
desde o primeiro incremento. Dados pessoais e corporativos confidenciais devem ser
protegidos em trânsito, armazenamento, backups, exportações, arquivos temporários e
integrações externas.

### VI. Colaboração desde a fundação
O produto deve considerar desde o primeiro incremento três perfis obrigatórios de
acesso: Consultoria, Governança e Operacional. Arquitetura,
autenticação, persistência e autorização devem contemplar os três perfis desde o início.

O sistema deve suportar múltiplos clientes, jornadas e participantes, com isolamento de
dados entre clientes e permissões vinculadas à participação em cada jornada.

### VII. Facilitador Digital como componente central
O Facilitador Digital não pode ser tratado como um chatbot complementar. Ele deve
participar ativamente das jornadas, orientar participantes, interpretar contribuições,
preencher formulários, manipular representações visuais e apoiar consolidações,
respeitando permissões e regras de negócio.

O Facilitador Digital deve estar acessível em todas as etapas, inclusive na consulta aos
mapas finais. A interface deve preservar a denominação Facilitador Digital.

O Facilitador Digital deve ser preparado para operar em diferentes idiomas, respeitando
o idioma configurado por cada usuário, preservar o significado dos conceitos metodológicos
e permitir a participação de pessoas com idiomas diferentes em uma mesma jornada.

### VIII. Controle compartilhado entre humanos e IA
Os participantes devem poder assumir e devolver o controle ao Facilitador Digital.
Enquanto a IA estiver executando alterações, a tomada de controle humano deve permanecer
bloqueada. O envio de uma mensagem deve devolver o controle ao Facilitador Digital.

As alterações realizadas pela IA devem ser validadas pelo backend, respeitar permissões,
preservar a integridade dos dados e possuir mecanismos de recuperação em caso de falha.
A conclusão das etapas deve respeitar critérios de aceitação e estados válidos da jornada.

### IX. Independência de fornecedores de IA
A arquitetura deve permitir diferentes fornecedores e modelos de linguagem, comerciais
e gratuitos, sem dependência estrutural de um único fornecedor. A seleção de modelos
deve ser configurável, e as credenciais devem permanecer protegidas no backend.

O consumo e os custos de utilização devem ser rastreáveis. Nenhuma substituição
automática de modelo pode gerar custos não autorizados.

A integração com provedores de IA deve impedir o envio de credenciais e segredos,
aplicar controle explícito ao compartilhamento de informações confidenciais e minimizar,
anonimizar ou pseudonimizar dados sempre que possível sem comprometer a finalidade legítima.

### X. Integridade metodológica
O produto deve contemplar duas jornadas integradas:

1. Mapeamento colaborativo do fluxo de valor atual.
2. Identificação de oportunidades de utilização de IA.

A segunda jornada deve respeitar os conceitos do Alpha proMpto disponíveis em
https://davifma.github.io/prompto/conceitos/jornada/ e
https://davifma.github.io/prompto/tipos-de-prompt/.
Os tipos de uso são Tarefeiro, Conselheiro e Criativo.

A identificação de oportunidades deve identificar possibilidades sem antecipar o desenho
da solução futura. A possibilidade de delegação completa deve considerar a tolerância a
erros e suas consequências. Erros com consequências inaceitáveis impedem a indicação de
possibilidade de delegação completa à IA. A tolerância a erros, isoladamente, não é
suficiente para recomendar a delegação completa. Nenhum nível ou percentual de delegação
pode ser inventado.

### XI. Inteligência coletiva
Participantes da Governança e participantes do perfil Operacional devem possuir o mesmo
peso na identificação de oportunidades. As contribuições devem ser realizadas
individualmente, sem influência das respostas dos demais participantes durante a coleta.

A consolidação deve considerar contribuições distintas, agrupar equivalências semânticas
e preservar a rastreabilidade das contribuições originais. A vocação de cada etapa deve
ser determinada pela quantidade de contribuições distintas de cada tipo de uso.

A curadoria da Consultoria deve ser configurável. A Consultoria autorizada deve ter acesso
à autoria das contribuições, à rastreabilidade das informações originais e à identificação
dos participantes responsáveis pelas contribuições. Os mapas finais disponibilizados à
Consultoria não devem anonimizar essa autoria.

Os mapas disponibilizados aos perfis Governança e Operacional devem apresentar resultados
consolidados e anonimizados quanto à autoria das contribuições. Essa diferenciação deve
ser respeitada nas interfaces, relatórios, documentos exportados e demais representações
dos resultados.

A proteção da autoria deve ser garantida pelo controle efetivo de acesso aos dados, e não
apenas pela ocultação visual das informações. A identificação da autoria pela Consultoria
não autoriza a exposição de credenciais, segredos ou dados pessoais desnecessários à
atividade de consultoria.

A coleta individual e a ausência de influência das respostas dos demais participantes
durante a coleta devem ser preservadas. Conteúdos originais devem ser preservados antes
de traduções ou resumos. A autoria deve ser tratada como dado protegido e somente
disponibilizada às pessoas e aos serviços expressamente autorizados.

### XII. Visibilidade e integridade dos resultados
O produto deve disponibilizar três representações complementares:

1. Mapa do fluxo de valor.
2. Mapa de oportunidades de IA.
3. Mapa integrado do fluxo de valor e das oportunidades de IA.

As representações devem utilizar a mesma fonte de dados, evitando duplicação e divergência
de informações. Resultados aprovados devem ser protegidos contra alterações não
autorizadas. A reabertura de etapas deve ser controlada e rastreável.

Os mapas finais devem aplicar a visibilidade da autoria conforme o princípio XI: autoria
identificável para a Consultoria autorizada e autoria anonimizada nos mapas de Governança
e Operacional. Essa regra deve ser aplicada na interface, em relatórios, exportações e
demais representações dos resultados.

### XIII. Experiência centrada no humano
As interfaces devem priorizar clareza, acessibilidade, consistência visual e simplicidade
de utilização. O produto deve ser utilizável por pessoas sem conhecimento técnico em
inteligência artificial ou mapeamento de processos. A complexidade tecnológica deve ser
abstraída sempre que possível.

O Protótipo 13 será uma referência funcional e visual, não necessariamente uma base de
código.

As interfaces devem suportar internacionalização desde o início, incluindo textos,
mensagens, validações, notificações, convites, relatórios e documentos exportados,
com formatos regionais de datas, horários, números e moedas e suporte a fusos horários.

### XIV. Sustentabilidade econômica
O desenvolvimento e a validação do MVP devem priorizar tecnologias abertas, ferramentas
gratuitas e serviços com planos gratuitos. Custos inevitáveis, especialmente relacionados
ao consumo de modelos de IA, devem ser explicitados e controlados.

Nenhum serviço pago pode ser contratado automaticamente.

### XV. Desenvolvimento incremental orientado por especificações
Cada incremento deve possuir especificação aprovada pelo responsável pelo produto,
critérios de aceitação verificáveis, planejamento técnico, implementação, testes e
possibilidade de experimentação.

O agente de desenvolvimento não pode inventar requisitos, alterar decisões metodológicas
ou ampliar o escopo sem aprovação. Ambiguidades relevantes devem ser apresentadas ao
responsável pelo produto antes da implementação. Deve existir rastreabilidade entre
requisitos, implementação e testes.

Planejamentos, implementações e testes de cada incremento devem considerar requisitos
de internacionalização e privacidade. Incrementos não podem postergar mecanismos
fundamentais de proteção de dados sob a justificativa de serem incrementos iniciais ou MVP.

### XVI. Internacionalização desde a concepção
A plataforma deve ser concebida e implementada com suporte à internacionalização (i18n)
desde o primeiro incremento. O português brasileiro será o idioma inicial e padrão, sem
constituir limitação estrutural para a inclusão de outros idiomas.

A arquitetura deve permitir a inclusão de novos idiomas sem alterações nas regras de
negócio ou reimplementação das funcionalidades existentes. A separação entre textos
traduzíveis e código funcional é obrigatória.

Interfaces, mensagens, validações, notificações, convites, relatórios e documentos
exportados devem ser internacionalizáveis. A plataforma deve suportar formatos regionais
de datas, horários, números e moedas, diferentes fusos horários e caracteres Unicode.

Cada usuário deve poder configurar seu idioma. O Facilitador Digital deve estar preparado
para interagir em diferentes idiomas e participar de jornadas com pessoas que utilizam
idiomas diferentes.

O conteúdo original das contribuições deve ser preservado, mesmo quando houver tradução.
Traduções devem preservar o significado dos conceitos metodológicos. Quando uma tradução
não estiver disponível, a plataforma deve utilizar mecanismos de fallback definidos.
A disponibilização efetiva de idiomas adicionais poderá ocorrer incrementalmente, mas
nenhum incremento poderá introduzir impedimentos estruturais à internacionalização.

As especificações, planejamentos técnicos, implementações e testes devem considerar este
princípio como requisito transversal.

### XVII. Privacidade e proteção de dados desde a concepção
A plataforma deve adotar os princípios de Privacy by Design, Privacy by Default e
Security by Design desde o primeiro incremento.

Credenciais, dados pessoais, dados pessoais sensíveis e informações corporativas
confidenciais devem permanecer protegidos durante todo o seu ciclo de vida.

São obrigatórios:

1. Coleta e tratamento apenas dos dados necessários para finalidades legítimas e definidas.
2. Proteção de dados em trânsito e em armazenamento.
3. Armazenamento seguro de credenciais, tokens e chaves de API.
4. Proibição de armazenamento de senhas em texto puro.
5. Proibição de exposição de credenciais em código-fonte, interfaces, logs, relatórios ou
   comunicações com modelos de IA.
6. Controle de acesso baseado no menor privilégio.
7. Isolamento efetivo dos dados entre clientes e jornadas.
8. Anonimização dos dados sempre que a identificação individual não for necessária.
9. Pseudonimização ou mascaramento quando a rastreabilidade individual precisar ser preservada.
10. Proteção dos mecanismos que relacionam identificadores pseudonimizados às identidades
    originais.
11. Preservação da autoria das contribuições exclusivamente nos contextos e para os
    participantes expressamente autorizados.
12. Anonimização dos resultados coletivos apresentados aos perfis Governança e
    Operacional, conforme as regras metodológicas da plataforma. Os mapas finais da
    Consultoria autorizada podem preservar a identificação da autoria, com acesso controlado.
13. Minimização, anonimização ou pseudonimização das informações enviadas a provedores de
    inteligência artificial.
14. Bloqueio do envio de credenciais e segredos aos modelos de inteligência artificial.
15. Controle explícito do compartilhamento de informações confidenciais com serviços externos.
16. Proibição de dados pessoais reais em ambientes de desenvolvimento e testes, salvo
    necessidade excepcional devidamente autorizada e protegida.
17. Políticas de retenção, exclusão e descarte seguro de dados.
18. Preparação para atendimento aos direitos dos titulares de dados pessoais.
19. Rastreabilidade de acessos e operações relevantes, sem exposição desnecessária de dados
    pessoais.
20. Proteção equivalente para backups, exportações, arquivos temporários e integrações externas.
21. Conformidade com a LGPD e preparação para legislações aplicáveis em outras jurisdições.

A anonimização não deve inviabilizar autenticação, controle de acesso ou rastreabilidade
legítima. Quando a identificação for necessária, os dados devem permanecer protegidos e
acessíveis exclusivamente a pessoas e serviços autorizados.

As medidas de proteção devem considerar riscos de reidentificação, inclusive pela combinação
de informações aparentemente anônimas. Nenhum incremento pode postergar mecanismos fundamentais
de proteção de dados sob a justificativa de se tratar de um MVP.

### XVIII. Identidade Visual e Coerência Semântica
A plataforma DEVE possuir uma identidade visual institucional consistente, acessível,
centralizada e semanticamente significativa.

#### Identidade cromática
A paleta institucional é composta pelas seguintes cores e seus respectivos significados:

| Conceito | Cor | Código hexadecimal |
|---|---|---|
| Gestão e Governança | Azul | #3997F0 |
| Criatividade | Amarelo | #FACC15 |
| Tarefas | Cinza | #808080 |
| Educação | Branco | #FFFFFF |
| Pessoas | Laranja | #F97316 |

O azul `#3997F0` é a cor institucional principal da plataforma.

As cores DEVEM preservar seus significados em todas as funcionalidades, interfaces, mapas,
gráficos, relatórios, documentos e exportações.

Os tipos de uso de IA definidos pelo Alpha proMpto DEVEM respeitar a seguinte associação
cromática:

- Tarefeiro: cinza.
- Conselheiro: azul.
- Criativo: amarelo.

A associação cromática NÃO implica que todos os elementos de uma determinada área ou perfil
devam utilizar exclusivamente uma única cor.

#### Design System
A plataforma DEVE possuir um Design System compartilhado, desenvolvido incrementalmente
conforme as necessidades reais das funcionalidades.

O Design System DEVE contemplar:

- Design Tokens centralizados.
- Paleta institucional e variantes funcionais.
- Tipografia e hierarquia visual.
- Espaçamentos e alinhamentos.
- Componentes reutilizáveis.
- Iconografia.
- Formulários e mensagens.
- Estados de interação.
- Representações gráficas.
- Responsividade.
- Acessibilidade.

As cores, os espaçamentos e os demais atributos visuais DEVEM ser centralizados sempre que
tecnicamente aplicável, evitando valores dispersos e inconsistentes nos componentes.

Novas funcionalidades DEVEM reutilizar e evoluir o Design System existente.

Não devem ser desenvolvidos antecipadamente componentes sem necessidade funcional identificada.

#### Acessibilidade e usabilidade
A plataforma DEVE atender aos critérios aplicáveis da WCAG 2.2 nível AA.

A identidade visual NÃO DEVE comprometer a legibilidade, o contraste, a navegação por teclado,
a compreensão das informações ou a usabilidade.

Variações de luminosidade, saturação, transparência e contraste são permitidas para garantir
acessibilidade, preservando as cores institucionais originais como referência.

A cor NÃO DEVE ser o único recurso utilizado para comunicar significado, classificação, estado
ou disponibilidade.

As cores semânticas institucionais DEVEM ser diferenciadas das cores utilizadas para comunicar
estados funcionais, como sucesso, erro, alerta, informação e indisponibilidade.

#### Governança da identidade visual
Alterações na paleta institucional ou nos significados atribuídos às cores exigem aprovação
explícita do responsável pelo produto.

As especificações, os planejamentos, as tarefas e os testes DEVEM contemplar os requisitos de
identidade visual e acessibilidade sempre que aplicáveis.

A identidade visual DEVE evoluir de maneira consistente em todos os perfis, idiomas, jornadas
e funcionalidades da plataforma.

### XIX. Aceite Incremental e Continuidade do Desenvolvimento
O desenvolvimento DEVE ser orientado por especificações, entregas verticais incrementais,
ciclos de feedback e evidências verificáveis.

#### Utilização do Spec Driven Development
As nove skills oficiais do Spec Kit DEVEM ser priorizadas sempre que existir uma skill
correspondente à atividade realizada.

ProMpts diretos podem ser utilizados para atividades complementares não contempladas pelas
skills oficiais.

As skills oficiais NÃO DEVEM ser modificadas para acomodar procedimentos particulares do
produto.

Não será criada uma skill personalizada de aceite incremental.

#### Entregas incrementais
Cada incremento DEVE ser dividido, sempre que viável, em recortes verticais pequenos,
coerentes, testáveis e perceptíveis pelo usuário.

A ordem de implementação pode ser ajustada para antecipar a entrega de valor, preservando as
dependências técnicas, os requisitos aprovados, a segurança e a integridade do produto.

O desenvolvimento DEVE respeitar o ciclo test-first estabelecido na Constituição.

#### Aceite e evidências
Cada recorte funcional DEVE possuir critérios de aceite identificáveis e evidências
proporcionais ao seu escopo.

O aceite DEVE considerar:

- Requisitos e critérios de aceitação aplicáveis.
- Tarefas efetivamente concluídas.
- Evidências dos testes automatizados.
- Evidências dos testes manuais aplicáveis.
- Limitações e pendências conhecidas.
- Aprovação humana explícita.

O agente NÃO DEVE declarar o aceite humano em nome do responsável pelo produto.

O aceite de um recorte funcional NÃO implica automaticamente a conclusão integral de uma
história de usuário, fase ou incremento.

Testes anteriormente aprovados NÃO DEVEM ser repetidos sem justificativa técnica, necessidade
de regressão ou alteração relevante no comportamento validado.

#### Proporcionalidade
As pendências DEVEM ser classificadas em:

1. Impedimentos reais para a entrega atual.
2. Dívidas técnicas que permitem a continuidade.
3. Requisitos obrigatórios antes da publicação.

Pendências que não comprometam a entrega atual NÃO DEVEM impedir injustificadamente o
desenvolvimento de novas funcionalidades.

Essa classificação NÃO autoriza o descumprimento dos requisitos constitucionais aplicáveis ao
ambiente e ao escopo em execução.

#### Revisão arquitetural obrigatória diante de falhas
Sempre que uma falha for identificada, independentemente de sua origem ou severidade, toda
investigação e correção DEVE:

1. Reproduzir e contextualizar a falha.
2. Investigar sua causa raiz.
3. Identificar a camada arquitetural responsável pela causa raiz, considerando que a camada
   em que a falha se manifesta não determina necessariamente onde sua causa raiz está
   localizada.
4. Revisar a arquitetura do componente afetado, suas dependências, os contratos e as
   interações entre camadas.
5. Identificar outras manifestações possíveis da mesma classe de problema.
6. Avaliar se a arquitetura existente favorece a recorrência de falhas.
7. Definir e aplicar uma solução que corrija a causa raiz na camada responsável, justificando
   explicitamente quaisquer alterações necessárias em outras camadas e demonstrando a
   preservação das responsabilidades arquiteturais.
8. Implementar e executar testes de regressão pertinentes para a falha original, os cenários
   relacionados e os contratos entre camadas afetados.
9. Registrar as decisões arquiteturais, as justificativas por camada afetada e as evidências
   de validação.

A revisão arquitetural é obrigatória; a refatoração não. A revisão arquitetural DEVE ser
ampla o suficiente para compreender o problema, mas a intervenção DEVE ser proporcional à
causa identificada, à complexidade e ao impacto da falha. Revisão arquitetural NÃO significa
autorização para refatoração generalizada.

Uma correção localizada é aceitável quando a revisão demonstrar que a arquitetura existente é
adequada. É vedado acumular correções pontuais sem avaliar suas consequências arquiteturais
ou transferir indevidamente responsabilidades entre camadas como estratégia para contornar
falhas.

A aprovação de testes automatizados, isoladamente, NÃO comprova a consistência arquitetural da
solução.

Esta regra aplica-se a todos os componentes da solução — incluindo frontend, backend, banco de
dados, integrações, segurança, infraestrutura e agentes de IA — e às falhas identificadas
durante desenvolvimento, testes automatizados, testes exploratórios, Code Review e utilização
do produto.

#### Continuidade independente do agente
O repositório versionado DEVE ser a fonte de verdade do desenvolvimento.

A continuidade NÃO DEVE depender exclusivamente do histórico de conversas de um agente de IA.

Os documentos `AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md` e `TECHNICAL-DEBT.md` DEVEM ser
mantidos atualizados conforme suas respectivas finalidades, sem substituir ou contradizer os
artefatos oficiais do Spec Kit.

Os registros DEVEM permitir a continuidade do desenvolvimento por outros agentes ou
profissionais, preservando as decisões, especificações, tarefas, evidências, aceites e
pendências.

#### Convergência e versionamento
A convergência integral DEVE ser avaliada antes do encerramento definitivo de cada incremento,
utilizando a skill oficial correspondente.

O aceite incremental NÃO substitui a convergência integral.

O aceite funcional, o versionamento, a aprovação do pipeline de integração contínua e a
autorização de publicação DEVEM ser tratados como eventos distintos.

### XX. Separação de responsabilidades e arquitetura em camadas
O sistema DEVE possuir, obrigatoriamente, uma arquitetura com pelo menos três camadas de
responsabilidades distintas.

#### Camada de Dados
Responsável pela persistência, integridade, relacionamentos, consistência, segurança e
recuperação dos dados.

#### Camada de Negócio
Responsável pelas regras de negócio, processos, fluxos, validações, autorizações e
orquestração das operações.

#### Camada de Apresentação
Responsável pela interação com o usuário, organização das informações, navegação,
acessibilidade, responsividade e representação visual dos estados do sistema.

#### Diretrizes obrigatórias
1. As camadas DEVEM possuir responsabilidades claramente delimitadas e contratos de
   comunicação bem definidos.
2. Camadas intermediárias adicionais poderão existir quando tecnicamente justificadas.
3. Cada camada DEVE ser testável independentemente.
4. Falhas exclusivamente relacionadas à apresentação DEVEM ser corrigidas na camada de
   apresentação.
5. Falhas de processos, regras de negócio e orquestração DEVEM ser corrigidas nas camadas
   intermediárias responsáveis.
6. A arquitetura de dados somente DEVERÁ ser alterada quando houver uma necessidade efetiva
   relacionada aos dados, à sua integridade, persistência, segurança ou estrutura.
7. A camada em que uma falha se manifesta não determina necessariamente a camada em que sua
   causa raiz está localizada.
8. A revisão arquitetural obrigatória DEVE identificar a camada responsável pela causa raiz
   antes de definir a estratégia de correção.
9. Alterações em múltiplas camadas exigem justificativa técnica explícita para cada camada
   afetada.
10. É vedada a transferência indevida de responsabilidades entre camadas como estratégia para
    contornar falhas.
11. Alterações em uma camada DEVEM preservar, sempre que possível, os contratos e o
    funcionamento das demais.
12. Nenhuma regra crítica de negócio, integridade ou segurança poderá depender exclusivamente
    da camada de apresentação.
13. Mudanças exclusivamente visuais NÃO DEVEM provocar alterações injustificadas nas regras
    de negócio ou na arquitetura de dados.

### XXI. Independência e organização contextual da apresentação
A camada de apresentação DEVE possuir independência em relação à estrutura de armazenamento
dos dados e à implementação das regras de negócio.

#### Diretrizes obrigatórias
1. As informações DEVEM ser organizadas segundo o contexto e as necessidades do usuário, e
   não segundo a estrutura de armazenamento.
2. Entidades identificáveis por uma chave única, incluindo pessoas, clientes e jornadas,
   DEVEM aparecer uma única vez nas listagens principais do respectivo contexto.
3. A apresentação principal DEVE privilegiar a situação atual, as informações relevantes e o
   histórico resumido da entidade.
4. O histórico completo disponível DEVE ser apresentado na visualização de detalhes,
   respeitando as permissões de acesso, a privacidade e as políticas de retenção.
5. Filtros, agrupamentos, ordenações e consolidações DEVEM ser responsabilidades da
   apresentação e dos mecanismos de consulta que a atendem.
6. A organização visual NÃO DEVE determinar a estrutura de armazenamento dos dados.
7. Mudanças exclusivamente relacionadas à apresentação NÃO DEVEM provocar alterações
   desnecessárias no modelo de dados ou nas regras de negócio.
8. A consolidação visual NÃO DEVE eliminar registros históricos, comprometer a
   rastreabilidade ou substituir mecanismos de integridade e autorização.
9. Interfaces destinadas especificamente à consulta de eventos, análise histórica ou auditoria
   poderão apresentar múltiplas ocorrências relacionadas à mesma entidade.
10. As ações disponíveis DEVEM considerar a situação atual da entidade e as permissões efetivas
    do operador.
11. A camada de apresentação NÃO DEVE inventar identidades, relações ou estados de negócio
    para produzir uma consolidação visual.

## Restrições técnicas e de qualidade

- O frontend deve utilizar React, TypeScript e Vite como referências iniciais.
- O backend deve utilizar Python e FastAPI como referência inicial.
- Banco de dados e autenticação devem utilizar PostgreSQL e Supabase como referência inicial.
- A orquestração de agentes deve utilizar LangGraph como referência inicial.
- A integração com modelos de IA deve utilizar LiteLLM e adaptadores quando necessários.
- GitHub deve ser utilizado para controle de versões.
- GitHub Spec Kit deve ser utilizado para desenvolvimento orientado por especificações.
- A publicação inicial deve considerar Cloudflare Pages e Render, condicionada à viabilidade
  dos planos gratuitos.
- Essas escolhas são referências técnicas iniciais. Alterações justificadas devem ser
  documentadas e submetidas à aprovação.
- Mudanças de dependência devem ser introduzidas somente quando houver valor claro,
  manutenível e proporcional à complexidade.
- Interfaces públicas e alterações de configuração devem incluir documentação de uso e
  orientação de migração quando puderem alterar comportamento ou configuração existentes.
- A verificação automatizada deve cobrir comportamentos e interfaces afetados pela mudança,
  sendo que a aprovação isolada de testes automatizados não comprova consistência arquitetural.
- Correções de falhas devem passar por revisão arquitetural proporcional à complexidade e ao
  impacto da ocorrência, vedado o acúmulo de correções pontuais sem avaliação arquitetural.
- Testes automatizados são obrigatórios quando tecnicamente viáveis. Validação exclusivamente
  manual não pode substituir testes automatizados viáveis.
- A ausência de testes automatizados deve ser explicada e aprovada pela revisão responsável.
- Especificações, planejamentos e testes devem incluir critérios verificáveis de
  internacionalização, privacidade, identidade visual, acessibilidade (WCAG 2.2 nível AA)
  e aceite incremental quando aplicáveis.
- O Design System compartilhado deve centralizar Design Tokens, paleta institucional e
  componentes reutilizáveis de forma incremental, sem antecipar componentes sem necessidade
  funcional identificada.
- A arquitetura deve delimitar no mínimo as camadas de Dados, Negócio e Apresentação com
  contratos explícitos e testabilidade independente por camada; alterações no modelo de dados
  ou em múltiplas camadas exigem justificativa técnica explícita por camada afetada.
- A camada de apresentação deve organizar informações conforme o contexto do usuário (exibindo
  entidades por chave única uma única vez nas listagens principais, com situação atual, resumo
  e histórico completo nos detalhes, ressalvadas interfaces específicas de eventos ou auditoria),
  sem ditar a estrutura de armazenamento, eliminar registros históricos, inventar estados de
  negócio ou substituir mecanismos de integridade e autorização.

## Fluxo de desenvolvimento

- Cada trabalho deve iniciar a partir de uma especificação aprovada pelo responsável pelo
  produto e avançar por planejamento, implementação, revisão e verificação dos critérios
  de aceitação, priorizando as nove skills oficiais do Spec Kit sem modificá-las.
- Entregas verticais incrementais exigem critérios de aceite identificáveis, evidências
  proporcionais, aprovação humana explícita e classificação proporcional das pendências;
  a convergência integral deve ser verificada antes do encerramento definitivo do incremento.
- Pull requests e revisões finais devem verificar conformidade com os 21 princípios desta
  constituição, registrar os testes ou validações realizados por camada e, quando houver
  correção de falhas ou alterações em múltiplas camadas, registrar as decisões arquiteturais,
  a camada responsável pela causa raiz e a justificativa explícita para cada camada afetada.
- Complexidade além da menor solução viável deve possuir justificativa documentada e pode
  ser simplificada ou adiada quando não atender a um requisito declarado.
- Exceções intencionais devem ser aprovadas por escrito pelos responsáveis antes da
  integração.
- A rastreabilidade entre requisitos, implementação e testes deve ser preservada em todos
  os incrementos, com atualização dos documentos de continuidade independentes do agente.

## Governança do desenvolvimento do produto

Esta constituição substitui práticas conflitantes do projeto. Alterações exigem proposta
documentada, revisão dos responsáveis pelo produto, plano de migração para mudanças
incompatíveis, aprovação expressa do responsável pelo produto e atualização comprometida
deste arquivo.

A constituição utiliza versionamento semântico:

- MAJOR para mudanças incompatíveis com a governança ou remoção ou redefinição de princípios.
- MINOR para princípios ou seções novos ou expansão material de orientação obrigatória.
- PATCH para esclarecimentos, correções de redação ou refinamentos não semânticos.

Todos os planos de implementação e revisões devem verificar conformidade com a constituição
vigente. Exceções justificadas devem ser registradas. Exceções recorrentes devem provocar
revisão da governança.

O responsável pelo produto deve aprovar esta constituição antes do início da implementação.
Esta constituição foi aprovada e ratificada pelo responsável pelo produto na versão 1.0.0.
A ratificação original entrou em vigor em 2026-12-09. A emenda da versão 1.1.0 foi
aprovada e ratificada expressamente pelo responsável pelo produto em 2026-12-09. A emenda
da versão 1.2.0 (incorporação dos princípios XVIII e XIX) foi aprovada e ratificada
expressamente pelo responsável pelo produto em 2026-12-10. A emenda da versão 1.3.0
(obrigatoriedade de revisão arquitetural diante de falhas nos princípios II e XIX) foi
aprovada e ratificada expressamente pelo responsável pelo produto em 2026-12-11. A emenda da
versão 1.4.0 (incorporação dos princípios XX e XXI e complementação dos princípios II e XIX
quanto à separação de responsabilidades por camada e revisão arquitetural orientada à camada
responsável) foi aprovada e ratificada expressamente pelo responsável pelo produto em
2026-12-12.

**Versão**: 1.4.0 | **Ratificada**: 2026-12-09 | **Última emenda (1.4.0)**: 2026-12-12
