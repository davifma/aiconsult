import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "./i18n";
import App from "./App";

describe("App", () => {
  it("renderiza o título em português brasileiro", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Fundação Colaborativa VSM" })).toBeInTheDocument();
  });
});
