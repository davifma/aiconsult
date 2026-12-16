import { useTranslation } from "react-i18next";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";

type ProfileSectionProps = {
  displayName: string | null;
  email: string;
  isConsultant: boolean;
  canInviteConsultants: boolean;
};

export function ProfileSection({
  displayName,
  email,
  isConsultant,
  canInviteConsultants,
}: ProfileSectionProps) {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="profile-heading" className="space-y-6">
      <Card>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--vsm-brand-primary)]">
          {t("profile.eyebrow")}
        </p>
        <h2
          className="mt-2 text-2xl font-semibold text-[var(--vsm-text-primary)]"
          id="profile-heading"
        >
          {t("profile.title")}
        </h2>
        <p className="mt-2 text-[var(--vsm-text-secondary)]">{t("profile.description")}</p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-[var(--vsm-text-secondary)]">
              {t("app.name")}
            </dt>
            <dd className="mt-1 [overflow-wrap:anywhere] text-base font-medium text-[var(--vsm-text-primary)]">
              {displayName || t("profile.noDisplayName")}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-[var(--vsm-text-secondary)]">
              {t("app.email")}
            </dt>
            <dd className="mt-1 [overflow-wrap:anywhere] text-base font-medium text-[var(--vsm-text-primary)]">
              {email}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-[var(--vsm-text-secondary)]">
              {t("profile.roleLabel")}
            </dt>
            <dd className="mt-2">
              <Badge tone={isConsultant ? "governance" : "unavailable"}>
                {isConsultant ? t("app.consultancy") : t("profile.noRole")}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-[var(--vsm-text-secondary)]">
              {t("profile.invitePermissionLabel")}
            </dt>
            <dd className="mt-2">
              <Badge tone={canInviteConsultants ? "governance" : "unavailable"}>
                {canInviteConsultants
                  ? t("app.invitePermission")
                  : t("app.noInvitePermission")}
              </Badge>
            </dd>
          </div>
        </dl>
      </Card>
    </section>
  );
}
