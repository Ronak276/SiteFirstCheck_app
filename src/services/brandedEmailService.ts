import { buildCompliancePdfDoc } from "@/lib/pdfGenerator"
import { buildDvirPdfFromSubmission } from "@/lib/equipmentInspectionPdfGenerator"
import { createMeetingIcsBase64 } from "@/lib/icsGenerator"
import type { SubCoiExpiryInfo } from "@/lib/subcontractorCoiUtils"
import type { SubmissionRecord, ChecklistItem, JobSite, CoiRequestRecord } from "@/types"

/**
 * Generates an official, clean branded HTML email template for safety audit dispatches
 */
export function generateBrandedAuditEmailHTML(
  submission: SubmissionRecord,
  jobSite?: JobSite
): string {
  void jobSite
  const items: ChecklistItem[] = Array.isArray(submission.data?.items)
    ? submission.data.items
    : []

  const passedCount =
    typeof submission.data?.passedCount === "number"
      ? submission.data.passedCount
      : items.filter((i) => i.status === "pass").length

  const failedCount =
    typeof submission.data?.failedCount === "number"
      ? submission.data.failedCount
      : items.filter((i) => i.status === "fail").length

  const signatureUri =
    submission.signatureUri ||
    submission.data?.signatureUri ||
    submission.data?.signature

  const trade = submission.data?.trade || "General Construction"
  const inspectingArea = submission.data?.inspectingArea || "Main Work Zone"

  // Collect photos
  const photos: { uri: string; label: string }[] = []
  items.forEach((item, idx) => {
    if (item.photoUri) {
      photos.push({ uri: item.photoUri, label: item.labelEn || `Deficiency #${idx + 1}` })
    }
  })
  if (Array.isArray(submission.data?.photos)) {
    submission.data.photos.forEach((p: string, i: number) => {
      photos.push({ uri: p, label: `Evidence Photo #${i + 1}` })
    })
  }

  // Deficiencies list
  const deficiencies = items.filter((i) => i.status === "fail")

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Safety Compliance Inspection Report</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <!-- Main Email Container -->
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 620px; background-color: #ffffff; border-radius: 18px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05);">
          
          <!-- Brand Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 28px 32px; border-bottom: 3px solid #f97316;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align: middle;">
                    <div style="display: inline-block; background: linear-gradient(135deg, #00184a, #0f2d6b); color: #ffffff; font-weight: 900; font-size: 15px; padding: 6px 12px; border-radius: 8px; letter-spacing: -0.3px; vertical-align: middle; border: 1px solid #fd5802;">
                      SiteFirst<span style="color: #fd5802;">Check</span>
                    </div>
                    <div style="color: #94a3b8; font-size: 11px; font-weight: 600; margin-top: 6px; letter-spacing: 0.5px; text-transform: uppercase;">
                      Field Safety &amp; Risk Compliance Platform
                    </div>
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    <span style="background-color: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.4); color: #34d399; font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                      Cal/OSHA Verified
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Dispatched Notice Banner -->
          <tr>
            <td style="padding: 24px 32px 16px 32px; background-color: #ffffff;">
              <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px 16px; margin-bottom: 20px;">
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td width="24" style="vertical-align: middle;">
                      <span style="color: #059669; font-size: 18px; font-weight: bold;">✓</span>
                    </td>
                    <td style="vertical-align: middle; padding-left: 8px;">
                      <span style="font-size: 12px; font-weight: 700; color: #065f46;">Daily Safety Inspection Successfully Logged & Dispatched</span>
                      <div style="font-size: 11px; color: #047857; margin-top: 2px;">Official signed PDF copy attached below for insurance & OSHA compliance records.</div>
                    </td>
                  </tr>
                </table>
              </div>

              <h2 style="margin: 0 0 4px 0; font-size: 18px; font-weight: 800; color: #0f172a; letter-spacing: -0.3px;">
                ${submission.title}
              </h2>
              <div style="font-size: 11px; color: #64748b; font-family: monospace;">
                Audit Ref: #${submission.id} • Certified Time: ${submission.timestamp}
              </div>
            </td>
          </tr>

          <!-- Project & Foreman Dossier -->
          <tr>
            <td style="padding: 0 32px 20px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px;">
                <tr>
                  <td width="50%" style="vertical-align: top; padding-right: 12px;">
                    <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Jobsite Location</div>
                    <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 3px;">${submission.jobSiteName}</div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Area: ${inspectingArea} • Trade: ${trade}</div>
                  </td>
                  <td width="50%" style="vertical-align: top; padding-left: 12px; border-left: 1px solid #e2e8f0;">
                    <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Submitting Lead</div>
                    <div style="font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 3px;">${submission.foremanName}</div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${submission.companyName}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Executive Scorecard -->
          <tr>
            <td style="padding: 0 32px 24px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="31%" style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; text-align: center;">
                    <div style="font-size: 9.5px; font-weight: 700; color: #64748b; text-transform: uppercase;">Total Items</div>
                    <div style="font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 2px;">${items.length || passedCount}</div>
                  </td>
                  <td width="3.5%"></td>
                  <td width="31%" style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px; text-align: center;">
                    <div style="font-size: 9.5px; font-weight: 700; color: #065f46; text-transform: uppercase;">Passed / OK</div>
                    <div style="font-size: 20px; font-weight: 800; color: #059669; margin-top: 2px;">${passedCount}</div>
                  </td>
                  <td width="3.5%"></td>
                  <td width="31%" style="background-color: ${failedCount > 0 ? "#fff1f2" : "#f8fafc"}; border: 1px solid ${failedCount > 0 ? "#fecdd3" : "#e2e8f0"}; border-radius: 10px; padding: 12px; text-align: center;">
                    <div style="font-size: 9.5px; font-weight: 700; color: ${failedCount > 0 ? "#9f1239" : "#64748b"}; text-transform: uppercase;">Deficiencies</div>
                    <div style="font-size: 20px; font-weight: 800; color: ${failedCount > 0 ? "#e11d48" : "#0f172a"}; margin-top: 2px;">${failedCount}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Flagged Deficiencies (If any) -->
          ${
            deficiencies.length > 0
              ? `
          <tr>
            <td style="padding: 0 32px 20px 32px;">
              <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 14px 16px;">
                <div style="font-size: 11px; font-weight: 800; color: #be123c; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">
                  ⚠️ Flagged Deficiencies & Corrective Actions
                </div>
                ${deficiencies
                  .map(
                    (def) => `
                  <div style="font-size: 11px; color: #0f172a; margin-top: 4px; padding-left: 10px; border-left: 2px solid #e11d48;">
                    <b>${def.labelEn}:</b> ${def.notes || "Hazard noted and addressed on site."}
                  </div>
                `
                  )
                  .join("")}
              </div>
            </td>
          </tr>
          `
              : ""
          }

          <!-- Evidence Photos (If any) -->
          ${
            photos.length > 0
              ? `
          <tr>
            <td style="padding: 0 32px 20px 32px;">
              <div style="font-size: 11px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
                Attached Field Evidence Photos (${photos.length})
              </div>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  ${photos
                    .slice(0, 3)
                    .map(
                      (p) => `
                    <td width="32%" style="vertical-align: top; padding: 4px;">
                      <div style="border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; background-color: #f8fafc;">
                        <img src="${p.uri}" style="width: 100%; height: 95px; object-fit: cover; display: block;" alt="${p.label}" />
                        <div style="padding: 4px 6px; font-size: 9px; font-weight: 600; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                          ${p.label}
                        </div>
                      </div>
                    </td>
                  `
                    )
                    .join("")}
                </tr>
              </table>
            </td>
          </tr>
          `
              : ""
          }

          <!-- Foreman Digital Signature Attestation -->
          <tr>
            <td style="padding: 0 32px 24px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px;">
                <tr>
                  <td width="60%" style="vertical-align: middle;">
                    <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Foreman Digital Sign-Off</div>
                    <div style="margin-top: 8px; height: 50px; background-color: #ffffff; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 4px 12px; display: flex; align-items: center;">
                      ${
                        signatureUri
                          ? `<img src="${signatureUri}" style="max-height: 42px; max-width: 100%; object-fit: contain;" alt="Signature" />`
                          : `<span style="font-family: Georgia, serif; font-style: italic; font-weight: 700; font-size: 15px; color: #0f172a;">${submission.foremanName}</span>`
                      }
                    </div>
                    <div style="font-size: 9.5px; color: #64748b; margin-top: 4px;">Certified: ${submission.foremanName} • ${submission.timestamp}</div>
                  </td>
                  <td width="40%" style="vertical-align: middle; padding-left: 16px; text-align: right;">
                    <div style="display: inline-block; padding: 8px 12px; background-color: #ea580c; color: #ffffff; font-size: 11px; font-weight: 700; border-radius: 8px;">
                      📄 PDF Report Attached
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #0f172a; color: #94a3b8; font-size: 10px; text-align: center; line-height: 1.5;">
              <div>SiteFirstCheck Safety Cloud • Broker: John Grace at Reliable Risk Management</div>
              <div style="margin-top: 4px; color: #64748b;">This transmission contains confidential safety compliance documentation. Retain for insurance policy auditing & OSHA 1904/1926 records.</div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`
}

/**
 * Creates a clean vector/bitmap PDF directly in Base64 using buildCompliancePdfDoc
 */
export function createAuditPdfBase64(
  submission: SubmissionRecord,
  jobSite?: JobSite
): string {
  const doc =
    submission.moduleType === "equipment_inspection"
      ? buildDvirPdfFromSubmission(submission, jobSite)
      : buildCompliancePdfDoc(submission, jobSite)
  return doc.output("datauristring").split(",")[1]
}

/**
 * Generates an official branded HTML email template for broker consultation bookings
 */
export function generateMeetingEmailHTML(
  submission: SubmissionRecord,
  jobSite?: JobSite
): string {
  const date = submission.data?.date || "TBD"
  const time = submission.data?.time || "TBD"
  const reasonLabel = submission.data?.reasonLabel || submission.data?.reason || "Consultation"
  const format = submission.data?.meetingFormat || "virtual"
  const formatLabel =
    format === "virtual"
      ? "Google Meet (Live Video Call)"
      : format === "phone"
        ? "Direct Phone Consultation"
        : "In-Person (Jobsite / Office)"
  const meetingLink = submission.data?.meetingLink || ""
  const notes = submission.data?.notes || "No additional notes provided."
  const jobAddress = jobSite
    ? [jobSite.address, jobSite.cityStateZip].filter(Boolean).join(", ")
    : submission.data?.jobAddress || ""

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SiteFirstCheck Consultation Booking</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 18px; overflow: hidden; border: 1px solid #e2e8f0;">
          <tr>
            <td style="background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%); padding: 26px 32px; border-bottom: 3px solid #f97316;">
              <div style="display: inline-block; background: linear-gradient(135deg, #00184a, #0f2d6b); color: #ffffff; font-weight: 900; font-size: 15px; padding: 6px 12px; border-radius: 8px; border: 1px solid #fd5802;">
                SiteFirst<span style="color: #fd5802;">Check</span>
              </div>
              <div style="color: #94a3b8; font-size: 11px; font-weight: 600; margin-top: 6px; letter-spacing: 0.5px; text-transform: uppercase;">
                Broker Consultation Booking &amp; Calendar Invite
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 24px 32px;">
              <div style="background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 12px 16px; margin-bottom: 18px;">
                <div style="font-size: 12px; font-weight: 700; color: #9a3412;">Consultation Scheduled with John Grace at Reliable Risk Management</div>
                <div style="font-size: 11px; color: #c2410c; margin-top: 2px;">A standard calendar invitation (.ics) is attached to add this event directly to your calendar.</div>
              </div>
              <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 800; color: #0f172a;">${reasonLabel}</h2>
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; font-size: 12px; color: #0f172a;">
                <tr><td style="padding: 5px 0; color: #64748b; width: 34%;">Date &amp; Time</td><td style="padding: 5px 0; font-weight: 700;">${date} at ${time} (30 min)</td></tr>
                <tr><td style="padding: 5px 0; color: #64748b;">Format</td><td style="padding: 5px 0; font-weight: 700;">${formatLabel}</td></tr>
                <tr><td style="padding: 5px 0; color: #64748b;">Company</td><td style="padding: 5px 0; font-weight: 700;">${submission.companyName}</td></tr>
                <tr><td style="padding: 5px 0; color: #64748b;">Requested By</td><td style="padding: 5px 0; font-weight: 700;">${submission.foremanName}${submission.foremanEmail ? ` (${submission.foremanEmail})` : ""}</td></tr>
                <tr><td style="padding: 5px 0; color: #64748b;">Active Jobsite</td><td style="padding: 5px 0; font-weight: 700;">${submission.jobSiteName || "Assigned Project Site"}${jobAddress ? ` — ${jobAddress}` : ""}</td></tr>
                ${meetingLink ? `<tr><td style="padding: 5px 0; color: #64748b;">Google Meet</td><td style="padding: 5px 0;"><a href="${meetingLink}" style="display:inline-block;padding:6px 12px;background:#1a73e8;color:#ffffff;border-radius:6px;font-weight:700;text-decoration:none;">Join Google Meet</a></td></tr>` : ""}
              </table>
              <div style="margin-top: 14px; padding: 12px 14px; background-color: #f8fafc; border-radius: 10px; border: 1px solid #e2e8f0; font-size: 12px; color: #334155;">
                <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">Agenda / Notes</div>
                ${notes}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding: 18px 32px; background-color: #0f172a; color: #94a3b8; font-size: 10px; text-align: center;">
              SiteFirstCheck Safety Cloud • Broker: John Grace at Reliable Risk Management
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`
}

const EMAIL_ENDPOINT = import.meta.env.VITE_EMAIL_API_URL || "/api/send-email"

export function getCustomerCoiRequestInbox(fallbackInbox: string): string {
  return import.meta.env.VITE_COI_REQUEST_INBOX?.trim() || fallbackInbox.trim()
}

function escapeEmailHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }
    return entities[char]
  })
}

async function postEmailRequest(
  payload: Record<string, unknown>,
  logPrefix: string
): Promise<boolean> {
  const response = await fetch(EMAIL_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })

  const rawText = await response.text()
  let parsed: { success?: boolean; error?: string; message?: string } | null = null
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as { success?: boolean; error?: string; message?: string }
    } catch {
      parsed = null
    }
  }

  if (!response.ok) {
    console.error(
      `${logPrefix} HTTP ${response.status} from ${EMAIL_ENDPOINT}:`,
      parsed?.error || rawText || response.statusText
    )
    return false
  }

  console.log(`${logPrefix} Server response:`, parsed ?? rawText)
  return parsed?.success === true
}

export async function sendCustomerCoiRequestToServiceInbox(
  request: CoiRequestRecord,
  serviceInbox: string
): Promise<boolean> {
  const recipient = serviceInbox.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    console.error("[sendCustomerCoiRequestToServiceInbox] Invalid service inbox address")
    return false
  }

  const rows: Array<[string, string]> = [
    ["Company", request.companyName],
    ["Jobsite", request.jobSiteName],
    ["Job number", request.jobNumber || "Not provided"],
    ["Requested by", `${request.requestedByName} (${request.requestedByRole})`],
    ["Certificate holder", request.holderName],
    ["Holder address", request.holderAddress || "Not provided"],
    ["Holder contact", request.holderContactName || "Not provided"],
    ["Requested certificate delivery email", request.holderEmail],
    ["Requested CC recipients (not emailed)", request.ccEmails.join(", ") || "None"],
    ["Priority", request.urgency === "crew_stopped" ? "Crew stopped on site" : "Standard"],
    ["Coverage requested", [
      request.coverages.gl && "General Liability",
      request.coverages.wc && "Workers' Compensation",
      request.coverages.auto && "Automobile Liability",
      request.coverages.umbrella && "Umbrella / Excess",
    ].filter(Boolean).join(", ") || "None specified"],
    ["Endorsements", [
      request.endorsements.additionalInsured && "Additional Insured",
      request.endorsements.waiverSubrogation && "Waiver of Subrogation",
      request.endorsements.primaryNonContributory && "Primary and Non-Contributory",
    ].filter(Boolean).join(", ") || "None specified"],
    ["Special instructions", request.notes || "None"],
  ]

  const html = `<!doctype html>
<html>
  <body style="font-family:Arial,sans-serif;color:#0f172a;line-height:1.5">
    <h2>Customer COI request for review</h2>
    <p>This request is routed to the service inbox for review. No email was sent to the certificate holder or requested CC recipients.</p>
    <table cellpadding="6" cellspacing="0" style="border-collapse:collapse">
      ${rows.map(([label, value]) => `<tr><th align="left" style="vertical-align:top">${escapeEmailHtml(label)}</th><td>${escapeEmailHtml(value)}</td></tr>`).join("")}
    </table>
    <p>Request reference: ${escapeEmailHtml(request.id)}</p>
  </body>
</html>`

  try {
    return await postEmailRequest(
      {
        to: [recipient],
        subject: `[Customer COI Request] ${request.holderName} — ${request.jobSiteName}`,
        html,
      },
      "[sendCustomerCoiRequestToServiceInbox]"
    )
  } catch (err) {
    console.error("[sendCustomerCoiRequestToServiceInbox] Failed to route request:", err)
    return false
  }
}

/**
 * Dispatches a real branded email with attached PDF (or .ics invite for meetings) to recipients
 */
export async function sendBrandedAuditEmail(
  submission: SubmissionRecord,
  jobSite?: JobSite
): Promise<boolean> {
  try {
    const cleanTitle = submission.title.includes(submission.jobSiteName)
      ? submission.title
      : `${submission.title} - ${submission.jobSiteName}`

    const recipients = submission.recipients && submission.recipients.length > 0
      ? submission.recipients
      : ["service@reliableriskmgmt.com"]

    if (submission.moduleType === "schedule_meeting") {
      const dateStr = submission.data?.date || new Date().toISOString().split("T")[0]
      const timeStr = submission.data?.time || "09:30 AM"
      const format = (submission.data?.meetingFormat || "virtual") as "virtual" | "phone" | "in_person"
      const reasonLabel = submission.data?.reasonLabel || submission.data?.reason || "Broker Consultation"
      const meetingLink = submission.data?.meetingLink || ""
      const jobAddress = jobSite
        ? [jobSite.address, jobSite.cityStateZip].filter(Boolean).join(", ")
        : submission.data?.jobAddress || ""

      const icsBase64 = createMeetingIcsBase64({
        uid: submission.id,
        title: `SiteFirstCheck: ${reasonLabel} (${submission.companyName})`,
        date: dateStr,
        time: timeStr,
        durationMinutes: 30,
        format,
        location: [submission.jobSiteName, jobAddress].filter(Boolean).join(" - "),
        meetingLink,
        description: `Company: ${submission.companyName}\nRequested by: ${submission.foremanName}\nJobsite: ${submission.jobSiteName}\nNotes: ${submission.data?.notes || "None"}`,
        organizerName: "John Grace at Reliable Risk Management",
        organizerEmail: recipients[0],
        attendeeName: submission.foremanName,
        attendeeEmail: submission.foremanEmail || undefined,
      })

      const ccList = Array.from(
        new Set(
          [
            "service@reliableriskmgmt.com",
            submission.foremanEmail && submission.foremanEmail.includes("@")
              ? submission.foremanEmail
              : "",
          ].filter((e) => e && !recipients.includes(e))
        )
      )

      return await postEmailRequest(
        {
          to: recipients,
          cc: ccList.length > 0 ? ccList : undefined,
          subject: `[MEETING INVITE] ${reasonLabel} • ${dateStr} @ ${timeStr}`,
          html: generateMeetingEmailHTML(submission, jobSite),
          attachments: [
            {
              filename: `SiteFirstCheck_Meeting_${dateStr}.ics`,
              content: icsBase64,
              encoding: "base64",
              contentType: "text/calendar; charset=utf-8; method=REQUEST",
            },
          ],
        },
        "[sendBrandedAuditEmail]"
      )
    }

    const html = generateBrandedAuditEmailHTML(submission, jobSite)
    const pdfBase64 = createAuditPdfBase64(submission, jobSite)

    const ccRecipients =
      submission.moduleType === "claim_alert"
        ? undefined
        : ["service@reliableriskmgmt.com"].filter((e) => !recipients.includes(e))

    return await postEmailRequest(
      {
        to: recipients,
        cc: ccRecipients && ccRecipients.length > 0 ? ccRecipients : undefined,
        subject: `[SAFETY COMPLIANCE] ${cleanTitle}`,
        html,
        attachments: [
          {
            filename: `Signed_CalOSHA_Audit_${submission.id}.pdf`,
            content: pdfBase64,
            encoding: "base64",
            contentType: "application/pdf",
          },
        ],
      },
      "[sendBrandedAuditEmail]"
    )
  } catch (err) {
    console.error("[sendBrandedAuditEmail] Failed to send branded email with PDF:", err)
    return false
  }
}

/**
 * Dispatches a Subcontractor COI expiration / expiring-soon email alert to office staff & broker
 */
export async function sendSubcontractorCoiExpiryAlert(
  submission: SubmissionRecord,
  expiryInfo: SubCoiExpiryInfo,
  recipients: string[]
): Promise<boolean> {
  try {
    const data = submission.data || {}
    const subName = String(data.subcontractorName || submission.title || "Subcontractor")
    const carrier = String(data.carrierName || "Not recorded")
    const policyNumber = String(data.policyNumber || "Not recorded")
    const expDate = String(data.policyExpDate || "Unknown")
    const trade = String(data.trade || "Specialty Trade")
    const docUrl = data.documentUrl ? String(data.documentUrl) : ""
    const isExpired = expiryInfo.state === "expired"

    const cleanRecipients = Array.from(
      new Set(recipients.map((r) => r.trim()).filter((r) => r.includes("@")))
    )
    if (cleanRecipients.length === 0) return false

    const subjectPrefix = isExpired ? "[COI EXPIRED]" : "[COI EXPIRING SOON]"
    const subject = `${subjectPrefix} ${subName} (${expDate}) • ${submission.companyName}`

    const html = `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <tr>
      <td style="background:#0f172a;padding:22px 28px;border-bottom:3px solid ${isExpired ? "#e11d48" : "#f59e0b"};">
        <div style="color:#ffffff;font-weight:900;font-size:16px;">SiteFirst<span style="color:#fd5802;">Check</span></div>
        <div style="color:#94a3b8;font-size:11px;margin-top:4px;text-transform:uppercase;">Subcontractor COI Compliance Alert</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;">
        <div style="padding:12px 16px;border-radius:10px;background:${isExpired ? "#fff1f2" : "#fffbeb"};border:1px solid ${isExpired ? "#fecdd3" : "#fde68a"};color:${isExpired ? "#9f1239" : "#92400e"};font-size:13px;font-weight:700;margin-bottom:16px;">
          ${isExpired ? `Subcontractor COI Expired (${expDate})` : `Subcontractor COI Expiring Soon — ${expiryInfo.label} (${expDate})`}
        </div>
        <table width="100%" cellpadding="0" cellspacing="0" style="font-size:12px;color:#0f172a;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;">
          <tr><td style="padding:4px 0;color:#64748b;width:36%;">Subcontractor</td><td style="padding:4px 0;font-weight:700;">${subName}</td></tr>
          <tr><td style="padding:4px 0;color:#64748b;">Trade</td><td style="padding:4px 0;font-weight:600;">${trade}</td></tr>
          <tr><td style="padding:4px 0;color:#64748b;">Customer Company</td><td style="padding:4px 0;font-weight:600;">${submission.companyName}</td></tr>
          <tr><td style="padding:4px 0;color:#64748b;">Carrier</td><td style="padding:4px 0;font-weight:600;">${carrier}</td></tr>
          <tr><td style="padding:4px 0;color:#64748b;">Policy Number</td><td style="padding:4px 0;font-family:monospace;">${policyNumber}</td></tr>
          <tr><td style="padding:4px 0;color:#64748b;">Expiration Date</td><td style="padding:4px 0;font-weight:700;color:${isExpired ? "#dc2626" : "#d97706"};">${expDate}</td></tr>
        </table>
        ${docUrl ? `<p style="margin-top:14px;font-size:12px;"><a href="${docUrl}" style="color:#ea580c;font-weight:700;">View Current COI Document on File</a></p>` : ""}
        <p style="margin-top:16px;font-size:12px;color:#475569;">Please request or upload a renewed Certificate of Insurance in SiteFirstCheck to keep this subcontractor cleared for active jobsites.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#0f172a;color:#94a3b8;font-size:10px;text-align:center;">
        SiteFirstCheck • Broker: John Grace at Reliable Risk Management
      </td>
    </tr>
  </table>
</body>
</html>`

    return await postEmailRequest(
      {
        to: cleanRecipients,
        subject,
        html,
      },
      "[sendSubcontractorCoiExpiryAlert]"
    )
  } catch (err) {
    console.error("[sendSubcontractorCoiExpiryAlert] Failed:", err)
    return false
  }
}

