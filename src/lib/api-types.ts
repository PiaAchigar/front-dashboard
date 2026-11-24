export type Provider = {
  id: string;
  fullName: string | null;
  specialties: string | null;
};

export type ProviderAdmin = {
  id: string;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  dni: string | null;
  cuit: string | null;
  specialties: string | null;
  notes: string | null;
  address: string | null;
  postalCode: string | null;
  status: string | null;
  /** Nombres de los servicios que tiene habilitados (lista admin). */
  servicios?: string[];
};

export type ProviderService = {
  id: string;
  name: string | null;
  estimatedDurationMinutes: number | null;
  unitPriceList: number | null;
  unitPriceCash: number | null;
};

export type Service = {
  id: string;
  name: string | null;
  description: string | null;
  code: string | null;
  unitPriceList: number | null;
  unitPriceCash: number | null;
  taxCategory: string | null;
  requiresOperator: boolean | null;
  requiresMachine: boolean | null;
  estimatedDurationMinutes: number | null;
  unitType: string | null;
  isActive: boolean | null;
  isFeatured: boolean | null;
  isVisible: boolean | null;
  webSortOrder: number | null;
  /** Contenido RAG (búsqueda de tratamientos / chatbot) — opcional, ver migración 1.4.0. */
  benefits?: string | null;
  contraindications?: string | null;
  specialAttentionNotes?: string | null;
  categories: { id: string; name: string | null }[];
  primaryMachine?: { id: string; name: string | null } | null;
};

export type Machine = {
  id: string;
  name: string | null;
  description: string | null;
  equipmentType: string | null;
  requiresOperator: boolean | null;
  hourlyCost: number | null;
  status: string | null;
  purchaseDate: string | null;
  weightKg: number | null;
  dimensions: string | null;
  quantity: number | null;
  maintenanceCount: number | null;
  lastMaintenanceAt: string | null;
  maintenanceNotes: string | null;
  supplierInfo: string | null;
  warrantyCost: number | null;
  warrantyExpiry: string | null;
};

export type MaintenanceLog = {
  id: string;
  machineId: string | null;
  maintenanceDate: string | null;
  maintenanceType: string | null;
  description: string | null;
  cost: number | null;
  performedBy: string | null;
  notes: string | null;
  createdAt: string | null;
};

export type CategoryNode = {
  id: string;
  name: string | null;
  description: string | null;
  /** El texto debajo del título en la web. `description` es una nota interna. */
  webDescription?: string | null;
  displayOrder: number | null;
  isActive: boolean | null;
  /** El eje al que pertenece: area | tecnica | objetivo | maquina (migración 1.37.0). */
  kind: string;
  children: CategoryNode[];
};

// Acuerdo vigente proveedora↔servicio (service_provider_service)
export type ServiceAgreement = {
  serviceProviderId: string;
  providerName: string | null;
  paymentType: string | null; // per_hour | percentage | fixed_per_service
  rate: number | null;
};

// ── Promos en Administración (CRUD con destinos y pagos) ──
/** Lo que devuelve el backend al leer una promo */
export type PromoDestinoAdmin = {
  filaId: string;
  tipo: "servicio" | "combo" | "depilacion";
  id: string;
  nombre: string | null;
  /** Cuántas unidades de esto se lleva la clienta. Sólo importa cuando la
   *  promo es un paquete: en una de descuento la API la fuerza a 1. */
  cantidad: number;
};

/** Lo que devuelve el backend al leer una promo */
export type PromoPagoAdmin = {
  id: string;
  serviceId: string;
  serviceName: string | null;
  serviceProviderId: string;
  serviceProviderName: string | null;
  providerPayment: number | null;
};

export type PromotionAdmin = {
  id: string;
  name: string | null;
  description: string | null;
  promotionType: string | null; // 'percentage' | 'fixed_amount' | 'paquete'
  discountPercentage: number | null;
  discountAmount: number | null;
  /** Precio cerrado del paquete: sólo tiene sentido cuando promotionType es 'paquete'. */
  precioDelPaquete: number | null;
  validFrom: string | null;
  validUntil: string | null;
  status: string | null; // active | inactive
  isFeatured: boolean | null;
  isVisibleWeb: boolean | null;
  usageLimit: number | null;
  notes: string | null;
  /** 1.61.0 — Cada cuántos días se sugiere la próxima sesión. NULL = sin cargar. */
  sessionIntervalDays?: number | null;
  destinos: PromoDestinoAdmin[];
  pagos: PromoPagoAdmin[];
};

/** Lo que el cliente envía al backend (destino en oferta) */
export type PromoDestinoInput = {
  tipo: "servicio" | "combo" | "depilacion";
  id: string;
  /** En un paquete, cuántas unidades se lleva. En una de descuento la API la
   *  fuerza a 1 igual, así que no hace falta mandarla (y no molesta si se
   *  manda). */
  cantidad?: number;
};

/** Lo que el cliente envía al backend (acuerdo de pago con proveedora) */
export type PromoPagoInput = {
  serviceId: string;
  serviceProviderId: string;
  providerPayment: number;
};

export type PromotionInput = {
  name: string;
  description?: string | null;
  promotionType?: string | null; // 'percentage' | 'fixed_amount' | 'paquete'
  discountPercentage?: number | null;
  discountAmount?: number | null;
  precioDelPaquete: number | null;
  validFrom?: string | null;
  validUntil?: string | null;
  isFeatured?: boolean | null;
  isVisibleWeb: boolean;
  usageLimit?: number | null;
  notes?: string | null;
  /** 1.61.0 — Mandarlo SIEMPRE (valor o null): si no viaja, la API lo borra. */
  sessionIntervalDays?: number | null;
  destinos: PromoDestinoInput[];
  pagos: PromoPagoInput[];
};

export type ComboLineAdmin = {
  id: string;
  serviceId: string | null;
  serviceName: string | null;
  serviceIsActive: boolean | null;
  sessionsIncluded: number | null;
  servicePrice: number | null;
  /** Precio en efectivo del servicio (NULL = no tiene; cuenta como la lista). */
  servicePriceCash?: number | null;
};

export type ComboAdmin = {
  id: string;
  name: string | null;
  description: string | null;
  priceType: string | null; // 'fixed' | 'percentage'
  fixedPrice: number | null;
  /** Precio en efectivo puesto a mano. NULL = se calcula o no hay. */
  fixedPriceCash?: number | null;
  discountPercentage: number | null;
  /** Plazo en semanas desde la compra. NULL = no vence. */
  validityWeeks?: number | null;
  /** 1.61.0 — Cada cuántos días se sugiere la próxima sesión. NULL = sin cargar. */
  sessionIntervalDays?: number | null;
  isActive: boolean | null;
  isVisibleWeb: boolean | null;
  displayOrder: number | null;
  servicesSubtotal: number;
  /** En un PACK es el precio del pack: repetir lo que apunta, con descuento. */
  finalAmount: number;
  /** Sumas y precio final en efectivo (lista y efectivo conviven). */
  servicesSubtotalCash?: number;
  finalAmountCash?: number;
  hasInactiveService: boolean;
  lines: ComboLineAdmin[];
  // ── 1.50.0 ───────────────────────────────────────────────────────────────
  areaCategoryId: string | null;
  kind: "combo" | "pack";
  packOfComboId: string | null;
  packSessions: number | null;
  /** Descuento propio del pack. NULL = usa el tarifario del área. */
  packDiscountPercentage: number | null;
  packRoundingBase: number | null;
  /** 1.73.0 — La última sesión del pack es un retoque y no se cobra. Opcional: una API vieja no lo manda. */
  lastSessionIsTouchup?: boolean;
  /** Los servicios se hacen en la MISMA visita (mismo día, no pegados). */
  servicesTogether: boolean;
  // Sólo vienen en los packs, calculados al leer:
  /** Lo que se repite, por unidad. Para mostrar "4 × $12.000". */
  packUnitAmount?: number;
  packUnitAmountCash?: number;
  /** De dónde salió el descuento que se aplicó. */
  packDiscountSource?: "area" | "propio" | "a_mano";
  packEffectiveDiscount?: number;
};

/** El tarifario de packs de un área (1.50.0). */
export type TarifarioDeArea = {
  areaCategoryId: string;
  areaName: string | null;
  packSessions: number;
  packDiscountPercentage: number;
  packRoundingBase: number;
};

export type OpenHour = {
  dayOfWeek: number | null;
  openingTime: string | null;
  closingTime: string | null;
  isOpen: boolean | null;
};

export type CompanyConfig = {
  companyName: string;
  companyDescription: string | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  aboutUs: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  whatsapp: string | null;
  openHours: OpenHour[];
};

export type Training = {
  id: string;
  name: string | null;
  description: string | null;
  modality: string | null;
  location: string | null;
  listPrice: number | null;
  cashPrice: number | null;
  isVisible: boolean | null;
  isFeatured: boolean | null;
  webSortOrder: number | null;
};

export type WebGalleryItem = {
  id: string;
  r2Path: string | null;
  publicUrl: string | null;
  alt: string | null;
  caption: string | null;
  sortOrder: number | null;
  isVisible: boolean | null;
  createdAt: string | null;
};

export type WebTestimonial = {
  id: string;
  authorName: string | null;
  body: string | null;
  rating: number | null;
  isVisible: boolean | null;
  createdAt: string | null;
};

export type Faq = {
  id: string;
  question: string | null;
  answer: string | null;
  category: string | null;
  isActive: boolean | null;
  displayOrder: number | null;
  keywords: string[] | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type MpAccount = {
  id: string;
  serviceProviderId: string | null;
  accountOwnerName: string | null;
  accountEmail: string | null;
  alias: string | null;
  cvu: string | null;
  status: string | null;
  createdAt: string | null;
};

export type AdminUser = {
  id: string;
  email: string | null;
  fullName?: string | null;
  createdByName?: string | null;
  role: string | null;
  createdAt: string | null;
  lastSignInAt: string | null;
};

export type Customer = {
  id: string;
  contactId: string | null;
  dni: string | null;
  cuit: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
};

export type AppointmentStatus = "scheduled" | "completed" | "cancelled" | "no_show";

export type Appointment = {
  id: string;
  appointmentStart: string;
  appointmentEnd: string;
  durationMinutes: number | null;
  servicePrice: number | null;
  status: AppointmentStatus;
  notes: string | null;
  providerPaymentType: string | null;
  providerRate: string | null;
  providerEarning: string | null;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  serviceId: string | null;
  serviceName: string | null;
  providerId: string | null;
  providerName: string | null;
  machineId: string | null;
  machineName: string | null;
};

export type WeeklyAvailabilityRow = {
  id: string;
  dayOfWeek: number;
  workStartTime: string;
  workEndTime: string;
};

export type SaturdayOverride = {
  id: string;
  saturdayDate: string;
  isWorking: boolean;
  workStartTime: string | null;
  workEndTime: string | null;
  notes: string | null;
};

export type AvailabilityExceptionType =
  | "unavailable"
  | "sick_leave"
  | "vacation"
  | "reduced_hours"
  | "not_coming"
  | "other";

export type AvailabilityException = {
  id: string;
  dateException: string | null;
  dateStart: string | null;
  dateEnd: string | null;
  timeOverrideStart: string | null;
  timeOverrideEnd: string | null;
  exceptionType: AvailabilityExceptionType;
  reason: string | null;
  isWorking: boolean;
};

export type ConflictingAppointment = {
  id: string;
  appointmentStart: string;
  appointmentEnd: string;
  status: string | null;
  customerName: string | null;
  serviceName: string | null;
};

// ── Depilación definitiva ───────────────────────────────────────────────
export type ZonaCategoria = "grande" | "mediana" | "chica";

export type ZonaDepilacion = {
  id: string;
  name: string;
  category: ZonaCategoria;
  displayOrder: number | null;
  isActive: boolean;
  /** Si se publica en la web. Oculta se sigue pudiendo vender en el CRM. */
  isVisibleWeb: boolean;
  /** Ids de las zonas con las que ésta no se puede combinar. */
  exclusions: string[];
};

/** GET /api/agenda/depilacion/zonas: ya viene agrupado por categoría. */
export type ZonasPorCategoria = Record<ZonaCategoria, ZonaDepilacion[]>;

export type ComboDepilacionKind = "pack_fijo" | "guardado";

/** GET/POST/PATCH /api/agenda/depilacion/combos: espejo de
 *  `DepilationComboAssembled` en el repo del backend. `precioCalculado` es
 *  siempre la fórmula; `precioFinal` es el fijo solo si `kind === "pack_fijo"`
 *  — un `guardado` nunca lee `fixedPrice` para su precio. */
/** El pack de un combo, ya resuelto y calculado por el backend. */
export type PackDeCombo = {
  sesiones: number;
  descuentoPct: number;
  redondeo: number;
  /** `true` si el combo define el suyo; `false` si hereda el global. */
  propio: boolean;
  precio: number;
  ahorro: number;
};

export type ComboDepilacion = {
  id: string;
  name: string;
  description: string | null;
  kind: ComboDepilacionKind;
  fixedPrice: number | null;
  fixedDurationMinutes: number | null;
  choiceZoneCount: number;
  /** Las tres van juntas: o las tres cargadas, o las tres en null (usa el
   *  pack global de la pantalla Precios). */
  packSessions: number | null;
  packDiscountPercentage: number | null;
  packRoundingBase: number | null;
  /** Semanas de plazo del pack. NULL = no vence. Opcional para no romper
   *  fixtures viejos que todavía no lo declaran. */
  validityWeeks?: number | null;
  /** 1.61.0 — Días entre sesiones del pack. NULL = usa el de la config global. */
  sessionIntervalDays?: number | null;
  isPublishedWeb: boolean;
  displayOrder: number;
  isActive: boolean;
  zonas: { id: string; name: string; category: ZonaCategoria }[];
  precioCalculado: number;
  precioFinal: number;
  duracionMinutos: number;
  pack: PackDeCombo;
};
