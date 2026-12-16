import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchWithSessionRecovery } from "../../lib/sessionRecovery";
import type { ClientRecord } from "./ClientsSection";

type ClientListPayload = {
  items: ClientRecord[];
};

type UseAuthorizedClientsOptions = {
  accessToken: string;
  apiBaseUrl: string;
  enabled: boolean;
};

export function useAuthorizedClients({
  accessToken,
  apiBaseUrl,
  enabled,
}: UseAuthorizedClientsOptions) {
  const { t } = useTranslation();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  const loadClients = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    requestSeqRef.current += 1;
    const seq = requestSeqRef.current;

    setLoading(true);
    setError("");

    try {
      const response = await fetchWithSessionRecovery(`${apiBaseUrl}/api/clients`, {
        accessToken,
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error("clients_load_failed");
      }
      const data = (await response.json()) as ClientListPayload;
      if (seq === requestSeqRef.current && !controller.signal.aborted) {
        setClients(Array.isArray(data.items) ? data.items : []);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (seq === requestSeqRef.current && !controller.signal.aborted) {
        setError(t("clients.loadError"));
      }
    } finally {
      if (seq === requestSeqRef.current && !controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [accessToken, apiBaseUrl, t]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    void loadClients();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [enabled, loadClients]);

  return {
    clients,
    setClients,
    loading,
    error,
  };
}
