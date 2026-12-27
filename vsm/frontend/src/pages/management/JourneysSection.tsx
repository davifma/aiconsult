import {
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Building2, CheckCircle2, Compass, PauseCircle, PencilLine, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { fetchWithSessionRecovery } from "../../lib/sessionRecovery";
import type { ClientRecord } from "./ClientsSection";
import {
  initialJourneysState,
  journeysReducer,
  selectHasOutdatedEditorBase,
  selectSelectedJourney,
  selectVisibleJourneys,
  type ClientFilterOption,
  type JourneyRecord,
  type JourneyStatus,
} from "./journeysState";

export type { JourneyRecord, JourneyStatus };

type JourneyListPayload = {
  items: JourneyRecord[];
};

type JourneysSectionProps = {
  accessToken: string;
  apiBaseUrl: string;
  clients: ClientRecord[];
};

function formatDateTimePtBr(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(parsed);
}

export function JourneysSection({ accessToken, apiBaseUrl, clients }: JourneysSectionProps) {
  const { t } = useTranslation();
  const filterSelectId = useId();
  const createClientSelectId = useId();
  const createDescriptionId = useId();
  const createDescriptionHintId = useId();
  const editDescriptionId = useId();
  const editDescriptionHintId = useId();
  const editStatusSelectId = useId();

  const [state, dispatch] = useReducer(journeysReducer, initialJourneysState);

  const editSectionRef = useRef<HTMLElement | null>(null);
  const editNameInputRef = useRef<HTMLInputElement | null>(null);
  const createNameInputRef = useRef<HTMLInputElement | null>(null);
  const newJourneyButtonRef = useRef<HTMLButtonElement | null>(null);
  const journeyTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Imperative concurrency & cancellation controls (non-render concerns)
  const opSeqRef = useRef(0);
  const loadAbortControllerRef = useRef<AbortController | null>(null);
  const inspectAbortControllerRef = useRef<AbortController | null>(null);
  const submittingCreateSessionRef = useRef<number | null>(null);
  const savingJourneyIdsRef = useRef<Set<string>>(new Set());
  const stateRef = useRef(state);
  stateRef.current = state;

  function nextOpSeq(): number {
    opSeqRef.current += 1;
    return opSeqRef.current;
  }

  const journeys = useMemo(() => selectVisibleJourneys(state), [state]);
  const selectedJourney = selectSelectedJourney(state);
  const selectedJourneyId = selectedJourney?.id ?? null;
  const hasOutdatedEditorBase = selectHasOutdatedEditorBase(state);

  const { list, createForm, editor, feedbackItems, savingJourneyIds } = state;
  const loadingList = list.status === "loading" || list.loadedFilterClientId !== list.filterClientId;
  const creating =
    createForm.submittingSession !== null && createForm.submittingSession === createForm.session;
  const savingEdit = selectedJourneyId !== null && savingJourneyIds.includes(selectedJourneyId);

  const filterClientOptions = useMemo<ClientFilterOption[]>(() => {
    const optionMap = new Map<string, string>();
    for (const client of clients) {
      optionMap.set(client.id, client.name);
    }
    for (const context of state.journeyClientContexts) {
      if (!optionMap.has(context.id)) {
        optionMap.set(context.id, context.name);
      }
    }
    return Array.from(optionMap.entries()).map(([id, name]) => ({ id, name }));
  }, [clients, state.journeyClientContexts]);

  useEffect(() => {
    return () => {
      loadAbortControllerRef.current?.abort();
      inspectAbortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const requestSeq = nextOpSeq();
    const activeFilter = list.filterClientId;

    loadAbortControllerRef.current?.abort();
    const controller = new AbortController();
    loadAbortControllerRef.current = controller;

    let active = true;
    dispatch({ type: "LIST_REQUEST_STARTED", requestSeq });

    async function fetchAuthorizedJourneys() {
      try {
        const query = activeFilter ? `?client_id=${encodeURIComponent(activeFilter)}` : "";
        const response = await fetchWithSessionRecovery(`${apiBaseUrl}/api/journeys${query}`, {
          accessToken,
          signal: controller.signal,
        });
        if (!active || controller.signal.aborted) {
          return;
        }
        if (!response.ok) {
          throw new Error("journeys_load_failed");
        }
        const data = (await response.json()) as JourneyListPayload;
        if (!active || controller.signal.aborted) {
          return;
        }
        const items = Array.isArray(data.items) ? data.items : [];
        dispatch({
          type: "LIST_REQUEST_SUCCEEDED",
          requestSeq,
          filterClientId: activeFilter,
          items,
        });
      } catch (error) {
        if (
          !active ||
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        dispatch({
          type: "LIST_REQUEST_FAILED",
          requestSeq,
          filterClientId: activeFilter,
          errorMessage: t("journeys.loadError"),
        });
      }
    }

    void fetchAuthorizedJourneys();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, apiBaseUrl, list.filterClientId, list.refreshTick, t]);

  useEffect(() => {
    dispatch({ type: "CLIENTS_SYNCED", clients });
  }, [clients, list.filterClientId]);

  useEffect(() => {
    if (!selectedJourneyId) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      editSectionRef.current?.scrollIntoView?.({ block: "nearest" });
      editNameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedJourneyId, editor.session]);

  useEffect(() => {
    if (!createForm.open) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      createNameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [createForm.open, createForm.session]);

  useEffect(() => {
    const request = state.focusRequest;
    if (!request) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      const current = stateRef.current;
      if (current.focusRequest?.seq !== request.seq) {
        return;
      }
      if (request.kind === "new-journey-button") {
        if (!current.createForm.open && current.editor.journeyId === null) {
          newJourneyButtonRef.current?.focus();
        }
      } else if (request.kind === "journey-trigger") {
        if (current.editor.journeyId === null && !current.createForm.open) {
          journeyTriggerRefs.current[request.journeyId]?.focus();
        }
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [state.focusRequest]);

  function closeEditPanel(restoreOriginFocus = true) {
    inspectAbortControllerRef.current?.abort();
    inspectAbortControllerRef.current = null;
    dispatch({ type: "EDITOR_CLOSED", restoreOriginFocus });
  }

  function handleEditSectionKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && !savingEdit) {
      event.preventDefault();
      closeEditPanel(true);
    }
  }

  function handleCreateFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape" && !creating) {
      event.preventDefault();
      handleToggleCreateForm();
    }
  }

  function validateJourneyName(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) {
      return t("journeys.nameRequiredError");
    }
    if (trimmed.length > 160) {
      return t("journeys.nameTooLongError");
    }
    return "";
  }

  function validateJourneyDescription(raw: string): string {
    if (raw.trim().length > 1000) {
      return t("journeys.descriptionTooLongError");
    }
    return "";
  }

  function handleToggleCreateForm() {
    if (!createForm.open) {
      inspectAbortControllerRef.current?.abort();
      inspectAbortControllerRef.current = null;
    }
    dispatch({ type: "CREATE_FORM_TOGGLED", clients });
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const currentForm = stateRef.current.createForm;
    const submitSession = currentForm.session;
    if (submittingCreateSessionRef.current === submitSession) {
      return;
    }

    const clientError = !currentForm.clientId ? t("journeys.clientRequiredError") : "";
    const nameError = validateJourneyName(currentForm.name);
    const descriptionError = validateJourneyDescription(currentForm.description);

    if (clientError || nameError || descriptionError) {
      dispatch({
        type: "CREATE_VALIDATION_FAILED",
        clientError,
        nameError,
        descriptionError,
      });
      return;
    }

    const submittedName = currentForm.name.trim();
    const submittedDescription = currentForm.description.trim();
    const submitRevision = currentForm.revision;
    submittingCreateSessionRef.current = submitSession;
    dispatch({ type: "CREATE_SUBMIT_STARTED", submitSession, submitRevision });

    try {
      const response = await fetch(`${apiBaseUrl}/api/journeys`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: currentForm.clientId,
          name: submittedName,
          description: submittedDescription,
        }),
      });
      if (!response.ok) {
        throw new Error("journey_create_failed");
      }
      const created = (await response.json()) as JourneyRecord;
      const completedAtSeq = nextOpSeq();
      dispatch({
        type: "CREATE_SUBMIT_SUCCEEDED",
        submitSession,
        submitRevision,
        completedAtSeq,
        created,
        successMessage: t("journeys.createdSuccess", { name: created.name }),
      });
    } catch {
      dispatch({
        type: "CREATE_SUBMIT_FAILED",
        submitSession,
        submitRevision,
        errorMessage: t("journeys.createError", { name: submittedName }),
      });
    } finally {
      if (submittingCreateSessionRef.current === submitSession) {
        submittingCreateSessionRef.current = null;
      }
    }
  }

  async function handleInspectJourney(journeyId: string) {
    if (stateRef.current.editor.loadingDetailId === journeyId) {
      return;
    }
    const inspectSeq = nextOpSeq();
    inspectAbortControllerRef.current?.abort();
    const controller = new AbortController();
    inspectAbortControllerRef.current = controller;

    dispatch({ type: "INSPECT_STARTED", journeyId, inspectSeq });

    try {
      const response = await fetchWithSessionRecovery(`${apiBaseUrl}/api/journeys/${journeyId}`, {
        accessToken,
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        return;
      }
      if (!response.ok) {
        throw new Error("journey_detail_failed");
      }
      const detail = (await response.json()) as JourneyRecord;
      if (controller.signal.aborted) {
        return;
      }
      dispatch({
        type: "INSPECT_SUCCEEDED",
        inspectSeq,
        startedAtSeq: inspectSeq,
        detail,
      });
    } catch (error) {
      if (
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      dispatch({
        type: "INSPECT_FAILED",
        inspectSeq,
        errorMessage: t("journeys.detailError"),
      });
    } finally {
      if (inspectAbortControllerRef.current === controller) {
        inspectAbortControllerRef.current = null;
      }
      dispatch({ type: "INSPECT_FINISHED", inspectSeq });
    }
  }

  async function handleUpdateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const currentState = stateRef.current;
    const currentSelected = selectSelectedJourney(currentState);
    if (!currentSelected) {
      return;
    }
    const targetJourneyId = currentSelected.id;
    const targetJourneyName = currentSelected.name;
    if (savingJourneyIdsRef.current.has(targetJourneyId)) {
      return;
    }

    const nameError = validateJourneyName(currentState.editor.name);
    const descriptionError = validateJourneyDescription(currentState.editor.description);
    if (nameError || descriptionError) {
      dispatch({
        type: "PATCH_VALIDATION_FAILED",
        nameError,
        descriptionError,
      });
      return;
    }

    const submitSession = currentState.editor.session;
    const submitRevision = currentState.editor.draftRevision;
    savingJourneyIdsRef.current.add(targetJourneyId);
    dispatch({ type: "PATCH_STARTED", journeyId: targetJourneyId });

    try {
      const response = await fetch(`${apiBaseUrl}/api/journeys/${targetJourneyId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: currentState.editor.name.trim(),
          description: currentState.editor.description.trim(),
          status: currentState.editor.status,
        }),
      });
      if (!response.ok) {
        throw new Error("journey_update_failed");
      }
      const updated = (await response.json()) as JourneyRecord;
      const completedAtSeq = nextOpSeq();
      dispatch({
        type: "PATCH_SUCCEEDED",
        journeyId: targetJourneyId,
        submitSession,
        submitRevision,
        completedAtSeq,
        updated,
        successMessage: t("journeys.updatedSuccess", { name: updated.name }),
      });
    } catch {
      dispatch({
        type: "PATCH_FAILED",
        journeyId: targetJourneyId,
        errorMessage: t("journeys.updateError", { name: targetJourneyName }),
      });
    } finally {
      savingJourneyIdsRef.current.delete(targetJourneyId);
    }
  }

  return (
    <Card className="border-t-4 border-t-[var(--vsm-brand-governance)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vsm-brand-primary)]">
            {t("journeys.eyebrow")}
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[var(--vsm-text-primary)]">
            {t("journeys.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--vsm-text-secondary)]">
            {t("journeys.description")}
          </p>
        </div>

        <Button
          className="shrink-0"
          disabled={clients.length === 0 && !createForm.open}
          onClick={handleToggleCreateForm}
          ref={newJourneyButtonRef}
          variant={createForm.open ? "secondary" : "primary"}
        >
          {createForm.open ? (
            <>
              <X aria-hidden="true" size={16} />
              {t("journeys.cancel")}
            </>
          ) : (
            <>
              <Plus aria-hidden="true" size={16} />
              {t("journeys.newJourney")}
            </>
          )}
        </Button>
      </div>

      {filterClientOptions.length > 0 && (
        <div className="mt-5 min-w-0 max-w-sm space-y-2">
          <label
            className="block text-sm font-medium text-[var(--vsm-text-primary)]"
            htmlFor={filterSelectId}
          >
            {t("journeys.filterLabel")}
          </label>
          <select
            className="vsm-input"
            id={filterSelectId}
            onChange={(event) => {
              const nextFilterClientId = event.target.value;
              if (nextFilterClientId === stateRef.current.list.filterClientId) {
                return;
              }
              inspectAbortControllerRef.current?.abort();
              inspectAbortControllerRef.current = null;
              dispatch({ type: "FILTER_CHANGED", filterClientId: nextFilterClientId });
            }}
            value={list.filterClientId}
          >
            <option value="">{t("journeys.filterAllClients")}</option>
            {filterClientOptions.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {feedbackItems.length > 0 && (
        <div className="mt-5 space-y-2">
          {feedbackItems.map((item) => (
            <StatusBanner key={item.id} state={item.state}>
              {item.message}
            </StatusBanner>
          ))}
        </div>
      )}

      {createForm.open && (
        <form
          className="mt-6 space-y-4 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-brand-border-soft)] bg-[var(--vsm-brand-surface-soft)] p-4 sm:p-5"
          noValidate
          onKeyDown={handleCreateFormKeyDown}
          onSubmit={handleCreateSubmit}
        >
          <div className="space-y-2">
            <label
              className="block text-sm font-medium text-[var(--vsm-text-primary)]"
              htmlFor={createClientSelectId}
            >
              {t("journeys.clientLabel")}
            </label>
            <select
              aria-invalid={createForm.clientError ? true : undefined}
              className="vsm-input"
              id={createClientSelectId}
              onChange={(event) =>
                dispatch({
                  type: "CREATE_DRAFT_CHANGED",
                  field: "clientId",
                  value: event.target.value,
                })
              }
              required
              value={createForm.clientId}
            >
              <option value="">{t("journeys.clientPlaceholder")}</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
            {createForm.clientError && (
              <p
                className="text-sm font-medium text-[var(--vsm-state-error-ink)]"
                role="alert"
              >
                {createForm.clientError}
              </p>
            )}
          </div>

          <FormField
            error={createForm.nameError || undefined}
            hint={t("journeys.nameHint")}
            label={t("journeys.nameLabel")}
            maxLength={160}
            onChange={(event) =>
              dispatch({
                type: "CREATE_DRAFT_CHANGED",
                field: "name",
                value: event.target.value,
              })
            }
            placeholder={t("journeys.namePlaceholder")}
            ref={createNameInputRef}
            required
            value={createForm.name}
          />

          <div className="space-y-2">
            <label
              className="block text-sm font-medium text-[var(--vsm-text-primary)]"
              htmlFor={createDescriptionId}
            >
              {t("journeys.descriptionLabel")}
            </label>
            <textarea
              aria-describedby={createDescriptionHintId}
              aria-invalid={createForm.descriptionError ? true : undefined}
              className="vsm-input min-h-[5.5rem] resize-y"
              id={createDescriptionId}
              maxLength={1000}
              onChange={(event) =>
                dispatch({
                  type: "CREATE_DRAFT_CHANGED",
                  field: "description",
                  value: event.target.value,
                })
              }
              placeholder={t("journeys.descriptionPlaceholder")}
              rows={3}
              value={createForm.description}
            />
            <p className="text-xs text-[var(--vsm-text-secondary)]" id={createDescriptionHintId}>
              {t("journeys.descriptionHint")}
            </p>
            {createForm.descriptionError && (
              <p
                className="text-sm font-medium text-[var(--vsm-state-error-ink)]"
                role="alert"
              >
                {createForm.descriptionError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <Button disabled={creating} type="submit" variant="primary">
              {creating ? t("journeys.creating") : t("journeys.createSubmit")}
            </Button>
            <Button disabled={creating} onClick={handleToggleCreateForm} variant="secondary">
              {t("journeys.cancel")}
            </Button>
          </div>
        </form>
      )}

      {selectedJourney && (
        <section
          aria-label={t("journeys.detailTitle")}
          className="mt-6 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-canvas)] p-4 sm:p-5"
          onKeyDown={handleEditSectionKeyDown}
          ref={editSectionRef}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[var(--vsm-text-primary)]">
              {t("journeys.detailTitle")}
            </h3>
            <Button onClick={() => closeEditPanel(true)} variant="link">
              {t("journeys.closeDetail")}
            </Button>
          </div>

          <dl className="mt-3 grid gap-2 text-xs text-[var(--vsm-text-secondary)] sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="font-semibold text-[var(--vsm-text-primary)]">
                {t("journeys.clientMeta")}
              </dt>
              <dd className="[overflow-wrap:anywhere]">{selectedJourney.client_name}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--vsm-text-primary)]">
                {t("journeys.createdAt")}
              </dt>
              <dd>{formatDateTimePtBr(selectedJourney.created_at)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--vsm-text-primary)]">
                {t("journeys.updatedAt")}
              </dt>
              <dd>{formatDateTimePtBr(selectedJourney.updated_at)}</dd>
            </div>
          </dl>

          {hasOutdatedEditorBase && (
            <div className="mt-4 space-y-3">
              <StatusBanner state="warning">{t("journeys.outdatedBaseWarning")}</StatusBanner>
              <div>
                <Button
                  onClick={() => dispatch({ type: "EDITOR_SYNC_LATEST" })}
                  type="button"
                  variant="secondary"
                >
                  {t("journeys.loadLatestVersion")}
                </Button>
              </div>
            </div>
          )}

          <form className="mt-4 space-y-4" noValidate onSubmit={handleUpdateSubmit}>
            <FormField
              error={editor.nameError || undefined}
              hint={t("journeys.nameHint")}
              label={t("journeys.nameLabel")}
              maxLength={160}
              onChange={(event) =>
                dispatch({
                  type: "EDITOR_DRAFT_CHANGED",
                  field: "name",
                  value: event.target.value,
                })
              }
              ref={editNameInputRef}
              required
              value={editor.name}
            />

            <div className="space-y-2">
              <label
                className="block text-sm font-medium text-[var(--vsm-text-primary)]"
                htmlFor={editDescriptionId}
              >
                {t("journeys.descriptionLabel")}
              </label>
              <textarea
                aria-describedby={editDescriptionHintId}
                aria-invalid={editor.descriptionError ? true : undefined}
                className="vsm-input min-h-[5.5rem] resize-y"
                id={editDescriptionId}
                maxLength={1000}
                onChange={(event) =>
                  dispatch({
                    type: "EDITOR_DRAFT_CHANGED",
                    field: "description",
                    value: event.target.value,
                  })
                }
                rows={3}
                value={editor.description}
              />
              <p className="text-xs text-[var(--vsm-text-secondary)]" id={editDescriptionHintId}>
                {t("journeys.descriptionHint")}
              </p>
              {editor.descriptionError && (
                <p
                  className="text-sm font-medium text-[var(--vsm-state-error-ink)]"
                  role="alert"
                >
                  {editor.descriptionError}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                className="block text-sm font-medium text-[var(--vsm-text-primary)]"
                htmlFor={editStatusSelectId}
              >
                {t("journeys.statusLabel")}
              </label>
              <select
                className="vsm-input"
                id={editStatusSelectId}
                onChange={(event) =>
                  dispatch({
                    type: "EDITOR_DRAFT_CHANGED",
                    field: "status",
                    value: event.target.value,
                  })
                }
                value={editor.status}
              >
                <option value="active">{t("journeys.statusActive")}</option>
                <option value="inactive">{t("journeys.statusInactive")}</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button disabled={savingEdit} type="submit" variant="primary">
                {savingEdit ? t("journeys.saving") : t("journeys.saveChanges")}
              </Button>
              <Button
                disabled={savingEdit}
                onClick={() => closeEditPanel(true)}
                variant="secondary"
              >
                {t("journeys.cancel")}
              </Button>
            </div>
          </form>
        </section>
      )}

      <div className="mt-6">
        {loadingList && <StatusBanner state="info">{t("journeys.loading")}</StatusBanner>}

        {!loadingList && list.status === "error" && (
          <div className="space-y-3">
            <StatusBanner state="error">{list.errorMessage}</StatusBanner>
            <div>
              <Button
                onClick={() => dispatch({ type: "LIST_RETRY_REQUESTED" })}
                type="button"
                variant="secondary"
              >
                {t("journeys.retryLoad")}
              </Button>
            </div>
          </div>
        )}

        {!loadingList && list.status === "ready" && journeys.length === 0 && (
          <div className="rounded-[var(--vsm-radius-md)] border border-dashed border-[var(--vsm-border-strong)] bg-[var(--vsm-surface-canvas)] p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-primary)]">
              <Compass aria-hidden="true" size={20} />
            </div>
            <p className="text-sm font-medium text-[var(--vsm-text-primary)]">
              {list.filterClientId ? t("journeys.emptyForClient") : t("journeys.empty")}
            </p>
            <p className="mt-1 text-xs text-[var(--vsm-text-secondary)]">
              {clients.length === 0
                ? t("journeys.emptyNoClientsHint")
                : t("journeys.emptyHint")}
            </p>
          </div>
        )}

        {!loadingList && list.status === "ready" && journeys.length > 0 && (
          <ul className="space-y-3" data-vsm-journey-list="authorized">
            {journeys.map((journey) => {
              const isActive = journey.status === "active";
              const isSelected = selectedJourneyId === journey.id;
              return (
                <li
                  className="flex flex-col gap-3 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] p-4 sm:flex-row sm:items-start sm:justify-between"
                  key={journey.id}
                >
                  <div className="min-w-0 space-y-2">
                    <p className="[overflow-wrap:anywhere] text-base font-semibold text-[var(--vsm-text-primary)]">
                      {journey.name}
                    </p>
                    {journey.description && (
                      <p className="[overflow-wrap:anywhere] text-sm leading-6 text-[var(--vsm-text-secondary)]">
                        {journey.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        className="px-2.5 py-1 text-xs"
                        icon={<Building2 aria-hidden="true" size={14} />}
                        tone="governance"
                      >
                        {journey.client_name}
                      </Badge>
                      <Badge
                        className="px-2.5 py-1 text-xs"
                        data-vsm-journey-status={journey.status}
                        icon={
                          isActive ? (
                            <CheckCircle2 aria-hidden="true" size={14} />
                          ) : (
                            <PauseCircle aria-hidden="true" size={14} />
                          )
                        }
                        tone={isActive ? "success" : "unavailable"}
                      >
                        {isActive ? t("journeys.statusActive") : t("journeys.statusInactive")}
                      </Badge>
                    </div>
                  </div>

                  <Button
                    aria-busy={editor.loadingDetailId === journey.id || undefined}
                    className="shrink-0"
                    onClick={() => void handleInspectJourney(journey.id)}
                    ref={(element) => {
                      journeyTriggerRefs.current[journey.id] = element;
                    }}
                    variant={isSelected ? "primary" : "secondary"}
                  >
                    <PencilLine aria-hidden="true" size={15} />
                    {t("journeys.inspectAction")}
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
