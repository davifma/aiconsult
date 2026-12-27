import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { fetchWithSessionRecovery } from "../../lib/sessionRecovery";
import { PlatformInvitationsSection } from "./PlatformInvitationsSection";

export type ConsultantDirectoryStatus =
  | "consultant_active"
  | "consultant_deactivated"
  | "invite_pending"
  | "invite_expired"
  | "invite_revoked";

export type ConsultantDirectoryItem = {
  entry_key: string;
  entry_kind: "consultant" | "invited_person";
  identity_id: string | null;
  display_name: string;
  email: string | null;
  current_status: ConsultantDirectoryStatus;
  latest_invitation_id: string | null;
  latest_invitation_expires_at: string | null;
  authorized_invitation_count: number | null;
  can_invite_consultants: boolean | null;
  can_deactivate_consultants: boolean | null;
};

type ConsultantsDirectoryResponse = {
  items: ConsultantDirectoryItem[];
  page: number;
  page_size: number;
  total: number;
  has_more: boolean;
  status_counts: Partial<Record<ConsultantDirectoryStatus, number>>;
};

type ConsultantDetailResponse = {
  summary: ConsultantDirectoryItem;
  invitation_history: Array<{
    id: string;
    invited_email: string;
    status: string;
    expires_at: string;
    created_at: string;
    accepted_at: string | null;
    revoked_at: string | null;
  }> | null;
  lifecycle_history: Array<Record<string, unknown>> | null;
  permission_history: Array<Record<string, unknown>> | null;
};

export type ConsultantsDirectoryProps = {
  accessToken: string;
  apiBaseUrl?: string;
  canInviteConsultants: boolean;
  selectedStatus: ConsultantDirectoryStatus | null;
  page: number;
  onStatusChange: (status: ConsultantDirectoryStatus | null) => void;
  onPageChange: (page: number) => void;
  active?: boolean;
};

export function ConsultantsDirectory({
  accessToken,
  apiBaseUrl = "",
  canInviteConsultants,
  selectedStatus,
  page,
  onStatusChange,
  onPageChange,
  active = true,
}: ConsultantsDirectoryProps) {
  const { t } = useTranslation();
  const [refreshTick, setRefreshTick] = useState(0);

  const [items, setItems] = useState<ConsultantDirectoryItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [statusCounts, setStatusCounts] = useState<
    Partial<Record<ConsultantDirectoryStatus, number>>
  >({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [revokeError, setRevokeError] = useState("");
  const [revokeSuccess, setRevokeSuccess] = useState("");
  const [revokingIds, setRevokingIds] = useState<string[]>([]);
  const [lastRevokedId, setLastRevokedId] = useState<string | null>(null);
  const [clockTick, setClockTick] = useState(0);

  const [selectedEntryKey, setSelectedEntryKey] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<ConsultantDetailResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const listAbortRef = useRef<AbortController | null>(null);
  const detailAbortRef = useRef<AbortController | null>(null);
  const detailCloseButtonRef = useRef<HTMLButtonElement | null>(null);
  const detailTriggerRef = useRef<HTMLButtonElement | null>(null);
  const revokingIdsRef = useRef<Set<string>>(new Set());

  const closeAndAbortDetail = useCallback((restoreFocus = false) => {
    detailAbortRef.current?.abort();
    detailAbortRef.current = null;
    setSelectedEntryKey(null);
    setDetailData(null);
    setDetailError("");
    setDetailLoading(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => {
        detailTriggerRef.current?.focus();
      });
    }
  }, []);

  const refreshDirectory = useCallback(() => {
    closeAndAbortDetail();
    setRefreshTick((tick) => tick + 1);
  }, [closeAndAbortDetail]);

  useEffect(() => {
    closeAndAbortDetail();
    return () => {
      closeAndAbortDetail();
    };
  }, [active, selectedStatus, page, closeAndAbortDetail]);

  useEffect(() => {
    if (!active) {
      listAbortRef.current?.abort();
      return;
    }

    listAbortRef.current?.abort();
    const controller = new AbortController();
    listAbortRef.current = controller;

    async function loadDirectory() {
      setLoading(true);
      setLoadError("");
      try {
        const params = new URLSearchParams({
          page: String(page),
          page_size: "20",
        });
        if (selectedStatus) {
          params.set("status", selectedStatus);
        }
        const response = await fetchWithSessionRecovery(
          `${apiBaseUrl}/api/consultants?${params.toString()}`,
          {
            accessToken,
            signal: controller.signal,
          },
        );
        if (!response.ok) {
          throw new Error("directory_load_failed");
        }
        const payload = (await response.json()) as ConsultantsDirectoryResponse;
        if (controller.signal.aborted) {
          return;
        }
        setItems(payload.items ?? []);
        setHasMore(Boolean(payload.has_more));
        setStatusCounts(payload.status_counts ?? {});
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          return;
        }
        setLoadError(t("consultants.loadError"));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadDirectory();
    return () => {
      controller.abort();
    };
  }, [accessToken, active, apiBaseUrl, page, refreshTick, selectedStatus, t]);

  useEffect(() => {
    if (!active) {
      return;
    }
    const now = Date.now();
    let nearestExpiryMs: number | null = null;
    for (const item of items) {
      if (item.current_status === "invite_pending" && item.latest_invitation_expires_at) {
        const expiresMs = Date.parse(item.latest_invitation_expires_at);
        if (!Number.isNaN(expiresMs) && expiresMs > now) {
          if (nearestExpiryMs === null || expiresMs < nearestExpiryMs) {
            nearestExpiryMs = expiresMs;
          }
        }
      }
    }
    if (nearestExpiryMs === null) {
      return;
    }
    const delayMs = Math.min(Math.max(nearestExpiryMs - now + 50, 50), 2_147_483_647);
    const timer = window.setTimeout(() => {
      setClockTick((tick) => tick + 1);
      refreshDirectory();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [active, clockTick, items, refreshDirectory]);

  function getEffectiveStatus(item: ConsultantDirectoryItem): ConsultantDirectoryStatus {
    if (item.current_status === "invite_pending" && item.latest_invitation_expires_at) {
      const expiresMs = Date.parse(item.latest_invitation_expires_at);
      if (!Number.isNaN(expiresMs) && expiresMs <= Date.now()) {
        return "invite_expired";
      }
    }
    return item.current_status;
  }

  function getStatusLabel(status: ConsultantDirectoryStatus): string {
    switch (status) {
      case "consultant_active":
        return t("consultants.statusConsultantActive");
      case "consultant_deactivated":
        return t("consultants.statusConsultantDeactivated");
      case "invite_pending":
        return t("consultants.statusInvitePending");
      case "invite_expired":
        return t("consultants.statusInviteExpired");
      case "invite_revoked":
        return t("consultants.statusInviteRevoked");
    }
  }

  async function handleRevoke(invitationId: string, email: string) {
    if (revokingIdsRef.current.has(invitationId)) {
      return;
    }
    revokingIdsRef.current.add(invitationId);
    setRevokeError("");
    setRevokeSuccess("");
    setRevokingIds((prev) => [...prev, invitationId]);
    try {
      const response = await fetch(
        `${apiBaseUrl}/api/invitations/platform/${encodeURIComponent(invitationId)}/revoke`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );
      if (!response.ok) {
        let detail = "";
        try {
          const body = (await response.json()) as { detail?: unknown };
          detail = typeof body.detail === "string" ? body.detail : "";
        } catch {
          detail = "";
        }

        if (response.status === 409) {
          setLastRevokedId(invitationId);
          refreshDirectory();
          if (detail === "invitation_already_accepted") {
            setRevokeError(t("invitations.revokeAlreadyAcceptedError", { email }));
          } else if (detail === "invitation_already_revoked") {
            setRevokeError(t("invitations.revokeAlreadyRevokedError", { email }));
          } else if (detail === "invitation_expired") {
            setRevokeError(t("invitations.revokeExpiredError", { email }));
          } else {
            setRevokeError(t("invitations.revokeError", { email }));
          }
          return;
        }

        if (response.status === 403) {
          setRevokeError(t("invitations.revokePermissionError", { email }));
          return;
        }

        setRevokeError(t("invitations.revokeError", { email }));
        return;
      }
      setLastRevokedId(invitationId);
      setRevokeSuccess(t("invitations.revokedSuccess", { email }));
      refreshDirectory();
    } catch {
      setRevokeError(t("invitations.revokeError", { email }));
    } finally {
      revokingIdsRef.current.delete(invitationId);
      setRevokingIds((prev) => prev.filter((id) => id !== invitationId));
    }
  }

  function formatDateTime(value: string): string {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      return value;
    }
    return new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(parsed);
  }

  function getInvitationStatusLabel(status: string): string {
    switch (status) {
      case "pending":
        return t("invitations.statusPending");
      case "accepted":
        return t("invitations.statusAccepted");
      case "expired":
        return t("invitations.statusExpired");
      case "revoked":
        return t("invitations.statusRevoked");
      default:
        return status;
    }
  }

  async function handleOpenDetail(entryKey: string, triggerButton: HTMLButtonElement) {
    detailTriggerRef.current = triggerButton;
    setSelectedEntryKey(entryKey);
    detailAbortRef.current?.abort();
    const controller = new AbortController();
    detailAbortRef.current = controller;
    setDetailLoading(true);
    setDetailError("");
    setDetailData(null);
    window.requestAnimationFrame(() => {
      detailCloseButtonRef.current?.focus();
    });

    try {
      const response = await fetchWithSessionRecovery(`${apiBaseUrl}/api/consultants/${entryKey}`, {
        accessToken,
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error("detail_load_failed");
      }
      const payload = (await response.json()) as ConsultantDetailResponse;
      if (!controller.signal.aborted) {
        if (!payload?.summary) {
          setDetailError(t("consultants.detailError"));
        } else {
          setDetailData(payload);
        }
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        setDetailError(t("consultants.detailError"));
      }
    } finally {
      if (!controller.signal.aborted) {
        setDetailLoading(false);
      }
    }
  }

  const baseFilterOptions: ReadonlyArray<{
    value: ConsultantDirectoryStatus | null;
    label: string;
  }> = [
    { value: null, label: t("consultants.filterAll") },
    { value: "consultant_active", label: t("consultants.filterActive") },
    { value: "consultant_deactivated", label: t("consultants.filterDeactivated") },
  ];

  const inviteFilterOptions: ReadonlyArray<{
    value: ConsultantDirectoryStatus | null;
    label: string;
  }> = [
    { value: "invite_pending", label: t("consultants.filterPending") },
    { value: "invite_expired", label: t("consultants.filterExpired") },
    { value: "invite_revoked", label: t("consultants.filterRevoked") },
  ];

  const filterOptions = canInviteConsultants
    ? [...baseFilterOptions, ...inviteFilterOptions]
    : baseFilterOptions;

  return (
    <div className="min-w-0 space-y-6">
      {canInviteConsultants && (
        <PlatformInvitationsSection
          accessToken={accessToken}
          apiBaseUrl={apiBaseUrl}
          hideList
          onInvitationCreated={refreshDirectory}
          revokedInvitationId={lastRevokedId}
        />
      )}

      <Card>
        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="text-2xl font-semibold text-[var(--vsm-text-primary)]">
              {t("consultants.title")}
            </h2>
            <p className="mt-1 text-sm text-[var(--vsm-text-secondary)]">
              {t("consultants.subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {filterOptions.map((option) => {
              const isSelected = selectedStatus === option.value;
              const count = option.value ? statusCounts[option.value] : undefined;
              return (
                <Button
                  key={option.value ?? "all"}
                  aria-pressed={isSelected}
                  onClick={() => onStatusChange(option.value)}
                  type="button"
                  variant={isSelected ? "primary" : "secondary"}
                >
                  {option.label}
                  {typeof count === "number" ? ` (${count})` : ""}
                </Button>
              );
            })}
          </div>

          {revokeError && <StatusBanner state="error">{revokeError}</StatusBanner>}
          {revokeSuccess && <StatusBanner state="success">{revokeSuccess}</StatusBanner>}
          {loading && <StatusBanner state="info">{t("consultants.loading")}</StatusBanner>}
          {!loading && loadError && <StatusBanner state="error">{loadError}</StatusBanner>}
          {!loading && !loadError && items.length === 0 && (
            <StatusBanner state="info">{t("consultants.empty")}</StatusBanner>
          )}

          {!loading && !loadError && items.length > 0 && (
            <ul className="divide-y divide-[var(--vsm-border-default)] rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)]">
              {items.map((item) => {
                const effectiveStatus = getEffectiveStatus(item);
                const invitationStatusAttr =
                  item.entry_kind === "invited_person"
                    ? effectiveStatus.replace(/^invite_/, "")
                    : undefined;
                return (
                  <li
                    key={item.entry_key}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <button
                        className="block max-w-full break-words text-left text-sm font-semibold text-[var(--vsm-brand-ink)] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vsm-brand-ink)]"
                        onClick={(event) => void handleOpenDetail(item.entry_key, event.currentTarget)}
                        type="button"
                      >
                        {item.display_name}
                      </button>
                      {item.email && item.email !== item.display_name && (
                        <p className="break-words text-xs text-[var(--vsm-text-secondary)]">
                          {item.email}
                        </p>
                      )}
                      {typeof item.authorized_invitation_count === "number" && (
                        <p className="text-xs text-[var(--vsm-text-secondary)]">
                          {t("consultants.authorizedInvitationCount", {
                            count: item.authorized_invitation_count,
                          })}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span data-vsm-invitation-status={invitationStatusAttr}>
                        <Badge
                          tone={
                            effectiveStatus === "consultant_active"
                              ? "success"
                              : effectiveStatus === "invite_pending"
                                ? "info"
                                : effectiveStatus === "invite_revoked"
                                  ? "warning"
                                  : "unavailable"
                          }
                        >
                          {getStatusLabel(effectiveStatus)}
                        </Badge>
                      </span>

                      {canInviteConsultants &&
                        effectiveStatus === "invite_pending" &&
                        item.latest_invitation_id && (
                          <Button
                            disabled={revokingIds.includes(item.latest_invitation_id)}
                            onClick={() =>
                              void handleRevoke(
                                item.latest_invitation_id!,
                                item.email ?? item.display_name,
                              )
                            }
                            type="button"
                            variant="secondary"
                          >
                            {t("invitations.revokeAction")}
                          </Button>
                        )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
              type="button"
              variant="secondary"
            >
              {t("consultants.previousPage")}
            </Button>
            <span className="text-xs text-[var(--vsm-text-secondary)]">
              {t("consultants.pageLabel", { page })}
            </span>
            <Button
              disabled={!hasMore || loading}
              onClick={() => onPageChange(page + 1)}
              type="button"
              variant="secondary"
            >
              {t("consultants.nextPage")}
            </Button>
          </div>
        </div>
      </Card>

      {selectedEntryKey && (
        <Card>
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[var(--vsm-text-primary)]">
                {t("consultants.detailTitle")}
              </h3>
              <Button
                onClick={() => closeAndAbortDetail(true)}
                ref={detailCloseButtonRef}
                type="button"
                variant="secondary"
              >
                {t("consultants.closeDetail")}
              </Button>
            </div>

            {detailLoading && (
              <StatusBanner state="info">{t("consultants.detailLoading")}</StatusBanner>
            )}
            {!detailLoading && detailError && (
              <StatusBanner state="error">{detailError}</StatusBanner>
            )}
            {!detailLoading && !detailError && detailData && (
              <div className="space-y-3 text-sm">
                <div className="space-y-1">
                  <p className="break-words font-medium text-[var(--vsm-text-primary)]">
                    {detailData.summary.display_name}
                  </p>
                  {detailData.summary.email &&
                    detailData.summary.email !== detailData.summary.display_name && (
                      <p className="break-words text-xs text-[var(--vsm-text-secondary)]">
                        {detailData.summary.email}
                      </p>
                    )}
                  <p className="text-xs text-[var(--vsm-text-secondary)]">
                    {getStatusLabel(getEffectiveStatus(detailData.summary))}
                  </p>
                  {typeof detailData.summary.authorized_invitation_count === "number" && (
                    <p className="text-xs text-[var(--vsm-text-secondary)]">
                      {t("consultants.authorizedInvitationCount", {
                        count: detailData.summary.authorized_invitation_count,
                      })}
                    </p>
                  )}
                </div>

                {detailData.invitation_history && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-[var(--vsm-text-primary)]">
                      {t("consultants.invitationHistoryTitle")}
                    </h4>
                    {detailData.invitation_history.length === 0 ? (
                      <p className="text-xs text-[var(--vsm-text-secondary)]">
                        {t("consultants.emptyHistory")}
                      </p>
                    ) : (
                      <ul className="space-y-2 text-xs text-[var(--vsm-text-secondary)]">
                        {detailData.invitation_history.map((inv) => (
                          <li
                            key={inv.id}
                            className="space-y-1 rounded-[var(--vsm-radius-sm)] border border-[var(--vsm-border-default)] p-2"
                          >
                            <p className="break-words font-medium text-[var(--vsm-text-primary)]">
                              {getInvitationStatusLabel(inv.status)}
                            </p>
                            <p>
                              {t("invitations.createdAt")}: {formatDateTime(inv.created_at)}
                            </p>
                            <p>
                              {t("invitations.expiresAt")}: {formatDateTime(inv.expires_at)}
                            </p>
                            {inv.accepted_at && (
                              <p>
                                {t("invitations.acceptedAt")}: {formatDateTime(inv.accepted_at)}
                              </p>
                            )}
                            {inv.revoked_at && (
                              <p>
                                {t("invitations.revokedAt")}: {formatDateTime(inv.revoked_at)}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
