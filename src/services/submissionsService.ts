import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type { SubmissionRecord } from "@/types"

function mapSubmissionRow(row: any): SubmissionRecord {
  return {
    id: row.id,
    moduleType: row.module_type,
    title: row.title,
    companyName: row.company_name,
    foremanName: row.foreman_name,
    foremanEmail: row.foreman_email,
    jobSiteId: row.job_site_id || "",
    jobSiteName: row.job_site_name || "",
    timestamp: new Date(row.created_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      month: "short",
      day: "numeric",
    }),
    syncStatus: (row.sync_status || "synced") as any,
    recipients: row.recipients || [],
    data: row.data || {},
    signatureUri: row.signature_uri || row.data?.signatureUri || row.data?.signature,
    pdfGenerated: true,
    createdAt: row.created_at,
    approvalStatus: (row.data?.approvalStatus as any) || "pending_approval",
    approvedBy: row.data?.approvedBy || "",
    approvedAt: row.data?.approvedAt || "",
    approvalNotes: row.data?.approvalNotes || "",
    smsStatus: row.data?.smsStatus,
    smsError: row.data?.smsError,
    smsSid: row.data?.smsSid,
    smsSentAt: row.data?.smsSentAt,
  }
}

export const submissionsService = {
  async fetchAll(): Promise<SubmissionRecord[]> {
    if (!isSupabaseConfigured) return []
    try {
      const { data, error } = await supabase
        .from("submissions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200)

      if (error) {
        console.warn("[submissionsService] Error fetching submissions:", error.message)
        return []
      }

      return (data || []).map(mapSubmissionRow)
    } catch (err) {
      console.error("[submissionsService] Unexpected fetch error:", err)
      return []
    }
  },

  async fetchScheduledMeetings(): Promise<SubmissionRecord[]> {
    if (!isSupabaseConfigured) return []
    try {
      const { data, error } = await supabase
        .from("submissions")
        .select("*")
        .eq("module_type", "schedule_meeting")
        .order("created_at", { ascending: false })
        .limit(200)

      if (error) {
        console.warn("[submissionsService] Error fetching scheduled meetings:", error.message)
        return []
      }

      return (data || []).map(mapSubmissionRow)
    } catch (err) {
      console.error("[submissionsService] Unexpected scheduled meetings error:", err)
      return []
    }
  },

  async insertSubmission(record: SubmissionRecord, insertOnly = false): Promise<boolean> {
    if (!isSupabaseConfigured) return false
    try {
      const { error } = await supabase.from("submissions").upsert({
        id: record.id,
        module_type: record.moduleType,
        title: record.title,
        company_name: record.companyName,
        foreman_name: record.foremanName,
        foreman_email: record.foremanEmail,
        job_site_id: record.jobSiteId,
        job_site_name: record.jobSiteName,
        sync_status: "synced",
        data: {
          ...(record.data || {}),
          signatureUri: record.signatureUri || (record as any).signature_uri || record.data?.signatureUri,
          foremanName: record.foremanName,
        },
        recipients: record.recipients,
      }, { ignoreDuplicates: insertOnly })

      if (error) {
        console.error("[submissionsService] Failed to insert record:", error.message)
        return false
      }
      return true
    } catch (err) {
      console.error("[submissionsService] Unexpected insert error:", err)
      return false
    }
  },

  async uploadPhoto(file: File, folder = "submissions"): Promise<string | null> {
    if (!isSupabaseConfigured) return null
    try {
      const fileName = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`
      const { error: uploadError } = await supabase.storage
        .from("safety-attachments")
        .upload(fileName, file, { cacheControl: "3600", upsert: true })

      if (uploadError) {
        console.warn("[submissionsService] Photo upload error:", uploadError.message)
        return null
      }

      const { data } = supabase.storage
        .from("safety-attachments")
        .getPublicUrl(fileName)

      return data.publicUrl || null
    } catch (err) {
      console.error("[submissionsService] Unexpected upload error:", err)
      return null
    }
  },
}
