# [CHECKLIST TYPE] Checklist: [FEATURE NAME]

**Purpose**: Verify requirements quality and constitution conformance before implementation

**Created**: [DATE]

**Feature**: [Link to spec.md]

**Note**: This checklist is an instrument for requirements-quality review.
The `[x]` marker means the criterion was reviewed and found satisfied.
It does not mean implementation is complete.

## Constitution and Requirements Quality

- [ ] CHK001 All applicable principles I through XXI are identified.
- [ ] CHK002 Each requirement has an acceptance criterion or a documented N/A justification.
- [ ] CHK003 Vague requirements are converted into measurable, testable criteria.
- [ ] CHK004 Specification, plan and tasks have consistent terminology and scope.
- [ ] CHK005 Every functional requirement has traceable implementation and test tasks.
- [ ] CHK006 Every non-functional requirement has traceable implementation and test tasks.

## Automated Test Coverage

- [ ] CHK007 Automated tests are planned whenever technically feasible.
- [ ] CHK008 Behavioral changes include test-first tasks.
- [ ] CHK009 Authorization tests include allowed and denied attempts.
- [ ] CHK010 Cross-profile, cross-client and cross-journey access-denial cases are covered.
- [ ] CHK011 i18n and privacy tests are included when applicable.
- [ ] CHK012 Any test exception has rationale and product-owner approval.

## Internationalization

- [ ] CHK013 Internationalization is considered from the first increment.
- [ ] CHK014 pt-BR is defined as initial/default language without structural limitation.
- [ ] CHK015 Regional dates, times, numbers and currencies are specified.
- [ ] CHK016 Time zones, Unicode and fallback behavior are specified.
- [ ] CHK017 Translatable text is separated from functional code.
- [ ] CHK018 User language preference and multilingual Facilitador Digital behavior are addressed.
- [ ] CHK019 Original contributions are preserved and translations preserve methodological meaning.

## Privacy and LGPD

- [ ] CHK020 Privacy by Design, Privacy by Default and Security by Design are addressed.
- [ ] CHK021 Data collection is limited to defined and necessary purposes.
- [ ] CHK022 Data protection covers transit, storage, backups, exports and temporary files.
- [ ] CHK023 Credentials, tokens and API keys cannot be exposed to code, logs or AI providers.
- [ ] CHK024 Real personal data is excluded from development/test environments unless approved and protected.
- [ ] CHK025 Retention, deletion and secure disposal policies are specified.
- [ ] CHK026 Data-subject rights and applicable jurisdictional requirements are considered.

## Access Control and Isolation

- [ ] CHK027 Consultoria, Governança and Operacional permissions are explicitly defined.
- [ ] CHK028 Least-privilege access is specified.
- [ ] CHK029 Client and journey isolation is specified and testable.
- [ ] CHK030 Confusion, escalation or cross-tenant access paths are denied and tested.

## Authorship, Anonymization and External Providers

- [ ] CHK031 Authorized Consultoria can access contribution authorship and original traceability.
- [ ] CHK032 Governança and Operacional maps are anonymized with respect to authorship.
- [ ] CHK033 Author protection is enforced by access control, not only visual hiding.
- [ ] CHK034 Anonymization and pseudonymization requirements address re-identification risks.
- [ ] CHK035 External AI providers receive only explicit, minimized and approved information.
- [ ] CHK036 Credentials and secrets are blocked from AI-provider communications.

## Visual Identity, Design System and Accessibility (Principle XVIII)

- [ ] CHK037 Institutional color palette (`#3997F0` Gestão/Governança, `#FACC15` Criatividade, `#808080` Tarefas, `#FFFFFF` Educação, `#F97316` Pessoas) preserves semantic meaning across interfaces, maps, charts, reports and exports.
- [ ] CHK038 Alpha proMpto AI usage types follow the mandatory color mapping (Tarefeiro=cinza, Conselheiro=azul, Criativo=amarelo) when applicable.
- [ ] CHK039 Centralized Design Tokens and shared Design System components are reused and evolved incrementally without creating premature components.
- [ ] CHK040 Applicable WCAG 2.2 Level AA criteria (contrast, legibility, keyboard navigation and usability) are specified and verifiable.
- [ ] CHK041 Color is never the sole means of communicating meaning, classification, state or availability.
- [ ] CHK042 Institutional semantic colors are clearly distinguished from functional state colors (success, error, warning, info, unavailability).

## Incremental Acceptance and Development Continuity (Principle XIX)

- [ ] CHK043 The nine official Spec Kit skills are prioritized without modifying them or introducing a custom incremental-acceptance skill.
- [ ] CHK044 Increment scope is decomposed into small, coherent, testable, user-perceptible vertical slices respecting test-first.
- [ ] CHK045 Slice acceptance criteria require proportional automated/manual evidence and explicit product-owner approval without implying full user-story/increment completion.
- [ ] CHK046 Pending items are classified into real delivery blockers, technical debts allowing continuity, and mandatory pre-publication requirements.
- [ ] CHK047 Agent-independent continuity documents (`AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md`) remain aligned with official Spec Kit artifacts.
- [ ] CHK048 Full convergence verification via `/speckit-converge` is planned before closing the increment, distinct from incremental acceptance, versioning, CI approval and publication authorization.
- [ ] CHK049 Failure-handling and regression practices enforce proportional architectural review identifying root cause and responsible layer, evaluating inter-layer contracts and related scenarios of the same problem class, fixing in the responsible layer with explicit justification for multi-layer changes, and recording decisions/evidence without authorizing generalized refactoring (Principles II, XIX and XX).
- [ ] CHK050 Verification criteria recognize that passing automated tests alone does not prove architectural consistency, require independent layer testability, and prohibit accumulating unassessed point fixes or shifting responsibilities improperly across layers (Principles II, XIX and XX).

## Layered Architecture and Separation of Responsibilities (Principle XX)

- [ ] CHK051 Data, Business and Presentation layers (plus any justified intermediate layer) have clearly delimited responsibilities and well-defined communication contracts.
- [ ] CHK052 Each architectural layer is independently testable, with contract/interaction verification planned where layers meet.
- [ ] CHK053 No critical business rule, integrity constraint or security/authorization check depends exclusively on the Presentation layer.
- [ ] CHK054 Any planned change to the data architecture/model is explicitly justified by a concrete data integrity, persistence, security or structural need.
- [ ] CHK055 Any planned change spanning multiple layers includes an explicit technical justification for each affected layer and preserves existing contracts wherever possible.
- [ ] CHK056 Visual-only or presentation-only changes do not trigger unjustified changes to business rules or the data model.

## Presentation Independence and Contextual Organization (Principle XXI)

- [ ] CHK057 Information is organized by user context and needs rather than mirroring physical storage structure.
- [ ] CHK058 Unique-key entities (such as people, clients and journeys) appear once in primary contextual listings, highlighting current state, relevant information and summarized history.
- [ ] CHK059 Complete available history is presented in detail views respecting access permissions, privacy and retention policies (while dedicated event, history or audit views may explicitly display multiple occurrences per entity).
- [ ] CHK060 Filters, groupings, sorting and visual consolidations live in Presentation and its supporting query mechanisms without dictating storage structure or forcing unnecessary data/business changes.
- [ ] CHK061 Visual consolidation preserves historical records and traceability and never replaces data integrity or authorization controls.
- [ ] CHK062 Available UI actions reflect both the entity's current state and the operator's effective permissions, and Presentation never invents business identities, relationships or states.

## Notes

- Mark items `[x]` only after reviewer confirmation.
- Leave non-applicable items unchecked only if the specification contains a written justification.
- `/speckit-implement` reads unchecked items as a gate and must not modify this checklist.
- Add findings and traceability references inline.
