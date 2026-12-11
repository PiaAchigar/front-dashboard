import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../lib/api-client";

export const CUENTA_IA_KEY = "cuenta-ia";

export type CuentaIA = {
  /** Las dos primeras son cortes reales; las otras, avisos con tiempo. */
  alerta: "sin_credito" | "clave_invalida" | "queda_poco" | "por_vencer" | null;
  /** Lo que anotó la administradora menos lo que gastó Bella. null = sin anotar. */
  saldoEstimado: number | null;
  diasParaVencer: number | null;
  desde: string | null;
  saldoCargado: number | null;
  saldoCargadoEl: string | null;
  vence: string | null;
};

function useToken() {
  const { session } = useAuth();
  return session?.access_token ?? null;
}

export function useCuentaIA(habilitado = true) {
  const token = useToken();
  return useQuery({
    queryKey: [CUENTA_IA_KEY],
    queryFn: () => apiFetch<CuentaIA>("/api/ai-config/cuenta", token),
    enabled: !!token && habilitado,
    staleTime: 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });
}

/** `saldo: null` deja de llevar la cuenta. */
export function useAnotarSaldo() {
  const token = useToken();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { saldo: number | null; vence: string | null }) =>
      apiFetch<CuentaIA>("/api/ai-config/cuenta/saldo", token, { method: "PUT", body: JSON.stringify(data) }),
    onSuccess: (cuenta) => qc.setQueryData([CUENTA_IA_KEY], cuenta),
  });
}

/** Prueba la cuenta en el momento. */
export function useRevisarCuenta() {
  const token = useToken();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<CuentaIA>("/api/ai-config/cuenta/revisar", token, { method: "POST" }),
    onSuccess: (cuenta) => qc.setQueryData([CUENTA_IA_KEY], cuenta),
  });
}
