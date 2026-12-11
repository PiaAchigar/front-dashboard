import { useState } from "react";
import { Field, TextInput } from "../../components/form";
import { useToast } from "../../components/ui/Toast";
import { useAnotarSaldo, useCuentaIA, useRevisarCuenta } from "../../hooks/useCuentaIA";
import { QUE_DEJA_DE_ANDAR } from "../../lib/cuenta-ia";
import { formatDate, formatDateTimeToDate } from "../../lib/format";

const URL_DE_SALDO = "https://platform.openai.com/settings/organization/billing/";
const dolares = (n: number) => `US$ ${n.toLocaleString("es-AR", { minimumFractionDigits: 2 })}`;

/** "9,71" o "9.71". null si no es un importe. */
export function leerSaldo(texto: string): number | null {
  const t = texto.trim().replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

/** Saldo de OpenAI: se anota a mano porque OpenAI no deja consultarlo. */
export function SaldoOpenAI() {
  const toast = useToast();
  const cuenta = useCuentaIA();
  const anotar = useAnotarSaldo();
  const revisar = useRevisarCuenta();
  const [saldo, setSaldo] = useState("");
  const [vence, setVence] = useState("");
  const c = cuenta.data;
  const cortado = c?.alerta === "sin_credito" || c?.alerta === "clave_invalida";
  const importe = leerSaldo(saldo);

  async function guardar(valor: number | null) {
    try {
      await anotar.mutateAsync({ saldo: valor, vence: valor === null ? null : vence || null });
      setSaldo("");
      setVence("");
      toast.success(valor === null ? "Ya no se lleva la cuenta del saldo" : "Saldo anotado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar el saldo.");
    }
  }

  async function probar() {
    try {
      const r = await revisar.mutateAsync();
      if (r.alerta === "sin_credito") toast.error("OpenAI todavía dice que no hay saldo. Puede tardar unos minutos.");
      else if (r.alerta === "clave_invalida") toast.error("OpenAI sigue rechazando la clave.");
      else toast.success("La cuenta de OpenAI responde bien");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo revisar la cuenta.");
    }
  }

  return (
    <section className="max-w-xl rounded-xl border border-surface-high p-4">
      <h3 className="font-display text-base text-ink">Saldo de OpenAI</h3>
      <p className="mt-1 text-xs text-ink-soft">Si se termina, dejan de funcionar {QUE_DEJA_DE_ANDAR}.</p>

      {cuenta.isLoading ? (
        <p className="mt-2 text-sm text-ink-soft">Cargando…</p>
      ) : !c ? (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          No pudimos consultar el estado de la cuenta. Probá recargar la página.
        </p>
      ) : cortado ? (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {c.alerta === "sin_credito"
            ? "La cuenta se quedó sin saldo. Cargalo en OpenAI y después tocá «Probar la cuenta»."
            : "OpenAI rechaza la clave. Creá una nueva en OpenAI y cargala arriba, en Credencial."}
        </p>
      ) : c.saldoEstimado !== null ? (
        <p className="mt-2 rounded-lg bg-surface-high px-3 py-2 text-sm text-ink-soft">
          Quedan unos <strong className="text-ink">{dolares(c.saldoEstimado)}</strong>. Anotaste{" "}
          {dolares(c.saldoCargado!)} el {formatDateTimeToDate(c.saldoCargadoEl)}
          {c.vence && `, vence el ${formatDate(c.vence)}`}.
        </p>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">
          Todavía no anotaste el saldo. Si se corta, el aviso sale igual; anotándolo, te avisamos antes.
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <a href={URL_DE_SALDO} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-2">
          Ver o cargar saldo en OpenAI ↗
        </a>
        <button
          onClick={probar}
          disabled={revisar.isPending}
          className="rounded-full border border-surface-high px-3 py-1.5 text-ink transition-colors hover:bg-surface-high disabled:opacity-50"
        >
          {revisar.isPending ? "Probando…" : "Probar la cuenta"}
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Saldo que ves en OpenAI (US$)">
          <TextInput inputMode="decimal" value={saldo} onChange={(e) => setSaldo(e.target.value)} placeholder="9,71" />
        </Field>
        <Field label="Vence el (opcional)">
          <TextInput type="date" value={vence} onChange={(e) => setVence(e.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          onClick={() => guardar(importe)}
          disabled={importe === null || anotar.isPending}
          className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-dark disabled:opacity-50"
        >
          {anotar.isPending ? "Guardando…" : "Anotar saldo"}
        </button>
        {c?.saldoCargado != null && (
          <button onClick={() => guardar(null)} disabled={anotar.isPending} className="text-sm text-ink-soft underline underline-offset-2">
            Dejar de llevar la cuenta
          </button>
        )}
      </div>
      <p className="mt-3 max-w-prose text-xs text-ink-soft">
        Es un cálculo: al saldo que anotás le restamos lo que gasta Bella. Avisamos cuando queda un dólar o faltan 15
        días para que venza. Cada vez que cargues saldo, anotá el total nuevo. Si tenés la recarga automática prendida en
        OpenAI, no hace falta anotar nada.
      </p>
    </section>
  );
}
