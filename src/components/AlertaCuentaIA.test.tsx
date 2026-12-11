import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CuentaIA } from "../hooks/useCuentaIA";
import { AlertaCuentaIA } from "./AlertaCuentaIA";

const cuenta = vi.hoisted(() => ({ data: undefined as CuentaIA | undefined }));
const auth = vi.hoisted(() => ({ role: "admin" }));
vi.mock("../hooks/useCuentaIA", () => ({ useCuentaIA: () => cuenta }));
vi.mock("../auth/AuthContext", () => ({ useAuth: () => auth }));

const con = (over: Partial<CuentaIA>) => {
  cuenta.data = {
    alerta: null, saldoEstimado: null, diasParaVencer: null, desde: null,
    saldoCargado: null, saldoCargadoEl: null, vence: null, ...over,
  };
  return render(<MemoryRouter><AlertaCuentaIA /></MemoryRouter>);
};

describe("AlertaCuentaIA", () => {
  beforeEach(() => { auth.role = "admin"; });

  it("si todo anda no ocupa lugar", () => {
    expect(con({}).container).toBeEmptyDOMElement();
  });
  it("sin saldo: dice qué no anda, qué sí, y lleva a la solución", () => {
    con({ alerta: "sin_credito" });
    const cartel = screen.getByRole("alert");
    expect(cartel).toHaveTextContent(/se quedó sin saldo/);
    expect(cartel).toHaveTextContent(/No funcionan los borradores de Bella IA/);
    expect(cartel).toHaveTextContent(/Agenda, Facturación.*siguen funcionando/);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/configuracion/ia");
  });
  it("sin saldo: quien no es administradora lo ve, sin un link al que no puede entrar", () => {
    auth.role = "manager";
    con({ alerta: "sin_credito" });
    expect(screen.getByRole("alert")).toHaveTextContent(/Avisale a una administradora/);
    expect(screen.queryByRole("link")).toBeNull();
  });
  it("queda poco: muestra cuánto, y sólo a la administradora", () => {
    con({ alerta: "queda_poco", saldoEstimado: 0.8 }).unmount();
    con({ alerta: "queda_poco", saldoEstimado: 0.8 });
    expect(screen.getByRole("status")).toHaveTextContent("US$ 0,80");
    auth.role = "manager";
    expect(con({ alerta: "queda_poco", saldoEstimado: 0.8 }).container).toBeEmptyDOMElement();
  });
  it("por vencer y vencido se dicen distinto", () => {
    con({ alerta: "por_vencer", vence: "2027-03-31", diasParaVencer: 10 }).unmount();
    con({ alerta: "por_vencer", vence: "2027-03-31", diasParaVencer: 10 });
    expect(screen.getByRole("status")).toHaveTextContent("vence el 31/03/2027");
    con({ alerta: "por_vencer", vence: "2027-03-31", diasParaVencer: -1 });
    expect(screen.getAllByRole("status")[1]).toHaveTextContent("venció el 31/03/2027");
  });
});
