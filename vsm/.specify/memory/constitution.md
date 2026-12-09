<!--
Sync Impact Report
- Version change: 1.0.0 -> 1.0.0
- Modified principles: títulos técnicos traduzidos; princípio X esclarecido sobre delegação; perfis renomeados
- Added sections: ajustes finais de terminologia e testes automatizados
- Removed sections: nenhuma
- Follow-up TODOs: nenhuma
-->

# Constituição da Plataforma VSM

## Propósito do produto

A plataforma VSM é uma solução de consultoria agêntica destinada ao mapeamento colaborativo de fluxos de valor e à identificação de oportunidades de utilização de inteligência artificial, com a participação ativa de um Facilitador Digital.

O produto deve empoderar pessoas, tornar processos visíveis e apoiar decisões humanas.
Toda documentação funcional, especificação, interface destinada aos usuários e
comunicação de produto deve utilizar português brasileiro. O código-fonte pode utilizar
inglês.

## Princípios fundamentais

### I. Especificação antes da implementação
Toda funcionalidade deve começar com uma especificação escrita que defina intenção,
cenários de aceitação, restrições e resultados mensuráveis. A implementação deve
permanecer rastreável à especificação, e mudanças de escopo não documentadas não podem
prosseguir. Esse princípio mantém as alterações intencionais e auditáveis.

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
erro devem ser acionáveis e não podem expor segredos ou dados sensíveis.

### V. Segurança e confiabilidade por projeto
A implementação deve aplicar privilégio mínimo, validar entradas externas, proteger
credenciais e evitar padrões inseguros. O tratamento de erros deve ser explícito, e os
caminhos de falha devem preservar a integridade dos dados e oferecer recuperação segura
e compreensível.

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

A curadoria da consultoria deve ser configurável. A consultoria pode acessar a autoria das
contribuições. Os mapas finais devem apresentar resultados consolidados sem identificar
os autores.

### XII. Visibilidade e integridade dos resultados
O produto deve disponibilizar três representações complementares:

1. Mapa do fluxo de valor.
2. Mapa de oportunidades de IA.
3. Mapa integrado do fluxo de valor e das oportunidades de IA.

As representações devem utilizar a mesma fonte de dados, evitando duplicação e divergência
de informações. Resultados aprovados devem ser protegidos contra alterações não
autorizadas. A reabertura de etapas deve ser controlada e rastreável.

### XIII. Experiência centrada no humano
As interfaces devem priorizar clareza, acessibilidade, consistência visual e simplicidade
de utilização. O produto deve ser utilizável por pessoas sem conhecimento técnico em
inteligência artificial ou mapeamento de processos. A complexidade tecnológica deve ser
abstraída sempre que possível.

O Protótipo 13 será uma referência funcional e visual, não necessariamente uma base de
código.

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

## Fluxo de desenvolvimento

- Cada trabalho deve iniciar a partir de uma especificação aprovada pelo responsável pelo
  produto e avançar por planejamento, implementação, revisão e verificação dos critérios
  de aceitação.
- Pull requests e revisões finais devem verificar conformidade com esta constituição e
  registrar os testes ou validações realizados.
- Complexidade além da menor solução viável deve possuir justificativa documentada e pode
  ser simplificada ou adiada quando não atender a um requisito declarado.
- Exceções intencionais devem ser aprovadas por escrito pelos responsáveis antes da
  integração.
- A rastreabilidade entre requisitos, implementação e testes deve ser preservada em todos
  os incrementos.

## Governança do desenvolvimento do produto

Esta constituição substitui práticas conflitantes do projeto. Alterações exigem proposta
documentada, revisão dos responsáveis pelo produto, plano de migração para mudanças
incompatíveis e atualização comprometida deste arquivo.

A constituição utiliza versionamento semântico:

- MAJOR para mudanças incompatíveis com a governança ou remoção ou redefinição de princípios.
- MINOR para princípios ou seções novos ou expansão material de orientação obrigatória.
- PATCH para esclarecimentos, correções de redação ou refinamentos não semânticos.

Todos os planos de implementação e revisões devem verificar conformidade com a constituição
vigente. Exceções justificadas devem ser registradas. Exceções recorrentes devem provocar
revisão da governança.

O responsável pelo produto deve aprovar esta constituição antes do início da implementação.
Esta constituição foi aprovada e ratificada pelo responsável pelo produto na versão 1.0.0.
A ratificação entrou em vigor em 2026-12-09.

**Versão**: 1.0.0 | **Ratificada**: 2026-12-09 | **Última alteração**: 2026-12-09
