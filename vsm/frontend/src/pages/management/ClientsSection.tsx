import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Building2, CheckCircle2, PauseCircle, PencilLine, Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { StatusBanner } from "../../components/ui/StatusBanner";

export type ClientStatus = "active" | "inactive";

export type ClientRecord = {
  id: string;
  name: string;
  status: ClientStatus;
  created_at: string;
  updated_at: string;
};

type ClientListPayload = {
  items: ClientRecord[];
};

type ClientsSectionProps = {
  accessToken: string;
  apiBaseUrl: string;
  onClientsChange?: (clients: ClientRecord[]) => void;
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

export function ClientsSection({
  accessToken,
  apiBaseUrl,
  onClientsChange,
}: ClientsSectionProps) {
  const { t } = useTranslation();
  const statusSelectId = useId();

  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");
  const [feedback, setFeedback] = useState<{ state: "success" | "error"; message: string } | null>(
    null,
  );

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createFieldError, setCreateFieldError] = useState("");
  const [creating, setCreating] = useState(false);

  const [selectedClient, setSelectedClient] = useState<ClientRecord | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editStatus, setEditStatus] = useState<ClientStatus>("active");
  const [editFieldError, setEditFieldError] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const editSectionRef = useRef<HTMLElement | null>(null);
  const editNameInputRef = useRef<HTMLInputElement | null>(null);
  const createNameInputRef = useRef<HTMLInputElement | null>(null);
  const newClientButtonRef = useRef<HTMLButtonElement | null>(null);
  const clientTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const editOriginClientIdRef = useRef<string | null>(null);

  const loadClients = useCallback(async () => {
    setLoadingList(true);
    setListError("");
    try {
      const response = await fetch(`${apiBaseUrl}/api/clients`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        throw new Error("clients_load_failed");
      }
      const data = (await response.json()) as ClientListPayload;
      setClients(Array.isArray(data.items) ? data.items : []);
    } catch {
      setListError(t("clients.loadError"));
    } finally {
      setLoadingList(false);
    }
  }, [accessToken, apiBaseUrl, t]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  useEffect(() => {
    onClientsChange?.(clients);
  }, [clients, onClientsChange]);

  const selectedClientId = selectedClient?.id ?? null;

  useEffect(() => {
    if (!selectedClientId) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      editSectionRef.current?.scrollIntoView({ block: "nearest" });
      editNameInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedClientId]);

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
    const originId = editOriginClientIdRef.current ?? selectedClient?.id ?? null;
    setSelectedClient(null);
    setEditFieldError("");
    if (restoreOriginFocus && originId) {
      window.requestAnimationFrame(() => {
        clientTriggerRefs.current[originId]?.focus();
      });
    }
  }

  function handleEditSectionKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && !savingEdit) {
      event.preventDefault();
      closeEditPanel(true);
    }
  }

  function validateClientName(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) {
      return t("clients.nameRequiredError");
    }
    if (trimmed.length > 160) {
      return t("clients.nameTooLongError");
    }
    return "";
  }

  function handleToggleCreateForm() {
    setFeedback(null);
    setCreateFieldError("");
    setShowCreateForm((previous) => {
      const next = !previous;
      if (next) {
        setSelectedClient(null);
        setEditFieldError("");
      } else {
        setCreateName("");
        window.requestAnimationFrame(() => {
          newClientButtonRef.current?.focus();
        });
      }
      return next;
    });
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const validationError = validateClientName(createName);
    if (validationError) {
      setCreateFieldError(validationError);
      return;
    }

    setCreateFieldError("");
    setCreating(true);
    try {
      const response = await fetch(`${apiBaseUrl}/api/clients`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: createName.trim() }),
      });
      if (!response.ok) {
        throw new Error("client_create_failed");
      }
      const created = (await response.json()) as ClientRecord;
      setClients((previous) => [created, ...previous.filter((item) => item.id !== created.id)]);
      setCreateName("");
      setShowCreateForm(false);
      setFeedback({ state: "success", message: t("clients.createdSuccess") });
    } catch {
      setFeedback({ state: "error", message: t("clients.createError") });
    } finally {
      setCreating(false);
    }
  }

  async function handleInspectClient(clientId: string) {
    if (loadingDetailId !== null) {
      return;
    }
    editOriginClientIdRef.current = clientId;
    setFeedback(null);
    setEditFieldError("");
    setShowCreateForm(false);
    setLoadingDetailId(clientId);
    try {
      const response = await fetch(`${apiBaseUrl}/api/clients/${clientId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        throw new Error("client_detail_failed");
      }
      const detail = (await response.json()) as ClientRecord;
      setSelectedClient(detail);
      setEditName(detail.name);
      setEditStatus(detail.status);
    } catch {
      setFeedback({ state: "error", message: t("clients.detailError") });
    } finally {
      setLoadingDetailId(null);
    }
  }

  async function handleUpdateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedClient) {
      return;
    }
    setFeedback(null);

    const validationError = validateClientName(editName);
    if (validationError) {
      setEditFieldError(validationError);
      return;
    }

    setEditFieldError("");
    setSavingEdit(true);
    try {
      const response = await fetch(`${apiBaseUrl}/api/clients/${selectedClient.id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: editName.trim(),
          status: editStatus,
        }),
      });
      if (!response.ok) {
        throw new Error("client_update_failed");
      }
      const updated = (await response.json()) as ClientRecord;
      setClients((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedClient(updated);
      setEditName(updated.name);
      setEditStatus(updated.status);
      setFeedback({ state: "success", message: t("clients.updatedSuccess") });
    } catch {
      setFeedback({ state: "error", message: t("clients.updateError") });
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <Card className="border-t-4 border-t-[var(--vsm-brand-governance)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vsm-brand-primary)]">
            {t("clients.eyebrow")}
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[var(--vsm-text-primary)]">
            {t("clients.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--vsm-text-secondary)]">
            {t("clients.description")}
          </p>
        </div>

        <Button
          className="shrink-0"
          onClick={handleToggleCreateForm}
          ref={newClientButtonRef}
          variant={showCreateForm ? "secondary" : "primary"}
        >
          {showCreateForm ? (
            <>
              <X aria-hidden="true" size={16} />
              {t("clients.cancel")}
            </>
          ) : (
            <>
              <Plus aria-hidden="true" size={16} />
              {t("clients.newClient")}
            </>
          )}
        </Button>
      </div>

      {feedback && (
        <StatusBanner className="mt-5" state={feedback.state}>
          {feedback.message}
        </StatusBanner>
      )}

      {showCreateForm && (
        <form
          className="mt-6 space-y-4 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-brand-border-soft)] bg-[var(--vsm-brand-surface-soft)] p-4 sm:p-5"
          noValidate
          onSubmit={handleCreateSubmit}
        >
          <FormField
            error={createFieldError || undefined}
            hint={t("clients.nameHint")}
            label={t("clients.nameLabel")}
            maxLength={160}
            onChange={(event) => {
              setCreateName(event.target.value);
              if (createFieldError) {
                setCreateFieldError("");
              }
            }}
            placeholder={t("clients.namePlaceholder")}
            ref={createNameInputRef}
            required
            value={createName}
          />
          <div className="flex flex-wrap gap-3">
            <Button disabled={creating} type="submit" variant="primary">
              {creating ? t("clients.creating") : t("clients.createSubmit")}
            </Button>
            <Button disabled={creating} onClick={handleToggleCreateForm} variant="secondary">
              {t("clients.cancel")}
            </Button>
          </div>
        </form>
      )}

      {selectedClient && (
        <section
          aria-label={t("clients.detailTitle")}
          className="mt-6 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-canvas)] p-4 sm:p-5"
          onKeyDown={handleEditSectionKeyDown}
          ref={editSectionRef}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[var(--vsm-text-primary)]">
              {t("clients.detailTitle")}
            </h3>
            <Button
              onClick={() => closeEditPanel(true)}
              variant="link"
            >
              {t("clients.closeDetail")}
            </Button>
          </div>

          <dl className="mt-3 grid gap-2 text-xs text-[var(--vsm-text-secondary)] sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-[var(--vsm-text-primary)]">
                {t("clients.createdAt")}
              </dt>
              <dd>{formatDateTimePtBr(selectedClient.created_at)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--vsm-text-primary)]">
                {t("clients.updatedAt")}
              </dt>
              <dd>{formatDateTimePtBr(selectedClient.updated_at)}</dd>
            </div>
          </dl>

          <form className="mt-4 space-y-4" noValidate onSubmit={handleUpdateSubmit}>
            <FormField
              error={editFieldError || undefined}
              hint={t("clients.nameHint")}
              label={t("clients.nameLabel")}
              maxLength={160}
              onChange={(event) => {
                setEditName(event.target.value);
                if (editFieldError) {
                  setEditFieldError("");
                }
              }}
              ref={editNameInputRef}
              required
              value={editName}
            />

            <div className="space-y-2">
              <label
                className="block text-sm font-medium text-[var(--vsm-text-primary)]"
                htmlFor={statusSelectId}
              >
                {t("clients.statusLabel")}
              </label>
              <select
                className="vsm-input"
                id={statusSelectId}
                onChange={(event) => setEditStatus(event.target.value as ClientStatus)}
                value={editStatus}
              >
                <option value="active">{t("clients.statusActive")}</option>
                <option value="inactive">{t("clients.statusInactive")}</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button disabled={savingEdit} type="submit" variant="primary">
                {savingEdit ? t("clients.saving") : t("clients.saveChanges")}
              </Button>
              <Button
                disabled={savingEdit}
                onClick={() => closeEditPanel(true)}
                variant="secondary"
              >
                {t("clients.cancel")}
              </Button>
            </div>
          </form>
        </section>
      )}

      <div className="mt-6">
        {loadingList && <StatusBanner state="info">{t("clients.loading")}</StatusBanner>}

        {!loadingList && listError && <StatusBanner state="error">{listError}</StatusBanner>}

        {!loadingList && !listError && clients.length === 0 && (
          <div className="rounded-[var(--vsm-radius-md)] border border-dashed border-[var(--vsm-border-strong)] bg-[var(--vsm-surface-canvas)] p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-primary)]">
              <Building2 aria-hidden="true" size={20} />
            </div>
            <p className="text-sm font-medium text-[var(--vsm-text-primary)]">
              {t("clients.empty")}
            </p>
            <p className="mt-1 text-xs text-[var(--vsm-text-secondary)]">
              {t("clients.emptyHint")}
            </p>
          </div>
        )}

        {!loadingList && !listError && clients.length > 0 && (
          <ul className="space-y-3" data-vsm-client-list="authorized">
            {clients.map((client) => {
              const isActive = client.status === "active";
              const isSelected = selectedClient?.id === client.id;
              return (
                <li
                  className="flex flex-col gap-3 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] p-4 sm:flex-row sm:items-center sm:justify-between"
                  key={client.id}
                >
                  <div className="min-w-0 space-y-1.5">
                    <p className="[overflow-wrap:anywhere] text-base font-semibold text-[var(--vsm-text-primary)]">
                      {client.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        className="px-2.5 py-1 text-xs"
                        data-vsm-client-status={client.status}
                        icon={
                          isActive ? (
                            <CheckCircle2 aria-hidden="true" size={14} />
                          ) : (
                            <PauseCircle aria-hidden="true" size={14} />
                          )
                        }
                        tone={isActive ? "success" : "unavailable"}
                      >
                        {isActive ? t("clients.statusActive") : t("clients.statusInactive")}
                      </Badge>
                    </div>
                  </div>

                  <Button
                    aria-busy={loadingDetailId === client.id || undefined}
                    className="shrink-0"
                    onClick={() => void handleInspectClient(client.id)}
                    ref={(element) => {
                      clientTriggerRefs.current[client.id] = element;
                    }}
                    variant={isSelected ? "primary" : "secondary"}
                  >
                    <PencilLine aria-hidden="true" size={15} />
                    {t("clients.inspectAction")}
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
