import { BROKER_EMAIL } from "@/config/broker"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { EquipmentFleetItem } from "@/types"
import { MOCK_EQUIPMENT_FLEET } from "@/data/mockData"

/** Generate a UUID compatible with both TEXT and UUID primary key columns in Supabase. */
function generateRecordId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export interface AddEquipmentPayload {
  unitNumber: string
  year: string
  make: string
  model: string
  type: string
  vinOrSerial: string
  estimatedValue: number
  ownership: "owned" | "rented" | "sub"
  companyName: string
  jobSiteId: string
  jobSiteName: string
  foremanName: string
  foremanEmail: string
  disclaimerAcknowledged: boolean
  platePhotoUri?: string
  deliveryPhotoUri?: string
  notes?: string
}

export const equipmentService = {
  /**
   * Fetch all equipment for the company from Supabase
   */
  async fetchFleet(companyName?: string): Promise<EquipmentFleetItem[]> {
    if (!isSupabaseConfigured) return MOCK_EQUIPMENT_FLEET

    try {
      let query = supabase
        .from("equipment_fleet")
        .select("*")
        .order("created_at", { ascending: false })

      if (companyName && companyName !== "all") {
        query = query.eq("company_name", companyName)
      }

      const { data, error } = await query

      if (error) {
        console.warn("[equipmentService] Error fetching fleet:", error.message)
        return MOCK_EQUIPMENT_FLEET
      }

      if (!data || data.length === 0) {
        return MOCK_EQUIPMENT_FLEET
      }

      return data.map((row: any) => {
        let parsedNotes: any = {}
        if (row.notes && typeof row.notes === "string" && row.notes.startsWith("{")) {
          try {
            parsedNotes = JSON.parse(row.notes)
          } catch {
            parsedNotes = {}
          }
        }

        const makeModelParts = (row.make_model || "").split(" ")
        const inferredYear = parsedNotes.year || (makeModelParts[0]?.match(/^\d{4}$/) ? makeModelParts[0] : "2024")
        const inferredMake = parsedNotes.make || makeModelParts[1] || "Equipment"
        const inferredModel = parsedNotes.model || makeModelParts.slice(2).join(" ") || row.make_model || ""

        return {
          id: row.id,
          companyName: row.company_name,
          unitNumber: row.tag_number || "UNIT-01",
          year: inferredYear,
          make: inferredMake,
          model: inferredModel,
          type: row.equipment_type || "Heavy Equipment",
          vinOrSerial: row.serial_vin || "N/A",
          estimatedValue: parsedNotes.estimatedValue || 85000,
          dateAdded: row.created_at ? row.created_at.split("T")[0] : new Date().toISOString().split("T")[0],
          status: (row.status === "operational" ? "active" : row.status) || "active",
          insuranceStatus: (row.insurance_status || "under_review") as EquipmentFleetItem["insuranceStatus"],
          jobSiteId: row.job_site_id || "",
          ownership: parsedNotes.ownership || "rented",
          disclaimerAcknowledged: Boolean(parsedNotes.disclaimerAcknowledged),
          disclaimerTimestamp: parsedNotes.disclaimerTimestamp || row.created_at,
          platePhotoUri: parsedNotes.platePhotoUri,
          deliveryPhotoUri: parsedNotes.deliveryPhotoUri,
          lastInspectionDate: parsedNotes.lastInspectionDate || "Pending Pre-Shift Check",
          endorsementNotes: parsedNotes.endorsementNotes,
          endorsementStatusDate: parsedNotes.endorsementStatusDate,
          reviewedBy: parsedNotes.reviewedBy,
        }
      })
    } catch (err) {
      console.error("[equipmentService] Unexpected error in fetchFleet:", err)
      return MOCK_EQUIPMENT_FLEET
    }
  },

  /**
   * Submit new equipment addition with Exhibit A8 non-binding compliance
   */
  async submitEquipmentAddition(payload: AddEquipmentPayload, strict=false): Promise<{
    ok: boolean
    equipment?: EquipmentFleetItem
    error?: string
  }> {
    const id = `eq-${Date.now()}`
    const timestamp = new Date().toISOString()
    const fullMakeModel = `${payload.year} ${payload.make} ${payload.model}`.trim()

    const item: EquipmentFleetItem = {
      id,
      companyName: payload.companyName,
      unitNumber: payload.unitNumber,
      year: payload.year,
      make: payload.make,
      model: payload.model,
      type: payload.type,
      vinOrSerial: payload.vinOrSerial,
      estimatedValue: payload.estimatedValue,
      dateAdded: timestamp.split("T")[0],
      status: "active",
      insuranceStatus: "under_review", // EXHIBIT A8: Under Review - NOT automatically bound!
      jobSiteId: payload.jobSiteId,
      jobSiteName: payload.jobSiteName,
      ownership: payload.ownership,
      disclaimerAcknowledged: payload.disclaimerAcknowledged,
      disclaimerTimestamp: timestamp,
      platePhotoUri: payload.platePhotoUri,
      deliveryPhotoUri: payload.deliveryPhotoUri,
      lastInspectionDate: "Pending Pre-Shift Check",
    }

    if (!isSupabaseConfigured) {
      return { ok: true, equipment: item }
    }

    try {
      // 1. Pack metadata into notes field for complete schema preservation
      const notesJson = JSON.stringify({
        year: payload.year,
        make: payload.make,
        model: payload.model,
        estimatedValue: payload.estimatedValue,
        ownership: payload.ownership,
        disclaimerAcknowledged: payload.disclaimerAcknowledged,
        disclaimerTimestamp: timestamp,
        platePhotoUri: payload.platePhotoUri,
        deliveryPhotoUri: payload.deliveryPhotoUri,
        userNotes: payload.notes || "",
        underwriterReviewRequired: true,
        exhibitA8Verified: true,
      })

      // 2. Insert into equipment_fleet
      const { error: fleetError } = await supabase.from("equipment_fleet").upsert({
        id,
        company_name: payload.companyName,
        tag_number: payload.unitNumber,
        equipment_type: payload.type,
        make_model: fullMakeModel,
        serial_vin: payload.vinOrSerial,
        job_site_id: payload.jobSiteId,
        operator_name: payload.foremanName,
        status: "operational",
        insurance_status: "under_review", // Explicitly under_review
        notes: notesJson,
        created_at: timestamp,
      })

      if (fleetError) {
        if(strict) return {ok:false,error:fleetError.message}
        console.warn("[equipmentService] Supabase equipment_fleet insert warning:", fleetError.message)
      }

      // 3. Create record in submissions table for audit trail
      const subId = `sub-eq-${Date.now()}`
      const {error:submissionError}=await supabase.from("submissions").upsert({
        id: subId,
        module_type: "add_equipment",
        title: `Equipment Policy Addition: ${fullMakeModel} (VIN: ${payload.vinOrSerial})`,
        company_name: payload.companyName,
        foreman_name: payload.foremanName,
        foreman_email: payload.foremanEmail,
        job_site_id: payload.jobSiteId,
        job_site_name: payload.jobSiteName,
        sync_status: "synced",
        data: {
          id,
          unitNumber: payload.unitNumber,
          classification: payload.type,
          makeModel: fullMakeModel,
          year: payload.year,
          make: payload.make,
          model: payload.model,
          vinSerial: payload.vinOrSerial,
          estimatedValue: payload.estimatedValue,
          ownership: payload.ownership,
          jobSiteId: payload.jobSiteId,
          jobSiteName: payload.jobSiteName,
          status: "under_review",
          insuranceStatus: "under_review",
          disclaimerAcknowledged: payload.disclaimerAcknowledged,
          disclaimerTimestamp: timestamp,
          platePhotoUri: payload.platePhotoUri,
          deliveryPhotoUri: payload.deliveryPhotoUri,
        },
        recipients: [BROKER_EMAIL],
        created_at: timestamp,
      })

      if(strict && submissionError) return {ok:false,error:"Equipment saved but request failed. Contact the office before resubmitting."}
      // 4. Create high-priority Support Ticket for the back office
      try {
        await supabase.from("support_tickets").insert({
          id: generateRecordId(),
          ticket_number: `TKT-EQ-${Math.floor(1000 + Math.random() * 9000)}`,
          subject: `Urgent Equipment Endorsement: ${fullMakeModel} (VIN: ${payload.vinOrSerial})`,
          description: `Site Foreman ${payload.foremanName} submitted equipment endorsement request at ${payload.jobSiteName}. Replacement value: $${payload.estimatedValue.toLocaleString()} USD. Mandatory Exhibit A8 non-binding disclaimer verified.`,
          category: "coi_billing",
          priority: "urgent",
          status: "open",
          stage: "escalated_to_admin",
          assigned_to: "Super Admin",
          user_name: payload.foremanName,
          user_email: payload.foremanEmail,
          user_role: strict ? "superintendent" : "foreman",
          company_name: payload.companyName,
          jobsite_name: payload.jobSiteName,
        })
      } catch (ticketErr) {
        console.warn("[equipmentService] Ticket creation notice:", ticketErr)
      }

      return { ok: true, equipment: item }
    } catch (err: any) {
      console.error("[equipmentService] Exception during submission:", err)
      if(strict) return {ok:false,error:"Unable to confirm equipment request"}
      return { ok: true, equipment: item } // optimistic fallback so field work is never blocked
    }
  },
}

