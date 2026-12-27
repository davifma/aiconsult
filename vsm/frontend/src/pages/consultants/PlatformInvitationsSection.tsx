import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  MailPlus,
  PauseCircle,
  UserPlus,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { FormField } from "../../components/ui/FormField";
import { StatusBanner } from "../../components/ui/StatusBanner";

export type PlatformInvitationStatus = "pending" | "accepted" | "expired" | "revoked";

export type PlatformInvitationRecord = {
  id: string;
  invited_email: string;
  status: PlatformInvitationStatus;
  expires_at: string;
  created_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
};

type PlatformInvitationCreatedPayload = PlatformInvitationRecord & {
  invitation_token: string;
};

type PlatformInvitationListPayload = {
  items: PlatformInvitationRecord[];
};

type FeedbackEntry = {
  id: string;
  state: "success" | "error" | "info";
  message: string;
};

type EphemeralInviteLink = {
  invitationId: string;
  email: string;
  url: string;
  expiresAt: string;
  createdAtListSeq: number;
};

function isInvitationEffectivelyPending(
  invitation: Pick<PlatformInvitationRecord, "status" | "expires_at">,
  nowMs = Date.now(),
): boolean {
  if (invitation.status !== "pending") {
    return false;
  }
  const expiresAtMs = Date.parse(invitation.expires_at);
  if (!Number.isNaN(expiresAtMs) && expiresAtMs <= nowMs) {
    return false;
  }
  return true;
}

type PlatformInvitationsSectionProps = {
  accessToken: string;
  apiBaseUrl: string;
  hideList?: boolean;
  onInvitationCreated?: () => void;
  revokedInvitationId?: string | null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_SAFE_TIMEOUT_MS = 2_147_483_647;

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

function buildInvitationUrl(token: string): string {
  const origin = window.location.origin || "http://127.0.0.1:5173";
  return `${origin}/?invite=${encodeURIComponent(token)}`;
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    return typeof body.detail === "string" ? body.detail : "";
  } catch {
    return "";
  }
}

export function PlatformInvitationsSection({
  accessToken,
  apiBaseUrl,
  hideList = false,
  onInvitationCreated,
  revokedInvitationId = null,
}: PlatformInvitationsSectionProps) {
  const { t } = useTranslation();
  const expirySelectId = useId();
  const inviteLinkInputId = useId();

  const [invitations, setInvitations] = useState<PlatformInvitationRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");
  const [listRefreshTick, setListRefreshTick] = useState(0);
  const [feedbackItems, setFeedbackItems] = useState<FeedbackEntry[]>([]);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createEmail, setCreateEmail] = useState("");
  const [createEmailError, setCreateEmailError] = useState("");
  const [expiresInHours, setExpiresInHours] = useState(72);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  const [ephemeralLink, setEphemeralLink] = useState<EphemeralInviteLink | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [revokingIds, setRevokingIds] = useState<string[]>([]);
  const [clockTick, setClockTick] = useState(0);

  const newInviteButtonRef = useRef<HTMLButtonElement | null>(null);
  const createEmailInputRef = useRef<HTMLInputElement | null>(null);

  const loadRequestSeqRef = useRef(0);
  const loadAbortControllerRef = useRef<AbortController | null>(null);
  const loadingListRef = useRef(loadingList);
  const listErrorRef = useRef(listError);
  const createSessionRef = useRef(0);
  const createRevisionRef = useRef(0);
  const submittingCreateRef = useRef(false);
  const showCreateFormRef = useRef(showCreateForm);
  const revokingIdsRef = useRef<Set<string>>(new Set());
  const expiredReloadedIdsRef = useRef<Set<string>>(new Set());

  loadingListRef.current = loadingList;
  listErrorRef.current = listError;
  showCreateFormRef.current = showCreateForm;

  function clearStaleFeedbackOnActionStart(actionId?: string) {
    setFeedbackItems((previous) =>
      previous.filter(
        (item) => item.state !== "success" && item.state !== "info" && item.id !== actionId,
      ),
    );
  }

  function recordFeedback(entry: FeedbackEntry) {
    setFeedbackItems((previous) => {
      if (entry.state === "success" || entry.state === "info") {
        return [
          ...previous.filter(
            (item) => item.state !== "success" && item.state !== "info" && item.id !== entry.id,
          ),
          entry,
        ];
      }
      return [...previous.filter((item) => item.id !== entry.id), entry];
    });
  }

  function clearEphemeralLinkIfMatches(invitationId: string) {
    setEphemeralLink((current) => (current?.invitationId === invitationId ? null : current));
  }

  useEffect(() => {
    setCopiedLink(false);
  }, [ephemeralLink?.invitationId, ephemeralLink?.url]);

  useEffect(() => {
    if (revokedInvitationId && ephemeralLink?.invitationId === revokedInvitationId) {
      setEphemeralLink(null);
      setCopiedLink(false);
    }
  }, [ephemeralLink?.invitationId, revokedInvitationId]);

  useEffect(() => {
    const now = Date.now();
    const expiredEphemeral =
      ephemeralLink !== null &&
      !isInvitationEffectivelyPending(
        { status: "pending", expires_at: ephemeralLink.expiresAt },
        now,
      );
    const hasNewlyExpiredPending = invitations.some(
      (item) => item.status === "pending" && !isInvitationEffectivelyPending(item, now),
    );

    if (expiredEphemeral || hasNewlyExpiredPending) {
      let shouldReload = false;
      if (expiredEphemeral && ephemeralLink) {
        const expiredEmail = ephemeralLink.email;
        const expiredId = ephemeralLink.invitationId;
        if (!expiredReloadedIdsRef.current.has(expiredId)) {
          expiredReloadedIdsRef.current.add(expiredId);
          shouldReload = true;
        }
        setEphemeralLink(null);
        setCopiedLink(false);
        recordFeedback({
          id: `expired:${expiredId}`,
          state: "info",
          message: t("invitations.linkExpiredNotice", { email: expiredEmail }),
        });
      }
      if (hasNewlyExpiredPending) {
        for (const item of invitations) {
          if (item.status === "pending" && !isInvitationEffectivelyPending(item, now)) {
            if (!expiredReloadedIdsRef.current.has(item.id)) {
              expiredReloadedIdsRef.current.add(item.id);
              shouldReload = true;
            }
          }
        }
        setInvitations((previous) =>
          previous.map((item) =>
            item.status === "pending" && !isInvitationEffectivelyPending(item, now)
              ? { ...item, status: "expired" }
              : item,
          ),
        );
      }
      if (shouldReload) {
        requestListReload();
      }
      return;
    }

    let earliestExpiryMs = Number.POSITIVE_INFINITY;
    if (ephemeralLink) {
      const parsed = Date.parse(ephemeralLink.expiresAt);
      if (!Number.isNaN(parsed) && parsed < earliestExpiryMs) {
        earliestExpiryMs = parsed;
      }
    }
    for (const item of invitations) {
      if (item.status !== "pending") {
        continue;
      }
      const parsed = Date.parse(item.expires_at);
      if (!Number.isNaN(parsed) && parsed < earliestExpiryMs) {
        earliestExpiryMs = parsed;
      }
    }

    if (!Number.isFinite(earliestExpiryMs)) {
      return;
    }

    const delayMs = Math.min(Math.max(earliestExpiryMs - now, 0), MAX_SAFE_TIMEOUT_MS);
    const timerId = window.setTimeout(() => {
      setClockTick((tick) => tick + 1);
    }, delayMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setClockTick((tick) => tick + 1);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(timerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [clockTick, ephemeralLink, invitations, t]);

  function requestListReload() {
    loadingListRef.current = true;
    listErrorRef.current = "";
    setLoadingList(true);
    setListError("");
    setListRefreshTick((tick) => tick + 1);
  }

  useEffect(() => {
    if (hideList) {
      loadingListRef.current = false;
      setLoadingList(false);
      return;
    }
    const requestSeq = loadRequestSeqRef.current + 1;
    loadRequestSeqRef.current = requestSeq;

    loadAbortControllerRef.current?.abort();
    const controller = new AbortController();
    loadAbortControllerRef.current = controller;

    let active = true;
    loadingListRef.current = true;
    listErrorRef.current = "";
    setLoadingList(true);
    setListError("");

    async function fetchIssuedInvitations() {
      try {
        const response = await fetch(`${apiBaseUrl}/api/invitations/platform`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        });
        if (!active || requestSeq !== loadRequestSeqRef.current) {
          return;
        }
        if (!response.ok) {
          throw new Error("platform_invitations_load_failed");
        }
        const payload = (await response.json()) as PlatformInvitationListPayload;
        if (!active || requestSeq !== loadRequestSeqRef.current) {
          return;
        }
        const loadedItems = Array.isArray(payload.items) ? payload.items : [];
        setInvitations(loadedItems);
        setEphemeralLink((current) => {
          if (!current) {
            return null;
          }
          if (!isInvitationEffectivelyPending({ status: "pending", expires_at: current.expiresAt })) {
            return null;
          }
          const matched = loadedItems.find((item) => item.id === current.invitationId);
          if (matched) {
            return isInvitationEffectivelyPending(matched) ? current : null;
          }
          if (requestSeq > current.createdAtListSeq) {
            return null;
          }
          return current;
        });
        loadingListRef.current = false;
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
        const message = t("invitations.loadError");
        listErrorRef.current = message;
        setListError(message);
        loadingListRef.current = false;
        setLoadingList(false);
      }
    }

    void fetchIssuedInvitations();

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, apiBaseUrl, hideList, listRefreshTick, t]);

  useEffect(() => {
    if (!showCreateForm) {
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      createEmailInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [showCreateForm]);

  function handleToggleCreateForm() {
    const nextOpen = !showCreateForm;
    createSessionRef.current += 1;
    const sessionAtToggle = createSessionRef.current;
    createRevisionRef.current = 0;
    showCreateFormRef.current = nextOpen;
    setCreateEmailError("");
    setShowCreateForm(nextOpen);

    if (nextOpen) {
      clearStaleFeedbackOnActionStart("create");
    }

    if (!nextOpen) {
      setCreateEmail("");
      setExpiresInHours(72);
      window.requestAnimationFrame(() => {
        if (createSessionRef.current === sessionAtToggle && !showCreateFormRef.current) {
          newInviteButtonRef.current?.focus();
        }
      });
    }
  }

  function handleCreateKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape" && !submittingCreate) {
      event.preventDefault();
      handleToggleCreateForm();
    }
  }

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingCreateRef.current) {
      return;
    }

    const normalizedEmail = createEmail.trim().toLowerCase();
    if (
      normalizedEmail.length < 3 ||
      normalizedEmail.length > 254 ||
      !EMAIL_PATTERN.test(normalizedEmail)
    ) {
      setCreateEmailError(t("invitations.emailRequiredError"));
      return;
    }

    setCreateEmailError("");
    clearStaleFeedbackOnActionStart("create");
    const submitSession = createSessionRef.current;
    const submitRevision = createRevisionRef.current;
    submittingCreateRef.current = true;
    setSubmittingCreate(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/invitations/platform`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          invited_email: normalizedEmail,
          expires_in_hours: expiresInHours,
        }),
      });

      if (!response.ok) {
        const detail = await readErrorDetail(response);
        if (detail === "duplicate_pending_invitation") {
          recordFeedback({
            id: "create",
            state: "error",
            message: t("invitations.duplicatePendingError", { email: normalizedEmail }),
          });
          return;
        }
        if (detail === "already_active_consultant") {
          recordFeedback({
            id: "create",
            state: "error",
            message: t("invitations.alreadyConsultantError", { email: normalizedEmail }),
          });
          return;
        }
        throw new Error("platform_invitation_create_failed");
      }

      const created = (await response.json()) as PlatformInvitationCreatedPayload;
      const record: PlatformInvitationRecord = {
        id: created.id,
        invited_email: created.invited_email,
        status: created.status,
        expires_at: created.expires_at,
        created_at: created.created_at,
        accepted_at: created.accepted_at,
        revoked_at: created.revoked_at,
      };

      const createdAtListSeq = loadRequestSeqRef.current;
      if (listErrorRef.current !== "" || loadingListRef.current) {
        requestListReload();
      } else {
        setInvitations((previous) => [
          record,
          ...previous.filter((item) => item.id !== record.id),
        ]);
      }

      if (isInvitationEffectivelyPending(record)) {
        setEphemeralLink({
          invitationId: created.id,
          email: created.invited_email,
          url: buildInvitationUrl(created.invitation_token),
          expiresAt: created.expires_at,
          createdAtListSeq,
        });
        setCopiedLink(false);
      } else {
        setEphemeralLink(null);
      }

      if (
        createSessionRef.current === submitSession &&
        createRevisionRef.current === submitRevision
      ) {
        showCreateFormRef.current = false;
        setCreateEmail("");
        setExpiresInHours(72);
        setShowCreateForm(false);
        window.requestAnimationFrame(() => {
          if (createSessionRef.current === submitSession && !showCreateFormRef.current) {
            newInviteButtonRef.current?.focus();
          }
        });
      }

      recordFeedback({
        id: "create",
        state: "success",
        message: t("invitations.createdSuccess", { email: created.invited_email }),
      });
      onInvitationCreated?.();
    } catch {
      recordFeedback({
        id: "create",
        state: "error",
        message: t("invitations.createError", { email: normalizedEmail }),
      });
    } finally {
      submittingCreateRef.current = false;
      setSubmittingCreate(false);
    }
  }

  async function handleRevokeInvitation(invitation: PlatformInvitationRecord) {
    if (revokingIdsRef.current.has(invitation.id)) {
      return;
    }

    clearStaleFeedbackOnActionStart(`revoke:${invitation.id}`);
    revokingIdsRef.current.add(invitation.id);
    setRevokingIds((previous) =>
      previous.includes(invitation.id) ? previous : [...previous, invitation.id],
    );

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/invitations/platform/${invitation.id}/revoke`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );

      if (!response.ok) {
        const detail = await readErrorDetail(response);
        if (response.status === 409) {
          clearEphemeralLinkIfMatches(invitation.id);
          requestListReload();
          if (detail === "invitation_already_accepted") {
            recordFeedback({
              id: `revoke:${invitation.id}`,
              state: "error",
              message: t("invitations.revokeAlreadyAcceptedError", {
                email: invitation.invited_email,
              }),
            });
            return;
          }
          if (detail === "invitation_already_revoked") {
            recordFeedback({
              id: `revoke:${invitation.id}`,
              state: "error",
              message: t("invitations.revokeAlreadyRevokedError", {
                email: invitation.invited_email,
              }),
            });
            return;
          }
          if (detail === "invitation_expired") {
            recordFeedback({
              id: `revoke:${invitation.id}`,
              state: "error",
              message: t("invitations.revokeExpiredError", {
                email: invitation.invited_email,
              }),
            });
            return;
          }
        }
        if (response.status === 403) {
          recordFeedback({
            id: `revoke:${invitation.id}`,
            state: "error",
            message: t("invitations.revokePermissionError", {
              email: invitation.invited_email,
            }),
          });
          return;
        }
        throw new Error("platform_invitation_revoke_failed");
      }

      const updated = (await response.json()) as PlatformInvitationRecord;
      clearEphemeralLinkIfMatches(updated.id);
      if (listErrorRef.current !== "" || loadingListRef.current) {
        requestListReload();
      } else {
        setInvitations((previous) =>
          previous.map((item) => (item.id === updated.id ? updated : item)),
        );
      }

      recordFeedback({
        id: `revoke:${invitation.id}`,
        state: "success",
        message: t("invitations.revokedSuccess", { email: updated.invited_email }),
      });
    } catch {
      recordFeedback({
        id: `revoke:${invitation.id}`,
        state: "error",
        message: t("invitations.revokeError", { email: invitation.invited_email }),
      });
    } finally {
      revokingIdsRef.current.delete(invitation.id);
      setRevokingIds((previous) => previous.filter((id) => id !== invitation.id));
    }
  }

  async function handleCopyLink() {
    if (!ephemeralLink) {
      return;
    }
    if (!isInvitationEffectivelyPending({ status: "pending", expires_at: ephemeralLink.expiresAt })) {
      const expiredEmail = ephemeralLink.email;
      const expiredId = ephemeralLink.invitationId;
      setEphemeralLink(null);
      setCopiedLink(false);
      recordFeedback({
        id: `expired:${expiredId}`,
        state: "info",
        message: t("invitations.linkExpiredNotice", { email: expiredEmail }),
      });
      requestListReload();
      return;
    }
    if (!navigator.clipboard?.writeText) {
      setCopiedLink(false);
      return;
    }
    try {
      await navigator.clipboard.writeText(ephemeralLink.url);
      setCopiedLink(true);
    } catch {
      setCopiedLink(false);
    }
  }

  function renderStatusBadge(statusValue: PlatformInvitationStatus) {
    if (statusValue === "pending") {
      return (
        <Badge
          className="px-2.5 py-1 text-xs"
          data-vsm-invitation-status="pending"
          icon={<Clock aria-hidden="true" size={14} />}
          tone="governance"
        >
          {t("invitations.statusPending")}
        </Badge>
      );
    }
    if (statusValue === "accepted") {
      return (
        <Badge
          className="px-2.5 py-1 text-xs"
          data-vsm-invitation-status="accepted"
          icon={<CheckCircle2 aria-hidden="true" size={14} />}
          tone="success"
        >
          {t("invitations.statusAccepted")}
        </Badge>
      );
    }
    if (statusValue === "revoked") {
      return (
        <Badge
          className="px-2.5 py-1 text-xs"
          data-vsm-invitation-status="revoked"
          icon={<Ban aria-hidden="true" size={14} />}
          tone="error"
        >
          {t("invitations.statusRevoked")}
        </Badge>
      );
    }
    return (
      <Badge
        className="px-2.5 py-1 text-xs"
        data-vsm-invitation-status="expired"
        icon={<PauseCircle aria-hidden="true" size={14} />}
        tone="unavailable"
      >
        {t("invitations.statusExpired")}
      </Badge>
    );
  }

  return (
    <Card className="border-t-4 border-t-[var(--vsm-brand-governance)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vsm-brand-primary)]">
            {t("invitations.eyebrow")}
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[var(--vsm-text-primary)]">
            {t("invitations.title")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--vsm-text-secondary)]">
            {t("invitations.description")}
          </p>
        </div>

        <Button
          className="shrink-0"
          onClick={handleToggleCreateForm}
          ref={newInviteButtonRef}
          variant={showCreateForm ? "secondary" : "primary"}
        >
          {showCreateForm ? (
            <>
              <X aria-hidden="true" size={16} />
              {t("invitations.cancel")}
            </>
          ) : (
            <>
              <UserPlus aria-hidden="true" size={16} />
              {t("invitations.newInvitation")}
            </>
          )}
        </Button>
      </div>

      {feedbackItems.length > 0 && (
        <div className="mt-5 space-y-2">
          {feedbackItems.map((item) => (
            <StatusBanner key={item.id} state={item.state}>
              {item.message}
            </StatusBanner>
          ))}
        </div>
      )}

      {ephemeralLink && (
        <div className="mt-5 space-y-3 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-brand-border-soft)] bg-[var(--vsm-brand-surface-soft)] p-4">
          <p className="text-sm font-semibold text-[var(--vsm-brand-ink)]">
            {t("invitations.oneTimeLinkTitle")}
          </p>
          <p className="[overflow-wrap:anywhere] text-xs leading-5 text-[var(--vsm-text-secondary)]">
            {t("invitations.oneTimeLinkDescription", { email: ephemeralLink.email })}
          </p>
          <div className="space-y-2">
            <label
              className="block text-xs font-medium text-[var(--vsm-text-primary)]"
              htmlFor={inviteLinkInputId}
            >
              {t("invitations.oneTimeLinkFieldLabel")}
            </label>
            <input
              className="vsm-input font-mono text-xs"
              id={inviteLinkInputId}
              readOnly
              type="text"
              value={ephemeralLink.url}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => void handleCopyLink()} type="button" variant="primary">
              <Copy aria-hidden="true" size={15} />
              {t("invitations.copyLink")}
            </Button>
            <Button
              onClick={() => {
                setEphemeralLink(null);
                setCopiedLink(false);
              }}
              type="button"
              variant="secondary"
            >
              {t("invitations.hideLink")}
            </Button>
            {copiedLink && (
              <span className="text-xs font-medium text-[var(--vsm-state-success-ink)]" role="status">
                {t("invitations.linkCopied")}
              </span>
            )}
          </div>
        </div>
      )}

      {showCreateForm && (
        <form
          className="mt-6 space-y-4 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-brand-border-soft)] bg-[var(--vsm-brand-surface-soft)] p-4 sm:p-5"
          noValidate
          onKeyDown={handleCreateKeyDown}
          onSubmit={handleCreateSubmit}
        >
          <FormField
            autoComplete="off"
            error={createEmailError || undefined}
            hint={t("invitations.emailHint")}
            label={t("invitations.emailLabel")}
            maxLength={254}
            onChange={(event) => {
              createRevisionRef.current += 1;
              setCreateEmail(event.target.value);
              if (createEmailError) {
                setCreateEmailError("");
              }
            }}
            placeholder={t("invitations.emailPlaceholder")}
            ref={createEmailInputRef}
            required
            type="email"
            value={createEmail}
          />

          <div className="space-y-2">
            <label
              className="block text-sm font-medium text-[var(--vsm-text-primary)]"
              htmlFor={expirySelectId}
            >
              {t("invitations.expiryLabel")}
            </label>
            <select
              className="vsm-input"
              id={expirySelectId}
              onChange={(event) => {
                createRevisionRef.current += 1;
                setExpiresInHours(Number(event.target.value));
              }}
              value={expiresInHours}
            >
              <option value={24}>{t("invitations.expiry24h")}</option>
              <option value={72}>{t("invitations.expiry72h")}</option>
              <option value={168}>{t("invitations.expiry168h")}</option>
              <option value={720}>{t("invitations.expiry720h")}</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button disabled={submittingCreate} type="submit" variant="primary">
              {submittingCreate ? t("invitations.submittingCreate") : t("invitations.submitCreate")}
            </Button>
            <Button
              disabled={submittingCreate}
              onClick={handleToggleCreateForm}
              type="button"
              variant="secondary"
            >
              {t("invitations.cancel")}
            </Button>
          </div>
        </form>
      )}

      {!hideList && (
      <div className="mt-6">
        {loadingList && <StatusBanner state="info">{t("invitations.loading")}</StatusBanner>}

        {!loadingList && listError && (
          <div className="space-y-3">
            <StatusBanner state="error">{listError}</StatusBanner>
            <div>
              <Button onClick={requestListReload} type="button" variant="secondary">
                {t("invitations.retryLoad")}
              </Button>
            </div>
          </div>
        )}

        {!loadingList && !listError && invitations.length === 0 && (
          <div className="rounded-[var(--vsm-radius-md)] border border-dashed border-[var(--vsm-border-strong)] bg-[var(--vsm-surface-canvas)] p-6 text-center">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--vsm-radius-md)] bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-primary)]">
              <MailPlus aria-hidden="true" size={20} />
            </div>
            <p className="text-sm font-medium text-[var(--vsm-text-primary)]">
              {t("invitations.empty")}
            </p>
            <p className="mt-1 text-xs text-[var(--vsm-text-secondary)]">
              {t("invitations.emptyHint")}
            </p>
          </div>
        )}

        {!loadingList && !listError && invitations.length > 0 && (
          <ul className="space-y-3" data-vsm-platform-invitation-list="issued">
            {invitations.map((invitation) => {
              const isRevoking = revokingIds.includes(invitation.id);
              return (
                <li
                  className="flex flex-col gap-3 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] p-4 sm:flex-row sm:items-start sm:justify-between"
                  key={invitation.id}
                >
                  <div className="min-w-0 space-y-2">
                    <p className="[overflow-wrap:anywhere] text-base font-semibold text-[var(--vsm-text-primary)]">
                      {invitation.invited_email}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {renderStatusBadge(invitation.status)}
                    </div>
                    <p className="[overflow-wrap:anywhere] text-xs text-[var(--vsm-text-secondary)]">
                      {t("invitations.createdAt")}: {formatDateTimePtBr(invitation.created_at)} ·{" "}
                      {t("invitations.expiresAt")}: {formatDateTimePtBr(invitation.expires_at)}
                      {invitation.accepted_at
                        ? ` · ${t("invitations.acceptedAt")}: ${formatDateTimePtBr(invitation.accepted_at)}`
                        : ""}
                      {invitation.revoked_at
                        ? ` · ${t("invitations.revokedAt")}: ${formatDateTimePtBr(invitation.revoked_at)}`
                        : ""}
                    </p>
                  </div>

                  {invitation.status === "pending" && (
                    <Button
                      className="shrink-0"
                      disabled={isRevoking}
                      onClick={() => void handleRevokeInvitation(invitation)}
                      type="button"
                      variant="secondary"
                    >
                      <Ban aria-hidden="true" size={15} />
                      {isRevoking ? t("invitations.revoking") : t("invitations.revokeAction")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      )}
    </Card>
  );
}
