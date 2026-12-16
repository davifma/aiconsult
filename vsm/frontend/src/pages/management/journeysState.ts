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

export type PersistedJourneyEntry = {
  record: JourneyRecord;
  version: number;
  lastWriteSeq: number;
};

export type ClientFilterOption = {
  id: string;
  name: string;
};

export type FeedbackEntry = {
  id: string;
  state: "success" | "error";
  message: string;
};

export type FocusRequest =
  | { kind: "new-journey-button"; seq: number }
  | { kind: "journey-trigger"; journeyId: string; seq: number }
  | null;

export type ListState = {
  filterClientId: string;
  loadedFilterClientId: string | null;
  status: "loading" | "ready" | "error";
  errorMessage: string;
  visibleIds: string[];
  refreshTick: number;
  activeRequestSeq: number;
};

export type CreateFormState = {
  open: boolean;
  session: number;
  revision: number;
  clientId: string;
  name: string;
  description: string;
  clientError: string;
  nameError: string;
  descriptionError: string;
  submittingSession: number | null;
  submittedSnapshot: { session: number; revision: number } | null;
};

export type EditorState = {
  journeyId: string | null;
  session: number;
  baseVersion: number;
  draftRevision: number;
  dirty: boolean;
  name: string;
  description: string;
  status: JourneyStatus;
  nameError: string;
  descriptionError: string;
  originJourneyId: string | null;
  loadingDetailId: string | null;
  activeInspectSeq: number;
};

export type JourneysState = {
  persistedById: Record<string, PersistedJourneyEntry>;
  journeyClientContexts: ClientFilterOption[];
  list: ListState;
  createForm: CreateFormState;
  editor: EditorState;
  savingJourneyIds: string[];
  feedbackItems: FeedbackEntry[];
  focusSeq: number;
  focusRequest: FocusRequest;
};

type MergeSource =
  | { kind: "write"; completedAtSeq: number }
  | { kind: "read"; startedAtSeq: number };

export type JourneysAction =
  | { type: "FILTER_CHANGED"; filterClientId: string }
  | { type: "LIST_RETRY_REQUESTED" }
  | { type: "LIST_REQUEST_STARTED"; requestSeq: number }
  | {
      type: "LIST_REQUEST_SUCCEEDED";
      requestSeq: number;
      filterClientId: string;
      items: JourneyRecord[];
    }
  | {
      type: "LIST_REQUEST_FAILED";
      requestSeq: number;
      filterClientId: string;
      errorMessage: string;
    }
  | { type: "CLIENTS_SYNCED"; clients: ClientRecord[] }
  | { type: "CREATE_FORM_TOGGLED"; clients: ClientRecord[] }
  | {
      type: "CREATE_DRAFT_CHANGED";
      field: "clientId" | "name" | "description";
      value: string;
    }
  | {
      type: "CREATE_VALIDATION_FAILED";
      clientError: string;
      nameError: string;
      descriptionError: string;
    }
  | { type: "CREATE_SUBMIT_STARTED"; submitSession: number; submitRevision: number }
  | {
      type: "CREATE_SUBMIT_SUCCEEDED";
      submitSession: number;
      submitRevision: number;
      completedAtSeq: number;
      created: JourneyRecord;
      successMessage: string;
    }
  | {
      type: "CREATE_SUBMIT_FAILED";
      submitSession: number;
      submitRevision: number;
      errorMessage: string;
    }
  | { type: "INSPECT_STARTED"; journeyId: string; inspectSeq: number }
  | {
      type: "INSPECT_SUCCEEDED";
      inspectSeq: number;
      startedAtSeq: number;
      detail: JourneyRecord;
    }
  | { type: "INSPECT_FAILED"; inspectSeq: number; errorMessage: string }
  | { type: "INSPECT_FINISHED"; inspectSeq: number }
  | { type: "EDITOR_CLOSED"; restoreOriginFocus: boolean }
  | {
      type: "EDITOR_DRAFT_CHANGED";
      field: "name" | "description" | "status";
      value: string;
    }
  | { type: "EDITOR_SYNC_LATEST" }
  | { type: "PATCH_VALIDATION_FAILED"; nameError: string; descriptionError: string }
  | { type: "PATCH_STARTED"; journeyId: string }
  | {
      type: "PATCH_SUCCEEDED";
      journeyId: string;
      submitSession: number;
      submitRevision: number;
      completedAtSeq: number;
      updated: JourneyRecord;
      successMessage: string;
    }
  | { type: "PATCH_FAILED"; journeyId: string; errorMessage: string };

export const initialJourneysState: JourneysState = {
  persistedById: {},
  journeyClientContexts: [],
  list: {
    filterClientId: "",
    loadedFilterClientId: null,
    status: "loading",
    errorMessage: "",
    visibleIds: [],
    refreshTick: 0,
    activeRequestSeq: 0,
  },
  createForm: {
    open: false,
    session: 0,
    revision: 0,
    clientId: "",
    name: "",
    description: "",
    clientError: "",
    nameError: "",
    descriptionError: "",
    submittingSession: null,
    submittedSnapshot: null,
  },
  editor: {
    journeyId: null,
    session: 0,
    baseVersion: 0,
    draftRevision: 0,
    dirty: false,
    name: "",
    description: "",
    status: "active",
    nameError: "",
    descriptionError: "",
    originJourneyId: null,
    loadingDetailId: null,
    activeInspectSeq: 0,
  },
  savingJourneyIds: [],
  feedbackItems: [],
  focusSeq: 0,
  focusRequest: null,
};

function parseTimestampMs(iso: string): number | null {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? null : parsed;
}

function recordsEqual(a: JourneyRecord, b: JourneyRecord): boolean {
  return (
    a.id === b.id &&
    a.client_id === b.client_id &&
    a.client_name === b.client_name &&
    a.name === b.name &&
    a.description === b.description &&
    a.status === b.status &&
    a.created_at === b.created_at &&
    a.updated_at === b.updated_at
  );
}

function mergePersistedEntry(
  existing: PersistedJourneyEntry | undefined,
  incoming: JourneyRecord,
  source: MergeSource,
): PersistedJourneyEntry {
  if (!existing) {
    return {
      record: incoming,
      version: 1,
      lastWriteSeq: source.kind === "write" ? source.completedAtSeq : 0,
    };
  }

  if (source.kind === "write") {
    if (source.completedAtSeq < existing.lastWriteSeq) {
      return existing;
    }
    return {
      record: incoming,
      version: existing.version + 1,
      lastWriteSeq: Math.max(existing.lastWriteSeq, source.completedAtSeq),
    };
  }

  // Causal freshness: a read that started before the latest confirmed write completed is stale.
  if (source.startedAtSeq < existing.lastWriteSeq) {
    return existing;
  }

  // Timestamp freshness: never regress to an older updated_at snapshot.
  const existingMs = parseTimestampMs(existing.record.updated_at);
  const incomingMs = parseTimestampMs(incoming.updated_at);
  if (existingMs !== null && incomingMs !== null && incomingMs < existingMs) {
    return existing;
  }

  if (recordsEqual(existing.record, incoming)) {
    return existing;
  }

  return {
    record: incoming,
    version: existing.version + 1,
    lastWriteSeq: existing.lastWriteSeq,
  };
}

function mergePersistedRecords(
  persistedById: Record<string, PersistedJourneyEntry>,
  records: JourneyRecord[],
  source: MergeSource,
): Record<string, PersistedJourneyEntry> {
  if (records.length === 0) {
    return persistedById;
  }
  let changed = false;
  const next = { ...persistedById };
  for (const record of records) {
    const existing = next[record.id];
    const merged = mergePersistedEntry(existing, record, source);
    if (merged !== existing) {
      next[record.id] = merged;
      changed = true;
    }
  }
  return changed ? next : persistedById;
}

function mergeClientContexts(
  previous: ClientFilterOption[],
  records: JourneyRecord[],
): ClientFilterOption[] {
  if (records.length === 0) {
    return previous;
  }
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
}

function upsertFeedback(previous: FeedbackEntry[], entry: FeedbackEntry): FeedbackEntry[] {
  return [...previous.filter((item) => item.id !== entry.id), entry];
}

function scheduleListReload(list: ListState): ListState {
  return {
    ...list,
    loadedFilterClientId: null,
    status: "loading",
    errorMessage: "",
    refreshTick: list.refreshTick + 1,
  };
}

function syncCleanEditorWithPersisted(
  editor: EditorState,
  persistedById: Record<string, PersistedJourneyEntry>,
): EditorState {
  if (!editor.journeyId || editor.dirty) {
    return editor;
  }
  const entry = persistedById[editor.journeyId];
  if (!entry || entry.version <= editor.baseVersion) {
    return editor;
  }
  return {
    ...editor,
    baseVersion: entry.version,
    name: entry.record.name,
    description: entry.record.description,
    status: entry.record.status,
  };
}

export function selectVisibleJourneys(state: JourneysState): JourneyRecord[] {
  const result: JourneyRecord[] = [];
  for (const id of state.list.visibleIds) {
    const entry = state.persistedById[id];
    if (entry) {
      result.push(entry.record);
    }
  }
  return result;
}

export function selectSelectedJourney(state: JourneysState): JourneyRecord | null {
  if (!state.editor.journeyId) {
    return null;
  }
  return state.persistedById[state.editor.journeyId]?.record ?? null;
}

export function selectHasOutdatedEditorBase(state: JourneysState): boolean {
  if (!state.editor.journeyId || !state.editor.dirty) {
    return false;
  }
  const entry = state.persistedById[state.editor.journeyId];
  if (!entry) {
    return false;
  }
  return state.editor.baseVersion < entry.version;
}

export function journeysReducer(state: JourneysState, action: JourneysAction): JourneysState {
  switch (action.type) {
    case "FILTER_CHANGED": {
      if (action.filterClientId === state.list.filterClientId) {
        return state;
      }
      return {
        ...state,
        list: {
          ...state.list,
          filterClientId: action.filterClientId,
          loadedFilterClientId: null,
          status: "loading",
          errorMessage: "",
        },
        editor: {
          ...state.editor,
          journeyId: null,
          session: state.editor.session + 1,
          baseVersion: 0,
          draftRevision: 0,
          dirty: false,
          nameError: "",
          descriptionError: "",
          loadingDetailId: null,
          activeInspectSeq: 0,
        },
        focusRequest: null,
      };
    }

    case "LIST_RETRY_REQUESTED": {
      return {
        ...state,
        list: scheduleListReload(state.list),
      };
    }

    case "LIST_REQUEST_STARTED": {
      return {
        ...state,
        list: {
          ...state.list,
          loadedFilterClientId: null,
          status: "loading",
          errorMessage: "",
          activeRequestSeq: action.requestSeq,
        },
      };
    }

    case "LIST_REQUEST_SUCCEEDED": {
      if (
        action.requestSeq !== state.list.activeRequestSeq ||
        action.filterClientId !== state.list.filterClientId
      ) {
        return state;
      }
      const nextPersistedById = mergePersistedRecords(state.persistedById, action.items, {
        kind: "read",
        startedAtSeq: action.requestSeq,
      });
      const nextContexts = mergeClientContexts(
        state.journeyClientContexts,
        action.items.map((item) => nextPersistedById[item.id]?.record ?? item),
      );
      const nextEditor = syncCleanEditorWithPersisted(state.editor, nextPersistedById);
      return {
        ...state,
        persistedById: nextPersistedById,
        journeyClientContexts: nextContexts,
        list: {
          ...state.list,
          loadedFilterClientId: action.filterClientId,
          status: "ready",
          errorMessage: "",
          visibleIds: action.items.map((item) => item.id),
        },
        editor: nextEditor,
      };
    }

    case "LIST_REQUEST_FAILED": {
      if (
        action.requestSeq !== state.list.activeRequestSeq ||
        action.filterClientId !== state.list.filterClientId
      ) {
        return state;
      }
      return {
        ...state,
        list: {
          ...state.list,
          loadedFilterClientId: action.filterClientId,
          status: "error",
          errorMessage: action.errorMessage,
        },
      };
    }

    case "CLIENTS_SYNCED": {
      if (action.clients.length === 0) {
        return state;
      }
      const clientNameById = new Map(action.clients.map((client) => [client.id, client.name]));
      let persistedChanged = false;
      const nextPersistedById: Record<string, PersistedJourneyEntry> = {};
      for (const [id, entry] of Object.entries(state.persistedById)) {
        const updatedClientName = clientNameById.get(entry.record.client_id);
        if (updatedClientName && updatedClientName !== entry.record.client_name) {
          persistedChanged = true;
          nextPersistedById[id] = {
            ...entry,
            record: { ...entry.record, client_name: updatedClientName },
          };
        } else {
          nextPersistedById[id] = entry;
        }
      }

      let nextCreateClientId = state.createForm.clientId;
      if (!nextCreateClientId || !action.clients.some((c) => c.id === nextCreateClientId)) {
        if (
          state.list.filterClientId &&
          action.clients.some((c) => c.id === state.list.filterClientId)
        ) {
          nextCreateClientId = state.list.filterClientId;
        } else {
          nextCreateClientId = action.clients[0].id;
        }
      }

      if (!persistedChanged && nextCreateClientId === state.createForm.clientId) {
        return state;
      }

      return {
        ...state,
        persistedById: persistedChanged ? nextPersistedById : state.persistedById,
        createForm:
          nextCreateClientId !== state.createForm.clientId
            ? { ...state.createForm, clientId: nextCreateClientId }
            : state.createForm,
      };
    }

    case "CREATE_FORM_TOGGLED": {
      const nextOpen = !state.createForm.open;
      const nextSession = state.createForm.session + 1;
      if (nextOpen) {
        let nextClientId = state.createForm.clientId;
        if (!nextClientId && action.clients.length > 0) {
          const canCreateInFilteredClient =
            Boolean(state.list.filterClientId) &&
            action.clients.some((client) => client.id === state.list.filterClientId);
          nextClientId = canCreateInFilteredClient
            ? state.list.filterClientId
            : action.clients[0].id;
        }
        return {
          ...state,
          feedbackItems: [],
          createForm: {
            ...state.createForm,
            open: true,
            session: nextSession,
            revision: 0,
            clientId: nextClientId,
            clientError: "",
            nameError: "",
            descriptionError: "",
          },
          editor: {
            ...state.editor,
            journeyId: null,
            session: state.editor.session + 1,
            baseVersion: 0,
            draftRevision: 0,
            dirty: false,
            nameError: "",
            descriptionError: "",
            loadingDetailId: null,
            activeInspectSeq: 0,
          },
          focusRequest: null,
        };
      }

      const nextFocusSeq = state.focusSeq + 1;
      return {
        ...state,
        feedbackItems: [],
        createForm: {
          ...state.createForm,
          open: false,
          session: nextSession,
          revision: 0,
          name: "",
          description: "",
          clientError: "",
          nameError: "",
          descriptionError: "",
          submittedSnapshot: null,
        },
        focusSeq: nextFocusSeq,
        focusRequest: { kind: "new-journey-button", seq: nextFocusSeq },
      };
    }

    case "CREATE_DRAFT_CHANGED": {
      const nextForm: CreateFormState = {
        ...state.createForm,
        revision: state.createForm.revision + 1,
      };
      if (action.field === "clientId") {
        nextForm.clientId = action.value;
        nextForm.clientError = "";
      } else if (action.field === "name") {
        nextForm.name = action.value;
        nextForm.nameError = "";
      } else {
        nextForm.description = action.value;
        nextForm.descriptionError = "";
      }
      return {
        ...state,
        createForm: nextForm,
      };
    }

    case "CREATE_VALIDATION_FAILED": {
      return {
        ...state,
        feedbackItems: [],
        createForm: {
          ...state.createForm,
          clientError: action.clientError,
          nameError: action.nameError,
          descriptionError: action.descriptionError,
        },
      };
    }

    case "CREATE_SUBMIT_STARTED": {
      return {
        ...state,
        feedbackItems: [],
        createForm: {
          ...state.createForm,
          clientError: "",
          nameError: "",
          descriptionError: "",
          submittingSession: action.submitSession,
          submittedSnapshot: {
            session: action.submitSession,
            revision: action.submitRevision,
          },
        },
      };
    }

    case "CREATE_SUBMIT_SUCCEEDED": {
      const nextPersistedById = mergePersistedRecords(state.persistedById, [action.created], {
        kind: "write",
        completedAtSeq: action.completedAtSeq,
      });
      const canonicalCreated = nextPersistedById[action.created.id]?.record ?? action.created;
      const nextContexts = mergeClientContexts(state.journeyClientContexts, [canonicalCreated]);

      let nextList = state.list;
      const matchesCurrentFilter =
        !state.list.filterClientId || state.list.filterClientId === canonicalCreated.client_id;
      if (state.list.status === "error") {
        nextList = scheduleListReload(state.list);
      } else if (matchesCurrentFilter) {
        if (
          state.list.status === "ready" &&
          state.list.loadedFilterClientId === state.list.filterClientId
        ) {
          nextList = {
            ...state.list,
            visibleIds: [
              canonicalCreated.id,
              ...state.list.visibleIds.filter((id) => id !== canonicalCreated.id),
            ],
          };
        } else {
          nextList = scheduleListReload(state.list);
        }
      }

      const shouldCloseForm =
        state.createForm.session === action.submitSession &&
        state.createForm.revision === action.submitRevision;

      const nextFocusSeq = shouldCloseForm ? state.focusSeq + 1 : state.focusSeq;
      const nextFocusRequest = shouldCloseForm
        ? ({ kind: "new-journey-button", seq: nextFocusSeq } as const)
        : state.focusRequest;

      return {
        ...state,
        persistedById: nextPersistedById,
        journeyClientContexts: nextContexts,
        list: nextList,
        createForm: {
          ...state.createForm,
          submittingSession:
            state.createForm.submittingSession === action.submitSession
              ? null
              : state.createForm.submittingSession,
          ...(shouldCloseForm
            ? {
                open: false,
                name: "",
                description: "",
                submittedSnapshot: null,
              }
            : {}),
        },
        feedbackItems: upsertFeedback(state.feedbackItems, {
          id: `create:${action.submitSession}`,
          state: "success",
          message: action.successMessage,
        }),
        focusSeq: nextFocusSeq,
        focusRequest: nextFocusRequest,
      };
    }

    case "CREATE_SUBMIT_FAILED": {
      const shouldClearSnapshot =
        state.createForm.submittedSnapshot?.session === action.submitSession &&
        state.createForm.submittedSnapshot?.revision === action.submitRevision;

      return {
        ...state,
        createForm: {
          ...state.createForm,
          submittingSession:
            state.createForm.submittingSession === action.submitSession
              ? null
              : state.createForm.submittingSession,
          submittedSnapshot: shouldClearSnapshot ? null : state.createForm.submittedSnapshot,
        },
        feedbackItems: upsertFeedback(state.feedbackItems, {
          id: `create:${action.submitSession}`,
          state: "error",
          message: action.errorMessage,
        }),
      };
    }

    case "INSPECT_STARTED": {
      let nextCreateForm = state.createForm;
      if (state.createForm.open) {
        const isSubmittedUnmodified =
          state.createForm.submittedSnapshot !== null &&
          state.createForm.submittedSnapshot.session === state.createForm.session &&
          state.createForm.submittedSnapshot.revision === state.createForm.revision;
        nextCreateForm = {
          ...state.createForm,
          open: false,
          session: state.createForm.session + 1,
          revision: 0,
          ...(isSubmittedUnmodified
            ? {
                submittedSnapshot: null,
                name: "",
                description: "",
                clientError: "",
                nameError: "",
                descriptionError: "",
              }
            : {}),
        };
      }

      return {
        ...state,
        feedbackItems: [],
        createForm: nextCreateForm,
        editor: {
          ...state.editor,
          nameError: "",
          descriptionError: "",
          loadingDetailId: action.journeyId,
          activeInspectSeq: action.inspectSeq,
        },
      };
    }

    case "INSPECT_SUCCEEDED": {
      if (action.inspectSeq !== state.editor.activeInspectSeq) {
        return state;
      }
      const nextPersistedById = mergePersistedRecords(state.persistedById, [action.detail], {
        kind: "read",
        startedAtSeq: action.startedAtSeq,
      });
      const entry = nextPersistedById[action.detail.id]!;
      const nextContexts = mergeClientContexts(state.journeyClientContexts, [entry.record]);

      return {
        ...state,
        persistedById: nextPersistedById,
        journeyClientContexts: nextContexts,
        editor: {
          ...state.editor,
          journeyId: entry.record.id,
          session: state.editor.session + 1,
          baseVersion: entry.version,
          draftRevision: 0,
          dirty: false,
          name: entry.record.name,
          description: entry.record.description,
          status: entry.record.status,
          nameError: "",
          descriptionError: "",
          originJourneyId: entry.record.id,
          loadingDetailId: null,
        },
        focusRequest: null,
      };
    }

    case "INSPECT_FAILED": {
      if (action.inspectSeq !== state.editor.activeInspectSeq) {
        return state;
      }
      return {
        ...state,
        editor: {
          ...state.editor,
          loadingDetailId: null,
        },
        feedbackItems: upsertFeedback(state.feedbackItems, {
          id: "inspect",
          state: "error",
          message: action.errorMessage,
        }),
      };
    }

    case "INSPECT_FINISHED": {
      if (action.inspectSeq !== state.editor.activeInspectSeq) {
        return state;
      }
      return {
        ...state,
        editor: {
          ...state.editor,
          loadingDetailId: null,
        },
      };
    }

    case "EDITOR_CLOSED": {
      const originId = state.editor.originJourneyId ?? state.editor.journeyId;
      const shouldRestoreFocus = action.restoreOriginFocus && Boolean(originId);
      const nextFocusSeq = shouldRestoreFocus ? state.focusSeq + 1 : state.focusSeq;
      const nextFocusRequest =
        shouldRestoreFocus && originId
          ? ({ kind: "journey-trigger", journeyId: originId, seq: nextFocusSeq } as const)
          : state.focusRequest;

      return {
        ...state,
        editor: {
          ...state.editor,
          journeyId: null,
          session: state.editor.session + 1,
          baseVersion: 0,
          draftRevision: 0,
          dirty: false,
          nameError: "",
          descriptionError: "",
          loadingDetailId: null,
          activeInspectSeq: 0,
        },
        focusSeq: nextFocusSeq,
        focusRequest: nextFocusRequest,
      };
    }

    case "EDITOR_DRAFT_CHANGED": {
      const nextEditor: EditorState = {
        ...state.editor,
        draftRevision: state.editor.draftRevision + 1,
        dirty: true,
      };
      if (action.field === "name") {
        nextEditor.name = action.value;
        nextEditor.nameError = "";
      } else if (action.field === "description") {
        nextEditor.description = action.value;
        nextEditor.descriptionError = "";
      } else {
        nextEditor.status = action.value as JourneyStatus;
      }
      return {
        ...state,
        editor: nextEditor,
      };
    }

    case "EDITOR_SYNC_LATEST": {
      if (!state.editor.journeyId) {
        return state;
      }
      const entry = state.persistedById[state.editor.journeyId];
      if (!entry) {
        return state;
      }
      return {
        ...state,
        editor: {
          ...state.editor,
          baseVersion: entry.version,
          draftRevision: state.editor.draftRevision + 1,
          dirty: false,
          name: entry.record.name,
          description: entry.record.description,
          status: entry.record.status,
          nameError: "",
          descriptionError: "",
        },
      };
    }

    case "PATCH_VALIDATION_FAILED": {
      return {
        ...state,
        feedbackItems: [],
        editor: {
          ...state.editor,
          nameError: action.nameError,
          descriptionError: action.descriptionError,
        },
      };
    }

    case "PATCH_STARTED": {
      return {
        ...state,
        feedbackItems: [],
        editor: {
          ...state.editor,
          nameError: "",
          descriptionError: "",
        },
        savingJourneyIds: state.savingJourneyIds.includes(action.journeyId)
          ? state.savingJourneyIds
          : [...state.savingJourneyIds, action.journeyId],
      };
    }

    case "PATCH_SUCCEEDED": {
      const nextPersistedById = mergePersistedRecords(state.persistedById, [action.updated], {
        kind: "write",
        completedAtSeq: action.completedAtSeq,
      });
      const entry = nextPersistedById[action.updated.id]!;
      const nextContexts = mergeClientContexts(state.journeyClientContexts, [entry.record]);

      let nextList = state.list;
      const matchesCurrentFilter =
        !state.list.filterClientId || state.list.filterClientId === entry.record.client_id;
      if (state.list.status === "error") {
        nextList = scheduleListReload(state.list);
      } else if (matchesCurrentFilter) {
        if (
          state.list.status !== "ready" ||
          state.list.loadedFilterClientId !== state.list.filterClientId
        ) {
          nextList = scheduleListReload(state.list);
        }
      }

      let nextEditor = state.editor;
      if (state.editor.journeyId === action.journeyId) {
        const isUnmodifiedReopen = !state.editor.dirty;
        const isUnmodifiedSameSession =
          state.editor.session === action.submitSession &&
          state.editor.draftRevision === action.submitRevision;

        if (isUnmodifiedReopen || isUnmodifiedSameSession) {
          nextEditor = {
            ...state.editor,
            baseVersion: entry.version,
            dirty: false,
            name: entry.record.name,
            description: entry.record.description,
            status: entry.record.status,
          };
        } else if (state.editor.session === action.submitSession) {
          // Same session edited further on top of its own submitted values: preserve draft without stale-base warning.
          nextEditor = {
            ...state.editor,
            baseVersion: entry.version,
          };
        }
        // Reopened session with user edits on top of an older base:
        // preserve draft untouched and keep baseVersion < entry.version so UI flags the newer persisted version.
      }

      return {
        ...state,
        persistedById: nextPersistedById,
        journeyClientContexts: nextContexts,
        list: nextList,
        editor: nextEditor,
        savingJourneyIds: state.savingJourneyIds.filter((id) => id !== action.journeyId),
        feedbackItems: upsertFeedback(state.feedbackItems, {
          id: `update:${action.journeyId}`,
          state: "success",
          message: action.successMessage,
        }),
      };
    }

    case "PATCH_FAILED": {
      return {
        ...state,
        savingJourneyIds: state.savingJourneyIds.filter((id) => id !== action.journeyId),
        feedbackItems: upsertFeedback(state.feedbackItems, {
          id: `update:${action.journeyId}`,
          state: "error",
          message: action.errorMessage,
        }),
      };
    }
  }
}
