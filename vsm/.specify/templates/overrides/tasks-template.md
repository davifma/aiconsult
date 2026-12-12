---
description: "Task list template for feature implementation"
---

# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`

**Prerequisites**: plan.md and spec.md are required.

**Tests**: Automated tests are mandatory whenever technically feasible. Test-first behavior
is required for behavioral changes. An exception requires a documented rationale and
approval from the product owner.

**Organization**: Organize tasks by user story and preserve traceability to FR, NFR, AC and
Constitution principle identifiers.

## Format: `[ID] [P?] [Story] Description`

- [P] indicates tasks that can run in parallel without shared file dependencies.
- [Story] identifies the owning user story.
- Every task must have an exact repository-relative file path.

## Phase 1: Setup

- [ ] T001 Create project structure per implementation plan
- [ ] T002 Configure i18n foundation and pt-BR default only when applicable
- [ ] T003 Configure secure configuration and test secret handling
- [ ] T004 Configure automated test tooling and traceability

## Phase 2: Foundational and Constitutional Gates

- [ ] T005 [P] Implement authentication and least-privilege authorization
- [ ] T006 [P] Implement effective isolation between clients and journeys
- [ ] T007 [P] Implement protected credentials and secret-storage baseline
- [ ] T008 [P] Implement required anonymization, pseudonymization or masking behavior
- [ ] T009 [P] Implement author-visibility rules for Consultoria, Governança and Operacional
- [ ] T010 [P] Implement internationalization foundation and fallback behavior, when applicable
- [ ] T011 [P] Add automated authorization tests for allowed access and denied cross-profile/cross-client/cross-journey access
- [ ] T012 [P] Add automated privacy tests for minimization, masking, anonymization and provider-data sharing
- [ ] T013 [P] Add automated i18n tests for pt-BR, user preference, regional formats and fallback
- [ ] T014 [P] Define or incrementally evolve centralized Design Tokens and shared Design System primitives needed by the slice (Principle XVIII; no premature components)
- [ ] T015 [P] Add visual-identity and WCAG 2.2 AA accessibility verification tasks (contrast, keyboard navigation, non-color-only cues, semantic vs functional state colors) when UI is affected
- [ ] T016 [P] Verify architectural layer boundaries (Data, Business, Presentation), independent testability per layer, explicit technical justification for any data-model or multi-layer change, and contextual presentation independence (Principles XX and XXI)

## Test-First Requirement

For each behavioral change:

1. Add the focused automated test.
2. Confirm the test fails before implementation.
3. Implement the smallest compliant change.
4. Confirm the test and relevant suite pass.

No implementation task may be marked complete before its measurable automated verification,
or approved documented exception, is complete.

For bug fixes or failures identified at any stage (development, automated/exploratory testing,
Code Review or product use), perform a proportional architectural review before implementing the
fix (Principles II, XIX and XX): reproduce and contextualize, identify root cause and the
responsible architectural layer (never assuming the manifestation layer is the root-cause layer),
review affected component architecture, contracts and inter-layer interactions, check related
scenarios of the same problem class, assess whether the architecture favors recurrence, fix the
root cause in the responsible layer, explicitly justify any change needed in other layers,
demonstrate preserved architectural responsibilities without shifting responsibilities improperly,
add regression tests for the original failure, related scenarios and affected layer contracts, and
record architectural decisions and validation evidence. Review broadly enough to understand the
problem, but intervene proportionally — architectural review does not authorize generalized
refactoring, and unassessed point fixes must not accumulate.

## Phase 3: User Story 1

**Goal**: [Story goal]

**Independent Test**: [How this story is independently verified]

### Tests

- [ ] T020 [P] [US1] Contract test for FR/NFR acceptance scenarios
- [ ] T021 [P] [US1] Integration test for the complete user journey
- [ ] T022 [P] [US1] Authorization test for denied and allowed access
- [ ] T023 [P] [US1] i18n/privacy test when applicable, with explicit N/A justification in its description

### Implementation

- [ ] T024 [P] [US1] Implement functional requirement
- [ ] T025 [US1] Implement validation and privacy-preserving error handling
- [ ] T026 [US1] Implement auditability without unnecessary personal-data exposure
- [ ] T027 [US1] Integrate external providers only with approved minimized data, when applicable

**Checkpoint**: User Story 1 has passing automated verification and meets the Constitution Check.

## Phase N: Polish and Cross-Cutting Concerns

- [ ] TN01 [P] Documentation updates in pt-BR
- [ ] TN02 [P] Security hardening and secret scan
- [ ] TN03 [P] Internationalization consistency and fallback verification
- [ ] TN04 [P] Privacy, LGPD and re-identification risk verification
- [ ] TN05 [P] Accessibility (WCAG 2.2 AA), visual identity coherence and user-facing clarity verification
- [ ] TN06 [P] Run full relevant automated test suite (without repeating already approved tests lacking regression or relevant change)
- [ ] TN07 [P] Verify traceability from FR/NFR/AC to implementation and tests
- [ ] TN08 [P] Update continuity documents (`AGENTS.md`, `HANDOFF.md`, `TEST-STATUS.md`, `TECHNICAL-DEBT.md`) with proportional 3-tier classification of pending items
- [ ] TN09 Run full increment convergence verification via `/speckit-converge` before increment closure (Principle XIX)

## Incremental Acceptance and Continuity (Principle XIX)

- Prioritize the nine official Spec Kit skills without modifying them or creating a custom incremental-acceptance skill.
- Each vertical slice must record identifiable acceptance criteria, automated and applicable manual evidence, known limitations, and explicit product-owner acceptance (never declared by the agent).
- Accepting a vertical slice does not automatically conclude a user story, phase, or increment, and is distinct from versioning, CI approval, and publication authorization.
- Classify pending items strictly into: (1) real blockers for the current delivery, (2) technical debts allowing continuity, and (3) mandatory pre-publication requirements.
- Do not repeat previously approved tests without technical justification, regression need, or relevant behavioral change.
- Passing automated tests alone does not prove architectural consistency; mandatory proportional architectural review applies to failures across all components and layers (Data, Business, Presentation, integrations, security, infrastructure and AI agents), ensuring root-cause fixes in the responsible layer, explicit justification for multi-layer or data-model changes, and presentation independence without mandating generalized refactors (Principles II, XIX, XX and XXI).

## Exception Register

For every test or constitutional exception, state:

- Affected requirement/principle.
- Technical reason it is not feasible.
- Risk/impact.
- Mitigation.
- Explicit product-owner approval.

## Dependencies and Execution Order

Setup and Foundational phases block user-story implementation.
Tests must precede corresponding behavioral implementation.
Tasks that share files or authorization/privacy/i18n state must remain sequential unless
independently verifiable.
