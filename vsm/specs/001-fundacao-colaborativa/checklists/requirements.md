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

## Emenda funcional e operacional — Área da Consultoria, convites, desativação de consultores, falhas 4.1 e dívidas DP-001/DP-002 (2026-12-12)

- [x] Organização da Área da Consultoria em cinco telas independentes (**Visão geral**, **Consultores**, **Clientes**, **Jornadas**, **Meu perfil**) com navegação compartilhada, carregamento sob demanda, preservação de filtros/estados e paginação especificada sem novos indicadores analíticos na Visão geral (`FR-035` a `FR-035B`, `AC86`, `AC87`, `SC-021`).
- [x] Consulta de detalhes de convites em qualquer situação, geração atômica de novo link para convites pendentes (invalidação imediata do token anterior, sem token bruto recuperável, sem e-mail automático nesta etapa) e imutabilidade histórica do aceite especificados (`FR-031C` a `FR-031F`, `AC88` a `AC90`, `SC-022`).
- [x] Permissão adicional independente de desativar consultores e regras `RD01` a `RD14` incorporadas integralmente sem criar superadministrador implícito (`FR-036`, `FR-036-RD01` a `FR-036-RD14`, `AC91` a `AC95`, `SC-023`).
- [x] Ocorrências da Entrega `4.1A` (`F01`–`F05` falhas comprovadas e `F06` expiração com página aberta sob controle de tempo) registradas com critérios verificáveis de correção/regressão e obrigatoriedade de revisão arquitetural independente orientada à camada responsável conforme a Constituição `1.4.0` (`AC96` a `AC98`, `AC109`, `SC-024`).
- [x] Dívidas do produto aprovadas (`DP-001` e `DP-002`) registradas com condições distintas para Experimentação Online Restrita e publicação comercial, sem reduzir controles existentes nem autorizar publicação insegura (`AC99`).
- [x] Ambiguidades de negócio identificadas (`AMB-01` a `AMB-07`: autoridade de reativação, autodesativação, continuidade de clientes e jornadas ativas, sucessão independente por permissão com convite excepcional restrito, interação entre hierarquias/pós-cascata, preservação de perfis Governança/Operacional e visibilidade de convites restrita ao emissor) decididas pelo responsável pelo produto em 2026-12-12 e incorporadas à especificação (`FR-031C`, `FR-036A` a `FR-036F`, `AC100` a `AC106`).
- [ ] Decisões complementares indispensáveis à segurança do convite excepcional de sucessão (`SUC-01` a `SUC-03`: limite/cancelamento, vínculo atômico com a saída do emissor e verificação reforçada de legitimidade) aguardam deliberação humana antes do planejamento e implementação de US10 (`T100–T101`); não bloqueiam o planejamento técnico de Área da Consultoria, convites de plataforma, correções `F01–F03` nem desativação/reativação de consultores.
- [x] Planejamento técnico (`plan.md`), tarefas (`tasks.md`), contratos e matriz de rastreabilidade atualizados para esta emenda (`/speckit-plan` e `/speckit-tasks` concluídos em 2026-12-12).

## Emenda constitucional 1.4.0 — Arquitetura em camadas, organização contextual e Convidar novamente (2026-12-12)

- [x] Requisitos e critérios de arquitetura em três camadas (Dados, Negócio, Apresentação), testabilidade independente por camada, revisão arquitetural orientada à camada responsável e justificativa explícita para alterações no modelo de dados ou em múltiplas camadas incorporados (`NFR-031` a `NFR-035`, `ARCH-001`, atualização de `INC-004`, `AC107` a `AC109`, `SC-025`).
- [x] Requisito transversal de organização contextual da apresentação com exibição única por chave identificadora nas listagens principais e histórico completo nos detalhes especificado e aplicado inicialmente à tela unificada **Consultores** com filtros por situação atual (`FR-035C` a `FR-035F`, `PRES-001`, `AC110` a `AC113`, `SC-026`), sem impor alterações ao modelo de dados exclusivamente por motivos visuais.
- [x] Operação **Convidar novamente** especificada com nova validade configurável, revogação atômica de eventual convite pendente anterior, preservação de histórico, atomicidade sob concorrência, manutenção do painel do novo link disponível após emissão, ausência de envio automático de e-mail (`DP-001`) e diferenciação explícita frente a **Gerar novo link** (`FR-031D`, `FR-031G`, `FR-031H`, `AC114` a `AC116`, `SC-027`).
- [x] Todos os requisitos anteriores, regras `RD01` a `RD14`, decisões `AMB-01` a `AMB-07`, dívidas `DP-001` e `DP-002`, falhas da Entrega `4.1A` e aceites humanos anteriores preservados integralmente sem renumeração.
- [x] Ambiguidades `AMB-08` (chave de consolidação provisória/definitiva e precedência puramente visual), `AMB-09` (visibilidade de consultores cadastrados, convidados e históricos granulares garantindo reforço nas camadas responsáveis e preservação integral de `AMB-07`) e `AMB-10` (matriz de elegibilidade e atomicidade com preservação do convite anterior em caso de falha na operação **Convidar novamente**) expressamente decididas pelo responsável pelo produto em 2026-12-12 e incorporadas à especificação (`FR-031G`, `FR-031I`, `FR-035D`, `FR-035F`, `FR-035G`, `AC111`, `AC113`, `AC114`, `AC117` a `AC120`).
- [x] Planejamento técnico (`plan.md`), tarefas (`tasks.md`), contratos (`openapi.yaml` `0.2.6`, `authorization-matrix.md`, `test-strategy.md`, `traceability-matrix.md`) e documentos de continuidade sincronizados com a Constituição `1.4.0`, `ADR-14`, `R18–R20` e esta emenda (2026-12-12).

## Notes

- Itens pendentes não devem ser resolvidos pela implementação sem esclarecimento do responsável pelo produto.
