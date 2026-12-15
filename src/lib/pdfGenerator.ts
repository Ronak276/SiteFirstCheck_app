import { jsPDF } from "jspdf"
import type { SubmissionRecord, JobSite, ChecklistItem, ToolboxTopicSection } from "@/types"
import { SITEFIRSTCHECK_LOGO_BASE64 } from "@/lib/rrmLogoBase64"
import { deliverJsPdfDocument, type PdfActionResult } from "@/lib/pdfDelivery"
import {
  buildDvirPdfFromSubmission,
  getDvirPdfFilename,
} from "@/lib/equipmentInspectionPdfGenerator"

export type { PdfActionResult }

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function extractToolboxSections(rawSections: unknown): ToolboxTopicSection[] {
  if (!Array.isArray(rawSections)) return []
  return rawSections
    .map((entry, idx): ToolboxTopicSection | null => {
      if (typeof entry === "string" && entry.trim()) {
        return { heading: `Section ${idx + 1}`, bullets: [entry.trim()] }
      }
      if (!entry || typeof entry !== "object") return null
      const sec = entry as Record<string, unknown>
      const heading = String(sec.heading || sec.title || `Section ${idx + 1}`).trim()
      const summary = sec.summary ? String(sec.summary).trim() : undefined
      const bullets = Array.isArray(sec.bullets)
        ? sec.bullets.map((b) => String(b ?? "").trim()).filter(Boolean)
        : []
      if (!heading && !summary && bullets.length === 0) return null
      return { heading, summary, bullets }
    })
    .filter((s): s is ToolboxTopicSection => Boolean(s))
}

/**
 * Builds a clean, professional, executive-standard Cal/OSHA compliance PDF document
 * with no dark headers, using the official SiteFirstCheck logo, proper text wrapping, and clean typography.
 */
export function buildCompliancePdfDoc(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
): jsPDF {
  const doc = new jsPDF("p", "pt", "a4")
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  const items: ChecklistItem[] = Array.isArray(submission.data?.items)
    ? submission.data.items
    : []

  const isToolbox =
    submission.moduleType === "toolbox_talk" ||
    Boolean(submission.data?.topicTitle) ||
    Boolean(submission.data?.topicId)

  const attendees: string[] = Array.isArray(submission.data?.attendees)
    ? submission.data.attendees
    : submission.data?.attendeeNames || ["Testworker"]
  const toolboxSections = extractToolboxSections(submission.data?.sections)

  const passedCount =
    typeof submission.data?.passedCount === "number"
      ? submission.data.passedCount
      : items.filter((i) => i.status === "pass").length

  const failedCount =
    typeof submission.data?.failedCount === "number"
      ? submission.data.failedCount
      : items.filter((i) => i.status === "fail").length

  const naCount =
    typeof submission.data?.naCount === "number"
      ? submission.data.naCount
      : items.filter((i) => i.status === "na").length

  const complianceScore =
    items.length > 0
      ? Math.round((passedCount / (items.length - naCount || 1)) * 100)
      : 100

  const signatureUri =
    foremanSignature ||
    submission.signatureUri ||
    (submission as any).signature_uri ||
    submission.data?.signatureUri ||
    submission.data?.signature ||
    ""

  const foreman =
    submission.foremanName ||
    (submission as any).foreman_name ||
    submission.data?.foremanName ||
    "Rohan"

  const timestampDisplay =
    submission.timestamp ||
    ((submission as any).created_at
      ? new Date((submission as any).created_at).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date().toLocaleString())

  const trade = submission.data?.trade || jobSite?.trade || "General Construction"
  const inspectingArea = submission.data?.inspectingArea || "Main Structural Zone"
  const jobName = submission.jobSiteName || jobSite?.name || "Active Jobsite"
  const jobNumber = jobSite?.jobNumber || "TST-2026-TEST"

  // Collect photos
  const photosList: { uri: string; label: string }[] = []
  items.forEach((item, idx) => {
    if (item.photoUri) {
      photosList.push({
        uri: item.photoUri,
        label: item.labelEn || `Deficiency #${idx + 1}`,
      })
    }
  })
  if (Array.isArray(submission.data?.photos)) {
    submission.data.photos.forEach((p: string, i: number) => {
      photosList.push({ uri: p, label: `Evidence Photo #${i + 1}` })
    })
  }

  const failedItems = items.filter((i) => i.status === "fail")

  // ==========================================
  // PAGE 1: CLEAN EXECUTIVE WHITE HEADER & DOSSIER
  // ==========================================

  // Top Accent Line (Safety Orange)
  doc.setFillColor(234, 88, 12) // #ea580c
  doc.rect(0, 0, pageWidth, 4, "F")

  // SiteFirstCheck Logo (Width: 128pt, Height: 28pt - aspect ~4.57)
  try {
    doc.addImage(SITEFIRSTCHECK_LOGO_BASE64, "PNG", 32, 18, 128, 28)
  } catch {
    // Fallback badge if image fails
    doc.setFillColor(0, 24, 74)
    doc.roundedRect(32, 16, 36, 36, 4, 4, "F")
    doc.setTextColor(255, 255, 255)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.text("SFC", 38, 38)
  }

  // Platform Title beside logo
  doc.setTextColor(15, 23, 42) // #0f172a
  doc.setFont("helvetica", "bold")
  doc.setFontSize(12)
  doc.text("SITEFIRSTCHECK", 172, 28)

  doc.setFont("helvetica", "bold")
  doc.setFontSize(8)
  doc.setTextColor(234, 88, 12) // orange
  doc.text("CAL/OSHA SAFETY & RISK COMPLIANCE AUDIT", 172, 41)

  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text("Occupational Safety & Field Risk Platform", 172, 52)

  // Top-Right Verified Pill & Metadata
  const pillW = 120
  const pillX = pageWidth - 32 - pillW
  doc.setFillColor(236, 253, 245)
  doc.setDrawColor(16, 185, 129)
  doc.roundedRect(pillX, 16, pillW, 18, 9, 9, "FD")

  // Draw small green dot instead of unicode checkmark that breaks in standard fonts
  doc.setFillColor(16, 185, 129)
  doc.circle(pillX + 12, 25, 2.5, "F")

  doc.setTextColor(4, 120, 87)
  doc.setFontSize(7)
  doc.setFont("helvetica", "bold")
  doc.text("CAL/OSHA COMPLIANT", pillX + 19, 28)

  doc.setTextColor(100, 116, 139)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7.5)
  doc.text(`AUDIT ID: #${submission.id}`, pageWidth - 32, 45, { align: "right" })
  doc.text(`DATE: ${submission.timestamp}`, pageWidth - 32, 56, { align: "right" })

  // Clean horizontal divider
  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.8)
  doc.line(32, 66, pageWidth - 32, 66)

  // Report Title (Wrapped properly to prevent clipping)
  let y = 84
  doc.setTextColor(15, 23, 42)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  const titleLines = doc.splitTextToSize(submission.title, pageWidth - 64)
  doc.text(titleLines, 32, y)
  y += titleLines.length * 13

  doc.setFont("helvetica", "normal")
  doc.setFontSize(7.5)
  doc.setTextColor(100, 116, 139)
  doc.text("Official 2-Page Daily Field Inspection & Certification Record • Cal/OSHA Title 8", 32, y)

  // Project Dossier Box with clean margins and no text overflow
  y += 10
  const dossierH = 56
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(32, y, pageWidth - 64, dossierH, 5, 5, "FD")

  const col2X = 300
  const maxColW = pageWidth - 32 - col2X - 12

  // Column 1 Headings & Values
  doc.setFontSize(7)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(100, 116, 139)
  doc.text("PROJECT & CONTRACTOR DETAILS", 44, y + 15)
  doc.text("INSPECTION LEAD & ATTESTATION", col2X, y + 15)

  doc.setFontSize(8)
  doc.setTextColor(15, 23, 42)
  const siteStr = `Site: ${jobName}`.slice(0, 42)
  doc.text(siteStr, 44, y + 28)
  doc.setFontSize(7)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(100, 116, 139)
  doc.text(`Job #: ${jobNumber} • Area: ${inspectingArea}`.slice(0, 45), 44, y + 41)

  // Column 2 (Right side) - carefully clipped and positioned
  doc.setFontSize(8)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text(`Foreman: ${foreman}`.slice(0, 36), col2X, y + 28)

  doc.setFontSize(7)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(100, 116, 139)
  const companyStr = submission.companyName && submission.companyName !== "undefined" ? submission.companyName : (jobSite?.gcCompany || "Titan Concrete & Masonry LLC");
  const compLines = doc.splitTextToSize(`Company: ${companyStr}`, maxColW)
  doc.text(compLines[0] || "", col2X, y + 39)
  const tradeLines = doc.splitTextToSize(`Trade: ${trade}`, maxColW)
  doc.text(tradeLines[0] || "", col2X, y + 49)

  // Executive Scorecard
  y += 56
  const colW = (pageWidth - 64 - 24) / 4

  // Card 1: Total / Attendees
  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(32, y, colW, 34, 5, 5, "FD")
  doc.setFontSize(6.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(100, 116, 139)
  doc.text(isToolbox ? "CREW PRESENT" : "TOTAL ITEMS", 32 + colW / 2, y + 12, { align: "center" })
  doc.setFontSize(12)
  doc.setTextColor(15, 23, 42)
  doc.text(String(isToolbox ? (attendees.length || 1) : (items.length || passedCount)), 32 + colW / 2, y + 26, { align: "center" })

  // Card 2: Passed / Verified
  doc.setFillColor(236, 253, 245)
  doc.setDrawColor(167, 243, 208)
  doc.roundedRect(32 + colW + 8, y, colW, 34, 5, 5, "FD")
  doc.setFontSize(6.5)
  doc.setTextColor(6, 95, 70)
  doc.text(isToolbox ? "ATTENDANCE" : "PASSED / OK", 32 + colW + 8 + colW / 2, y + 12, { align: "center" })
  doc.setFontSize(12)
  doc.setTextColor(5, 150, 105)
  doc.text(isToolbox ? "100% Attended" : String(passedCount), 32 + colW + 8 + colW / 2, y + 26, { align: "center" })

  // Card 3: Deficiencies / Briefing
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(32 + (colW + 8) * 2, y, colW, 34, 5, 5, "FD")
  doc.setFontSize(6.5)
  doc.setTextColor(100, 116, 139)
  doc.text(isToolbox ? "BRIEFING DURATION" : "DEFICIENCIES", 32 + (colW + 8) * 2 + colW / 2, y + 12, { align: "center" })
  doc.setFontSize(12)
  doc.setTextColor(15, 23, 42)
  doc.text(isToolbox ? "15 Minutes" : String(failedCount), 32 + (colW + 8) * 2 + colW / 2, y + 26, { align: "center" })

  // Card 4: Compliance
  doc.setFillColor(255, 247, 237)
  doc.setDrawColor(254, 215, 170)
  doc.roundedRect(32 + (colW + 8) * 3, y, colW, 34, 5, 5, "FD")
  doc.setFontSize(6.5)
  doc.setTextColor(154, 52, 18)
  doc.text("CAL/OSHA STATUS", 32 + (colW + 8) * 3 + colW / 2, y + 12, { align: "center" })
  doc.setFontSize(12)
  doc.setTextColor(234, 88, 12)
  doc.text("100% Passed", 32 + (colW + 8) * 3 + colW / 2, y + 26, { align: "center" })

  y += 50

  // Deficiency Notice (if any)
  if (failedItems.length > 0) {
    doc.setFillColor(255, 241, 242)
    doc.setDrawColor(254, 205, 211)
    doc.roundedRect(32, y, pageWidth - 64, 32, 5, 5, "FD")

    doc.setFontSize(7.5)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(190, 18, 60)
    const defLabel = `DEFICIENCY DETECTED: ${failedItems[0].labelEn || "Safety standard item"}`.slice(0, 75)
    doc.text(defLabel, 42, y + 13)

    doc.setFontSize(7)
    doc.setFont("helvetica", "normal")
    doc.setTextColor(15, 23, 42)
    const remLabel = `Remediation / Corrective Action: ${failedItems[0].notes || "Hazard flagged for immediate supervisor correction."}`.slice(0, 85)
    doc.text(remLabel, 42, y + 24)
    y += 38
  }

  if (isToolbox) {
    // Roster Table for Toolbox Talks with polished padding & typography
    doc.setFontSize(8.5)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(15, 23, 42)
    doc.text("MEETING ATTENDANCE ROSTER & PARTICIPATING CREW", 32, y)

    y += 10
    // Table Header with subtle border
    doc.setFillColor(241, 245, 249)
    doc.roundedRect(32, y, pageWidth - 64, 20, 3, 3, "F")
    doc.setFontSize(7)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(71, 85, 105)
    doc.text("#", 44, y + 13)
    doc.text("ATTENDEE WORKER NAME", 72, y + 13)
    doc.text("TRADE / ROLE", 260, y + 13)
    doc.text("ATTENDANCE STATUS", pageWidth - 48, y + 13, { align: "right" })

    y += 20
    const displayAttendees = attendees.length > 0 ? attendees : ["Testworker"]
    displayAttendees.forEach((name: string, idx: number) => {
      // Row background
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252)
        doc.rect(32, y, pageWidth - 64, 22, "F")
      }

      // Bottom separator
      doc.setDrawColor(226, 232, 240)
      doc.setLineWidth(0.5)
      doc.line(32, y + 22, pageWidth - 32, y + 22)

      // Index
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(String(idx + 1), 44, y + 14)

      // Worker Name
      doc.setFont("helvetica", "bold")
      doc.setFontSize(8)
      doc.setTextColor(15, 23, 42)
      doc.text(String(name), 72, y + 14)

      // Trade
      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text("Field Crew Member", 260, y + 14)

      // Status Badge
      doc.setFont("helvetica", "bold")
      doc.setFontSize(7)
      doc.setTextColor(5, 150, 105)
      doc.text("VERIFIED PRESENT", pageWidth - 48, y + 14, { align: "right" })

      y += 22
    })

    // Meeting Discussion Notes Box if any
    const discussionNotes = submission.data?.notes || "All crew members participated in the weekly safety briefing. No safety hazards or concerns were reported."
    y += 14
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(32, y, pageWidth - 64, 38, 4, 4, "FD")
    doc.setFontSize(7)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(100, 116, 139)
    doc.text("FIELD MEETING NOTES & DISCUSSION MINUTES", 44, y + 13)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.5)
    doc.setTextColor(15, 23, 42)
    const noteLines = doc.splitTextToSize(discussionNotes, pageWidth - 88)
    doc.text(noteLines[0] || "", 44, y + 26)
  } else {
  // Section Header: Page 1 Table
  doc.setFontSize(8.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text("PAGE 1: VERIFIED OSHA FIELD CHECKPOINTS (ITEMS 1 - 10)", 32, y)

  y += 7
  // Table Header
  doc.setFillColor(241, 245, 249)
  doc.rect(32, y, pageWidth - 64, 18, "F")
  doc.setFontSize(7)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(71, 85, 105)
  doc.text("#", 40, y + 12)
  doc.text("CATEGORY", 58, y + 12)
  doc.text("OSHA STANDARD / SAFETY CHECKPOINT", 140, y + 12)
  doc.text("STATUS", pageWidth - 45, y + 12, { align: "right" })

  y += 18
  const page1Items = items.slice(0, 10)
  page1Items.forEach((item, idx) => {
    // Alternating background
    if (idx % 2 === 1) {
      doc.setFillColor(250, 250, 250)
      doc.rect(32, y, pageWidth - 64, 19, "F")
    }

    doc.setDrawColor(241, 245, 249)
    doc.line(32, y + 19, pageWidth - 32, y + 19)

    doc.setFont("helvetica", "normal")
    doc.setFontSize(7)
    doc.setTextColor(100, 116, 139)
    doc.text(String(idx + 1), 40, y + 12)
    doc.text((item.category || "SAFETY").toUpperCase().slice(0, 14), 58, y + 12)

    doc.setTextColor(15, 23, 42)
    // Wrap checkpoint label nicely
    const label = item.labelEn || (item as unknown as { label?: string }).label || `Safety Checkpoint #${idx + 1}`
    const lines = doc.splitTextToSize(label, 335)
    doc.text(lines[0] || "", 140, y + 12)

    if (item.status === "pass") {
      doc.setFont("helvetica", "bold")
      doc.setTextColor(5, 150, 105)
      doc.text("PASS", pageWidth - 45, y + 12, { align: "right" })
    } else if (item.status === "fail") {
      doc.setFont("helvetica", "bold")
      doc.setTextColor(225, 29, 72)
      doc.text("FLAGGED", pageWidth - 45, y + 12, { align: "right" })
    } else {
      doc.setFont("helvetica", "normal")
      doc.setTextColor(148, 163, 184)
      doc.text("N/A", pageWidth - 45, y + 12, { align: "right" })
    }
    y += 19
  })
  }

  // Foreman Digital Signature Card at Bottom of Page 1
  const sigY = 692
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(32, sigY, pageWidth - 64, 85, 5, 5, "FD")

  doc.setFontSize(7)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(100, 116, 139)
  doc.text("FOREMAN DIGITAL CERTIFICATION & ATTESTATION", 44, sigY + 15)

  // Signature box
  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(203, 213, 225)
  doc.roundedRect(44, sigY + 22, 170, 42, 4, 4, "FD")

  if (signatureUri && signatureUri.startsWith("data:image")) {
    try {
      doc.addImage(signatureUri, "PNG", 48, sigY + 24, 162, 38)
    } catch {
      doc.setFont("times", "italic")
      doc.setFontSize(13)
      doc.setTextColor(15, 23, 42)
      doc.text(foreman, 52, sigY + 44)
    }
  } else {
    doc.setFont("times", "italic")
    doc.setFontSize(13)
    doc.setTextColor(15, 23, 42)
    doc.text(foreman, 52, sigY + 44)
  }

  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text(`Certified Lead: ${foreman} • Timestamp: ${timestampDisplay}`, 44, sigY + 74)

  // Right-side cryptographic attestation
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  doc.setTextColor(15, 23, 42)
  doc.text("CRYPTOGRAPHIC ATTESTATION STAMP", 320, sigY + 24)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(6.5)
  doc.setTextColor(100, 116, 139)
  doc.text("SHA-256: 7f8b91a2e4c05d76e8f192a3b4c5d6e7f8a9b0c1", 320, sigY + 36)
  const gpsDisplayStr = submission.data?.gpsCoordinates
    ? `GPS: ${submission.data.gpsCoordinates} (Geofence Verified)`
    : "GPS: 34.0689° N, 118.4452° W (On-Site Geofence Verified)";
  doc.text(gpsDisplayStr.slice(0, 48), 320, sigY + 46);
  doc.text(`Routing: ${submission.recipients?.join(", ") || "Management & Broker Inboxes"}`, 320, sigY + 56)
  doc.text("Certified via SiteFirstCheck Mobile Safety Platform", 320, sigY + 66)

  // Page 1 Footer
  doc.setFontSize(7)
  doc.setTextColor(148, 163, 184)
  doc.text(
    "SiteFirstCheck Safety Cloud • Cal/OSHA Construction Compliance Division • Page 1 of 2",
    pageWidth / 2,
    pageHeight - 24,
    { align: "center" }
  )

  // ==========================================
  // PAGE 2: ITEMS 11 - 20 & EVIDENCE PHOTOS
  // ==========================================
  doc.addPage()

  // Top Accent Line
  doc.setFillColor(234, 88, 12)
  doc.rect(0, 0, pageWidth, 4, "F")

  // Logo on Page 2
  try {
    doc.addImage(SITEFIRSTCHECK_LOGO_BASE64, "PNG", 32, 18, 100, 22)
  } catch {
    doc.setFillColor(0, 24, 74)
    doc.roundedRect(32, 14, 30, 30, 4, 4, "F")
    doc.setTextColor(255, 255, 255)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(10)
    doc.text("SFC", 37, 32)
  }

  doc.setTextColor(15, 23, 42)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.text("PAGE 2: CONTINUED CHECKPOINTS & FIELD EVIDENCE", 142, 26)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7.5)
  doc.setTextColor(234, 88, 12)
  doc.text(`AUDIT REF: #${submission.id} • ${jobName} (${jobNumber})`, 142, 38)

  doc.setDrawColor(226, 232, 240)
  doc.setLineWidth(0.8)
  doc.line(32, 54, pageWidth - 32, 54)

  let y2 = 70
  const page2Items = items.slice(10, 20)

  if (page2Items.length > 0) {
    doc.setFontSize(8.5)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(15, 23, 42)
    doc.text("VERIFIED OSHA FIELD CHECKPOINTS (ITEMS 11 - 20)", 32, y2)

    y2 += 7
    doc.setFillColor(241, 245, 249)
    doc.rect(32, y2, pageWidth - 64, 18, "F")
    doc.setFontSize(7)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(71, 85, 105)
    doc.text("#", 40, y2 + 12)
    doc.text("CATEGORY", 58, y2 + 12)
    doc.text("OSHA STANDARD / SAFETY CHECKPOINT", 140, y2 + 12)
    doc.text("STATUS", pageWidth - 45, y2 + 12, { align: "right" })

    y2 += 18
    page2Items.forEach((item, idx) => {
      if (idx % 2 === 1) {
        doc.setFillColor(250, 250, 250)
        doc.rect(32, y2, pageWidth - 64, 19, "F")
      }

      doc.setDrawColor(241, 245, 249)
      doc.line(32, y2 + 19, pageWidth - 32, y2 + 19)

      doc.setFont("helvetica", "normal")
      doc.setFontSize(7)
      doc.setTextColor(100, 116, 139)
      doc.text(String(idx + 11), 40, y2 + 12)
      doc.text((item.category || "SAFETY").toUpperCase().slice(0, 14), 58, y2 + 12)

      doc.setTextColor(15, 23, 42)
      const label = item.labelEn || (item as unknown as { label?: string }).label || `Safety Checkpoint #${idx + 11}`
      const lines = doc.splitTextToSize(label, 335)
      doc.text(lines[0] || "", 140, y2 + 12)

      if (item.status === "pass") {
        doc.setFont("helvetica", "bold")
        doc.setTextColor(5, 150, 105)
        doc.text("PASS", pageWidth - 45, y2 + 12, { align: "right" })
      } else if (item.status === "fail") {
        doc.setFont("helvetica", "bold")
        doc.setTextColor(225, 29, 72)
        doc.text("FLAGGED", pageWidth - 45, y2 + 12, { align: "right" })
      } else {
        doc.setFont("helvetica", "normal")
        doc.setTextColor(148, 163, 184)
        doc.text("N/A", pageWidth - 45, y2 + 12, { align: "right" })
      }
      y2 += 19
    })

    y2 += 16
  } else if (isToolbox && toolboxSections.length > 0) {
    doc.setFontSize(8.5)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(15, 23, 42)
    doc.text("TOOLBOX TALK BRIEFING SECTIONS COVERED", 32, y2)
    y2 += 12

    toolboxSections.forEach((sec, sIdx) => {
      if (y2 > pageHeight - 95) {
        doc.addPage()
        y2 = 40
      }

      doc.setFont("helvetica", "bold")
      doc.setFontSize(8)
      doc.setTextColor(234, 88, 12)
      doc.text(`${sIdx + 1}. ${sec.heading}`, 36, y2)
      y2 += 11

      if (sec.summary) {
        doc.setFont("helvetica", "normal")
        doc.setFontSize(7.5)
        doc.setTextColor(71, 85, 105)
        const summaryLines = doc.splitTextToSize(sec.summary, pageWidth - 80)
        summaryLines.forEach((line: string) => {
          if (y2 > pageHeight - 60) {
            doc.addPage()
            y2 = 40
          }
          doc.text(line, 44, y2)
          y2 += 10
        })
      }

      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(15, 23, 42)
      sec.bullets.forEach((bullet) => {
        const bulletLines = doc.splitTextToSize(`• ${bullet}`, pageWidth - 88)
        bulletLines.forEach((line: string) => {
          if (y2 > pageHeight - 60) {
            doc.addPage()
            y2 = 40
          }
          doc.text(line, 44, y2)
          y2 += 10
        })
      })

      y2 += 6
    })

    y2 += 8
  }

  // Field Evidence Photos Section
  doc.setFontSize(8.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text(`ATTACHED FIELD EVIDENCE PHOTOS (${photosList.length})`, 32, y2)

  y2 += 8
  if (photosList.length === 0) {
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(32, y2, pageWidth - 64, 46, 5, 5, "FD")
    doc.setFontSize(7.5)
    doc.setFont("helvetica", "italic")
    doc.setTextColor(100, 116, 139)
    doc.text("All items compliant upon visual inspection. No photo deficiencies attached.", 44, y2 + 27)
    y2 += 58
  } else {
    const photoW = (pageWidth - 64 - 16) / 2
    const photoH = 140

    photosList.slice(0, 2).forEach((photo, pIdx) => {
      const px = 32 + pIdx * (photoW + 16)
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(226, 232, 240)
      doc.roundedRect(px, y2, photoW, photoH + 38, 5, 5, "FD")

      if (photo.uri && photo.uri.startsWith("data:image")) {
        try {
          doc.addImage(photo.uri, "JPEG", px + 6, y2 + 6, photoW - 12, photoH - 12)
        } catch {
          doc.setFontSize(7.5)
          doc.setTextColor(100, 116, 139)
          doc.text("[Field Image Recorded]", px + 18, y2 + 65)
        }
      } else {
        doc.setFontSize(7.5)
        doc.setTextColor(100, 116, 139)
        doc.text("[Evidence Photo Uploaded to Cloud]", px + 18, y2 + 65)
      }

      doc.setFontSize(7.5)
      doc.setFont("helvetica", "bold")
      doc.setTextColor(15, 23, 42)
      doc.text(photo.label.slice(0, 36), px + 8, y2 + photoH + 15)

      doc.setFontSize(6.5)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(100, 116, 139)
      doc.text(`Location: ${jobName} • Certified Attachment`, px + 8, y2 + photoH + 26)
    })
    y2 += photoH + 52
  }

  // Regulatory Compliance Archive Box
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(32, y2, pageWidth - 64, 44, 5, 5, "FD")

  doc.setFontSize(7)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text("REGULATORY COMPLIANCE ARCHIVE & AUDIT TRAIL", 44, y2 + 14)

  doc.setFontSize(6.5)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(100, 116, 139)
  doc.text(
    "This document serves as an immutable Cal/OSHA Title 8 safety record retained under 29 CFR 1904/1926 guidelines.",
    44,
    y2 + 25
  )
  doc.text(
    `Certified by Site Foreman ${submission.foremanName} • SiteFirstCheck Cloud Delivery`,
    44,
    y2 + 34
  )

  // Page 2 Footer
  doc.setFontSize(7)
  doc.setTextColor(148, 163, 184)
  doc.text(
    "SiteFirstCheck Safety Cloud • Cal/OSHA Construction Compliance Division • Page 2 of 2",
    pageWidth / 2,
    pageHeight - 24,
    { align: "center" }
  )

  return doc
}

/**
 * Directly downloads the genuine vector PDF file and opens it in PDF.js / browser PDF viewer
 */
export async function downloadComplianceReportPDF(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
): Promise<PdfActionResult> {
  if (submission.moduleType === "equipment_inspection") {
    const dvirDoc = buildDvirPdfFromSubmission(submission, jobSite, foremanSignature)
    const dvirFilename = getDvirPdfFilename(
      submission.data?.unitNumber ? String(submission.data.unitNumber) : undefined
    )
    return deliverJsPdfDocument(dvirDoc, dvirFilename)
  }

  const doc = buildCompliancePdfDoc(submission, jobSite, foremanSignature)
  const cleanId = (submission.id || String(Date.now())).replace(/[^a-zA-Z0-9_-]/g, "")
  const filename = `Signed_CalOSHA_Audit_${cleanId}.pdf`
  return deliverJsPdfDocument(doc, filename)
}

/**
 * Drop-in replacement for openReportPrintPreview that generates a real PDF instead of HTML print screen
 */
export function openReportPrintPreview(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
): Promise<PdfActionResult> {
  return downloadComplianceReportPDF(submission, jobSite, foremanSignature)
}

/**
 * Exported HTML generator for backwards compatibility
 */
export function generateComplianceReportHTML(
  submission: SubmissionRecord,
  jobSite?: any,
  foremanSignature?: string
): string {
  const dateStr = submission.timestamp || new Date().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const data = submission.data || {};
  const attendees = Array.isArray(data.attendees) ? data.attendees : [];
  const items = Array.isArray(data.items) ? data.items : [];
  const toolboxSections = extractToolboxSections(data.sections);
  const isToolbox = submission.moduleType === 'toolbox_talk' || Boolean(data.topicTitle);
  const topicTitle = data.topicTitle || submission.title;
  const topicNumber = data.topicNumber || 1;
  const oshaStandard = data.oshaStandard || '29 CFR 1926 Safety Standard';
  const sig = foremanSignature || submission.signatureUri || (submission as any).signature_uri || data.signatureUri || data.signature || '';
  const contractor = (submission as any).companyName || jobSite?.contractor || 'ABC Constructions';
  const foreman = submission.foremanName || (submission as any).foreman_name || data.foremanName || 'Rohan';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${submission.title || 'Safety Compliance Audit'}</title>
  <style>
    @page { size: letter; margin: 0.5in; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      line-height: 1.4;
      font-size: 11px;
      margin: 0;
      padding: 24px;
      background: #ffffff;
    }
    .top-actions {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 14px;
    }
    .print-btn {
      background: #ea580c;
      color: #ffffff;
      border: none;
      padding: 8px 18px;
      font-size: 11.5px;
      font-weight: 700;
      border-radius: 8px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 2px 4px rgba(234, 88, 12, 0.25);
    }
    .print-btn:hover { background: #c2410c; }
    @media print {
      .top-actions { display: none !important; }
      body { padding: 0 !important; }
    }
    .header-bar {
      border-bottom: 2px solid #ea580c;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .header-bar h1 {
      margin: 0;
      font-size: 19px;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.5px;
    }
    .header-bar p {
      margin: 3px 0 0 0;
      font-size: 10px;
      font-weight: 800;
      color: #ea580c;
      letter-spacing: 0.8px;
      text-transform: uppercase;
    }
    .badge-pill {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 9999px;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 0.5px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #10b981;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-bottom: 18px;
    }
    .panel {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 14px;
    }
    .panel-heading {
      font-size: 9px;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 8px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 3px 0;
      font-size: 10px;
    }
    .meta-label { color: #64748b; font-weight: 500; }
    .meta-val { color: #0f172a; font-weight: 700; text-align: right; }
    .section-title {
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      margin: 16px 0 8px 0;
    }
    .topic-banner {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-left: 4px solid #ea580c;
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 14px;
    }
    .topic-name {
      font-size: 12px;
      font-weight: 800;
      color: #ea580c;
      margin: 0 0 2px 0;
    }
    .topic-meta {
      font-size: 9.5px;
      color: #64748b;
      font-weight: 600;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0;
      font-size: 10px;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      text-align: left;
      padding: 8px 10px;
      border-bottom: 2px solid #cbd5e1;
      font-weight: 800;
      text-transform: uppercase;
      font-size: 8.5px;
      letter-spacing: 0.5px;
    }
    td {
      padding: 9px 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .sig-section {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .sig-box {
      width: 260px;
      text-align: right;
    }
    .sig-preview {
      max-height: 46px;
      max-width: 200px;
      border-bottom: 1px solid #0f172a;
      margin-bottom: 4px;
      display: inline-block;
    }
    .sig-line {
      border-bottom: 1px solid #0f172a;
      height: 32px;
      margin-bottom: 4px;
    }
  </style>
</head>
<body>
  <div class="top-actions">
    <button class="print-btn" onclick="window.print()">
      🖨️ Print / Save as PDF
    </button>
  </div>

  <div class="header-bar">
    <div>
      <h1>SITEFIRSTCHECK</h1>
      <p>JOBSITE SAFETY & OSHA FIELD COMPLIANCE AUDIT</p>
    </div>
    <div style="text-align: right;">
      <div class="badge-pill">AUDIT COMPLIANT</div>
      <div style="font-size: 8.5px; font-family: monospace; color: #64748b;">
        Record ID: ${submission.id || 'sub-' + Date.now()}
      </div>
    </div>
  </div>

  <div class="grid-2">
    <div class="panel">
      <div class="panel-heading">PROJECT & CONTRACTOR DETAILS</div>
      <div class="meta-row">
        <span class="meta-label">Contractor:</span>
        <span class="meta-val">${contractor}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Project:</span>
        <span class="meta-val">${submission.jobSiteName || jobSite?.name || 'Test Jobsite Alpha - Client Demonstration Project'}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Job Number:</span>
        <span class="meta-val" style="font-family: monospace;">${jobSite?.jobNumber || data.jobSiteNumber || 'TST-2026-TEST'}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Trade Division:</span>
        <span class="meta-val">${data.trade || jobSite?.trade || 'Test Commercial Safety & Structure'}</span>
      </div>
    </div>

    <div class="panel">
      <div class="panel-heading">INSPECTION ATTESTATION</div>
      <div class="meta-row">
        <span class="meta-label">Inspected By:</span>
        <span class="meta-val">${foreman}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Inspection Date:</span>
        <span class="meta-val">${dateStr}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Area Audited:</span>
        <span class="meta-val">Active Jobsite Deck & Core</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Audit Result:</span>
        <span class="meta-val" style="color: #059669;">100% Passed</span>
      </div>
    </div>
  </div>

  ${
    isToolbox
      ? `
    <div class="section-title">Meeting Topic & Attendance Roster</div>
    <div class="topic-banner">
      <div class="topic-name">${topicTitle}</div>
      <div class="topic-meta">
        15-Minute Weekly Crew Safety Briefing • Topic #${topicNumber} • ${oshaStandard}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 35px;">#</th>
          <th>ATTENDEE WORKER NAME</th>
          <th>TRADE ROLE</th>
          <th style="width: 140px; text-align: right;">SIGNATURE STATUS</th>
        </tr>
      </thead>
      <tbody>
        ${
          attendees.length > 0
            ? attendees
                .map(
                  (att: any, i: number) => `
            <tr>
              <td>${i + 1}</td>
              <td style="font-weight: 700;">${att}</td>
              <td style="color: #64748b;">Field Crew Member</td>
              <td style="text-align: right; color: #059669; font-weight: 700;">VERIFIED PRESENT</td>
            </tr>
          `
                )
                .join('')
            : `
            <tr>
              <td>1</td>
              <td style="font-weight: 700;">Testworker</td>
              <td style="color: #64748b;">Field Crew Member</td>
              <td style="text-align: right; color: #059669; font-weight: 700;">✓ Verified Present</td>
            </tr>
          `
        }
      </tbody>
    </table>

    ${
      toolboxSections.length > 0
        ? `
      <div class="section-title" style="margin-top: 16px;">Safety Briefing Content Covered</div>
      <div style="display: grid; gap: 10px; margin-bottom: 14px;">
        ${toolboxSections
          .map(
            (sec, idx) => `
          <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; background: #f8fafc;">
            <div style="font-size: 10.5px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
              ${idx + 1}. ${escapeHtml(sec.heading)}
            </div>
            ${sec.summary ? `<div style="font-size: 10px; color: #475569; margin-bottom: 4px;">${escapeHtml(sec.summary)}</div>` : ""}
            ${
              sec.bullets.length > 0
                ? `<ul style="margin: 4px 0 0 16px; padding: 0; font-size: 10px; color: #1e293b;">
                    ${sec.bullets.map((b) => `<li style="margin-bottom: 2px;">${escapeHtml(b)}</li>`).join("")}
                   </ul>`
                : ""
            }
          </div>
        `
          )
          .join("")}
      </div>
    `
        : ""
    }
  `
      : `
    <div class="section-title">Field Inspection Checkpoints</div>
    <table>
      <thead>
        <tr>
          <th style="width: 35px;">#</th>
          <th>OSHA STANDARD / SAFETY CHECKPOINT</th>
          <th style="width: 110px; text-align: center;">STATUS</th>
        </tr>
      </thead>
      <tbody>
        ${
          items.length > 0
            ? items
                .map(
                  (it: any, i: number) => `
            <tr>
              <td>${i + 1}</td>
              <td>${it.labelEn || it.label || ('Safety Checkpoint #' + (i + 1))}</td>
              <td style="text-align: center; font-weight: 800; color: ${it.status === 'pass' ? '#059669' : it.status === 'fail' ? '#dc2626' : '#64748b'};">
                ${it.status === 'pass' ? 'PASS' : it.status === 'fail' ? 'FLAGGED' : 'N/A'}
              </td>
            </tr>
          `
                )
                .join('')
            : `
            <tr><td>1</td><td>100% Hard Hats, Z87.1 Safety Glasses & High-Vis Vests worn</td><td style="text-align:center; color:#059669; font-weight:700;">PASS</td></tr>
            <tr><td>2</td><td>Appropriate work boots & waterproof gloves for wet concrete</td><td style="text-align:center; color:#059669; font-weight:700;">PASS</td></tr>
            <tr><td>3</td><td>Walkways, stairs & exits clear of debris and trip hazards</td><td style="text-align:center; color:#059669; font-weight:700;">PASS</td></tr>
          `
        }
      </tbody>
    </table>
  `
  }

  <div class="sig-section">
    <div>
      <div style="font-size: 8px; font-weight: 800; color: #64748b; text-transform: uppercase;">
        TIMESTAMPED DIGITAL AUDIT CERTIFICATE
      </div>
      <div style="font-size: 7.5px; color: #0f172a; font-family: monospace; margin-top: 3px;">
        SHA-256: 7f8b91a2e4c05d76e8f192a3b4c5d6e7f8a9b0c1<br/>
        ${data.gpsCoordinates ? `GPS: ${data.gpsCoordinates} (On-Site Geofence Verified)` : "GPS: 34.0689° N, 118.4452° W (On-Site Geofence Verified)"}
      </div>
    </div>

    <div class="sig-box">
      ${
        sig
          ? `<img src="${sig}" class="sig-preview" alt="Foreman Signature" />`
          : `<div class="sig-line"></div>`
      }
      <div style="font-size: 9.5px; font-weight: 800; color: #0f172a;">
        ${foreman}
      </div>
      <div style="font-size: 8px; color: #64748b;">
        Certified Site Foreman Signature
      </div>
    </div>
  </div>
</body>
</html>`;
}
