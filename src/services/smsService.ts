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
  companyName: string
  jobSiteName: string
  foremanName: string
  to?: string
}

export interface ClaimSmsResult {
  success: boolean
  duplicateSkipped?: boolean
  sid?: string
  to?: string
  sentAt?: string
  error?: string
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

/**
 * Sends an immediate SMS notification for a submitted claim alert.
 * Deduplicates by submissionId so retries never send a second SMS.
 */
export async function sendClaimAlertSms(payload: ClaimSmsPayload): Promise<ClaimSmsResult> {
  if (!payload.submissionId) {
    return { success: false, error: "Missing submissionId for SMS dispatch." }
  }

  if (getSentSmsIds().has(payload.submissionId)) {
    return recordSmsStatus(payload.submissionId, { success: true, duplicateSkipped: true })
  }

  const targetPhone = (payload.to || import.meta.env.VITE_CLAIM_ALERT_SMS_TO || "").trim()
  const message = [
    `[SiteFirstCheck CLAIM ALERT]`,
    `Type: ${payload.claimType.toUpperCase()}`,
    `Company: ${payload.companyName}`,
    `Site: ${payload.jobSiteName}`,
    `Reported by: ${payload.foremanName}`,
    `Ref: ${payload.submissionId}`,
  ].join(" | ")

  if (!isSupabaseConfigured) {
    return recordSmsStatus(payload.submissionId, {
      success: false,
      error: "Supabase not configured for SMS dispatch.",
    })
  }

  try {
    const { data, error } = await supabase.functions.invoke("send-sms", {
      body: {
        to: targetPhone || undefined,
        message,
        submissionId: payload.submissionId,
      },
    })

    if (error) {
      return recordSmsStatus(payload.submissionId, {
        success: false,
        error: error.message || "SMS function invocation failed.",
      })
    }

    if (!data?.success) {
      return recordSmsStatus(payload.submissionId, {
        success: false,
        error: data?.error || "SMS delivery failed.",
      })
    }

    markSmsSent(payload.submissionId)
    return recordSmsStatus(payload.submissionId, {
      success: true,
      sid: data.sid,
      to: data.to,
      sentAt: data.sentAt,
    })
  } catch (err) {
    return recordSmsStatus(payload.submissionId, {
      success: false,
      error: err instanceof Error ? err.message : "Failed to invoke SMS service.",
    })
  }
}
