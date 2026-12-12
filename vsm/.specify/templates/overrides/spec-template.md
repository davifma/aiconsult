# Feature Specification: [FEATURE NAME]

**Feature Branch**: `[###-feature-name]`

**Created**: [DATE]

**Status**: Draft

**Input**: User description: "$ARGUMENTS"

## User Scenarios & Testing *(mandatory)*

Assign priorities (P1, P2, P3, etc.) to each story.
Each user story must be independently testable and include measurable acceptance scenarios.

### User Story 1 - [Brief Title] (Priority: P1)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

### Edge Cases

- What happens when [boundary condition]?
- How does the system handle [error scenario]?

## Constitution Applicability *(mandatory)*

For every item below, mark **Aplicável** or **Não aplicável** and provide a justification.

| ID | Cross-cutting requirement | Aplicabilidade | Evidência/criterion | Verification/test |
|---|---|---|---|---|
| I18N-001 | Internationalization from conception; pt-BR as initial/default interface and communication language | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| I18N-002 | User language preference and regional date, time, number and currency formats | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| I18N-003 | Time zones, Unicode, fallback translation and preservation of original contribution text | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| I18N-004 | Separação entre textos traduzíveis e código funcional | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-001 | Data minimization and legitimate, defined purposes | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-002 | Protection in transit, in storage, backups, exports and temporary files | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-003 | Anonymization, pseudonymization or masking and re-identification risk controls | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-004 | Effective access control for clients, journeys and Consultoria, Governança and Operacional profiles | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-005 | Isolation of data between clients and journeys, with denied cross-access tests | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-006 | Author identification for authorized Consultoria; anonymized maps for Governança and Operacional | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-007 | Credentials, secrets and confidential information protected and never sent to AI providers | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRIV-008 | External-provider sharing is explicit and limited to minimized data | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| VIS-001 | Identidade cromática institucional (`#3997F0`, `#FACC15`, `#808080`, `#FFFFFF`, `#F97316`), preservação semântica e associação Alpha proMpto (Tarefeiro=cinza, Conselheiro=azul, Criativo=amarelo) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| VIS-002 | Reutilização e evolução incremental do Design System compartilhado com Design Tokens centralizados (sem componentes antecipados) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| VIS-003 | Conformidade aplicável com WCAG 2.2 nível AA, contraste, navegação por teclado e não dependência exclusiva de cor | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| VIS-004 | Diferenciação entre cores semânticas institucionais e cores de estados funcionais (sucesso, erro, alerta, informação, indisponibilidade) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| INC-001 | Divisão em recortes verticais pequenos, coerentes, testáveis e perceptíveis pelo usuário, com critérios de aceite identificáveis | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| INC-002 | Classificação proporcional de pendências (impedimentos reais, dívidas que permitem continuidade, requisitos obrigatórios antes da publicação) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| INC-003 | Continuidade independente do agente, priorização das nove skills oficiais do Spec Kit e convergência integral antes do encerramento do incremento | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| INC-004 | Revisão arquitetural obrigatória e proporcional diante de falhas identificando a camada responsável pela causa raiz, avaliando contratos entre camadas, justificando explicitamente alterações em múltiplas camadas, preservando responsabilidades arquiteturais sem refatoração generalizada e cobrindo falha original e cenários relacionados em regressão (Princípios II, XIX e XX) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| ARCH-001 | Separação de responsabilidades em no mínimo três camadas (Dados, Negócio e Apresentação) com contratos explícitos, testabilidade independente por camada, nenhuma regra crítica dependente exclusivamente da apresentação e justificativa técnica explícita para alterações em múltiplas camadas ou no modelo de dados (Princípio XX) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |
| PRES-001 | Independência e organização contextual da apresentação: entidades identificáveis por chave única exibidas uma única vez nas listagens principais (situação atual, informações relevantes e histórico resumido) com histórico completo nos detalhes respeitando permissões, privacidade e retenção — ressalvadas interfaces específicas de eventos/auditoria — sem ditar armazenamento, eliminar histórico, inventar estados ou substituir integridade/autorização (Princípio XXI) | [Aplicável/Não aplicável] | [Evidência] | [Mecanismo de teste] |

Any **Não aplicável** entry must include the reason and reference the affected requirement or scope boundary.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: [Sistema DEVE realizar uma capacidade específica]
- **FR-002**: [Sistema DEVE ...]

### Non-Functional Requirements

- **NFR-001**: [Requisito mensurável de i18n, privacidade, segurança ou acessibilidade]
- **NFR-002**: [Requisito mensurável de controle de acesso ou retenção]

### Key Entities *(include if feature involves data)*

- **[Entity 1]**: [Description, ownership, sensitive fields and retention if applicable]
- **[Entity 2]**: [Description, access profiles and anonymization/pseudonymization if applicable]

## Acceptance and Test Criteria *(mandatory)*

For each acceptance criterion, identify an automated test or an explicit, justified feasibility exception.

- **AC-001**: [Given/When/Then behavior]
- **AC-002**: [Authorization denial scenario, including an unauthorized cross-profile or cross-client attempt]
- **AC-003**: [Internationalization, regional format or translation fallback scenario, when applicable]
- **AC-004**: [Privacy, minimization, masking or anonymization scenario, when applicable]
- **AC-005**: [Visual identity, Design Tokens reuse, WCAG 2.2 AA contrast/keyboard and non-color-only communication scenario, when applicable]
- **AC-006**: [Incremental vertical slice acceptance criteria, proportional evidence and explicit distinction from full user story/increment closure]
- **AC-007**: [Layered responsibility boundary, independent layer testability, and contextual presentation scenario — e.g., unique-key entity deduplication in primary listing vs full history in details without losing audit/authorization guarantees — when applicable]

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: [Technology-agnostic and measurable user outcome]
- **SC-002**: [Technology-agnostic security, privacy or i18n outcome]

## Assumptions

- [Assumption with scope impact]
- [Dependency]
