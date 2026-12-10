/**
 * Espelho tipado dos Design Tokens cuja fonte única de verdade é `./tokens.css`.
 * A paridade exata entre este arquivo e `tokens.css` é validada automaticamente em
 * `frontend/tests/unit/design-system/tokens.test.ts` (T133).
 */

export const INSTITUTIONAL_PALETTE = {
  governance: "#3997F0",
  creativity: "#FACC15",
  tasks: "#808080",
  education: "#FFFFFF",
  people: "#F97316",
} as const;

export const DESIGN_TOKENS = {
  institutional: INSTITUTIONAL_PALETTE,
  brand: {
    primary: "#1269BC",
    primaryHover: "#0E5499",
    ink: "#0B4177",
    surfaceSoft: "#EBF5FE",
    borderSoft: "#BFDBFE",
  },
  semantic: {
    creativitySoft: "#FEFCE8",
    creativityInk: "#854D0E",
    tasksInk: "#595959",
    peopleAccessible: "#C2410C",
    peopleSoft: "#FFF7ED",
    peopleInk: "#9A3412",
  },
  states: {
    success: {
      accent: "#15803D",
      ink: "#166534",
      surface: "#F0FDF4",
      border: "#BBF7D0",
    },
    error: {
      accent: "#B91C1C",
      ink: "#991B1B",
      surface: "#FEF2F2",
      border: "#FECACA",
    },
    warning: {
      accent: "#B45309",
      ink: "#92400E",
      surface: "#FFFBEB",
      border: "#FDE68A",
    },
    info: {
      accent: "#4338CA",
      ink: "#3730A3",
      surface: "#EEF2FF",
      border: "#C7D2FE",
    },
    unavailable: {
      accent: "#475569",
      ink: "#334155",
      surface: "#F1F5F9",
      border: "#CBD5E1",
    },
  },
  surface: {
    canvas: "#F4F7FA",
    card: "#FFFFFF",
    subtle: "#F8FAFC",
  },
  text: {
    primary: "#0F172A",
    secondary: "#475569",
    onBrand: "#FFFFFF",
  },
  border: {
    default: "#CBD5E1",
    strong: "#94A3B8",
  },
  typography: {
    fontSans: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  spacing: {
    space1: "0.25rem",
    space2: "0.5rem",
    space3: "0.75rem",
    space4: "1rem",
    space6: "1.5rem",
    space8: "2rem",
  },
  radius: {
    sm: "0.5rem",
    md: "0.65rem",
    lg: "1rem",
    pill: "9999px",
  },
  shadow: {
    card: "0 20px 60px -35px rgba(15, 23, 42, 0.28)",
  },
  focus: {
    ring: "#1269BC",
    halo: "rgba(18, 105, 188, 0.22)",
  },
} as const;

export const CSS_TOKEN_MAP: Record<string, string> = {
  "--vsm-brand-governance": DESIGN_TOKENS.institutional.governance,
  "--vsm-semantic-creativity": DESIGN_TOKENS.institutional.creativity,
  "--vsm-semantic-tasks": DESIGN_TOKENS.institutional.tasks,
  "--vsm-semantic-education": DESIGN_TOKENS.institutional.education,
  "--vsm-semantic-people": DESIGN_TOKENS.institutional.people,

  "--vsm-brand-primary": DESIGN_TOKENS.brand.primary,
  "--vsm-brand-primary-hover": DESIGN_TOKENS.brand.primaryHover,
  "--vsm-brand-ink": DESIGN_TOKENS.brand.ink,
  "--vsm-brand-surface-soft": DESIGN_TOKENS.brand.surfaceSoft,
  "--vsm-brand-border-soft": DESIGN_TOKENS.brand.borderSoft,
  "--vsm-semantic-creativity-soft": DESIGN_TOKENS.semantic.creativitySoft,
  "--vsm-semantic-creativity-ink": DESIGN_TOKENS.semantic.creativityInk,
  "--vsm-semantic-tasks-ink": DESIGN_TOKENS.semantic.tasksInk,
  "--vsm-semantic-people-accessible": DESIGN_TOKENS.semantic.peopleAccessible,
  "--vsm-semantic-people-soft": DESIGN_TOKENS.semantic.peopleSoft,
  "--vsm-semantic-people-ink": DESIGN_TOKENS.semantic.peopleInk,

  "--vsm-state-success-accent": DESIGN_TOKENS.states.success.accent,
  "--vsm-state-success-ink": DESIGN_TOKENS.states.success.ink,
  "--vsm-state-success-surface": DESIGN_TOKENS.states.success.surface,
  "--vsm-state-success-border": DESIGN_TOKENS.states.success.border,

  "--vsm-state-error-accent": DESIGN_TOKENS.states.error.accent,
  "--vsm-state-error-ink": DESIGN_TOKENS.states.error.ink,
  "--vsm-state-error-surface": DESIGN_TOKENS.states.error.surface,
  "--vsm-state-error-border": DESIGN_TOKENS.states.error.border,

  "--vsm-state-warning-accent": DESIGN_TOKENS.states.warning.accent,
  "--vsm-state-warning-ink": DESIGN_TOKENS.states.warning.ink,
  "--vsm-state-warning-surface": DESIGN_TOKENS.states.warning.surface,
  "--vsm-state-warning-border": DESIGN_TOKENS.states.warning.border,

  "--vsm-state-info-accent": DESIGN_TOKENS.states.info.accent,
  "--vsm-state-info-ink": DESIGN_TOKENS.states.info.ink,
  "--vsm-state-info-surface": DESIGN_TOKENS.states.info.surface,
  "--vsm-state-info-border": DESIGN_TOKENS.states.info.border,

  "--vsm-state-unavailable-accent": DESIGN_TOKENS.states.unavailable.accent,
  "--vsm-state-unavailable-ink": DESIGN_TOKENS.states.unavailable.ink,
  "--vsm-state-unavailable-surface": DESIGN_TOKENS.states.unavailable.surface,
  "--vsm-state-unavailable-border": DESIGN_TOKENS.states.unavailable.border,

  "--vsm-surface-canvas": DESIGN_TOKENS.surface.canvas,
  "--vsm-surface-card": DESIGN_TOKENS.surface.card,
  "--vsm-surface-subtle": DESIGN_TOKENS.surface.subtle,
  "--vsm-text-primary": DESIGN_TOKENS.text.primary,
  "--vsm-text-secondary": DESIGN_TOKENS.text.secondary,
  "--vsm-text-on-brand": DESIGN_TOKENS.text.onBrand,
  "--vsm-border-default": DESIGN_TOKENS.border.default,
  "--vsm-border-strong": DESIGN_TOKENS.border.strong,

  "--vsm-font-sans": DESIGN_TOKENS.typography.fontSans,
  "--vsm-space-1": DESIGN_TOKENS.spacing.space1,
  "--vsm-space-2": DESIGN_TOKENS.spacing.space2,
  "--vsm-space-3": DESIGN_TOKENS.spacing.space3,
  "--vsm-space-4": DESIGN_TOKENS.spacing.space4,
  "--vsm-space-6": DESIGN_TOKENS.spacing.space6,
  "--vsm-space-8": DESIGN_TOKENS.spacing.space8,
  "--vsm-radius-sm": DESIGN_TOKENS.radius.sm,
  "--vsm-radius-md": DESIGN_TOKENS.radius.md,
  "--vsm-radius-lg": DESIGN_TOKENS.radius.lg,
  "--vsm-radius-pill": DESIGN_TOKENS.radius.pill,
  "--vsm-shadow-card": DESIGN_TOKENS.shadow.card,

  "--vsm-focus-ring": DESIGN_TOKENS.focus.ring,
  "--vsm-focus-halo": DESIGN_TOKENS.focus.halo,
};
