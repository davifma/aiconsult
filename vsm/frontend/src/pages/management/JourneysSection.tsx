import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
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
import type { ClientRecord } from "./ClientsSection";

export type JourneyStatus = "active" | "inactive";

export type JourneyRecord = {
  id: string;
  client_id: string;
  client_name: string;
  name: string;
  description: string;
  status: JourneyStatus;
  created_at: string;
  updated_at: string;
};

type JourneyListPayload = {
  items: JourneyRecord[];
};

type ClientFilterOption = {
  id: string;
  name: string;
};

type FeedbackEntry = {
  id: string;
  state: "success" | "error";
  message: string;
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

  const [journeys, setJourneys] = useState<JourneyRecord[]>([]);
  const [journeyClientContexts, setJourneyClientContexts] = useState<ClientFilterOption[]>([]);
  const [filterClientId, setFilterClientId] = useState("");
  const [loadedFilterClientId, setLoadedFilterClientId] = useState<string | null>(null);
  const [listRefreshTick, setListRefreshTick] = useState(0);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");
  const [feedbackItems, setFeedbackItems] = useState<FeedbackEntry[]>([]);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createClientId, setCreateClientId] = useState("");
  const [createName, setCreateName] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createClientError, setCreateClientError] = useState("");
  const [createNameError, setCreateNameError] = useState("");
  const [createDescriptionError, setCreateDescriptionError] = useState("");
  const [activeCreateSession, setActiveCreateSession] = useState(0);
  const [submittingCreateSession, setSubmittingCreateSession] = useState<number | null>(null);

  const [selectedJourney, setSelectedJourney] = useState<JourneyRecord | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState<JourneyStatus>("active");
  const [editNameError, setEditNameError] = useState("");
  const [editDescriptionError, setEditDescriptionError] = useState("");
  const [activeEditSession, setActiveEditSession] = useState(0);
  const [savingJourneyIds, setSavingJourneyIds] = useState<string[]>([]);

  const editSectionRef = useRef<HTMLElement | null>(null);
  const editNameInputRef = useRef<HTMLInputElement | null>(null);
  const createNameInputRef = useRef<HTMLInputElement | null>(null);
  const newJourneyButtonRef = useRef<HTMLButtonElement | null>(null);
  const journeyTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const editOriginJourneyIdRef = useRef<string | null>(null);
  const loadRequestSeqRef = useRef(0);
  const loadAbortControllerRef = useRef<AbortController | null>(null);
  const filterClientIdRef = useRef(filterClientId);
  const loadedFilterClientIdRef = useRef<string | null>(loadedFilterClientId);
  const loadingListRef = useRef(loadingList);
  const listErrorRef = useRef(listError);
  const inspectRequestSeqRef = useRef(0);
  const inspectAbortControllerRef = useRef<AbortController | null>(null);
  const createSessionSeqRef = useRef(0);
  const createRevisionRef = useRef(0);
  const showCreateFormRef = useRef(showCreateForm);
  const submittingCreateSessionRef = useRef<number | null>(null);
  const submittedCreateSnapshotRef = useRef<{ session: number; revision: number } | null>(null);
  const editSessionSeqRef = useRef(0);
  const editRevisionRef = useRef(0);
  const savingJourneyIdsRef = useRef<Set<string>>(new Set());
  const selectedJourneyIdRef = useRef<string | null>(null);

  filterClientIdRef.current = filterClientId;
  loadedFilterClientIdRef.current = loadedFilterClientId;
  loadingListRef.current = loadingList;
  listErrorRef.current = listError;
  showCreateFormRef.current = showCreateForm;
  selectedJourneyIdRef.current = selectedJourney?.id ?? null;

  const creating =
    submittingCreateSession !== null && submittingCreateSession === activeCreateSession;
  const savingEdit = selectedJourney !== null && savingJourneyIds.includes(selectedJourney.id);

  function clearFeedback() {
    setFeedbackItems([]);
  }

  function upsertFeedback(entry: FeedbackEntry) {
    setFeedbackItems((previous) => [
      ...previous.filter((item) => item.id !== entry.id),
      entry,
    ]);
  }

  function requestJourneysReload() {
    loadedFilterClientIdRef.current = null;
    loadingListRef.current = true;
    listErrorRef.current = "";
    setLoadedFilterClientId(null);
    setLoadingList(true);
    setListError("");
    setListRefreshTick((tick) => tick + 1);
  }

  function invalidateInspection() {
    inspectRequestSeqRef.current += 1;
    inspectAbortControllerRef.current?.abort();
    inspectAbortControllerRef.current = null;
    setLoadingDetailId(null);
  }

  useEffect(() => {
    return () => {
      inspectAbortControllerRef.current?.abort();
    };
  }, []);

  const filterClientOptions = useMemo<ClientFilterOption[]>(() => {
    const optionMap = new Map<string, string>();
    for (const client of clients) {
      optionMap.set(client.id, client.name);
    }
    for (const context of journeyClientContexts) {
      if (!optionMap.has(context.id)) {
        optionMap.set(context.id, context.name);
      }
    }
    return Array.from(optionMap.entries()).map(([id, name]) => ({ id, name }));
  }, [clients, journeyClientContexts]);

  function recordJourneyClientContexts(records: JourneyRecord[]) {
    if (records.length === 0) {
      return;
    }
    setJourneyClientContexts((previous) => {
      const optionMap = new Map(previous.map((item) => [item.id, item.name]));
      let changed = false;
      for (const record of records) {
        if (record.client_id && optionMap.get(record.client_id) !== record.client_name) {
          optionMap.set(record.client_id, record.client_name);
          changed = true;
        }
      }
      if (!changed) {
        return previous;
      }
      return Array.from(optionMap.entries()).map(([id, name]) => ({ id, name }));
    });
  }

  useEffect(() => {
    const requestSeq = loadRequestSeqRef.current + 1;
    loadRequestSeqRef.current = requestSeq;

    loadAbortControllerRef.current?.abort();
    const controller = new AbortController();
    loadAbortControllerRef.current = controller;

    let active = true;
    loadedFilterClientIdRef.current = null;
    loadingListRef.current = true;
    listErrorRef.current = "";
    setLoadingList(true);
    setListError("");

    async function fetchAuthorizedJourneys() {
      try {
        const query = filterClientId
          ? `?client_id=${encodeURIComponent(filterClientId)}`
          : "";
        const response = await fetch(`${apiBaseUrl}/api/journeys${query}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        });
        if (!active || requestSeq !== loadRequestSeqRef.current) {
          return;
        }
        if (!response.ok) {
          throw new Error("journeys_load_failed");
        }
        const data = (await response.json()) as JourneyListPayload;
        if (!active || requestSeq !== loadRequestSeqRef.current) {
          return;
        }
        const items = Array.isArray(data.items) ? data.items : [];
        recordJourneyClientContexts(items);
        setJourneys(items);
        loadedFilterClientIdRef.current = filterClientId;
        loadingListRef.current = false;
        setLoadedFilterClientId(filterClientId);
        setLoadingList(false);
      } catch (error) {
        if (
          !active ||
          requestSeq !== loadRequestSeqRef.current ||
          controller.signal.aborted ||
          (error instanceof DOMException && error.name === "AbortError")
        ) {
          return;
        }
        const errorMessage = t("journeys.loadError");
        listErrorRef.current = errorMessage;
        setListError(errorMessage);
        loadedFilterClientIdRef.current = filterClientId;
        loadingListRef.current = false;
        setLoadedFilterClientId(filterClientId);
        setLoadingList(false);
      }
    }

    void fetchAuthorizedJourneys();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, apiBaseUrl, filterClientId, listRefreshTick, t]);

  useEffect(() => {
    if (clients.length === 0) {
      return;
    }
    const clientNameById = new Map(clients.map((client) => [client.id, client.name]));
    setJourneys((previous) =>
      previous.map((item) => {
        const updatedClientName = clientNameById.get(item.client_id);
        return updatedClientName && updatedClientName !== item.client_name
          ? { ...item, client_name: updatedClientName }
          : item;
      }),
    );
    setSelectedJourney((previous) => {
      if (!previous) {
        return null;
      }
      const updatedClientName = clientNameById.get(previous.client_id);
      return updatedClientName && updatedClientName !== previous.client_name
        ? { ...previous, client_name: updatedClientName }
        : previous;
    });
    setCreateClientId((previous) => {
      if (previous && clients.some((client) => client.id === previous)) {
        return previous;
      }
      if (filterClientId && clients.some((client) => client.id === filterClientId)) {
        return filterClientId;
      }
      return clients[0].id;
    });
  }, [clients, filterClientId]);

  const selectedJourneyId = selectedJourney?.id ?? null;

  useEffect(() => {
    if (!selectedJourneyId) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      editSectionRef.current?.scrollIntoView?.({ block: "nearest" });
      editNameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedJourneyId, activeEditSession]);

  useEffect(() => {
    if (!showCreateForm) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      createNameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [showCreateForm]);

  function closeEditPanel(restoreOriginFocus = true) {
    const originId = editOriginJourneyIdRef.current ?? selectedJourney?.id ?? null;
    invalidateInspection();
    editSessionSeqRef.current += 1;
    const closeEditSession = editSessionSeqRef.current;
    editRevisionRef.current = 0;
    selectedJourneyIdRef.current = null;
    setActiveEditSession(closeEditSession);
    setSelectedJourney(null);
    setEditNameError("");
    setEditDescriptionError("");
    if (restoreOriginFocus && originId) {
      window.requestAnimationFrame(() => {
        if (
          editSessionSeqRef.current === closeEditSession &&
          selectedJourneyIdRef.current === null &&
          !showCreateFormRef.current
        ) {
          journeyTriggerRefs.current[originId]?.focus();
        }
      });
    }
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
    const next = !showCreateForm;
    clearFeedback();
    setCreateClientError("");
    setCreateNameError("");
    setCreateDescriptionError("");
    createSessionSeqRef.current += 1;
    const nextCreateSession = createSessionSeqRef.current;
    createRevisionRef.current = 0;
    showCreateFormRef.current = next;
    setActiveCreateSession(nextCreateSession);

    if (next) {
      invalidateInspection();
      editSessionSeqRef.current += 1;
      editRevisionRef.current = 0;
      selectedJourneyIdRef.current = null;
      setActiveEditSession(editSessionSeqRef.current);
      setSelectedJourney(null);
      setEditNameError("");
      setEditDescriptionError("");
      if (!createClientId && clients.length > 0) {
        const canCreateInFilteredClient =
          Boolean(filterClientId) && clients.some((client) => client.id === filterClientId);
        setCreateClientId(canCreateInFilteredClient ? filterClientId : clients[0].id);
      }
    } else {
      submittedCreateSnapshotRef.current = null;
      setCreateName("");
      setCreateDescription("");
      window.requestAnimationFrame(() => {
        if (
          createSessionSeqRef.current === nextCreateSession &&
          !showCreateFormRef.current &&
          selectedJourneyIdRef.current === null
        ) {
          newJourneyButtonRef.current?.focus();
        }
      });
    }
    setShowCreateForm(next);
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitSession = createSessionSeqRef.current;
    if (submittingCreateSessionRef.current === submitSession) {
      return;
    }

    clearFeedback();

    const clientError = !createClientId ? t("journeys.clientRequiredError") : "";
    const nameError = validateJourneyName(createName);
    const descriptionError = validateJourneyDescription(createDescription);

    setCreateClientError(clientError);
    setCreateNameError(nameError);
    setCreateDescriptionError(descriptionError);

    if (clientError || nameError || descriptionError) {
      return;
    }

    const submittedName = createName.trim();
    const submittedDescription = createDescription.trim();
    const submitRevision = createRevisionRef.current;
    submittingCreateSessionRef.current = submitSession;
    submittedCreateSnapshotRef.current = { session: submitSession, revision: submitRevision };
    setSubmittingCreateSession(submitSession);
    try {
      const response = await fetch(`${apiBaseUrl}/api/journeys`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: createClientId,
          name: submittedName,
          description: submittedDescription,
        }),
      });
      if (!response.ok) {
        throw new Error("journey_create_failed");
      }
      const created = (await response.json()) as JourneyRecord;
      recordJourneyClientContexts([created]);
      const currentFilter = filterClientIdRef.current;
      const matchesCurrentFilter = !currentFilter || currentFilter === created.client_id;
      if (listErrorRef.current !== "") {
        requestJourneysReload();
      } else if (matchesCurrentFilter) {
        if (!loadingListRef.current && loadedFilterClientIdRef.current === currentFilter) {
          setJourneys((previous) => [
            created,
            ...previous.filter((item) => item.id !== created.id),
          ]);
        } else {
          requestJourneysReload();
        }
      }
      if (
        createSessionSeqRef.current === submitSession &&
        createRevisionRef.current === submitRevision
      ) {
        submittedCreateSnapshotRef.current = null;
        showCreateFormRef.current = false;
        setCreateName("");
        setCreateDescription("");
        setShowCreateForm(false);
        window.requestAnimationFrame(() => {
          if (
            createSessionSeqRef.current === submitSession &&
            !showCreateFormRef.current &&
            selectedJourneyIdRef.current === null
          ) {
            newJourneyButtonRef.current?.focus();
          }
        });
      }
      upsertFeedback({
        id: `create:${submitSession}`,
        state: "success",
        message: t("journeys.createdSuccess", { name: created.name }),
      });
    } catch {
      if (
        submittedCreateSnapshotRef.current?.session === submitSession &&
        submittedCreateSnapshotRef.current?.revision === submitRevision
      ) {
        submittedCreateSnapshotRef.current = null;
      }
      upsertFeedback({
        id: `create:${submitSession}`,
        state: "error",
        message: t("journeys.createError", { name: submittedName }),
      });
    } finally {
      if (submittingCreateSessionRef.current === submitSession) {
        submittingCreateSessionRef.current = null;
      }
      setSubmittingCreateSession((current) => (current === submitSession ? null : current));
    }
  }

  async function handleInspectJourney(journeyId: string) {
    if (loadingDetailId === journeyId) {
      return;
    }
    const inspectSeq = inspectRequestSeqRef.current + 1;
    inspectRequestSeqRef.current = inspectSeq;
    inspectAbortControllerRef.current?.abort();
    const controller = new AbortController();
    inspectAbortControllerRef.current = controller;

    clearFeedback();
    setEditNameError("");
    setEditDescriptionError("");
    if (showCreateForm) {
      const isSubmittedUnmodified =
        submittedCreateSnapshotRef.current !== null &&
        submittedCreateSnapshotRef.current.session === createSessionSeqRef.current &&
        submittedCreateSnapshotRef.current.revision === createRevisionRef.current;
      createSessionSeqRef.current += 1;
      createRevisionRef.current = 0;
      showCreateFormRef.current = false;
      setActiveCreateSession(createSessionSeqRef.current);
      setShowCreateForm(false);
      if (isSubmittedUnmodified) {
        submittedCreateSnapshotRef.current = null;
        setCreateName("");
        setCreateDescription("");
        setCreateClientError("");
        setCreateNameError("");
        setCreateDescriptionError("");
      }
    }
    setLoadingDetailId(journeyId);
    try {
      const response = await fetch(`${apiBaseUrl}/api/journeys/${journeyId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: controller.signal,
      });
      if (inspectSeq !== inspectRequestSeqRef.current) {
        return;
      }
      if (!response.ok) {
        throw new Error("journey_detail_failed");
      }
      const detail = (await response.json()) as JourneyRecord;
      if (inspectSeq !== inspectRequestSeqRef.current) {
        return;
      }
      recordJourneyClientContexts([detail]);
      editOriginJourneyIdRef.current = detail.id;
      editSessionSeqRef.current += 1;
      editRevisionRef.current = 0;
      selectedJourneyIdRef.current = detail.id;
      setActiveEditSession(editSessionSeqRef.current);
      setSelectedJourney(detail);
      setEditName(detail.name);
      setEditDescription(detail.description);
      setEditStatus(detail.status);
    } catch (error) {
      if (
        inspectSeq !== inspectRequestSeqRef.current ||
        controller.signal.aborted ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return;
      }
      upsertFeedback({
        id: "inspect",
        state: "error",
        message: t("journeys.detailError"),
      });
    } finally {
      if (inspectSeq === inspectRequestSeqRef.current) {
        inspectAbortControllerRef.current = null;
        setLoadingDetailId(null);
      }
    }
  }

  async function handleUpdateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedJourney) {
      return;
    }
    const targetJourneyId = selectedJourney.id;
    const targetJourneyName = selectedJourney.name;
    if (savingJourneyIdsRef.current.has(targetJourneyId)) {
      return;
    }

    clearFeedback();

    const nameError = validateJourneyName(editName);
    const descriptionError = validateJourneyDescription(editDescription);
    setEditNameError(nameError);
    setEditDescriptionError(descriptionError);
    if (nameError || descriptionError) {
      return;
    }

    const submitSession = editSessionSeqRef.current;
    const submitRevision = editRevisionRef.current;
    savingJourneyIdsRef.current.add(targetJourneyId);
    setSavingJourneyIds((previous) =>
      previous.includes(targetJourneyId) ? previous : [...previous, targetJourneyId],
    );
    try {
      const response = await fetch(`${apiBaseUrl}/api/journeys/${targetJourneyId}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim(),
          status: editStatus,
        }),
      });
      if (!response.ok) {
        throw new Error("journey_update_failed");
      }
      const updated = (await response.json()) as JourneyRecord;
      recordJourneyClientContexts([updated]);
      const currentFilter = filterClientIdRef.current;
      const matchesCurrentFilter = !currentFilter || currentFilter === updated.client_id;
      if (listErrorRef.current !== "") {
        requestJourneysReload();
      } else if (matchesCurrentFilter) {
        if (!loadingListRef.current && loadedFilterClientIdRef.current === currentFilter) {
          setJourneys((previous) =>
            previous.map((item) => (item.id === updated.id ? updated : item)),
          );
        } else {
          requestJourneysReload();
        }
      }
      if (
        editSessionSeqRef.current === submitSession &&
        selectedJourneyIdRef.current === targetJourneyId
      ) {
        setSelectedJourney(updated);
        if (editRevisionRef.current === submitRevision) {
          setEditName(updated.name);
          setEditDescription(updated.description);
          setEditStatus(updated.status);
        }
      }
      upsertFeedback({
        id: `update:${targetJourneyId}`,
        state: "success",
        message: t("journeys.updatedSuccess", { name: updated.name }),
      });
    } catch {
      upsertFeedback({
        id: `update:${targetJourneyId}`,
        state: "error",
        message: t("journeys.updateError", { name: targetJourneyName }),
      });
    } finally {
      savingJourneyIdsRef.current.delete(targetJourneyId);
      setSavingJourneyIds((previous) => previous.filter((id) => id !== targetJourneyId));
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
          disabled={clients.length === 0 && !showCreateForm}
          onClick={handleToggleCreateForm}
          ref={newJourneyButtonRef}
          variant={showCreateForm ? "secondary" : "primary"}
        >
          {showCreateForm ? (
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
        <div className="mt-5 max-w-sm space-y-2">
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
              const nextFilter = event.target.value;
              filterClientIdRef.current = nextFilter;
              loadedFilterClientIdRef.current = null;
              loadingListRef.current = true;
              listErrorRef.current = "";
              invalidateInspection();
              editSessionSeqRef.current += 1;
              editRevisionRef.current = 0;
              selectedJourneyIdRef.current = null;
              setActiveEditSession(editSessionSeqRef.current);
              setLoadingList(true);
              setListError("");
              setFilterClientId(nextFilter);
              setSelectedJourney(null);
            }}
            value={filterClientId}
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

      {showCreateForm && (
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
              aria-invalid={createClientError ? true : undefined}
              className="vsm-input"
              id={createClientSelectId}
              onChange={(event) => {
                createRevisionRef.current += 1;
                setCreateClientId(event.target.value);
                if (createClientError) {
                  setCreateClientError("");
                }
              }}
              required
              value={createClientId}
            >
              <option value="">{t("journeys.clientPlaceholder")}</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
            {createClientError && (
              <p
                className="text-sm font-medium text-[var(--vsm-state-error-ink)]"
                role="alert"
              >
                {createClientError}
              </p>
            )}
          </div>

          <FormField
            error={createNameError || undefined}
            hint={t("journeys.nameHint")}
            label={t("journeys.nameLabel")}
            maxLength={160}
            onChange={(event) => {
              createRevisionRef.current += 1;
              setCreateName(event.target.value);
              if (createNameError) {
                setCreateNameError("");
              }
            }}
            placeholder={t("journeys.namePlaceholder")}
            ref={createNameInputRef}
            required
            value={createName}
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
              aria-invalid={createDescriptionError ? true : undefined}
              className="vsm-input min-h-[5.5rem] resize-y"
              id={createDescriptionId}
              maxLength={1000}
              onChange={(event) => {
                createRevisionRef.current += 1;
                setCreateDescription(event.target.value);
                if (createDescriptionError) {
                  setCreateDescriptionError("");
                }
              }}
              placeholder={t("journeys.descriptionPlaceholder")}
              rows={3}
              value={createDescription}
            />
            <p className="text-xs text-[var(--vsm-text-secondary)]" id={createDescriptionHintId}>
              {t("journeys.descriptionHint")}
            </p>
            {createDescriptionError && (
              <p
                className="text-sm font-medium text-[var(--vsm-state-error-ink)]"
                role="alert"
              >
                {createDescriptionError}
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
            <div>
              <dt className="font-semibold text-[var(--vsm-text-primary)]">
                {t("journeys.clientMeta")}
              </dt>
              <dd className="break-words">{selectedJourney.client_name}</dd>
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

          <form className="mt-4 space-y-4" noValidate onSubmit={handleUpdateSubmit}>
            <FormField
              error={editNameError || undefined}
              hint={t("journeys.nameHint")}
              label={t("journeys.nameLabel")}
              maxLength={160}
              onChange={(event) => {
                editRevisionRef.current += 1;
                setEditName(event.target.value);
                if (editNameError) {
                  setEditNameError("");
                }
              }}
              ref={editNameInputRef}
              required
              value={editName}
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
                aria-invalid={editDescriptionError ? true : undefined}
                className="vsm-input min-h-[5.5rem] resize-y"
                id={editDescriptionId}
                maxLength={1000}
                onChange={(event) => {
                  editRevisionRef.current += 1;
                  setEditDescription(event.target.value);
                  if (editDescriptionError) {
                    setEditDescriptionError("");
                  }
                }}
                rows={3}
                value={editDescription}
              />
              <p className="text-xs text-[var(--vsm-text-secondary)]" id={editDescriptionHintId}>
                {t("journeys.descriptionHint")}
              </p>
              {editDescriptionError && (
                <p
                  className="text-sm font-medium text-[var(--vsm-state-error-ink)]"
                  role="alert"
                >
                  {editDescriptionError}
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
                onChange={(event) => {
                  editRevisionRef.current += 1;
                  setEditStatus(event.target.value as JourneyStatus);
                }}
                value={editStatus}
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
        {(loadingList || loadedFilterClientId !== filterClientId) && (
          <StatusBanner state="info">{t("journeys.loading")}</StatusBanner>
        )}

        {!loadingList && loadedFilterClientId === filterClientId && listError && (
          <div className="space-y-3">
            <StatusBanner state="error">{listError}</StatusBanner>
            <div>
              <Button onClick={requestJourneysReload} type="button" variant="secondary">
                {t("journeys.retryLoad")}
              </Button>
            </div>
          </div>
        )}

        {!loadingList &&
          loadedFilterClientId === filterClientId &&
          !listError &&
          journeys.length === 0 && (
          <div className="rounded-[var(--vsm-radius-md)] border border-dashed border-[var(--vsm-border-strong)] bg-[var(--vsm-surface-canvas)] p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-primary)]">
              <Compass aria-hidden="true" size={20} />
            </div>
            <p className="text-sm font-medium text-[var(--vsm-text-primary)]">
              {filterClientId ? t("journeys.emptyForClient") : t("journeys.empty")}
            </p>
            <p className="mt-1 text-xs text-[var(--vsm-text-secondary)]">
              {clients.length === 0
                ? t("journeys.emptyNoClientsHint")
                : t("journeys.emptyHint")}
            </p>
          </div>
        )}

        {!loadingList &&
          loadedFilterClientId === filterClientId &&
          !listError &&
          journeys.length > 0 && (
          <ul className="space-y-3" data-vsm-journey-list="authorized">
            {journeys.map((journey) => {
              const isActive = journey.status === "active";
              const isSelected = selectedJourney?.id === journey.id;
              return (
                <li
                  className="flex flex-col gap-3 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] p-4 sm:flex-row sm:items-start sm:justify-between"
                  key={journey.id}
                >
                  <div className="min-w-0 space-y-2">
                    <p className="break-words text-base font-semibold text-[var(--vsm-text-primary)]">
                      {journey.name}
                    </p>
                    {journey.description && (
                      <p className="break-words text-sm leading-6 text-[var(--vsm-text-secondary)]">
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
                    aria-busy={loadingDetailId === journey.id || undefined}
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
