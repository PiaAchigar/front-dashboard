import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CuentaIA } from "../../hooks/useCuentaIA";
import { leerSaldo, SaldoOpenAI } from "./SaldoOpenAI";

const m = vi.hoisted(() => ({
  cuenta: { data: undefined as CuentaIA | undefined, isLoading: false },
  anotar: vi.fn(), revisar: vi.fn(), ok: vi.fn(), error: vi.fn(),
}));
vi.mock("../../hooks/useCuentaIA", () => ({
  useCuentaIA: () => m.cuenta,
  useAnotarSaldo: () => ({ mutateAsync: m.anotar, isPending: false }),
  useRevisarCuenta: () => ({ mutateAsync: m.revisar, isPending: false }),
}));
vi.mock("../../components/ui/Toast", () => ({ useToast: () => ({ success: m.ok, error: m.error }) }));

const CUENTA: CuentaIA = {
  alerta: null, saldoEstimado: null, diasParaVencer: null, desde: null,
  saldoCargado: null, saldoCargadoEl: null, vence: null,
};

describe("SaldoOpenAI", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.cuenta.data = CUENTA;
    m.anotar.mockResolvedValue(CUENTA);
  });

  it("acepta coma o punto, y nada más", () => {
    expect(leerSaldo("9,71")).toBe(9.71);
    expect(leerSaldo(" 10 ")).toBe(10);
    for (const t of ["", "-5", "1.000,50", "diez"]) expect(leerSaldo(t)).toBeNull();
  });
  it("anota saldo y vencimiento", async () => {
    render(<SaldoOpenAI />);
    const boton = screen.getByRole("button", { name: "Anotar saldo" });
    expect(boton).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Saldo que ves/), { target: { value: "9,71" } });
    fireEvent.change(screen.getByLabelText(/Vence el/), { target: { value: "2027-03-31" } });
    fireEvent.click(boton);
    await waitFor(() => expect(m.anotar).toHaveBeenCalledWith({ saldo: 9.71, vence: "2027-03-31" }));
  });
  it("«Probar la cuenta» no dice que anda si sigue sin saldo", async () => {
    m.revisar.mockResolvedValue({ ...CUENTA, alerta: "sin_credito" });
    render(<SaldoOpenAI />);
    fireEvent.click(screen.getByRole("button", { name: "Probar la cuenta" }));
    await waitFor(() => expect(m.error).toHaveBeenCalled());
    expect(m.ok).not.toHaveBeenCalled();
  });
  it("con saldo anotado muestra lo que queda y deja de llevar la cuenta", async () => {
    m.cuenta.data = { ...CUENTA, saldoEstimado: 4.5, saldoCargado: 5, saldoCargadoEl: "2026-12-11T15:00:00Z" };
    render(<SaldoOpenAI />);
    expect(screen.getByText("US$ 4,50")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dejar de llevar la cuenta" }));
    await waitFor(() => expect(m.anotar).toHaveBeenCalledWith({ saldo: null, vence: null }));
  });
});
