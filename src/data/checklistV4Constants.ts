import type {
  ChecklistItem,
  ChecklistTriggerType,
  JobsiteSetupItemState,
  JobsiteTradeAssignment,
  SetupReopenReason,
} from "@/types"

/**
 * Canonical 20 Trades from V4 Jobsite Safety Checklists by Trade (synced with the admin dashboard).
 */
export const V4_CHECKLIST_TRADES = [
  "General Contractor",
  "Carpentry",
  "Concrete",
  "Curb Striping / Sealcoating",
  "Door & Window",
  "Drywall",
  "Electrical",
  "Excavation",
  "HVAC",
  "Landscaping",
  "Masonry",
  "Metal Erection (Ornamental & Structural Steel)",
  "Painting",
  "Plumbing",
  "Paving (Driveways & Parking Lots)",
  "Paving (Street & Road)",
  "Roofing",
  "Cable / Directional Boring",
  "Trucking",
  "Water, Sewer & Septic",
] as const

export type V4ChecklistTrade = (typeof V4_CHECKLIST_TRADES)[number]

const LEGACY_TRADE_ALIASES: Record<string, string> = {
  "concrete & masonry": "Concrete",
  "concrete & structural": "Concrete",
  "general construction": "General Contractor",
  "general contractor / commercial": "General Contractor",
  "metal erection / ornamental / structural steel":
    "Metal Erection (Ornamental & Structural Steel)",
  "structural steel & rigging": "Metal Erection (Ornamental & Structural Steel)",
  "water / sewer / septic": "Water, Sewer & Septic",
  "door & window contractors": "Door & Window",
  "paving driveways & parking lots contractors":
    "Paving (Driveways & Parking Lots)",
  "drywall contractors": "Drywall",
  "drywall, framing & ceilings": "Drywall",
  "paving street & road contractors": "Paving (Street & Road)",
  "paving, asphalt & concrete flatwork": "Paving (Driveways & Parking Lots)",
  "cable installation / directional boring contractors":
    "Cable / Directional Boring",
  "landscape contractors": "Landscaping",
  "dump truck operations": "Trucking",
  "plumbing contractors": "Plumbing",
  "plumbing & hvac mechanical": "Plumbing",
  "electrical & low voltage": "Electrical",
  "roofing & waterproofing": "Roofing",
  "commercial painting & coatings": "Painting",
  "excavation, grading & utilities": "Excavation",
}

export function normalizeTradeToV4(tradeName: string): string {
  const trimmed = String(tradeName || "").trim()
  if (!trimmed) return "General Contractor"
  const exact = V4_CHECKLIST_TRADES.find(
    (t) => t.toLowerCase() === trimmed.toLowerCase()
  )
  if (exact) return exact
  return LEGACY_TRADE_ALIASES[trimmed.toLowerCase()] || trimmed
}

export function parseAssignedTrades(
  assignedTrades?: string[] | null,
  legacyTrade?: string | null
): string[] {
  const raw =
    Array.isArray(assignedTrades) && assignedTrades.length > 0
      ? assignedTrades
      : legacyTrade
        ? String(legacyTrade)
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : []

  const normalized = Array.from(
    new Set(raw.map((t) => normalizeTradeToV4(t)).filter(Boolean))
  )
  return normalized.length > 0 ? normalized : ["General Contractor"]
}

export const CHECKLIST_TRIGGER_LABELS: Record<
  ChecklistTriggerType,
  { labelEn: string; labelEs: string; shortLabel: string }
> = {
  pre_work: {
    labelEn: "Due Before Work Starts",
    labelEs: "Antes de Iniciar Trabajo",
    shortLabel: "Pre-Work",
  },
  daily_active: {
    labelEn: "Daily (Active Trade Days)",
    labelEs: "Diario (Días Activos)",
    shortLabel: "Daily Active",
  },
  before_new_phase: {
    labelEn: "Before New Phase / Work Area",
    labelEs: "Antes de Nueva Fase / Área",
    shortLabel: "New Phase",
  },
  when_operation_occurs: {
    labelEn: "When Operation / Task Occurs",
    labelEs: "Cuando Ocurra Operación",
    shortLabel: "Operation",
  },
  on_incident_or_defect: {
    labelEn: "On Incident, Near Miss or Defect",
    labelEs: "Por Incidente o Defecto",
    shortLabel: "Incident / Defect",
  },
  scheduled_renewal: {
    labelEn: "Scheduled Renewal / Periodic",
    labelEs: "Renovación Periódica",
    shortLabel: "Renewal",
  },
}

/**
 * Exact operation/event keys aligned with the admin dashboard V4 templates.
 */
export const V4_OPERATION_TRIGGER_OPTIONS: Array<{
  key: string
  labelEn: string
  labelEs: string
}> = [
  {
    key: "new_phase_setup",
    labelEn: "New Phase / Area Setup",
    labelEs: "Nueva Fase / Área",
  },
  {
    key: "concrete_pour",
    labelEn: "Concrete Pour / Form Stripping",
    labelEs: "Colado de Concreto",
  },
  {
    key: "hot_work",
    labelEn: "Hot Work / Welding / Kettles",
    labelEs: "Trabajo en Caliente / Soldadura",
  },
  {
    key: "energized_loto",
    labelEn: "Energized Work / Lockout-Tagout",
    labelEs: "Trabajo Energizado / LOTO",
  },
  {
    key: "rigging_lift",
    labelEn: "Crane / Rigging / Hoisting Lift",
    labelEs: "Grúa / Izaje",
  },
  {
    key: "confined_air_monitoring",
    labelEn: "Confined Space / Air Monitoring",
    labelEs: "Espacio Confinado",
  },
  {
    key: "pressure_testing",
    labelEn: "System Pressure / Leak Testing",
    labelEs: "Prueba de Presión",
  },
  {
    key: "rain_or_hazard_event",
    labelEn: "Post-Rain / Weather Hazard",
    labelEs: "Después de Lluvia / Clima",
  },
  {
    key: "incident_or_defect",
    labelEn: "Incident / Near Miss / Defect",
    labelEs: "Incidente / Casi Accidente",
  },
  {
    key: "operation_task",
    labelEn: "Special Trade Operation Today",
    labelEs: "Operación Especial Hoy",
  },
]

export const SETUP_REOPEN_REASONS: Array<{
  value: SetupReopenReason
  labelEn: string
  labelEs: string
}> = [
  {
    value: "work_area",
    labelEn: "Work Area Changed",
    labelEs: "Cambio de Área de Trabajo",
  },
  {
    value: "phase",
    labelEn: "Project Phase Changed",
    labelEs: "Cambio de Fase",
  },
  {
    value: "crew",
    labelEn: "Crew Changed / New Workers",
    labelEs: "Cambio de Cuadrilla",
  },
  {
    value: "equipment",
    labelEn: "Equipment Setup Changed",
    labelEs: "Cambio de Maquinaria / Equipo",
  },
  {
    value: "site_conditions",
    labelEn: "Site / Weather Conditions Changed",
    labelEs: "Condiciones de Obra Cambiaron",
  },
  {
    value: "renewal",
    labelEn: "Scheduled Renewal / Re-Verification",
    labelEs: "Renovación Programada",
  },
]

/**
 * Computes which V4 Daily Check items should appear today based on Active Today trades,
 * active site operations/events, and any renewal items due.
 */
export function filterDailyChecklistItemsForToday(
  allTemplates: ChecklistItem[],
  tradeAssignments: JobsiteTradeAssignment[],
  setupStates: JobsiteSetupItemState[]
): {
  items: ChecklistItem[]
  isV4Site: boolean
  activeTrades: string[]
  activeOperations: string[]
} {
  const hasV4Metadata = allTemplates.some(
    (item) => Boolean(item.checklistPhase) || item.id.startsWith("v4-")
  )

  if (!hasV4Metadata) {
    return {
      items: allTemplates,
      isV4Site: false,
      activeTrades: [],
      activeOperations: [],
    }
  }

  const activeTrades = tradeAssignments
    .filter((t) => t.isActiveToday)
    .map((t) => normalizeTradeToV4(t.trade))

  const activeTradesSet = new Set(activeTrades)
  const activeOpsSet = new Set<string>()
  tradeAssignments.forEach((t) => {
    if (t.isActiveToday && Array.isArray(t.activeOperations)) {
      t.activeOperations.forEach((op) => {
        if (op) activeOpsSet.add(op)
      })
    }
  })

  const renewalDueIds = new Set(
    setupStates
      .filter((s) => s.status === "renewal_due" || s.status === "reopened")
      .map((s) => s.templateItemId)
  )

  if (activeTradesSet.size === 0) {
    return {
      items: [],
      isV4Site: true,
      activeTrades: [],
      activeOperations: Array.from(activeOpsSet),
    }
  }

  const dailyItems = allTemplates.filter((item) => {
    if (item.checklistPhase === "one_time_setup") return false

    const itemTrade = normalizeTradeToV4(item.tradeSpecific || "General Contractor")
    if (!activeTradesSet.has(itemTrade)) return false

    const triggerType = item.triggerType || "daily_active"
    const triggerKey = item.triggerKey || ""

    if (triggerType === "daily_active") {
      if (triggerKey === "rain_or_hazard_event") {
        return activeOpsSet.has("rain_or_hazard_event")
      }
      return true
    }

    if (triggerType === "before_new_phase") {
      return activeOpsSet.has("new_phase_setup") || (triggerKey ? activeOpsSet.has(triggerKey) : false)
    }

    if (triggerType === "on_incident_or_defect") {
      return activeOpsSet.has("incident_or_defect")
    }

    if (triggerType === "when_operation_occurs") {
      if (triggerKey && activeOpsSet.has(triggerKey)) return true
      if (triggerKey === "operation_task" && activeOpsSet.size > 0) return true
      return false
    }

    if (triggerType === "scheduled_renewal") {
      return renewalDueIds.has(item.id) || activeOpsSet.has(triggerKey) || true
    }

    return true
  })

  return {
    items: dailyItems,
    isV4Site: true,
    activeTrades,
    activeOperations: Array.from(activeOpsSet),
  }
}
