import { useCallback, useEffect, useRef, useState } from "react";

export type ConsultancyArea = "overview" | "consultants" | "clients" | "journeys" | "profile";

export function isKnownConsultancyPath(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  return (
    normalized === "/" ||
    normalized === "/visao-geral" ||
    normalized === "/consultores" ||
    normalized === "/clientes" ||
    normalized === "/jornadas" ||
    normalized === "/meu-perfil"
  );
}

export function parseConsultancyArea(pathname: string): ConsultancyArea {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (normalized === "/consultores") {
    return "consultants";
  }
  if (normalized === "/clientes") {
    return "clients";
  }
  if (normalized === "/jornadas") {
    return "journeys";
  }
  if (normalized === "/meu-perfil") {
    return "profile";
  }
  return "overview";
}

export function getConsultancyPath(area: ConsultancyArea): string {
  if (area === "consultants") {
    return "/consultores";
  }
  if (area === "clients") {
    return "/clientes";
  }
  if (area === "journeys") {
    return "/jornadas";
  }
  if (area === "profile") {
    return "/meu-perfil";
  }
  return "/visao-geral";
}

function extractConsultantsQuery(search: string): string {
  const params = new URLSearchParams(search);
  const filtered = new URLSearchParams();
  const status = params.get("status");
  const page = params.get("page");
  if (status) {
    filtered.set("status", status);
  }
  if (page && page !== "1") {
    filtered.set("page", page);
  }
  const result = filtered.toString();
  return result ? `?${result}` : "";
}

export function useConsultancyNavigation() {
  const [area, setArea] = useState<ConsultancyArea>(() =>
    parseConsultancyArea(window.location.pathname),
  );
  const consultantsSearchRef = useRef<string>(
    parseConsultancyArea(window.location.pathname) === "consultants"
      ? extractConsultantsQuery(window.location.search)
      : "",
  );

  useEffect(() => {
    if (!isKnownConsultancyPath(window.location.pathname)) {
      window.history.replaceState({}, "", `/visao-geral${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (!isKnownConsultancyPath(window.location.pathname)) {
        window.history.replaceState({}, "", `/visao-geral${window.location.search}`);
      }
      const nextArea = parseConsultancyArea(window.location.pathname);
      if (nextArea === "consultants") {
        consultantsSearchRef.current = extractConsultantsQuery(window.location.search);
      }
      setArea(nextArea);
    };
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const navigateTo = useCallback((nextArea: ConsultancyArea) => {
    const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
    if (currentPath === "/consultores") {
      consultantsSearchRef.current = extractConsultantsQuery(window.location.search);
    }
    const targetPath = getConsultancyPath(nextArea);
    const targetUrl =
      nextArea === "consultants" ? `${targetPath}${consultantsSearchRef.current}` : targetPath;
    const currentUrl = `${currentPath}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
    setArea(nextArea);
  }, []);

  return { area, navigateTo };
}
