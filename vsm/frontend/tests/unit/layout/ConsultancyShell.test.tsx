import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "../../../src/i18n";
import { ConsultancyShell } from "../../../src/components/layout/ConsultancyShell";

describe("ConsultancyShell", () => {
  it("renderiza os 5 links da Área da Consultoria com aria-current na rota ativa", () => {
    const onNavigate = vi.fn();

    render(
      <ConsultancyShell activeArea="overview" onNavigate={onNavigate}>
        <p>Conteúdo</p>
      </ConsultancyShell>,
    );

    const overviewLink = screen.getByRole("link", { name: "Visão geral" });
    expect(overviewLink).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Consultores" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Clientes" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Jornadas" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Meu perfil" })).not.toHaveAttribute("aria-current");

    fireEvent.click(screen.getByRole("link", { name: "Meu perfil" }));
    expect(onNavigate).toHaveBeenCalledWith("profile");
  });
});
