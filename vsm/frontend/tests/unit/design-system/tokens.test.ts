import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const frontendRoot = path.resolve(import.meta.dirname, "../../..");
const tokensCssPath = path.join(frontendRoot, "src/styles/tokens.css");
const tokensTsPath = path.join(frontendRoot, "src/styles/tokens.ts");
const stylesCssPath = path.join(frontendRoot, "src/styles.css");
const appTsxPath = path.join(frontendRoot, "src/App.tsx");

function relativeLuminance(hex: string): number {
  const normalized = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  const channels = normalized.match(/../g)!.map((pair) => {
    const srgb = Number.parseInt(pair, 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function parseCssCustomProperties(cssContent: string): Record<string, string> {
  const properties: Record<string, string> = {};
  const matches = cssContent.matchAll(/(--vsm-[a-z0-9-]+)\s*:\s*([^;]+);/gi);
  for (const match of matches) {
    properties[match[1]] = match[2].trim();
  }
  return properties;
}

function normalizeValue(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, " ");
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : trimmed;
}

describe("T133 - Design Tokens centralizados, paleta institucional e WCAG 2.2 AA", () => {
  it("mantém tokens.css como fonte única de verdade com paridade estrita em tokens.ts", async () => {
    expect(existsSync(tokensCssPath)).toBe(true);
    expect(existsSync(tokensTsPath)).toBe(true);

    const stylesCss = readFileSync(stylesCssPath, "utf8");
    expect(stylesCss).toMatch(/@import\s+["']\.\/styles\/tokens\.css["'];/);

    const cssProps = parseCssCustomProperties(readFileSync(tokensCssPath, "utf8"));
    const tokenModule = await import("../../../src/styles/tokens");
    const tsMap: Record<string, string> = tokenModule.CSS_TOKEN_MAP;

    expect(Object.keys(cssProps).length).toBeGreaterThanOrEqual(30);
    expect(Object.keys(tsMap).sort()).toEqual(Object.keys(cssProps).sort());

    for (const [tokenName, cssValue] of Object.entries(cssProps)) {
      expect(normalizeValue(tsMap[tokenName])).toBe(normalizeValue(cssValue));
    }
  });

  it("preserva integralmente os cinco códigos cromáticos institucionais aprovados", async () => {
    const tokenModule = await import("../../../src/styles/tokens");
    const institutional = tokenModule.INSTITUTIONAL_PALETTE;

    expect(institutional.governance.toUpperCase()).toBe("#3997F0");
    expect(institutional.creativity.toUpperCase()).toBe("#FACC15");
    expect(institutional.tasks.toUpperCase()).toBe("#808080");
    expect(institutional.education.toUpperCase()).toBe("#FFFFFF");
    expect(institutional.people.toUpperCase()).toBe("#F97316");
  });

  it("cumpre razões de contraste WCAG 2.2 nível AA nas variantes acessíveis e estados funcionais", async () => {
    const tokenModule = await import("../../../src/styles/tokens");
    const tokens = tokenModule.DESIGN_TOKENS;

    // Texto normal e botões primários (>= 4.5:1)
    const normalTextPairs: Array<[string, string, string]> = [
      ["#FFFFFF", tokens.brand.primary, "texto branco sobre botão primário azul AA"],
      ["#FFFFFF", tokens.brand.primaryHover, "texto branco sobre botão primário hover"],
      [tokens.brand.primary, tokens.surface.card, "texto/link azul AA sobre superfície branca"],
      [tokens.brand.ink, tokens.brand.surfaceSoft, "texto azul escuro sobre superfície azul suave"],
      [tokens.brand.primary, tokens.brand.surfaceSoft, "azul AA sobre superfície azul suave"],
      [tokens.text.primary, tokens.institutional.governance, "texto escuro sobre referência #3997F0"],
      [tokens.text.primary, tokens.institutional.creativity, "texto escuro sobre referência #FACC15"],
      [tokens.semantic.creativityInk, tokens.semantic.creativitySoft, "texto criatividade sobre superfície suave"],
      [tokens.semantic.tasksInk, tokens.surface.card, "cinza acessível AA de tarefas sobre branco"],
      [tokens.semantic.peopleAccessible, tokens.surface.card, "laranja acessível AA de pessoas sobre branco"],
      [tokens.semantic.peopleInk, tokens.semantic.peopleSoft, "texto pessoas sobre superfície suave"],
      [tokens.text.primary, tokens.surface.canvas, "texto primário sobre fundo da aplicação"],
      [tokens.text.primary, tokens.surface.card, "texto primário sobre card branco"],
      [tokens.text.secondary, tokens.surface.card, "texto secundário sobre card branco"],
      [tokens.text.secondary, tokens.surface.canvas, "texto secundário sobre fundo da aplicação"],
      [tokens.states.success.ink, tokens.states.success.surface, "estado sucesso texto/superfície"],
      [tokens.states.success.accent, tokens.surface.card, "estado sucesso destaque sobre branco"],
      [tokens.states.error.ink, tokens.states.error.surface, "estado erro texto/superfície"],
      [tokens.states.error.accent, tokens.surface.card, "estado erro destaque sobre branco"],
      [tokens.states.warning.ink, tokens.states.warning.surface, "estado alerta texto/superfície"],
      [tokens.states.info.ink, tokens.states.info.surface, "estado informação texto/superfície"],
      [tokens.states.info.accent, tokens.surface.card, "estado informação destaque sobre branco"],
      [tokens.states.unavailable.ink, tokens.states.unavailable.surface, "estado indisponibilidade texto/superfície"],
    ];

    for (const [fg, bg, label] of normalTextPairs) {
      expect(contrastRatio(fg, bg), `${label} (${fg} em ${bg})`).toBeGreaterThanOrEqual(4.5);
    }

    // Elementos gráficos, marca e indicador de foco (>= 3.0:1)
    const nonTextPairs: Array<[string, string, string]> = [
      [tokens.institutional.governance, tokens.surface.card, "referência #3997F0 sobre branco"],
      [tokens.institutional.tasks, tokens.surface.card, "referência #808080 sobre branco"],
      [tokens.focus.ring, tokens.surface.card, "anel de foco sobre branco"],
      [tokens.focus.ring, tokens.surface.canvas, "anel de foco sobre fundo da aplicação"],
    ];

    for (const [fg, bg, label] of nonTextPairs) {
      expect(contrastRatio(fg, bg), `${label} (${fg} em ${bg})`).toBeGreaterThanOrEqual(3.0);
    }
  });

  it("diferencia cores semânticas institucionais das cores de estados funcionais", async () => {
    const tokenModule = await import("../../../src/styles/tokens");
    const tokens = tokenModule.DESIGN_TOKENS;

    const institutionalRefs = new Set(
      [
        tokens.institutional.governance,
        tokens.institutional.creativity,
        tokens.institutional.tasks,
        tokens.institutional.education,
        tokens.institutional.people,
        tokens.brand.primary,
      ].map((hex: string) => hex.toUpperCase()),
    );

    const stateColors = Object.values(tokens.states).flatMap(
      (state: { accent: string; ink: string; surface: string; border: string }) => [
        state.accent,
        state.ink,
        state.surface,
        state.border,
      ],
    );

    for (const hex of stateColors) {
      expect(institutionalRefs.has(hex.toUpperCase()), `Estado reutiliza cor institucional: ${hex}`).toBe(
        false,
      );
    }
  });

  it("centraliza tipografia, espaçamentos, bordas, superfícies e foco", async () => {
    const cssProps = parseCssCustomProperties(readFileSync(tokensCssPath, "utf8"));

    expect(cssProps["--vsm-font-sans"]).toBeTruthy();
    expect(cssProps["--vsm-space-4"]).toBeTruthy();
    expect(cssProps["--vsm-radius-md"]).toBeTruthy();
    expect(cssProps["--vsm-border-default"]).toBeTruthy();
    expect(cssProps["--vsm-surface-canvas"]).toBeTruthy();
    expect(cssProps["--vsm-surface-card"]).toBeTruthy();
    expect(cssProps["--vsm-focus-ring"]).toBeTruthy();
  });

  it("não mantém cores cromáticas teal legadas em styles.css, App.tsx, ClientsSection.tsx, JourneysSection.tsx ou PlatformInvitationsSection.tsx", () => {
    const legacyPattern = /\bteal-\d+|#115e59|#134e4a|#0f766e|rgb\(15\s+118\s+110/i;
    const stylesCss = readFileSync(stylesCssPath, "utf8");
    const appTsx = readFileSync(appTsxPath, "utf8");
    const clientsSectionPath = path.join(frontendRoot, "src/pages/management/ClientsSection.tsx");
    const clientsSectionTsx = readFileSync(clientsSectionPath, "utf8");
    const journeysSectionPath = path.join(frontendRoot, "src/pages/management/JourneysSection.tsx");
    const journeysSectionTsx = readFileSync(journeysSectionPath, "utf8");
    const platformInvitationsSectionPath = path.join(
      frontendRoot,
      "src/pages/consultants/PlatformInvitationsSection.tsx",
    );
    const platformInvitationsSectionTsx = readFileSync(platformInvitationsSectionPath, "utf8");

    expect(stylesCss).not.toMatch(legacyPattern);
    expect(appTsx).not.toMatch(legacyPattern);
    expect(clientsSectionTsx).not.toMatch(legacyPattern);
    expect(journeysSectionTsx).not.toMatch(legacyPattern);
    expect(platformInvitationsSectionTsx).not.toMatch(legacyPattern);
  });
});
