import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "../../../src/i18n";
import { ConsultantsDirectory } from "../../../src/pages/consultants/ConsultantsDirectory";

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

const DIRECTORY_PAGE_1 = {
  items: [
    {
      entry_key: "consultant:00000000-0000-4000-8000-00000000a101",
      entry_kind: "consultant",
      identity_id: "00000000-0000-4000-8000-00000000a101",
      display_name: "Consultor Ativo Sintético",
      email: null,
      current_status: "consultant_active",
      latest_invitation_id: null,
      latest_invitation_expires_at: null,
      authorized_invitation_count: null,
      can_invite_consultants: true,
      can_deactivate_consultants: false,
    },
    {
      entry_key: "invite:00000000-0000-4000-8000-00000000b201",
      entry_kind: "invited_person",
      identity_id: null,
      display_name: "convidada@example.invalid",
      email: "convidada@example.invalid",
      current_status: "invite_pending",
      latest_invitation_id: "00000000-0000-4000-8000-00000000b201",
      latest_invitation_expires_at: "2026-12-20T12:00:00+00:00",
      authorized_invitation_count: 2,
      can_invite_consultants: null,
      can_deactivate_consultants: null,
    },
  ],
  page: 1,
  page_size: 20,
  total: 25,
  has_more: true,
  status_counts: {
    consultant_active: 10,
    consultant_deactivated: 0,
    invite_pending: 15,
    invite_revoked: 0,
    invite_expired: 0,
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ConsultantsDirectory (T154 RED)", () => {
  it("renderiza listagem unificada e carrega detalhe sob demanda com histórico", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/consultants/invite:00000000-0000-4000-8000-00000000b201")) {
        return jsonResponse({
          summary: DIRECTORY_PAGE_1.items[1],
          invitation_history: [
            {
              id: "00000000-0000-4000-8000-00000000b201",
              invited_email: "convidada@example.invalid",
              status: "pending",
              expires_at: "2026-12-20T12:00:00+00:00",
              created_at: "2026-12-14T10:00:00+00:00",
              accepted_at: null,
              revoked_at: null,
            },
          ],
          lifecycle_history: null,
          permission_history: null,
        });
      }
      return jsonResponse(DIRECTORY_PAGE_1);
    });

    vi.stubGlobal("fetch", fetchMock);

    render(
      <ConsultantsDirectory
        accessToken="synthetic-token"
        canInviteConsultants={true}
        selectedStatus={null}
        page={1}
        onStatusChange={vi.fn()}
        onPageChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Consultor Ativo Sintético")).toBeTruthy();
      expect(screen.getByText("convidada@example.invalid")).toBeTruthy();
    });

    fireEvent.click(screen.getByText("convidada@example.invalid"));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/consultants/invite:00000000-0000-4000-8000-00000000b201"),
        expect.any(Object),
      );
    });
  });
});
