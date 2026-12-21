import { supabase, isSupabaseConfigured } from "@/lib/supabase"

const SENT_SMS_STORAGE_KEY = "rrm_sent_claim_sms_ids"
export const CLAIM_SMS_UPDATED_EVENT = "rrm:claim-sms-updated"

const smsStatusBySubmissionId = new Map<string, ClaimSmsResult>()

export function getClaimSmsStatus(submissionId?: string): ClaimSmsResult | null {
  if (!submissionId) return null
  return smsStatusBySubmissionId.get(submissionId) ?? null
}

function recordSmsStatus(submissionId: string, result: ClaimSmsResult): ClaimSmsResult {
  smsStatusBySubmissionId.set(submissionId, result)
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CLAIM_SMS_UPDATED_EVENT, { detail: { submissionId, result } }))
  }
  return result
}

export interface ClaimSmsPayload {
  submissionId: string
  claimType: string
  companyId?: string | null
  companyName: string
  jobSiteName: string
  foremanName: string
  to?: string
}

export interface ClaimSmsResult {
  success: boolean
  skipped?: boolean
  duplicateSkipped?: boolean
  sid?: string
  to?: string
  submissionId?: string
  sentAt?: string
  error?: string
  code?: string | number
}

const CLAIM_TYPE_LABELS: Record<string, string> = {
  gl: "GL",
  auto: "Auto",
  wc: "Workers Comp",
  equipment: "Equipment",
}

export function formatClaimTypeLabel(claimType?: string): string {
  if (!claimType) return "Claim"
  const normalized = claimType.trim().toLowerCase()
  return CLAIM_TYPE_LABELS[normalized] || claimType.trim().toUpperCase()
}

function getSentSmsIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SENT_SMS_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set()
  } catch {
    return new Set()
  }
}

function markSmsSent(submissionId: string): void {
  try {
    const ids = getSentSmsIds()
    ids.add(submissionId)
    localStorage.setItem(SENT_SMS_STORAGE_KEY, JSON.stringify(Array.from(ids).slice(-200)))
  } catch {
    // Ignore storage quota errors
  }
}

async function extractSmsError(
  error: unknown,
  fallback: string
): Promise<{ message: string; code?: string | number }> {
  if (!error || typeof error !== "object") {
    return { message: fallback }
  }
  const errObj = error as { message?: string; context?: Response }
  if (errObj.context && typeof errObj.context.json === "function") {
    try {
      const body = await errObj.context.clone().json()
      if (body?.error) {
        return { message: String(body.error), code: body.code }
      }
    } catch {
      // Ignore JSON parse failures and fall back to error.message
    }
  }
  return { message: errObj.message || fallback }
}

export async function lookupCompanyContactPhone(params: {
  companyId?: string | null
  companyName?: string
}): Promise<string | null> {
  if (!isSupabaseConfigured) return null

  const cleanId = params.companyId?.trim()
  const cleanName = params.companyName?.trim()

  try {
    if (cleanId) {
      const { data, error } = await supabase
        .from("companies")
        .select("contact_phone")
        .eq("id", cleanId)
        .maybeSingle()

      if (!error && data?.contact_phone && String(data.contact_phone).trim()) {
        return String(data.contact_phone).trim()
      }
    }

    if (cleanName) {
      const { data, error } = await supabase
        .from("companies")
        .select("contact_phone")
        .ilike("name", cleanName)
        .limit(1)
        .maybeSingle()

      if (!error && data?.contact_phone && String(data.contact_phone).trim()) {
        return String(data.contact_phone).trim()
      }
    }
  } catch (err) {
    console.warn("[smsService] Failed to look up company contact_phone:", err)
  }

  return null
}

/**
 * Sends an immediate SMS notification for a submitted claim alert.
 * Looks up public.companies.contact_phone and deduplicates by submissionId.
 */
export async function sendClaimAlertSms(payload: ClaimSmsPayload): Promise<ClaimSmsResult> {
  if (!payload.submissionId) {
    return { success: false, error: "Missing submissionId for SMS dispatch." }
  }

  if (getSentSmsIds().has(payload.submissionId)) {
    return recordSmsStatus(payload.submissionId, {
      success: true,
      duplicateSkipped: true,
      submissionId: payload.submissionId,
    })
  }

  if (!isSupabaseConfigured) {
    return recordSmsStatus(payload.submissionId, {
      success: false,
      skipped: true,
      error: "Supabase not configured for SMS dispatch.",
    })
  }

  const explicitTo = payload.to?.trim()
  const targetPhone =
    explicitTo ||
    (await lookupCompanyContactPhone({
      companyId: payload.companyId,
      companyName: payload.companyName,
    })) ||
    ""

  if (!targetPhone) {
    return recordSmsStatus(payload.submissionId, {
      success: false,
      skipped: true,
      submissionId: payload.submissionId,
      error: "No company contact_phone configured in routing.",
    })
  }

  const claimLabel = formatClaimTypeLabel(payload.claimType)
  const jobSiteName = payload.jobSiteName || "Jobsite"
  const companyName = payload.companyName || "Company"
  const submitterName = payload.foremanName || "Field User"
  const message = `[SITEFIRSTCHECK CLAIM ALERT] ${claimLabel} claim submitted for ${jobSiteName} (${companyName}) by ${submitterName}.`

  try {
    const { data, error } = await supabase.functions.invoke("send-sms", {
      body: {
        to: targetPhone,
        submissionId: payload.submissionId,
        message,
      },
    })

    if (error) {
      const extracted = await extractSmsError(error, "SMS function invocation failed.")
      return recordSmsStatus(payload.submissionId, {
        success: false,
        submissionId: payload.submissionId,
        error: extracted.message,
        code: extracted.code,
      })
    }

    if (!data?.success) {
      return recordSmsStatus(payload.submissionId, {
        success: false,
        submissionId: payload.submissionId,
        error: data?.error || "SMS delivery failed.",
        code: data?.code,
      })
    }

    markSmsSent(payload.submissionId)
    return recordSmsStatus(payload.submissionId, {
      success: true,
      sid: data.sid,
      to: data.to || targetPhone,
      submissionId: data.submissionId ?? payload.submissionId,
      sentAt: data.sentAt,
    })
  } catch (err) {
    return recordSmsStatus(payload.submissionId, {
      success: false,
      submissionId: payload.submissionId,
      error: err instanceof Error ? err.message : "Failed to invoke SMS service.",
    })
  }
}

export const smsService = {
  lookupCompanyContactPhone,
  sendClaimAlertSms,
  getClaimSmsStatus,
}
