import { useTranslation } from "react-i18next";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import type { ConsultancyArea } from "../../lib/consultancyNavigation";

type OverviewSectionProps = {
  onNavigate: (area: ConsultancyArea) => void;
};

const QUICK_AREAS: ReadonlyArray<{
  area: ConsultancyArea;
  titleKey: string;
  descriptionKey: string;
}> = [
  {
    area: "consultants",
    titleKey: "app.navConsultants",
    descriptionKey: "overview.consultantsDescription",
  },
  {
    area: "clients",
    titleKey: "app.navClients",
    descriptionKey: "overview.clientsDescription",
  },
  {
    area: "journeys",
    titleKey: "app.navJourneys",
    descriptionKey: "overview.journeysDescription",
  },
  {
    area: "profile",
    titleKey: "app.navProfile",
    descriptionKey: "overview.profileDescription",
  },
];

export function OverviewSection({ onNavigate }: OverviewSectionProps) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="overview-heading" className="space-y-6">
      <Card>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vsm-brand-primary)]">
          {t("overview.eyebrow")}
        </p>
        <h2
          className="mt-2 text-2xl font-semibold text-[var(--vsm-text-primary)]"
          id="overview-heading"
        >
          {t("overview.title")}
        </h2>
        <p className="mt-2 text-[var(--vsm-text-secondary)]">{t("overview.description")}</p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {QUICK_AREAS.map((item) => (
          <Card key={item.area} className="flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-[var(--vsm-text-primary)]">
                {t(item.titleKey)}
              </h3>
              <p className="mt-1 text-sm text-[var(--vsm-text-secondary)]">
                {t(item.descriptionKey)}
              </p>
            </div>
            <div>
              <Button
                onClick={() => onNavigate(item.area)}
                type="button"
                variant="secondary"
              >
                {t("overview.openArea")}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
