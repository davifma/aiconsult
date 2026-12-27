import { Activity, lazy, Suspense, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConsultancyShell } from "../../components/layout/ConsultancyShell";
import { StatusBanner } from "../../components/ui/StatusBanner";
import { useConsultancyNavigation } from "../../lib/consultancyNavigation";
import { useAuthorizedClients } from "./useAuthorizedClients";

const OverviewSection = lazy(() =>
  import("../overview/OverviewSection").then((module) => ({
    default: module.OverviewSection,
  })),
);

const ClientsSection = lazy(() =>
  import("./ClientsSection").then((module) => ({
    default: module.ClientsSection,
  })),
);

const JourneysSection = lazy(() =>
  import("./JourneysSection").then((module) => ({
    default: module.JourneysSection,
  })),
);

const ConsultantsDirectorySection = lazy(() =>
  import("../consultants/ConsultantsDirectorySection").then((module) => ({
    default: module.ConsultantsDirectorySection,
  })),
);

const ProfileSection = lazy(() =>
  import("../profile/ProfileSection").then((module) => ({
    default: module.ProfileSection,
  })),
);

type ConsultancyAreasProps = {
  accessToken: string;
  apiBaseUrl: string;
  canInviteConsultants: boolean;
  displayName: string | null;
  email: string;
  isConsultant: boolean;
};

export function ConsultancyAreas({
  accessToken,
  apiBaseUrl,
  canInviteConsultants,
  displayName,
  email,
  isConsultant,
}: ConsultancyAreasProps) {
  const { t } = useTranslation();
  const { area, navigateTo } = useConsultancyNavigation();
  const [hasVisitedOverview, setHasVisitedOverview] = useState(() => area === "overview");
  const [hasVisitedClients, setHasVisitedClients] = useState(() => area === "clients");
  const [hasVisitedJourneys, setHasVisitedJourneys] = useState(() => area === "journeys");
  const [hasVisitedConsultants, setHasVisitedConsultants] = useState(() => area === "consultants");
  const [hasVisitedProfile, setHasVisitedProfile] = useState(() => area === "profile");

  useEffect(() => {
    if (area === "overview") {
      setHasVisitedOverview(true);
    } else if (area === "clients") {
      setHasVisitedClients(true);
    } else if (area === "journeys") {
      setHasVisitedJourneys(true);
    } else if (area === "consultants") {
      setHasVisitedConsultants(true);
    } else if (area === "profile") {
      setHasVisitedProfile(true);
    }
  }, [area]);

  const {
    clients: authorizedClients,
    setClients: setAuthorizedClients,
    loading: loadingAuthorizedClients,
    error: authorizedClientsError,
  } = useAuthorizedClients({
    accessToken,
    apiBaseUrl,
    enabled: area === "clients" || area === "journeys",
  });

  return (
    <ConsultancyShell activeArea={area} onNavigate={navigateTo}>
      {hasVisitedOverview && (
        <Activity mode={area === "overview" ? "visible" : "hidden"}>
          <Suspense
            fallback={<StatusBanner state="info">{t("app.loadingOverviewSection")}</StatusBanner>}
          >
            <OverviewSection onNavigate={navigateTo} />
          </Suspense>
        </Activity>
      )}

      {hasVisitedClients && (
        <Activity mode={area === "clients" ? "visible" : "hidden"}>
          <Suspense
            fallback={<StatusBanner state="info">{t("app.loadingClientsSection")}</StatusBanner>}
          >
            <ClientsSection
              accessToken={accessToken}
              apiBaseUrl={apiBaseUrl}
              clients={authorizedClients}
              listError={authorizedClientsError}
              loadingList={loadingAuthorizedClients}
              onClientsChange={setAuthorizedClients}
            />
          </Suspense>
        </Activity>
      )}

      {hasVisitedJourneys && (
        <Activity mode={area === "journeys" ? "visible" : "hidden"}>
          <Suspense
            fallback={<StatusBanner state="info">{t("app.loadingJourneysSection")}</StatusBanner>}
          >
            <div className="space-y-6">
              {area === "journeys" && authorizedClientsError && (
                <StatusBanner state="error">{authorizedClientsError}</StatusBanner>
              )}
              <JourneysSection
                accessToken={accessToken}
                apiBaseUrl={apiBaseUrl}
                clients={authorizedClients}
              />
            </div>
          </Suspense>
        </Activity>
      )}

      {hasVisitedConsultants && (
        <Activity mode={area === "consultants" ? "visible" : "hidden"}>
          <Suspense
            fallback={
              <StatusBanner state="info">{t("app.loadingConsultantsSection")}</StatusBanner>
            }
          >
            <ConsultantsDirectorySection
              accessToken={accessToken}
              active={area === "consultants"}
              apiBaseUrl={apiBaseUrl}
              canInviteConsultants={canInviteConsultants}
            />
          </Suspense>
        </Activity>
      )}

      {hasVisitedProfile && (
        <Activity mode={area === "profile" ? "visible" : "hidden"}>
          <Suspense
            fallback={<StatusBanner state="info">{t("app.loadingProfileSection")}</StatusBanner>}
          >
            <ProfileSection
              canInviteConsultants={canInviteConsultants}
              displayName={displayName}
              email={email}
              isConsultant={isConsultant}
            />
          </Suspense>
        </Activity>
      )}
    </ConsultancyShell>
  );
}
