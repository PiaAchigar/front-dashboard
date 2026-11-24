import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { ToastProvider } from "../../components/ui/Toast";
import { PacksAdminPage } from "./PacksAdminPage";

vi.mock("../../auth/AuthContext", () => ({
  useAuth: () => ({
    role: "admin",
    session: { access_token: "test-token" },
    user: null,
    loading: false,
    signOut: vi.fn(),
  }),
}));

const AREA = "aaaaaaaa-1111-1111-1111-111111111111";
const LIMPIEZA = "11111111-1111-1111-1111-111111111111";
const COMBO_FACIAL = "cccccccc-cccc-cccc-cccc-cccccccccccc";

const AREAS = [{ id: AREA, name: "Estética" }];
// Con su área de verdad: el armador sólo ofrece los servicios del área.
const SERVICIOS = [
  {
    id: LIMPIEZA,
    name: "Limpieza facial",
    unitPriceList: 20000,
    isActive: true,
    categories: [{ id: AREA, name: "Estética" }],
  },
];
const TARIFARIOS = [
  {
    areaCategoryId: AREA,
    areaName: "Estética",
    packSessions: 3,
    packDiscountPercentage: 15,
    packRoundingBase: 1000,
  },
];

const base = {
  description: null,
  priceType: "percentage",
  fixedPrice: null,
  discountPercentage: 0,
  validityWeeks: 26,
  isActive: true,
  isVisibleWeb: true,
  displayOrder: 0,
  hasInactiveService: false,
  areaCategoryId: AREA,
  servicesTogether: false,
  packRoundingBase: null,
};

const COMBO = {
  ...base,
  id: COMBO_FACIAL,
  name: "Facial Completo",
  kind: "combo" as const,
  packOfComboId: null,
  packSessions: null,
  packDiscountPercentage: null,
  servicesSubtotal: 35000,
  finalAmount: 30000,
  lines: [],
};

/** Un pack que repite ese combo 4 veces, con el descuento del área. */
const PACK = {
  ...base,
  id: "p1",
  name: "Facial × 4",
  kind: "pack" as const,
  packOfComboId: COMBO_FACIAL,
  packSessions: 4,
  packDiscountPercentage: null,
  servicesSubtotal: 0,
  finalAmount: 102000,
  packUnitAmount: 30000,
  packDiscountSource: "area" as const,
  packEffectiveDiscount: 15,
  lines: [],
};

type Opciones = {
  packs?: unknown[];
  enviados?: Record<string, unknown>[];
  /** Lo que devuelve GET /combos/admin/:id/delete-impact. */
  impacto?: { blocked: boolean; blockReason?: string; cascade: Record<string, number> };
};

function makeFetchMock(op: Opciones = {}) {
  return vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const u = String(url);
    if (u.includes("/api/agenda/categories") && u.includes("kind=area")) {
      return { ok: true, json: async () => AREAS };
    }
    // Antes que el catch-all de /combos/admin: si no, el preview de borrado
    // recibiría la LISTA de packs y la confirmación diría "No se pudo
    // verificar" sin que ningún test se entere.
    if (u.includes("/delete-impact")) {
      return {
        ok: true,
        json: async () =>
          op.impacto ?? { blocked: false, cascade: { servicios: 0, promoTargets: 0 } },
      };
    }
    if (u.includes("/api/agenda/combos/admin/tarifarios")) {
      if (init?.method === "PUT") {
        op.enviados?.push({ url: u, ...JSON.parse(String(init?.body ?? "{}")) });
        return { ok: true, json: async () => ({}) };
      }
      return { ok: true, json: async () => TARIFARIOS };
    }
    if (u.includes("/api/agenda/combos/admin/duplicados")) {
      return { ok: true, json: async () => ({ duplicados: [] }) };
    }
    if (u.includes("/api/agenda/combos/admin")) {
      if (init?.method === "POST" || init?.method === "PATCH") {
        op.enviados?.push(JSON.parse(String(init?.body ?? "{}")));
        return { ok: true, json: async () => ({}) };
      }
      if (u.includes("kind=pack")) return { ok: true, json: async () => op.packs ?? [] };
      if (u.includes("kind=combo")) return { ok: true, json: async () => [COMBO] };
      return { ok: true, json: async () => [] };
    }
    if (u.includes("/api/agenda/services")) {
      return { ok: true, json: async () => SERVICIOS };
    }
    return { ok: true, json: async () => ({}) };
  });
}

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <ToastProvider>{children}</ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", makeFetchMock());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("PacksAdminPage — el tarifario del área", () => {
  it("dice cuál es la política por defecto en criollo", async () => {
    render(<PacksAdminPage area="Estética" />, { wrapper });
    expect(await screen.findByText(/por defecto, un pack de esta área es de/i)).toBeInTheDocument();
    expect(screen.getByText("3 veces")).toBeInTheDocument();
    expect(screen.getByText("15%")).toBeInTheDocument();
  });

  it("avisa que cambiarlo no toca lo ya vendido", async () => {
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await user.click(await screen.findByRole("button", { name: /cambiar/i }));
    expect(
      screen.getByText(/descuento propio y todo lo ya vendido quedan como están/i),
    ).toBeInTheDocument();
  });

  it("guarda contra el área que corresponde", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await user.click(await screen.findByRole("button", { name: /cambiar/i }));
    await user.click(screen.getByRole("button", { name: /guardar tarifario/i }));

    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    expect(String(enviados[0]!.url)).toContain(`/tarifarios/${AREA}`);
    expect(enviados[0]!.packDiscountPercentage).toBe(15);
  });
});

describe("PacksAdminPage — el listado", () => {
  it("muestra qué repite, cuántas veces y de dónde salió el descuento", async () => {
    vi.stubGlobal("fetch", makeFetchMock({ packs: [PACK] }));
    render(<PacksAdminPage area="Estética" />, { wrapper });

    expect(await screen.findByText("Facial × 4")).toBeInTheDocument();
    // El nombre del combo que repite, resuelto contra la lista de combos.
    expect(screen.getByText("Facial Completo")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("(del área)")).toBeInTheDocument();
  });
});

describe("PacksAdminPage — armar un pack", () => {
  it("arranca con las veces del tarifario, que es lo más común", async () => {
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText(/cuántas veces/i)).toHaveValue("3");
  });

  it("manda un pack de combo sin renglones propios", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/nombre/i), "Facial × 4");
    await user.selectOptions(within(dialog).getByLabelText(/^combo/i), COMBO_FACIAL);
    await user.clear(within(dialog).getByLabelText(/cuántas veces/i));
    await user.type(within(dialog).getByLabelText(/cuántas veces/i), "4");
    await user.click(within(dialog).getByRole("button", { name: /guardar/i }));

    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    const cuerpo = enviados.at(-1)!;
    expect(cuerpo.kind).toBe("pack");
    expect(cuerpo.packOfComboId).toBe(COMBO_FACIAL);
    expect(cuerpo.packSessions).toBe(4);
    // Un pack que repite un combo no lleva servicios propios.
    expect(cuerpo.lines).toEqual([]);
    // Sin descuento propio cargado, viaja NULL y manda el del área.
    expect(cuerpo.packDiscountPercentage).toBeNull();
  });

  it("un pack de un servicio suelto lleva ese servicio y ningún combo", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/nombre/i), "Limpieza × 5");
    await user.selectOptions(within(dialog).getByLabelText(/^repite/i), "servicio");
    await user.selectOptions(within(dialog).getByLabelText(/^servicio/i), LIMPIEZA);
    await user.clear(within(dialog).getByLabelText(/cuántas veces/i));
    await user.type(within(dialog).getByLabelText(/cuántas veces/i), "5");
    await user.click(within(dialog).getByRole("button", { name: /guardar/i }));

    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    const cuerpo = enviados.at(-1)!;
    expect(cuerpo.packOfComboId).toBeNull();
    expect(cuerpo.lines).toEqual([{ serviceId: LIMPIEZA }]);
  });

  it("al editar, qué repite y cuántas veces quedan bloqueados", async () => {
    vi.stubGlobal("fetch", makeFetchMock({ packs: [PACK] }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await screen.findByText("Facial × 4");
    await user.click(screen.getByRole("button", { name: /editar/i }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByLabelText(/^repite/i)).toBeDisabled();
    expect(within(dialog).getByLabelText(/^combo/i)).toBeDisabled();
    expect(within(dialog).getByLabelText(/cuántas veces/i)).toBeDisabled();
    // El descuento sí se edita: es lo único que cambia sin volverlo otro pack.
    expect(within(dialog).getByLabelText(/% propio/i)).not.toBeDisabled();
  });
});

describe("PacksAdminPage — el borrado definitivo", () => {
  it("avisa cuántas promos tienen el pack en oferta", async () => {
    // Un pack de catálogo ES una fila de `combos`, así que el borrado le
    // limpia `promotion_target` igual que a un combo — y sin este aviso la
    // promo pierde su destino en silencio.
    vi.stubGlobal(
      "fetch",
      makeFetchMock({
        packs: [PACK],
        impacto: { blocked: false, cascade: { servicios: 0, promoTargets: 2 } },
      }),
    );
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await user.click((await screen.findAllByTitle("Eliminar definitivamente"))[0]!);
    expect(await screen.findByText(/2 promoción\(es\) que lo tienen en oferta/i)).toBeInTheDocument();
  });
});

describe("PacksAdminPage — a mano, efectivo y siempre menor", () => {
  async function abrirNuevoPackAMano(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/nombre/i), "Facial × 4");
    await user.selectOptions(within(dialog).getByLabelText(/^combo/i), COMBO_FACIAL);
    await user.clear(within(dialog).getByLabelText(/cuántas veces/i));
    await user.type(within(dialog).getByLabelText(/cuántas veces/i), "4");
    await user.selectOptions(within(dialog).getByLabelText(/cómo se fija el precio/i), "a_mano");
    return dialog;
  }

  it("pack a mano envía priceType fixed y descuento null", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });
    const dialog = await abrirNuevoPackAMano(user);
    await user.type(within(dialog).getByLabelText(/precio final de lista/i), "100000");
    await user.type(within(dialog).getByLabelText(/precio final en efectivo/i), "90000");
    await user.click(within(dialog).getByRole("button", { name: /guardar/i }));

    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    expect(enviados.at(-1)).toMatchObject({
      kind: "pack",
      priceType: "fixed",
      fixedPrice: 100000,
      fixedPriceCash: 90000,
      packDiscountPercentage: null,
      packRoundingBase: null,
      validityWeeks: 52,
    });
    expect(enviados.at(-1)).not.toHaveProperty("validityMonths");
  });

  it("a mano igual a la suma muestra el aviso y deshabilita Guardar", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", makeFetchMock());
    render(<PacksAdminPage area="Estética" />, { wrapper });
    const dialog = await abrirNuevoPackAMano(user);
    await user.type(within(dialog).getByLabelText(/precio final de lista/i), "120000");
    expect(
      await within(dialog).findByText(
        "El precio final ($120.000) tiene que ser menor que la suma de lo que incluye ($120.000).",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: /^guardar$/i })).toBeDisabled();
  });

  it("con % muestra lista y efectivo de la vista previa", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", makeFetchMock());
    render(<PacksAdminPage area="Estética" />, { wrapper });
    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.selectOptions(within(dialog).getByLabelText(/^combo/i), COMBO_FACIAL);
    await user.clear(within(dialog).getByLabelText(/cuántas veces/i));
    await user.type(within(dialog).getByLabelText(/cuántas veces/i), "4");
    // 30.000 × 4 × 0,85 = 102.000 (redondeo 1.000)
    expect(within(dialog).getByTestId("precio-pack")).toHaveTextContent(
      "Lista $102.000 · Efectivo $102.000",
    );
  });
});

describe("PacksAdminPage — días entre sesiones", () => {
  async function abrirNuevoPack(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/nombre/i), "Facial × 4");
    await user.selectOptions(within(dialog).getByLabelText(/^combo/i), COMBO_FACIAL);
    await user.clear(within(dialog).getByLabelText(/cuántas veces/i));
    await user.type(within(dialog).getByLabelText(/cuántas veces/i), "4");
    return dialog;
  }

  it("el formulario tiene 'Días entre sesiones' (número, opcional) y lo manda como sessionIntervalDays", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });
    const dialog = await abrirNuevoPack(user);

    expect(
      within(dialog).getByText("Cada cuántos días se sugiere la próxima sesión al agendar"),
    ).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/días entre sesiones/i), "20");
    await user.click(within(dialog).getByRole("button", { name: /guardar/i }));

    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    expect(enviados.at(-1)!.sessionIntervalDays).toBe(20);
  });

  it("vacío se manda null", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });
    const dialog = await abrirNuevoPack(user);
    await user.click(within(dialog).getByRole("button", { name: /guardar/i }));

    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    expect(enviados.at(-1)).toHaveProperty("sessionIntervalDays", null);
  });

  it("al editar trae el valor guardado", async () => {
    vi.stubGlobal("fetch", makeFetchMock({ packs: [{ ...PACK, sessionIntervalDays: 10 }] }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });

    await screen.findByText("Facial × 4");
    await user.click(screen.getByRole("button", { name: /editar/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText(/días entre sesiones/i)).toHaveValue("10");
  });
});

describe("PacksAdminPage — la última sesión es retoque (#36)", () => {
  async function abrirNuevoPack(user: ReturnType<typeof userEvent.setup>) {
    await user.click(await screen.findByRole("button", { name: /^agregar$/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/nombre/i), "Botox × 4");
    await user.selectOptions(within(dialog).getByLabelText(/^combo/i), COMBO_FACIAL);
    await user.clear(within(dialog).getByLabelText(/cuántas veces/i));
    await user.type(within(dialog).getByLabelText(/cuántas veces/i), "4");
    return dialog;
  }

  it("el pack ofrece la tilde, apagada de entrada", async () => {
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });
    const dialog = await abrirNuevoPack(user);
    expect(
      within(dialog).getByLabelText(/la última sesión es retoque \(no se cobra\)/i),
    ).not.toBeChecked();
  });

  it("al tildarla el precio resultante cobra una sesión menos y viaja el flag", async () => {
    const enviados: Record<string, unknown>[] = [];
    vi.stubGlobal("fetch", makeFetchMock({ enviados }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });
    const dialog = await abrirNuevoPack(user);

    // 30.000 × 4 × 0,85 = 102.000
    expect(await within(dialog).findByTestId("precio-pack")).toHaveTextContent("$102.000");
    await user.click(within(dialog).getByLabelText(/la última sesión es retoque/i));
    // 30.000 × 3 × 0,85 = 76.500 → 77.000 (redondeo a 1.000)
    expect(within(dialog).getByTestId("precio-pack")).toHaveTextContent("$77.000");

    await user.click(within(dialog).getByRole("button", { name: /guardar/i }));
    await waitFor(() => expect(enviados.length).toBeGreaterThan(0));
    expect(enviados.at(-1)).toMatchObject({ kind: "pack", lastSessionIsTouchup: true });
  });

  it("al editar un pack con retoque llega tildada", async () => {
    vi.stubGlobal("fetch", makeFetchMock({ packs: [{ ...PACK, lastSessionIsTouchup: true }] }));
    const user = userEvent.setup();
    render(<PacksAdminPage area="Estética" />, { wrapper });
    await user.click((await screen.findAllByTitle("Editar"))[0]!);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText(/la última sesión es retoque/i)).toBeChecked();
  });
});
