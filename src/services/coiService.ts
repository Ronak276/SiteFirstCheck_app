import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { CoiRequestRecord } from "@/types"

const SYNC_BUS_TICKET_ID = "11499f1b-ef73-4160-ab81-09f09f85ba90"

export const coiService = {
  /**
   * Fetch COI requests for a specific jobsite (or all if empty)
   */
  async fetchRequests(jobSiteId?: string): Promise<CoiRequestRecord[]> {
    let list: CoiRequestRecord[] = []

    // 1. Primary: Fetch from dedicated Supabase 'coi_requests' table
    if (isSupabaseConfigured) {
      try {
        let query = supabase
          .from("coi_requests")
          .select("*")
          .order("created_at", { ascending: false })

        if (jobSiteId) {
          query = query.eq("job_site_id", jobSiteId)
        }

        const { data: dbRows, error: dbError } = await query

        if (!dbError && Array.isArray(dbRows) && dbRows.length > 0) {
          list = dbRows.map((row: Record<string, unknown>) => ({
            id: String(row.id || ""),
            companyName: String(row.company_name || ""),
            jobSiteId: String(row.job_site_id || ""),
            jobSiteName: String(row.job_site_name || ""),
            jobNumber: row.job_number ? String(row.job_number) : undefined,
            requestedByName: String(row.requested_by_name || ""),
            requestedByRole: row.requested_by_role as CoiRequestRecord["requestedByRole"],
            holderName: String(row.holder_name || ""),
            holderAddress: String(row.holder_address || ""),
            holderContactName: row.holder_contact_name ? String(row.holder_contact_name) : undefined,
            holderEmail: String(row.holder_email || ""),
            ccEmails: (row.cc_emails as string[]) || [],
            coverages:
              (row.coverages_requested as CoiRequestRecord["coverages"]) ||
              ({} as CoiRequestRecord["coverages"]),
            endorsements:
              (row.special_endorsements as CoiRequestRecord["endorsements"]) ||
              ({} as CoiRequestRecord["endorsements"]),
            urgency: (row.urgency as CoiRequestRecord["urgency"]) || "normal",
            notes: row.notes ? String(row.notes) : "",
            contractDocUrl: row.contract_doc_url ? String(row.contract_doc_url) : undefined,
            status: row.status as CoiRequestRecord["status"],
            underwriterNotes: row.underwriter_notes ? String(row.underwriter_notes) : undefined,
            issuedCoiUrl: row.issued_coi_url ? String(row.issued_coi_url) : undefined,
            issuedByName: row.issued_by_name ? String(row.issued_by_name) : undefined,
            issuedAt: row.issued_at ? String(row.issued_at) : undefined,
            createdAt: String(row.created_at || ""),
          }))
        }
      } catch (err) {
        console.warn("[coiService] Table fetch failed, falling back to sync bus:", err)
      }
    }

    // 2. If table returned results, cache and return
    if (list.length > 0) {
      localStorage.setItem("service_safety_coi_requests", JSON.stringify(list))
      return list
    }

    // 3. Fallback: LocalStorage + Real-time Sync Bus
    list = this.getAllStoredRequests()
    list = list.filter((r) => !r.holderName?.toLowerCase().includes("turner") && r.id !== "coi-demo-101")

    if (isSupabaseConfigured) {
      try {
        const { data: messages, error } = await supabase
          .from("support_ticket_messages")
          .select("message, created_at")
          .eq("ticket_id", SYNC_BUS_TICKET_ID)
          .order("created_at", { ascending: true })

        if (!error && Array.isArray(messages)) {
          let updatedAny = false
          for (const msg of messages) {
            try {
              const payload = JSON.parse(msg.message)
              if (payload.type === "STATUS_UPDATE") {
                list = list.map((item) => {
                  const isMatch =
                    (payload.id && payload.id !== "ALL" && item.id === payload.id) ||
                    (payload.holderName && item.holderName?.toLowerCase().trim() === payload.holderName?.toLowerCase().trim())

                  if (isMatch) {
                    updatedAny = true
                    return {
                      ...item,
                      status: payload.status,
                      issuedByName: payload.issuedByName || item.issuedByName,
                      underwriterNotes: payload.underwriterNotes || item.underwriterNotes,
                      issuedAt: payload.issuedAt || item.issuedAt || msg.created_at,
                    }
                  }
                  return item
                })
              } else if (payload.type === "NEW_REQUEST" && payload.record) {
                const rec = payload.record
                if (
                  !rec.holderName?.toLowerCase().includes("turner") &&
                  !list.some((r) => r.id === rec.id)
                ) {
                  list = [rec, ...list]
                  updatedAny = true
                }
              }
            } catch {
              // ignore non-json messages
            }
          }
          if (updatedAny) {
            localStorage.setItem("service_safety_coi_requests", JSON.stringify(list))
          }
        }
      } catch (err) {
        console.warn("[coiService] Sync bus fetch failed:", err)
      }
    }

    // Always ensure the clean filtered list is updated in localStorage
    localStorage.setItem("service_safety_coi_requests", JSON.stringify(list))

    if (jobSiteId) {
      return list.filter((r) => r.jobSiteId === jobSiteId)
    }
    return list
  },

  /**
   * Submit a new customer COI request from the Field Foreman or Boss
   */
  async submitRequest(payload: Omit<CoiRequestRecord, "id" | "createdAt" | "status">): Promise<CoiRequestRecord> {
    const newRecord: CoiRequestRecord = {
      ...payload,
      id: `coi-${Date.now()}`,
      status: "pending_underwriter",
      createdAt: new Date().toISOString(),
    }

    this.saveLocalRequest(newRecord)

    if (isSupabaseConfigured) {
      try {
        // Also persist into dedicated coi_requests table
        await supabase.from("coi_requests").insert({
          company_name: newRecord.companyName,
          job_site_id: newRecord.jobSiteId,
          job_site_name: newRecord.jobSiteName,
          job_number: newRecord.jobNumber || "",
          requested_by_name: newRecord.requestedByName,
          requested_by_role: newRecord.requestedByRole,
          holder_name: newRecord.holderName,
          holder_address: newRecord.holderAddress,
          holder_contact_name: newRecord.holderContactName || "",
          holder_email: newRecord.holderEmail,
          cc_emails: newRecord.ccEmails || [],
          coverages_requested: newRecord.coverages,
          special_endorsements: newRecord.endorsements,
          urgency: newRecord.urgency || "normal",
          notes: newRecord.notes || "",
          status: newRecord.status,
        })
      } catch (dbErr) {
        console.warn("[coiService] Insert into coi_requests table error:", dbErr)
      }

      try {
        await supabase.from("support_ticket_messages").insert({
          ticket_id: SYNC_BUS_TICKET_ID,
          sender_name: newRecord.requestedByName,
          sender_role: "foreman",
          message: JSON.stringify({
            type: "NEW_REQUEST",
            record: newRecord,
          }),
        })
      } catch (err) {
        console.error("[coiService] Sync bus broadcast failed:", err)
      }
    }

    return newRecord
  },

  /**
   * Upload contract requirement document (PDF or Image)
   */
  async uploadContractDoc(file: File): Promise<string | null> {
    if (!isSupabaseConfigured) return null
    try {
      const fileName = `coi-specs/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`
      const { error: uploadError } = await supabase.storage
        .from("safety-attachments")
        .upload(fileName, file, { cacheControl: "3600", upsert: true })

      if (uploadError) {
        console.warn("[coiService] Upload error:", uploadError.message)
        return null
      }

      const { data } = supabase.storage
        .from("safety-attachments")
        .getPublicUrl(fileName)

      return data.publicUrl || null
    } catch (err) {
      console.error("[coiService] Upload exception:", err)
      return null
    }
  },

  async uploadScan(dataUrl: string): Promise<string | null> {
    if (!isSupabaseConfigured) return null
    const blob = await (await fetch(dataUrl)).blob()
    const fileName = `coi-scans/${Date.now()}.${blob.type.split("/")[1] || "jpg"}`
    const { error } = await supabase.storage
      .from("safety-attachments")
      .upload(fileName, blob, { contentType: blob.type })
    if (error) throw error
    return supabase.storage.from("safety-attachments").getPublicUrl(fileName).data.publicUrl
  },

  async uploadSubcontractorCoiDoc(file: File): Promise<string | null> {
    if (!isSupabaseConfigured) return null
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_")
    const filePath = `subcontractor-cois/${Date.now()}-${safeName}`

    for (const bucket of ["coi-documents", "safety-attachments"] as const) {
      try {
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(filePath, file, { cacheControl: "3600", upsert: true })

        if (!uploadError) {
          const { data } = supabase.storage.from(bucket).getPublicUrl(filePath)
          if (data?.publicUrl) return data.publicUrl
        }
      } catch (err) {
        console.warn(`[coiService] Subcontractor COI upload attempt failed on ${bucket}:`, err)
      }
    }

    return null
  },

  async fetchSavedSubs() {
    const { data, error } = await supabase
      .from("companies")
      .select("name, trade, contact_person, contact_phone, routing_email")
    if (error) throw error
    return (data ?? []).map((c: {
      name: string
      trade: string
      contact_person: string
      contact_phone: string
      routing_email: string
    }) => ({
      name: c.name, trade: c.trade, contact: c.contact_person,
      phone: c.contact_phone, email: c.routing_email,
    }))
  },

  /**
   * Update status or issue certificate (Super-Admin / Underwriter)
   */
  async updateStatus(
    id: string,
    status: CoiRequestRecord["status"],
    issuedData?: {
      issuedCoiUrl?: string
      issuedByName?: string
      underwriterNotes?: string
    }
  ): Promise<boolean> {
    const updates = {
      status,
      ...issuedData,
      issuedAt: status === "issued" ? new Date().toISOString() : undefined,
      updatedAt: new Date().toISOString(),
    }

    this.updateLocalRequest(id, updates)

    if (isSupabaseConfigured) {
      try {
        // Also update dedicated coi_requests table
        await supabase
          .from("coi_requests")
          .update({
            status,
            issued_by_name: issuedData?.issuedByName,
            underwriter_notes: issuedData?.underwriterNotes,
            issued_at: updates.issuedAt,
            updated_at: updates.updatedAt,
          })
          .match({ id })
      } catch (dbErr) {
        console.warn("[coiService] Update coi_requests table error:", dbErr)
      }

      try {
        await supabase.from("support_ticket_messages").insert({
          ticket_id: SYNC_BUS_TICKET_ID,
          sender_name: issuedData?.issuedByName || "Super Admin",
          sender_role: "super_admin",
          message: JSON.stringify({
            type: "STATUS_UPDATE",
            id,
            status,
            ...issuedData,
            issuedAt: updates.issuedAt,
          }),
        })
      } catch (err) {
        console.error("[coiService] Status update broadcast error:", err)
      }
    }

    return true
  },

  // ----------------------------------------------------
  // LocalStorage Fallbacks - Purely User Submitted
  // ----------------------------------------------------
  getAllStoredRequests(): CoiRequestRecord[] {
    try {
      const stored = localStorage.getItem("service_safety_coi_requests")
      const parsed: CoiRequestRecord[] = stored ? JSON.parse(stored) : []
      return parsed.filter((r) => !r.holderName?.toLowerCase().includes("turner") && r.id !== "coi-demo-101")
    } catch {
      return []
    }
  },

  saveLocalRequest(record: CoiRequestRecord): void {
    try {
      const current = this.getAllStoredRequests()
      const updated = [record, ...current.filter((r) => r.id !== record.id)]
      localStorage.setItem("service_safety_coi_requests", JSON.stringify(updated))
    } catch (e) {
      console.warn("Could not save to localStorage:", e)
    }
  },

  updateLocalRequest(id: string, updates: Partial<CoiRequestRecord>): void {
    try {
      const current = this.getAllStoredRequests()
      const updated = current.map((r) => (r.id === id || id === "ALL" ? { ...r, ...updates } : r))
      localStorage.setItem("service_safety_coi_requests", JSON.stringify(updated))
    } catch (e) {
      console.warn("Could not update localStorage:", e)
    }
  },
}
