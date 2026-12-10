<!--
Sync Impact Report
- Version change: 1.1.0 -> 1.2.0
- Modified principles: nenhuma alteração nos 17 princípios existentes (I–XVII preservados integralmente)
- Added sections:
  XVIII. Identidade Visual e Coerência Semântica,
  XIX. Aceite Incremental e Continuidade do Desenvolvimento
- Removed sections: nenhuma
- Templates and governance docs synchronized:
  .specify/templates/overrides/spec-template.md,
  .specify/templates/overrides/plan-template.md,
  .specify/templates/overrides/tasks-template.md,
  .specify/templates/overrides/checklist-template.md,
  AGENTS.md,
  HANDOFF.md,
  TECHNICAL-DEBT.md
- Follow-up TODOs: adequar os artefatos do incremento 001-fundacao-colaborativa (spec.md, plan.md, tasks.md e checklists) via skills oficiais do Spec Kit para incorporar XVIII e XIX sem reabrir o primeiro recorte já aceito.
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
- A verificação automatizada deve cobrir comportamentos e interfaces afetados pela mudança.
- Testes automatizados são obrigatórios quando tecnicamente viáveis. Validação exclusivamente
  manual não pode substituir testes automatizados viáveis.
- A ausência de testes automatizados deve ser explicada e aprovada pela revisão responsável.
- Especificações, planejamentos e testes devem incluir critérios verificáveis de
  internacionalização, privacidade, identidade visual, acessibilidade (WCAG 2.2 nível AA)
  e aceite incremental quando aplicáveis.
- O Design System compartilhado deve centralizar Design Tokens, paleta institucional e
  componentes reutilizáveis de forma incremental, sem antecipar componentes sem necessidade
  funcional identificada.

## Fluxo de desenvolvimento

- Cada trabalho deve iniciar a partir de uma especificação aprovada pelo responsável pelo
  produto e avançar por planejamento, implementação, revisão e verificação dos critérios
  de aceitação, priorizando as nove skills oficiais do Spec Kit sem modificá-las.
- Entregas verticais incrementais exigem critérios de aceite identificáveis, evidências
  proporcionais, aprovação humana explícita e classificação proporcional das pendências;
  a convergência integral deve ser verificada antes do encerramento definitivo do incremento.
- Pull requests e revisões finais devem verificar conformidade com os 19 princípios desta
  constituição e registrar os testes ou validações realizados.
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
expressamente pelo responsável pelo produto em 2026-12-10.

**Versão**: 1.2.0 | **Ratificada**: 2026-12-09 | **Última emenda (1.2.0)**: 2026-12-10
