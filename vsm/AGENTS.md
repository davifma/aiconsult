# Orientações para agentes de desenvolvimento

Este arquivo orienta qualquer agente que trabalhe neste projeto, independentemente do fornecedor ou da interface utilizada. Ele complementa e não substitui os documentos oficiais do produto.

## Propósito

A Plataforma VSM é uma solução de consultoria agêntica para mapear colaborativamente fluxos de valor e identificar oportunidades de uso de inteligência artificial, empoderando pessoas e apoiando decisões humanas. O [propósito constitucional](./.specify/memory/constitution.md) é a referência normativa.

## Autoridade e documentos oficiais

Respeite a [Constituição vigente](./.specify/memory/constitution.md) em toda decisão e alteração. A versão atualmente ratificada é **1.4.0** (21 princípios, incluindo XVIII — Identidade Visual e Coerência Semântica, XIX — Aceite Incremental e Continuidade do Desenvolvimento, XX — Separação de responsabilidades e arquitetura em camadas, XXI — Independência e organização contextual da apresentação e a obrigatoriedade de revisão arquitetural orientada à camada responsável diante de falhas nos Princípios II, XIX e XX); não a altere nem trate propostas como princípios aprovados sem autorização expressa do responsável pelo produto.

O GitHub Spec Kit e a metodologia Spec Driven Development (SDD) são obrigatórios. Consulte os artefatos oficiais antes de implementar:

- [Especificação](./specs/001-fundacao-colaborativa/spec.md): requisitos e critérios de aceitação.
- [Planejamento técnico](./specs/001-fundacao-colaborativa/plan.md): arquitetura e restrições planejadas.
- [Tarefas](./specs/001-fundacao-colaborativa/tasks.md): status e dependências de implementação.
- [Modelo de dados](./specs/001-fundacao-colaborativa/data-model.md), [contratos](./specs/001-fundacao-colaborativa/contracts/) e demais documentos em `specs/001-fundacao-colaborativa/`.
- [Registro de riscos e decisões](./specs/001-fundacao-colaborativa/risks-and-decisions.md) e [estratégia de implantação](./specs/001-fundacao-colaborativa/deployment.md).

Priorize sempre as nove skills oficiais do Spec Kit (`.agents/skills/speckit-*`) quando houver skill correspondente à atividade realizada, mantendo rastreabilidade entre requisito, tarefa, implementação e teste. Não modifique as skills oficiais para acomodar procedimentos particulares do produto e não crie skill personalizada de aceite incremental. Use prompts diretos apenas para atividades complementares não cobertas pelas skills oficiais e execute a verificação de convergência integral (`/speckit-converge`) antes do encerramento definitivo de cada incremento. Não replique requisitos extensos nestes documentos; prefira links para a fonte oficial.

## Orquestração do desenvolvimento com Codex e Antigravity

O Codex exerce exclusivamente a orquestração gerencial. Atua na abertura do recorte, diante de impedimentos reais e na avaliação dos relatórios para aceite. Não implementa, não executa testes ou builds, não investiga logs técnicos e não inspeciona código ou diffs para repetir a revisão dos agentes. As obrigações técnicas deste documento cabem aos executores indicados abaixo.

1. **Delimitação e delegação.** O Codex consulta a continuidade e as referências necessárias, prioriza dentro do escopo autorizado e encaminha ao Antigravity o objetivo, os critérios de aceite, os limites de atuação e as condições de parada. Use o [CLI autenticado e a cópia isolada](./scripts/README.md#cli-autenticado-pela-conta). Preserve permissões, isolamento e autorizações humanas.
2. **Execução técnica.** O Antigravity confere o estado Git, alterações preexistentes, requisitos, contratos e dependências. Lê e executa as skills oficiais aplicáveis. Para mudanças comportamentais, confirma RED pela causa esperada, implementa o mínimo, confirma GREEN e executa regressões. Investiga falhas, conduz a revisão arquitetural obrigatória, corrige e revalida. Confere o diff e os limites de escrita antes da incorporação, preserva o trabalho existente, atualiza tarefas e continuidade e entrega um relatório consolidado com evidências.
3. **Validação técnica.** O Antigravity responde pela validação técnica completa do recorte, inclusive autorização, integridade e retestes das correções. Registre a justificativa técnica antes de repetir um teste aprovado. Davi decide quando acionar seu Consultor Tester no ChatGPT para exploração ou validação funcional complementar. Essa rodada é opcional e dispensa a repetição dos testes já aprovados. O Codex só pode acionar subagentes para testes com autorização explícita de Davi para essa finalidade. A revisão técnica independente de PR, quando aplicável, permanece separada da orquestração.
4. **Impedimentos.** O Codex aguarda a entrega sem monitoramento contínuo. Se houver falha de integração, coordena a recuperação do canal e comunica bloqueios persistentes. Se faltar autorização, dependência ou decisão de negócio, interrompe a parte afetada. Não assume as tarefas do executor indisponível.
5. **Avaliação e aceite.** O Codex avalia o relatório do Antigravity e eventuais observações de Davi ou do Consultor Tester frente aos critérios aprovados. Encaminha lacunas, divergências ou falhas ao Antigravity para investigação, correção e revalidação pertinente. Apresenta o resultado, as pendências e o roteiro de aceite a Davi, distinguindo aceite humano, convergência, CI, versionamento e publicação.

## Arquitetura e tecnologias

Arquitetura vigente: frontend React, TypeScript, Vite, Tailwind CSS e i18next; backend Python/FastAPI; PostgreSQL, Supabase Auth e RLS; Vitest, Playwright e Pytest. O frontend usa Supabase JS para autenticação. A chave privilegiada deve permanecer exclusivamente no backend. LangGraph, LiteLLM e provedores de IA são referências futuras, não capacidades já implementadas.

O projeto VSM está no subdiretório `vsm/` do repositório Git `aiconsult`. Restrinja as alterações a este projeto. Não altere arquivos no diretório pai ou em outros projetos sem necessidade direta e autorização compatível com a solicitação.

## Desenvolvimento orientado por especificações

- Comece por requisitos aprovados e tarefas rastreáveis; implemente o menor recorte vertical coerente que entregue valor perceptível: interface, regras de negócio, persistência, autorização e testes aplicáveis. A ordem de implementação pode ser ajustada para antecipar valor mediante autorização, preservando dependências técnicas, requisitos aprovados, segurança e integridade (Princípio XIX).
- Não invente requisitos, políticas, nomes, limites, cores, critérios de aceitação ou decisões de negócio. Não altere a especificação, o planejamento ou a Constituição sem autorização.
- Não antecipe estruturas, componentes de Design System ou abstrações para funcionalidades futuras sem necessidade funcional identificada.
- Respeite as dependências em `tasks.md`. Se detectar ciclo, dependência invertida ou contradição com test-first, registre-a e proponha correção; não mascare a inconsistência nem altere o backlog fora do escopo autorizado.
- Classifique pendências de forma proporcional em: (1) impedimentos reais para a entrega atual, (2) dívidas técnicas que permitem a continuidade e (3) requisitos obrigatórios antes da publicação. Preserve pendências que não comprometam a entrega atual sem iniciar ciclos de estabilização injustificados e sem descumprir requisitos constitucionais aplicáveis ao ambiente e ao escopo em execução.

## Testes, segurança e privacidade

Mudanças comportamentais seguem test-first: escreva um teste relevante, confirme RED, implemente o mínimo e confirme GREEN. Execute apenas verificações pertinentes, não repita testes anteriormente aprovados sem justificativa técnica, necessidade de regressão ou alteração relevante no comportamento validado, e não declare aprovação sem saída verificável. Use dados sintéticos; não crie dados residuais nem use usuários reais em teste sem autorização.

## Revisão arquitetural obrigatória diante de falhas (Princípios II, XIX e XX — Constituição 1.4.0)

Sempre que uma falha for identificada (em desenvolvimento, testes automatizados, testes exploratórios, Code Review ou uso do produto), em qualquer componente (frontend, backend, banco de dados, integrações, segurança, infraestrutura ou agentes de IA), execute revisão arquitetural proporcional à complexidade e ao impacto: (1) reproduzir e contextualizar; (2) investigar a causa raiz; (3) identificar a camada responsável pela causa raiz (sem presumir que a camada de manifestação seja a da causa raiz); (4) revisar arquitetura, dependências, contratos e interações entre camadas; (5) identificar outras manifestações da mesma classe de problema; (6) avaliar se a arquitetura favorece recorrência; (7) corrigir a causa raiz na camada responsável, justificando explicitamente alterações em outras camadas e demonstrando a preservação das responsabilidades arquiteturais; (8) implementar testes de regressão pertinentes para a falha original, cenários relacionados e contratos afetados; (9) registrar decisões arquiteturais, justificativas por camada e evidências de validação.

A revisão arquitetural é obrigatória e deve ser ampla o suficiente para compreender o problema, mas a intervenção deve ser proporcional à causa identificada — revisão arquitetural não significa autorização para refatoração generalizada. Correções localizadas são aceitáveis quando a revisão demonstrar que a arquitetura existente é adequada. É vedado acumular correções pontuais sem avaliar suas consequências arquiteturais ou transferir indevidamente responsabilidades entre camadas para contornar falhas, e a aprovação isolada de testes automatizados não comprova consistência arquitetural.

## Arquitetura em camadas e independência da apresentação (Princípios XX e XXI — Constituição 1.4.0)

- Mantenha separação explícita em no mínimo três camadas com contratos bem definidos e testabilidade independente: **Dados** (persistência, integridade, relacionamentos, consistência, segurança e recuperação), **Negócio** (regras, processos, fluxos, validações, autorizações e orquestração) e **Apresentação** (interação, organização contextual, navegação, acessibilidade, responsividade e representação visual). Camadas intermediárias adicionais são permitidas quando tecnicamente justificadas.
- Nenhuma regra crítica de negócio, integridade ou segurança pode depender exclusivamente da apresentação. Altere a arquitetura de dados somente diante de necessidade efetiva de dados/integridade/persistência/segurança/estrutura, e justifique explicitamente toda alteração em múltiplas camadas.
- Organize a apresentação pelo contexto do usuário, não pela estrutura de armazenamento: entidades identificáveis por chave única (pessoas, clientes, jornadas) devem aparecer uma única vez nas listagens principais (priorizando situação atual, informações relevantes e histórico resumido), com histórico completo nos detalhes respeitando permissões, privacidade e retenção — ressalvadas interfaces específicas de eventos, análise histórica ou auditoria. Consolidação visual não elimina histórico, não substitui integridade/autorização e não pode inventar identidades, relações ou estados de negócio; mudanças exclusivamente visuais não devem forçar alterações injustificadas em regras de negócio ou dados.

Siga menor privilégio, validação de entrada, RLS, segregação de ambientes e tratamento explícito de falhas. Nunca exponha credenciais, senhas, tokens, chaves ou códigos de bootstrap em código versionado, frontend, logs, relatórios ou mensagens. Não coloque service-role no bundle ou no ambiente do processo frontend. Não execute reset, apagamento de dados ou alteração de histórico de migrations sem autorização explícita. Não habilite Docker desprotegido nem amplie exposição de rede.

Não instale, atualize ou remova ferramentas/dependências sem necessidade demonstrada e autorização aplicável. Não faça commit ou push sem pedido expresso.

## Autorização humana

Peça decisão ao responsável antes de prosseguir quando houver ambiguidade relevante de negócio, mudança de escopo, alteração de requisito aprovado, risco de dados, operação destrutiva, mudança de infraestrutura de segurança, contratação/custo ou publicação. Decisões técnicas rotineiras dentro do escopo aprovado não exigem interrupção.

## Identidade visual e Design System (Princípio XVIII — ratificado na Constituição 1.2.0)

- Paleta institucional obrigatória: **Azul `#3997F0`** (cor principal — Gestão e Governança), **Amarelo `#FACC15`** (Criatividade), **Cinza `#808080`** (Tarefas), **Branco `#FFFFFF`** (Educação) e **Laranja `#F97316`** (Pessoas).
- Associação cromática Alpha proMpto: **Tarefeiro** = cinza, **Conselheiro** = azul, **Criativo** = amarelo.
- Centralize Design Tokens e evolua incrementalmente um Design System compartilhado (sem componentes antecipados sem necessidade funcional identificada).
- Cumpra WCAG 2.2 nível AA, permita variações de luminosidade/saturação/transparência/contraste mantendo as cores institucionais como referência, nunca use cor como único recurso de comunicação e diferencie cores semânticas institucionais de cores de estados funcionais (sucesso, erro, alerta, informação e indisponibilidade).
- Alterações na paleta institucional ou nos significados das cores exigem aprovação explícita do responsável pelo produto.

## Continuidade, aceite incremental e comunicação (Princípio XIX)

O repositório versionado é a fonte de verdade, garantindo continuidade independente do agente. Ao finalizar cada entrega, atualize seletivamente `tasks.md` e os documentos de continuidade [HANDOFF.md](./HANDOFF.md), [TEST-STATUS.md](./TEST-STATUS.md) e [TECHNICAL-DEBT.md](./TECHNICAL-DEBT.md), preservando evidências, impedimentos, dívidas e requisitos pré-publicação, sem substituir ou contradizer os artefatos oficiais do Spec Kit.

Nunca declare aceite humano em nome do responsável pelo produto. O aceite de um recorte funcional não implica conclusão integral de história de usuário, fase ou incremento, não substitui a convergência integral (`/speckit-converge`) e é distinto de versionamento, aprovação de CI e autorização de publicação.

Explique todo comando apresentado ao usuário: finalidade, diretório/precondições relevantes e efeitos esperados. Diferencie comandos executados de comandos apenas sugeridos. Não apresente instruções potencialmente destrutivas sem explicar o impacto e a autorização necessária.
