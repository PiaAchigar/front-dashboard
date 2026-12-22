import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const MSG = "piubella:agenda:conversacion";

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/**
 * "Ver conversación" en una reserva de Bella: el iframe de la Agenda pide abrir
 * el Inbox del CRM en esa charla y el host navega a `/crm?conversacion=<id>`,
 * el mismo camino que usan los avisos de mensajes. Mismo patrón que
 * `checkout-handoff`; va en AppShell para sobrevivir al cambio de ruta.
 */
export function useConversacionHandoff(): void {
  const navigate = useNavigate();
  // Se lee acá y no en el módulo, para que los tests puedan cambiarlo.
  const agendaOrigin = originOf(import.meta.env.VITE_AGENDA_URL as string | undefined);

  useEffect(() => {
    if (!agendaOrigin) return;
    function onMessage(e: MessageEvent) {
      if (e.origin !== agendaOrigin) return;
      const data = e.data as { type?: string; conversationId?: unknown } | null;
      if (data?.type !== MSG || typeof data.conversationId !== "string" || !data.conversationId) return;
      navigate(`/crm?conversacion=${encodeURIComponent(data.conversationId)}`);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [agendaOrigin, navigate]);
}
