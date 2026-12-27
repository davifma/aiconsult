import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { getConsultancyPath, type ConsultancyArea } from "../../lib/consultancyNavigation";

type ConsultancyShellProps = {
  activeArea: ConsultancyArea;
  onNavigate: (area: ConsultancyArea) => void;
  children: ReactNode;
};

const NAV_ITEMS: ReadonlyArray<{ area: ConsultancyArea; labelKey: string }> = [
  { area: "overview", labelKey: "app.navOverview" },
  { area: "consultants", labelKey: "app.navConsultants" },
  { area: "clients", labelKey: "app.navClients" },
  { area: "journeys", labelKey: "app.navJourneys" },
  { area: "profile", labelKey: "app.navProfile" },
];

export function ConsultancyShell({ activeArea, onNavigate, children }: ConsultancyShellProps) {
  const { t } = useTranslation();
  const contentRef = useRef<HTMLDivElement>(null);
  const previousAreaRef = useRef<ConsultancyArea>(activeArea);

  useEffect(() => {
    if (previousAreaRef.current !== activeArea) {
      previousAreaRef.current = activeArea;
      contentRef.current?.focus();
    }
  }, [activeArea]);

  function handleNavClick(event: MouseEvent<HTMLAnchorElement>, targetArea: ConsultancyArea) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onNavigate(targetArea);
  }

  return (
    <div className="min-w-0 space-y-6">
      <nav
        aria-label={t("app.navigationLabel")}
        className="flex flex-wrap items-center gap-2 rounded-[var(--vsm-radius-md)] border border-[var(--vsm-border-default)] bg-[var(--vsm-surface-card)] p-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeArea === item.area;
          return (
            <a
              key={item.area}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex min-h-[40px] items-center rounded-[var(--vsm-radius-sm)] px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vsm-brand-ink)] ${
                isActive
                  ? "bg-[var(--vsm-brand-surface-soft)] text-[var(--vsm-brand-ink)] underline decoration-2 underline-offset-4"
                  : "text-[var(--vsm-text-secondary)] hover:bg-[var(--vsm-surface-subtle)] hover:text-[var(--vsm-text-primary)]"
              }`}
              href={getConsultancyPath(item.area)}
              onClick={(event) => handleNavClick(event, item.area)}
            >
              {t(item.labelKey)}
            </a>
          );
        })}
      </nav>

      <div
        ref={contentRef}
        className="min-w-0 space-y-6 outline-none"
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
