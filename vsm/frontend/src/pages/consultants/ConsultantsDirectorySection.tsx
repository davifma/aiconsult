import { useCallback, useEffect, useState } from "react";
import {
  ConsultantsDirectory,
  type ConsultantDirectoryStatus,
} from "./ConsultantsDirectory";

type ConsultantsDirectorySectionProps = {
  accessToken: string;
  apiBaseUrl: string;
  canInviteConsultants: boolean;
  active: boolean;
};

const VALID_STATUSES: ReadonlyArray<ConsultantDirectoryStatus> = [
  "consultant_active",
  "consultant_deactivated",
  "invite_pending",
  "invite_expired",
  "invite_revoked",
];

function readQueryFromUrl(): { status: ConsultantDirectoryStatus | null; page: number } {
  const params = new URLSearchParams(window.location.search);
  const rawStatus = params.get("status");
  const status = VALID_STATUSES.includes(rawStatus as ConsultantDirectoryStatus)
    ? (rawStatus as ConsultantDirectoryStatus)
    : null;
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  return { status, page };
}

function writeQueryToUrl(status: ConsultantDirectoryStatus | null, page: number) {
  const params = new URLSearchParams();
  if (status) {
    params.set("status", status);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const search = params.toString();
  const nextUrl = `${window.location.pathname}${search ? `?${search}` : ""}`;
  if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
    window.history.pushState({}, "", nextUrl);
  }
}

export function ConsultantsDirectorySection({
  accessToken,
  apiBaseUrl,
  canInviteConsultants,
  active,
}: ConsultantsDirectorySectionProps) {
  const initialQuery = readQueryFromUrl();
  const [selectedStatus, setSelectedStatus] = useState<ConsultantDirectoryStatus | null>(
    initialQuery.status,
  );
  const [page, setPage] = useState<number>(initialQuery.page);

  useEffect(() => {
    const handlePopState = () => {
      const next = readQueryFromUrl();
      setSelectedStatus(next.status);
      setPage(next.page);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (active) {
      const next = readQueryFromUrl();
      setSelectedStatus(next.status);
      setPage(next.page);
    }
  }, [active]);

  const handleStatusChange = useCallback((nextStatus: ConsultantDirectoryStatus | null) => {
    setSelectedStatus(nextStatus);
    setPage(1);
    writeQueryToUrl(nextStatus, 1);
  }, []);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setPage(nextPage);
      writeQueryToUrl(selectedStatus, nextPage);
    },
    [selectedStatus],
  );

  return (
    <ConsultantsDirectory
      accessToken={accessToken}
      active={active}
      apiBaseUrl={apiBaseUrl}
      canInviteConsultants={canInviteConsultants}
      onPageChange={handlePageChange}
      onStatusChange={handleStatusChange}
      page={page}
      selectedStatus={selectedStatus}
    />
  );
}
