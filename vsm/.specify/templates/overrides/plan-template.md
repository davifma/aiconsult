# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]

**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

## Summary

[Extract from the feature specification: primary requirement and technical approach]

## Technical Context

**Language/Version**: [e.g., Portuguese/Brazilian PT-BR by default; source language NEEDS CLARIFICATION]

**Primary Dependencies**: [Dependencies]

**Storage**: [Storage and data-classification details]

**Testing**: [Automated test framework and planned authorization, i18n and privacy tests]

**Target Platform**: [Platform]

**Project Type**: [library/CLI/web-service/mobile]

**Performance Goals**: [Metrics]

**Constraints**: [Internationalization, privacy, security and LGPD constraints]

**Scale/Scope**: [Scope and data volume]

## Constitution Check *(mandatory; re-check after design)*

The plan must evaluate every principle. A "Sim" entry requires evidence and a verification mechanism.
A "Não" or exception is not acceptable without explicit approval from the product owner.

| Principle | Aplicável | Conformidade pretendida/evidence | Mechanismo de verificação | Exceção | Justificativa/approval |
|---|---|---|---|---|---|
| I. Especificação antes da implementação | [Sim/Não] | [Evidence] | [Test/review] | [None/description] | [Justification or "Requires product-owner approval"] |
| II. Verificação orientada por testes | [Sim/Não] | [Evidence for test-first, independent testability per architectural layer, inter-layer contract checks, and regression on the responsible layer covering original failures and related scenarios, recognizing automated tests alone do not prove architectural consistency] | [Automated per-layer test strategy and architectural review evidence] | [None/description] | [Justification or "Requires product-owner approval"] |
| III. Mudanças pequenas, independentes e revisáveis | [Sim/Não] | [Evidence] | [Review/scope control] | [None/description] | [Justification or "Requires product-owner approval"] |
| IV. Observabilidade e qualidade diagnóstica | [Sim/Não] | [Evidence] | [Log/diagnostic test] | [None/description] | [Justification or "Requires product-owner approval"] |
| V. Segurança e confiabilidade por projeto | [Sim/Não] | [Evidence] | [Security test/review] | [None/description] | [Justification or "Requires product-owner approval"] |
| VI. Colaboração desde a fundação | [Sim/Não] | [Evidence] | [Authorization/client-journey test] | [None/description] | [Justification or "Requires product-owner approval"] |
| VII. Facilitador Digital como componente central | [Sim/Não] | [Evidence] | [Journey/UI/permission test] | [None/description] | [Justification or "Requires product-owner approval"] |
| VIII. Controle compartilhado entre humanos e IA | [Sim/Não] | [Evidence] | [Control-state and recovery test] | [None/description] | [Justification or "Requires product-owner approval"] |
| IX. Independência de fornecedores de IA | [Sim/Não] | [Evidence] | [Adapter/configuration test] | [None/description] | [Justification or "Requires product-owner approval"] |
| X. Integridade metodológica | [Sim/Não] | [Evidence] | [Journey-method test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XI. Inteligência coletiva | [Sim/Não] | [Evidence] | [Collection/consolidation test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XII. Visibilidade e integridade dos resultados | [Sim/Não] | [Evidence] | [Map/authorization/export test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XIII. Experiência centrada no humano | [Sim/Não] | [Evidence] | [Usability and i18n test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XIV. Sustentabilidade econômica | [Sim/Não] | [Evidence] | [Cost/service review] | [None/description] | [Justification or "Requires product-owner approval"] |
| XV. Desenvolvimento incremental orientado por especificações | [Sim/Não] | [Evidence] | [Traceability review] | [None/description] | [Justification or "Requires product-owner approval"] |
| XVI. Internacionalização desde a concepção | [Sim/Não] | [Evidence for translation strings, regional formats, timezone, fallback and Unicode] | [Automated i18n test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XVII. Privacidade e proteção de dados desde a concepção | [Sim/Não] | [Evidence for minimization, access, retention, anonymization and provider sharing] | [Automated privacy/security test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XVIII. Identidade Visual e Coerência Semântica | [Sim/Não] | [Evidence for institutional palette (#3997F0/#FACC15/#808080/#FFFFFF/#F97316), Alpha proMpto color mapping, centralized Design Tokens / incremental Design System, WCAG 2.2 AA and semantic vs functional state color separation] | [Design token review, automated/manual a11y and UI test] | [None/description] | [Justification or "Requires product-owner approval"] |
| XIX. Aceite Incremental e Continuidade do Desenvolvimento | [Sim/Não] | [Evidence for small vertical slices, proportional 3-tier pending classification, mandatory proportional architectural review upon failures identifying the responsible layer, evaluating inter-layer contracts, explicitly justifying multi-layer changes and avoiding generalized refactors or unassessed point fixes, official Spec Kit skills priority without modification, continuity docs update and full convergence plan] | [Incremental acceptance evidence, layered architectural review records, continuity docs and /speckit-converge] | [None/description] | [Justification or "Requires product-owner approval"] |
| XX. Separação de responsabilidades e arquitetura em camadas | [Sim/Não] | [Evidence of clear delimitation and contracts across Data, Business and Presentation layers (plus justified intermediate layers), independent testability per layer, no critical business/integrity/security rule solely in presentation, explicit justification for any data-model or multi-layer change, and no improper cross-layer responsibility shifting] | [Architectural boundary review, contract tests and per-layer test suites] | [None/description] | [Justification or "Requires product-owner approval"] |
| XXI. Independência e organização contextual da apresentação | [Sim/Não] | [Evidence that UI organizes data by user context rather than storage structure, displays unique-key entities once in primary listings with current state/summary and full history in details respecting permissions/privacy/retention (except explicit event/audit views), keeps visual changes decoupled from storage/business rules, preserves history/traceability/authorization, and never invents business identities/relations/states] | [UI/query contract review, presentation and authorization tests] | [None/description] | [Justification or "Requires product-owner approval"] |

Before the plan is accepted:

- Any high-risk personal-data flow must have minimization and access evidence.
- i18n must not require business-rule reimplementation.
- Authorization tests must include denied cross-profile and cross-journey attempts.
- Automated tests must be planned whenever technically feasible.
- UI changes must reuse and incrementally evolve centralized Design Tokens / shared Design System without premature components, preserving institutional color semantics and WCAG 2.2 AA compliance.
- Vertical slices must define identifiable acceptance criteria, proportional classification of pending items, continuity-document updates (`AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md`), and full convergence via `/speckit-converge` prior to increment closure.
- Failure corrections must undergo proportional architectural review — reproducing, identifying root cause and the responsible layer, checking related scenarios and inter-layer contracts, fixing in the responsible layer, explicitly justifying any change in additional layers, and proving preserved layer responsibilities without generalized refactoring or unassessed point fixes; passing automated tests alone does not prove architectural consistency (Principles II, XIX and XX).
- Architecture must explicitly delimit Data, Business and Presentation layers (and any justified intermediate layer) with clear contracts and independent testability per layer; data-model changes require a concrete data integrity, persistence, security or structural need, and visual-only changes must not force unjustified business or data-model alterations (Principles XX and XXI).
- Primary listings must present unique-key entities once according to user context (current state, relevant summary, actions bound to current state and effective permissions), reserving full history for detail views (subject to permissions, privacy and retention) and multiple occurrences strictly for explicit event/history/audit views, without inventing business states or bypassing persistence/authorization controls (Principle XXI).

## Project Structure

```text
specs/[###-feature]/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
├── quickstart.md
└── tasks.md
```

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| [Only if an approved exception exists] | [Rationale] | [Alternative analysis] |
