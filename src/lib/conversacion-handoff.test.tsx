import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useSearchParams } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useConversacionHandoff } from "./conversacion-handoff";

const AGENDA_ORIGIN = "https://agenda.piubella.test";

beforeEach(() => vi.stubEnv("VITE_AGENDA_URL", `${AGENDA_ORIGIN}/`));
afterEach(() => vi.unstubAllEnvs());

function Crm() {
  const [params] = useSearchParams();
  return <p>CRM {params.get("conversacion")}</p>;
}

function App() {
  useConversacionHandoff();
  return (
    <Routes>
      <Route path="/crm" element={<Crm />} />
      <Route path="/agenda" element={<p>pantalla agenda</p>} />
    </Routes>
  );
}

const mandar = (data: unknown, origin = AGENDA_ORIGIN) =>
  window.dispatchEvent(new MessageEvent("message", { data, origin }));

function montar() {
  render(
    <MemoryRouter initialEntries={["/agenda"]}>
      <App />
    </MemoryRouter>,
  );
}

describe("useConversacionHandoff", () => {
  it("la Agenda pide ver la conversación de una reserva de Bella: abre el CRM en esa charla", async () => {
    montar();
    mandar({ type: "piubella:agenda:conversacion", conversationId: "C1" });
    expect(await screen.findByText("CRM C1")).toBeInTheDocument();
  });

  it("de otro origin se ignora", () => {
    montar();
    mandar({ type: "piubella:agenda:conversacion", conversationId: "C1" }, "https://otro.test");
    expect(screen.getByText("pantalla agenda")).toBeInTheDocument();
  });

  it("sin conversationId no navega", () => {
    montar();
    mandar({ type: "piubella:agenda:conversacion" });
    expect(screen.getByText("pantalla agenda")).toBeInTheDocument();
  });
});
