# Orientações para agentes de desenvolvimento

Este arquivo orienta qualquer agente que trabalhe neste projeto, independentemente do fornecedor ou da interface utilizada. Ele complementa e não substitui os documentos oficiais do produto.

## Propósito

A Plataforma VSM é uma solução de consultoria agêntica para mapear colaborativamente fluxos de valor e identificar oportunidades de uso de inteligência artificial, empoderando pessoas e apoiando decisões humanas. O [propósito constitucional](./.specify/memory/constitution.md) é a referência normativa.

## Autoridade e documentos oficiais

Respeite a [Constituição vigente](./.specify/memory/constitution.md) em toda decisão e alteração. A versão atualmente ratificada é 1.1.0; não a altere nem trate propostas como princípios aprovados sem autorização expressa do responsável pelo produto.

O GitHub Spec Kit e a metodologia Spec Driven Development (SDD) são obrigatórios. Consulte os artefatos oficiais antes de implementar:

- [Especificação](./specs/001-fundacao-colaborativa/spec.md): requisitos e critérios de aceitação.
- [Planejamento técnico](./specs/001-fundacao-colaborativa/plan.md): arquitetura e restrições planejadas.
- [Tarefas](./specs/001-fundacao-colaborativa/tasks.md): status e dependências de implementação.
- [Modelo de dados](./specs/001-fundacao-colaborativa/data-model.md), [contratos](./specs/001-fundacao-colaborativa/contracts/) e demais documentos em `specs/001-fundacao-colaborativa/`.
- [Registro de riscos e decisões](./specs/001-fundacao-colaborativa/risks-and-decisions.md) e [estratégia de implantação](./specs/001-fundacao-colaborativa/deployment.md).

Use os fluxos e recursos do Spec Kit disponíveis no repositório, mantendo rastreabilidade entre requisito, tarefa, implementação e teste. Não replique requisitos extensos nestes documentos; prefira links para a fonte oficial.

## Arquitetura e tecnologias

Arquitetura vigente: frontend React, TypeScript, Vite, Tailwind CSS e i18next; backend Python/FastAPI; PostgreSQL, Supabase Auth e RLS; Vitest, Playwright e Pytest. O frontend usa Supabase JS para autenticação. A chave privilegiada deve permanecer exclusivamente no backend. LangGraph, LiteLLM e provedores de IA são referências futuras, não capacidades já implementadas.

O projeto VSM está no subdiretório `vsm/` do repositório Git `aiconsult`. Restrinja as alterações a este projeto. Não altere arquivos no diretório pai ou em outros projetos sem necessidade direta e autorização compatível com a solicitação.

## Desenvolvimento orientado por especificações

- Comece por requisitos aprovados e tarefas rastreáveis; implemente o menor recorte vertical coerente que entregue valor perceptível: interface, regras de negócio, persistência, autorização e testes aplicáveis.
- Não invente requisitos, políticas, nomes, limites, cores, critérios de aceitação ou decisões de negócio. Não altere a especificação, o planejamento ou a Constituição sem autorização.
- Não antecipe estruturas ou abstrações para funcionalidades futuras sem requisito aprovado.
- Respeite as dependências em `tasks.md`. Se detectar ciclo, dependência invertida ou contradição com test-first, registre-a e proponha correção; não mascare a inconsistência nem altere o backlog fora do escopo autorizado.
- Preserve as pendências de infraestrutura no backlog. Não inicie ciclos de estabilização quando não forem impedimento real para o recorte autorizado.

## Testes, segurança e privacidade

Mudanças comportamentais seguem test-first: escreva um teste relevante, confirme RED, implemente o mínimo e confirme GREEN. Execute apenas verificações pertinentes e não declare aprovação sem saída verificável. Use dados sintéticos; não crie dados residuais nem use usuários reais em teste sem autorização.

Siga menor privilégio, validação de entrada, RLS, segregação de ambientes e tratamento explícito de falhas. Nunca exponha credenciais, senhas, tokens, chaves ou códigos de bootstrap em código versionado, frontend, logs, relatórios ou mensagens. Não coloque service-role no bundle ou no ambiente do processo frontend. Não execute reset, apagamento de dados ou alteração de histórico de migrations sem autorização explícita. Não habilite Docker desprotegido nem amplie exposição de rede.

Não instale, atualize ou remova ferramentas/dependências sem necessidade demonstrada e autorização aplicável. Não faça commit ou push sem pedido expresso.

## Autorização humana

Peça decisão ao responsável antes de prosseguir quando houver ambiguidade relevante de negócio, mudança de escopo, alteração de requisito aprovado, risco de dados, operação destrutiva, mudança de infraestrutura de segurança, contratação/custo ou publicação. Decisões técnicas rotineiras dentro do escopo aprovado não exigem interrupção.

A identidade visual abaixo continua pendente de formalização: azul institucional `#3997F0` para gestão e governança; amarelo para criatividade; cinza para tarefas; branco para educação; laranja para assuntos relacionados a pessoas. Não trate isso como Princípio XVIII aprovado e não invente códigos hexadecimais para as demais cores.

## Continuidade e comunicação

Ao finalizar cada entrega, atualize seletivamente `tasks.md` e os documentos de continuidade [HANDOFF.md](./HANDOFF.md), [TEST-STATUS.md](./TEST-STATUS.md) e [TECHNICAL-DEBT.md](./TECHNICAL-DEBT.md), preservando evidências, impedimentos e riscos residuais. Não substitua os artefatos oficiais do Spec Kit por cópias nestes documentos.

Explique todo comando apresentado ao usuário: finalidade, diretório/precondições relevantes e efeitos esperados. Diferencie comandos executados de comandos apenas sugeridos. Não apresente instruções potencialmente destrutivas sem explicar o impacto e a autorização necessária.
