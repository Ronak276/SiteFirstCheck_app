export type SubCoiExpiryState = "current" | "expiring_soon" | "expired" | "pending"

export interface SubCoiExpiryInfo {
  state: SubCoiExpiryState
  label: string
  daysRemaining: number | null
  badgeTone: "emerald" | "amber" | "rose" | "slate"
}

/**
 * Parses a YYYY-MM-DD (or ISO) expiration date into local midnight Date.
 */
function parseExpiryDateLocal(dateStr?: string | null): Date | null {
  if (!dateStr) return null
  const clean = String(dateStr).trim()
  if (!clean) return null

  const ymdMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (ymdMatch) {
    const [, y, m, d] = ymdMatch
    return new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 59, 999)
  }

  const parsed = new Date(clean)
  return isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Computes live COI compliance and expiration status for subcontractor records.
 */
export function getSubCoiExpiryStatus(
  policyExpDate?: string | null,
  complianceStatus?: string | null,
  documentUrl?: string | null
): SubCoiExpiryInfo {
  const statusLower = String(complianceStatus || "").toLowerCase()
  const expDate = parseExpiryDateLocal(policyExpDate)

  if (expDate) {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const expDay = new Date(expDate.getFullYear(), expDate.getMonth(), expDate.getDate())
    const daysRemaining = Math.round((expDay.getTime() - todayStart.getTime()) / 86_400_000)

    if (daysRemaining < 0) {
      return {
        state: "expired",
        label: "Expired",
        daysRemaining,
        badgeTone: "rose",
      }
    }

    if (daysRemaining <= 30) {
      return {
        state: "expiring_soon",
        label: daysRemaining === 0 ? "Expires Today" : `Expiring (${daysRemaining}d)`,
        daysRemaining,
        badgeTone: "amber",
      }
    }

    if (statusLower === "deficient") {
      return {
        state: "pending",
        label: "Deficient",
        daysRemaining,
        badgeTone: "rose",
      }
    }

    return {
      state: "current",
      label: "Current COI",
      daysRemaining,
      badgeTone: "emerald",
    }
  }

  if (statusLower === "verified" && documentUrl) {
    return {
      state: "current",
      label: "Current COI",
      daysRemaining: null,
      badgeTone: "emerald",
    }
  }

  if (statusLower === "deficient") {
    return {
      state: "expired",
      label: "Deficient",
      daysRemaining: null,
      badgeTone: "rose",
    }
  }

  return {
    state: "pending",
    label: "Pending COI",
    daysRemaining: null,
    badgeTone: "slate",
  }
}
