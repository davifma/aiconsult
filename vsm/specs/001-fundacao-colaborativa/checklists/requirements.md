# Checklist de Qualidade da Especificação: Fundação Colaborativa

**Purpose**: Validar completude e qualidade dos requisitos antes do planejamento

**Created**: 2026-12-09

**Feature**: [spec.md](../spec.md)

## Qualidade do conteúdo

- [x] Nenhum detalhe de implementação é usado como requisito.
- [x] A especificação está centrada em necessidades dos usuários e da Consultoria.
- [x] A linguagem é adequada a responsáveis pelo produto e participantes não técnicos.
- [x] Todas as seções obrigatórias foram preenchidas.

## Completude dos requisitos

- [x] Nenhum marcador [NEEDS CLARIFICATION] permanece no documento.
- [x] Os requisitos são testáveis e não dependem de interface como única autorização.
- [x] Os critérios de sucesso são mensuráveis.
- [x] Os critérios de sucesso são independentes de tecnologia.
- [x] Os cenários de aceitação foram definidos.
- [x] Casos-limite e cenários negativos foram identificados.
- [x] O escopo está delimitado.
- [x] Dependências e suposições estão identificadas.
- [x] Aplicabilidade constitucional foi registrada.
- [x] Internacionalização, privacidade e controle de acesso possuem critérios verificáveis.
- [x] Cenários negativos incluem isolamento entre clientes e jornadas.
- [x] Cadastro como consultor está diferenciado de participação em jornada e permissão adicional.
- [x] Primeira origem da permissão e sucessores sem concedente ativo estão definidos.
- [x] Titulares, concessões delegáveis e consultores sem a permissão estão diferenciados.
- [x] PRIV-008 considera serviços externos de autenticação, hospedagem, armazenamento e convites.
- [x] Aceitação individual de convites distingue emissão, aceitação e revogação.
- [x] NFR-014 preserva autoria e rastreabilidade para Consultoria autorizada e anonimiza mapas para Governança e Operacional.
- [x] Sucessão segura preserva titular independente e não revoga o sucessor legitimamente estabelecido.
- [x] Os cinco estados da solicitação de exclusão estão registrados.
- [ ] Testes automatizados da exclusão, sucessão e revogação em cascata ainda não foram executados.
- [ ] Matriz central individual de requisitos, AC, SC, histórias e princípios ainda não foi validada por ferramenta.
- [ ] Contratos e estados assíncronos ainda não executados em ambiente funcional.
- [ ] Estratégia de backup e restauração ainda não executada.

## Prontidão da funcionalidade

- [x] Requisitos funcionais possuem critérios de aceitação claros.
- [x] Histórias cobrem fluxos primários de autenticação, convite, cliente e jornada.
- [x] Critérios mensuráveis estão definidos.
- [x] Nenhuma decisão tecnológica foi introduzida como requisito.

## Pendências

- [ ] Procedimentos excepcionais de sucessão do último titular sem sucessor elegível.
- [x] Administração compartilhada e perfis necessários na criação.
- [x] Validade e aprovação dos convites compartilháveis.
- [ ] Aprovação da política central de retenção e descarte seguro.
- [ ] Evidência ainda não executada de exclusão automatizada, recuperação e proteção contra fraude.

## Emenda constitucional 1.2.0 — Princípios XVIII e XIX (2026-12-10)

- [x] Identidade cromática institucional (`#3997F0`, `#FACC15`, `#808080`, `#FFFFFF`, `#F97316`), Design Tokens centralizados e Design System incremental estão especificados sem antecipar componentes ou recursos de incrementos futuros (`NFR-022` a `NFR-024`, `VIS-001`, `VIS-002`).
- [x] Acessibilidade WCAG 2.2 nível AA, comunicação independente de cor e separação entre cores institucionais e estados funcionais possuem critérios objetivos e verificáveis (`NFR-025`, `NFR-026`, `VIS-003`, `VIS-004`, `AC77` a `AC82`, `SC-017`, `SC-018`).
- [x] Aplicação da identidade visual contempla expressamente a adequação incremental da interface existente e as próximas funcionalidades de clientes e jornadas, mantendo fora de escopo os mapas e tipos de uso do Alpha proMpto sem impedimento estrutural.
- [x] Requisitos e critérios de aceite incremental com aprovação humana, classificação proporcional de pendências, continuidade independente do agente e convergência integral estão especificados (`NFR-027` a `NFR-030`, `INC-001` a `INC-003`, `AC83` a `AC85`, `SC-019`, `SC-020`).
- [x] Planejamento técnico (`plan.md`), tarefas (`tasks.md`) e contratos de rastreabilidade/testes foram adequados à Constituição 1.2.0 e validados em análise de consistência (`/speckit-analyze`).
- [ ] Verificações de Design Tokens e acessibilidade WCAG 2.2 nível AA executadas e aprovadas sobre a interface existente adequada (Recorte 1, `T133–T138` em 2026-12-10), sobre o gerenciamento de clientes (Recorte 2, `T139` em 2026-12-10) e sobre o gerenciamento de jornadas (Recorte 3, `T140` em 2026-12-11); ainda pendentes sobre telas futuras e revisão integral (`T121`).

## Emenda constitucional 1.3.0 — Revisão arquitetural obrigatória diante de falhas (Princípios II e XIX, 2026-12-11)

- [x] Aplicabilidade constitucional (`INC-004`) e critérios de revisão arquitetural proporcional diante de falhas (8 passos, aplicáveis a todos os componentes e origens de falha) sincronizados em `spec.md`, `plan.md`, `tasks.md` e `contracts/traceability-matrix.md`, sem alterar requisitos funcionais, regras de negócio, critérios de aceitação aprovados ou evidências históricas anteriores.
- [x] Distinção explícita registrada de que a revisão arquitetural é obrigatória e a refatoração não (correções localizadas permanecem aceitáveis quando a arquitetura for adequada), vedado o acúmulo de correções pontuais sem avaliação arquitetural e reconhecida a insuficiência isolada de testes automatizados para comprovar consistência arquitetural.

## Notes

- Itens pendentes não devem ser resolvidos pela implementação sem esclarecimento do responsável pelo produto.
