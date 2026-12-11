import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useCuentaIA, type CuentaIA } from "../hooks/useCuentaIA";
import { QUE_DEJA_DE_ANDAR, QUE_SIGUE_ANDANDO } from "../lib/cuenta-ia";
import { can } from "../lib/permissions";
import { formatDate } from "../lib/format";

function titulo(c: CuentaIA): string {
  switch (c.alerta) {
    case "sin_credito":
      return "La cuenta de OpenAI se quedó sin saldo.";
    case "clave_invalida":
      return "OpenAI rechazó la clave cargada.";
    case "queda_poco":
      return `Queda poco saldo en OpenAI: unos US$ ${c.saldoEstimado?.toLocaleString("es-AR", { minimumFractionDigits: 2 })}.`;
    default:
      return (c.diasParaVencer ?? 0) < 0
        ? `El saldo de OpenAI venció el ${formatDate(c.vence!)}.`
        : `El saldo de OpenAI vence el ${formatDate(c.vence!)}.`;
  }
}

/**
 * Cartel en todas las pantallas. El corte lo ve todo el que usa el CRM, porque
 * a todos les deja de andar; el aviso anticipado, sólo quien puede cargar saldo.
 */
export function AlertaCuentaIA() {
  const { role } = useAuth();
  const verCrm = can(role as Parameters<typeof can>[0], "crm", "view");
  const esAdmin = role === "admin";
  const { data } = useCuentaIA(verCrm);

  if (!verCrm || !data?.alerta) return null;
  const cortado = data.alerta === "sin_credito" || data.alerta === "clave_invalida";
  if (!cortado && !esAdmin) return null;

  return (
    <div
      role={cortado ? "alert" : "status"}
      className={[
        "shrink-0 border-b px-4 py-2 text-sm",
        cortado ? "border-red-300 bg-red-50 text-red-900" : "border-amber-300 bg-amber-50 text-amber-900",
      ].join(" ")}
    >
      <strong>{titulo(data)}</strong>{" "}
      {cortado ? `No funcionan ${QUE_DEJA_DE_ANDAR}.` : `Si se termina, dejan de funcionar ${QUE_DEJA_DE_ANDAR}.`}{" "}
      {cortado && `${QUE_SIGUE_ANDANDO}. `}
      {esAdmin ? (
        <Link to="/configuracion/ia" className="font-medium underline underline-offset-2">
          Ver cómo resolverlo →
        </Link>
      ) : (
        "Avisale a una administradora."
      )}
    </div>
  );
}
