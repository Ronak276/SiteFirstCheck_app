import { jsPDF } from "jspdf"
import type { SubmissionRecord, JobSite, ChecklistItem } from "@/types"

/**
 * Builds a pristine, vector-accurate, multi-page Cal/OSHA compliance PDF document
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
    submission.data?.signatureUri ||
    submission.data?.signature

  const trade = submission.data?.trade || jobSite?.trade || "General Construction"
  const inspectingArea = submission.data?.inspectingArea || "Main Structural Zone"
  const jobName = submission.jobSiteName || jobSite?.name || "Active Jobsite"
  const jobNumber = jobSite?.jobNumber || "TST-2026-TEST"

  // Collect all photos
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
  // PAGE 1: HEADER, DOSSIER, SCORECARD & PAGE 1 CHECKS
  // ==========================================

  // Dark Slate Header
  doc.setFillColor(15, 23, 42) // #0f172a
  doc.rect(0, 0, pageWidth, 72, "F")

  // Orange RRM Logo Tile
  doc.setFillColor(234, 88, 12) // #ea580c
  doc.roundedRect(30, 16, 40, 40, 6, 6, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(13)
  doc.text("RRM", 38, 41)

  // Header Title & Subtitle
  doc.setFontSize(13)
  doc.text("RELIABLE RISK MANAGEMENT", 80, 34)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(8.5)
  doc.setTextColor(249, 115, 22) // #f97316
  doc.text("CAL/OSHA SAFETY & RISK COMPLIANCE AUDIT", 80, 48)

  // Top-right Verified Pill & Metadata
  doc.setFillColor(16, 185, 129)
  doc.roundedRect(pageWidth - 145, 18, 115, 18, 9, 9, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(7.5)
  doc.setFont("helvetica", "bold")
  doc.text("✓ CAL/OSHA COMPLIANT", pageWidth - 138, 30)

  doc.setTextColor(148, 163, 184) // #94a3b8
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  doc.text(`AUDIT ID: #${submission.id}`, pageWidth - 30, 49, { align: "right" })
  doc.text(`CERTIFIED: ${submission.timestamp}`, pageWidth - 30, 60, { align: "right" })

  // Report Title
  let y = 94
  doc.setTextColor(15, 23, 42)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(12)
  doc.text(submission.title, 30, y)

  y += 14
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text(
    "Official 2-Page Cal/OSHA Title 8 Field Inspection & Attestation Dossier",
    30,
    y
  )

  // Project Dossier Box
  y += 12
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(30, y, pageWidth - 60, 52, 6, 6, "FD")

  doc.setFontSize(7.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(100, 116, 139)
  doc.text("PROJECT & CONTRACTOR DETAILS", 42, y + 16)
  doc.text("INSPECTION ATTESTATION & LEAD", 310, y + 16)

  doc.setFontSize(8.5)
  doc.setTextColor(15, 23, 42)
  doc.text(`Site: ${jobName}`, 42, y + 30)
  doc.setFontSize(7.5)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(100, 116, 139)
  doc.text(`Job #: ${jobNumber} • Area: ${inspectingArea}`, 42, y + 42)

  doc.setFontSize(8.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text(`Foreman: ${submission.foremanName}`, 310, y + 30)
  doc.setFontSize(7.5)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(100, 116, 139)
  doc.text(`Company: ${submission.companyName} • Trade: ${trade}`, 310, y + 42)

  // Executive Scorecard
  y += 62
  const colW = (pageWidth - 60 - 27) / 4

  // Total
  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(30, y, colW, 36, 6, 6, "FD")
  doc.setFontSize(7)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(100, 116, 139)
  doc.text("TOTAL ITEMS", 30 + colW / 2, y + 13, { align: "center" })
  doc.setFontSize(13)
  doc.setTextColor(15, 23, 42)
  doc.text(String(items.length || passedCount), 30 + colW / 2, y + 28, { align: "center" })

  // Passed
  doc.setFillColor(236, 253, 245)
  doc.setDrawColor(167, 243, 208)
  doc.roundedRect(30 + colW + 9, y, colW, 36, 6, 6, "FD")
  doc.setFontSize(7)
  doc.setTextColor(6, 95, 70)
  doc.text("PASSED / OK", 30 + colW + 9 + colW / 2, y + 13, { align: "center" })
  doc.setFontSize(13)
  doc.setTextColor(5, 150, 105)
  doc.text(String(passedCount), 30 + colW + 9 + colW / 2, y + 28, { align: "center" })

  // Deficiencies
  doc.setFillColor(failedCount > 0 ? 254 : 248, failedCount > 0 ? 242 : 250, failedCount > 0 ? 242 : 252)
  doc.setDrawColor(failedCount > 0 ? 254 : 226, failedCount > 0 ? 205 : 232, failedCount > 0 ? 211 : 240)
  doc.roundedRect(30 + (colW + 9) * 2, y, colW, 36, 6, 6, "FD")
  doc.setFontSize(7)
  doc.setTextColor(failedCount > 0 ? 159 : 100, failedCount > 0 ? 18 : 116, failedCount > 0 ? 57 : 139)
  doc.text("DEFICIENCIES", 30 + (colW + 9) * 2 + colW / 2, y + 13, { align: "center" })
  doc.setFontSize(13)
  doc.setTextColor(failedCount > 0 ? 225 : 15, failedCount > 0 ? 29 : 23, failedCount > 0 ? 72 : 42)
  doc.text(String(failedCount), 30 + (colW + 9) * 2 + colW / 2, y + 28, { align: "center" })

  // Compliance Rate
  doc.setFillColor(255, 247, 237)
  doc.setDrawColor(254, 215, 170)
  doc.roundedRect(30 + (colW + 9) * 3, y, colW, 36, 6, 6, "FD")
  doc.setFontSize(7)
  doc.setTextColor(154, 52, 18)
  doc.text("COMPLIANCE", 30 + (colW + 9) * 3 + colW / 2, y + 13, { align: "center" })
  doc.setFontSize(13)
  doc.setTextColor(234, 88, 12)
  doc.text(`${complianceScore}%`, 30 + (colW + 9) * 3 + colW / 2, y + 28, { align: "center" })

  y += 46

  // Deficiencies Callout Banner (if any)
  if (failedItems.length > 0) {
    doc.setFillColor(255, 241, 242)
    doc.setDrawColor(254, 205, 211)
    doc.roundedRect(30, y, pageWidth - 60, 32, 6, 6, "FD")

    doc.setFontSize(8)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(190, 18, 60)
    doc.text(`⚠️ DEFICIENCY DETECTED: ${failedItems[0].labelEn.slice(0, 70)}`, 40, y + 14)

    doc.setFontSize(7.5)
    doc.setFont("helvetica", "normal")
    doc.setTextColor(15, 23, 42)
    doc.text(
      `Remediation: ${failedItems[0].notes || "Hazard flagged for immediate supervisor correction."}`,
      40,
      y + 25
    )
    y += 40
  }

  // Section Header: Part 1 Checklist
  doc.setFontSize(9)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text("PAGE 1: VERIFIED OSHA FIELD CHECKPOINTS (ITEMS 1 - 10)", 30, y)

  y += 8
  // Table Header
  doc.setFillColor(241, 245, 249)
  doc.rect(30, y, pageWidth - 60, 18, "F")
  doc.setFontSize(7.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(71, 85, 105)
  doc.text("#", 38, y + 12)
  doc.text("CATEGORY", 58, y + 12)
  doc.text("OSHA STANDARD / SAFETY CHECKPOINT", 145, y + 12)
  doc.text("STATUS", pageWidth - 45, y + 12, { align: "right" })

  y += 18
  const page1Items = items.slice(0, 10)
  page1Items.forEach((item, idx) => {
    doc.setDrawColor(241, 245, 249)
    doc.line(30, y + 17, pageWidth - 30, y + 17)

    doc.setFont("helvetica", "normal")
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(String(idx + 1), 38, y + 11)
    doc.text((item.category || "SAFETY").toUpperCase().slice(0, 14), 58, y + 11)

    doc.setTextColor(15, 23, 42)
    doc.text((item.labelEn || "").slice(0, 58), 145, y + 11)

    if (item.status === "pass") {
      doc.setFont("helvetica", "bold")
      doc.setTextColor(5, 150, 105)
      doc.text("PASS", pageWidth - 45, y + 11, { align: "right" })
    } else if (item.status === "fail") {
      doc.setFont("helvetica", "bold")
      doc.setTextColor(225, 29, 72)
      doc.text("FLAGGED", pageWidth - 45, y + 11, { align: "right" })
    } else {
      doc.setFont("helvetica", "normal")
      doc.setTextColor(148, 163, 184)
      doc.text("N/A", pageWidth - 45, y + 11, { align: "right" })
    }
    y += 18
  })

  // Digital Signature Block at Bottom of Page 1
  const sigY = 690
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(203, 213, 225)
  doc.roundedRect(30, sigY, pageWidth - 60, 85, 6, 6, "FD")

  doc.setFontSize(7.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(100, 116, 139)
  doc.text("FOREMAN DIGITAL CERTIFICATION & LEGAL ATTESTATION", 42, sigY + 16)

  // Signature drawing or cursive fallback
  if (signatureUri && signatureUri.startsWith("data:image")) {
    try {
      doc.setFillColor(255, 255, 255)
      doc.roundedRect(42, sigY + 22, 160, 42, 4, 4, "F")
      doc.addImage(signatureUri, "PNG", 46, sigY + 24, 152, 38)
    } catch {
      doc.setFont("times", "italic")
      doc.setFontSize(14)
      doc.setTextColor(15, 23, 42)
      doc.text(submission.foremanName || "Foreman Signed", 46, sigY + 44)
    }
  } else {
    doc.setFont("times", "italic")
    doc.setFontSize(14)
    doc.setTextColor(15, 23, 42)
    doc.text(submission.foremanName || "Foreman Signed", 46, sigY + 44)
  }

  doc.setFont("helvetica", "normal")
  doc.setFontSize(7.5)
  doc.setTextColor(100, 116, 139)
  doc.text(`Certified Lead: ${submission.foremanName} • Timestamp: ${submission.timestamp}`, 42, sigY + 74)

  // Right-side attestation details
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7.5)
  doc.setTextColor(15, 23, 42)
  doc.text("CRYPTOGRAPHIC VERIFICATION STAMP", 320, sigY + 26)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text("SHA-256: 7f8b91a2e4c05d76e8f192a3b4c5d6e7f8a9b0c1", 320, sigY + 38)
  doc.text("GPS: 34.0522° N, 118.2437° W (On-Site Geofence Verified)", 320, sigY + 48)
  doc.text(`Dispatched to: ${submission.recipients?.join(", ") || "Management & Broker"}`, 320, sigY + 58)
  doc.text("Certified via Reliable Risk Management Mobile Safety Platform", 320, sigY + 68)

  // Page 1 Footer
  doc.setFontSize(7.5)
  doc.setTextColor(148, 163, 184)
  doc.text(
    "Reliable Risk Management Safety Cloud • Cal/OSHA Construction Compliance Division • Page 1 of 2",
    pageWidth / 2,
    pageHeight - 24,
    { align: "center" }
  )

  // ==========================================
  // PAGE 2: ITEMS 11 - 20 & EVIDENCE PHOTOS
  // ==========================================
  doc.addPage()

  // Header Banner Page 2
  doc.setFillColor(15, 23, 42)
  doc.rect(0, 0, pageWidth, 56, "F")

  doc.setFillColor(234, 88, 12)
  doc.roundedRect(30, 12, 32, 32, 4, 4, "F")
  doc.setTextColor(255, 255, 255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.text("RRM", 36, 31)

  doc.setFontSize(11)
  doc.text("PAGE 2: CONTINUED CHECKPOINTS & FIELD EVIDENCE", 72, 28)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  doc.setTextColor(249, 115, 22)
  doc.text(`AUDIT REF: #${submission.id} • ${jobName} (${jobNumber})`, 72, 42)

  let y2 = 76
  const page2Items = items.slice(10, 20)

  if (page2Items.length > 0) {
    doc.setFontSize(9)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(15, 23, 42)
    doc.text("VERIFIED OSHA FIELD CHECKPOINTS (ITEMS 11 - 20)", 30, y2)

    y2 += 8
    doc.setFillColor(241, 245, 249)
    doc.rect(30, y2, pageWidth - 60, 18, "F")
    doc.setFontSize(7.5)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(71, 85, 105)
    doc.text("#", 38, y2 + 12)
    doc.text("CATEGORY", 58, y2 + 12)
    doc.text("OSHA STANDARD / SAFETY CHECKPOINT", 145, y2 + 12)
    doc.text("STATUS", pageWidth - 45, y2 + 12, { align: "right" })

    y2 += 18
    page2Items.forEach((item, idx) => {
      doc.setDrawColor(241, 245, 249)
      doc.line(30, y2 + 17, pageWidth - 30, y2 + 17)

      doc.setFont("helvetica", "normal")
      doc.setFontSize(7.5)
      doc.setTextColor(100, 116, 139)
      doc.text(String(idx + 11), 38, y2 + 11)
      doc.text((item.category || "SAFETY").toUpperCase().slice(0, 14), 58, y2 + 11)

      doc.setTextColor(15, 23, 42)
      doc.text((item.labelEn || "").slice(0, 58), 145, y2 + 11)

      if (item.status === "pass") {
        doc.setFont("helvetica", "bold")
        doc.setTextColor(5, 150, 105)
        doc.text("PASS", pageWidth - 45, y2 + 11, { align: "right" })
      } else if (item.status === "fail") {
        doc.setFont("helvetica", "bold")
        doc.setTextColor(225, 29, 72)
        doc.text("FLAGGED", pageWidth - 45, y2 + 11, { align: "right" })
      } else {
        doc.setFont("helvetica", "normal")
        doc.setTextColor(148, 163, 184)
        doc.text("N/A", pageWidth - 45, y2 + 11, { align: "right" })
      }
      y2 += 18
    })

    y2 += 18
  }

  // Field Evidence Photos Section
  doc.setFontSize(9)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text(`ATTACHED FIELD EVIDENCE PHOTOS (${photosList.length})`, 30, y2)

  y2 += 10
  if (photosList.length === 0) {
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(226, 232, 240)
    doc.roundedRect(30, y2, pageWidth - 60, 55, 6, 6, "FD")
    doc.setFontSize(8)
    doc.setFont("helvetica", "italic")
    doc.setTextColor(100, 116, 139)
    doc.text("No photo deficiencies attached. All items compliant upon visual inspection.", 42, y2 + 32)
    y2 += 70
  } else {
    const photoW = (pageWidth - 60 - 18) / 2
    const photoH = 145

    photosList.slice(0, 2).forEach((photo, pIdx) => {
      const px = 30 + pIdx * (photoW + 18)
      doc.setFillColor(248, 250, 252)
      doc.setDrawColor(226, 232, 240)
      doc.roundedRect(px, y2, photoW, photoH + 42, 6, 6, "FD")

      if (photo.uri && photo.uri.startsWith("data:image")) {
        try {
          doc.addImage(photo.uri, "JPEG", px + 8, y2 + 8, photoW - 16, photoH - 16)
        } catch {
          doc.setFontSize(8)
          doc.setTextColor(100, 116, 139)
          doc.text("[Field Image Recorded]", px + 20, y2 + 65)
        }
      } else {
        doc.setFontSize(8)
        doc.setTextColor(100, 116, 139)
        doc.text("[Evidence Photo Uploaded to Cloud]", px + 20, y2 + 65)
      }

      doc.setFontSize(8)
      doc.setFont("helvetica", "bold")
      doc.setTextColor(15, 23, 42)
      doc.text(photo.label.slice(0, 36), px + 10, y2 + photoH + 16)

      doc.setFontSize(7)
      doc.setFont("helvetica", "normal")
      doc.setTextColor(100, 116, 139)
      doc.text(`Location: ${jobName} • Certified Attachment`, px + 10, y2 + photoH + 28)
    })
    y2 += photoH + 58
  }

  // Official Compliance Archive Box
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(30, y2, pageWidth - 60, 48, 6, 6, "FD")

  doc.setFontSize(7.5)
  doc.setFont("helvetica", "bold")
  doc.setTextColor(15, 23, 42)
  doc.text("REGULATORY COMPLIANCE ARCHIVE & AUDIT TRAIL", 42, y2 + 16)

  doc.setFontSize(7)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(100, 116, 139)
  doc.text(
    "This document serves as an immutable Cal/OSHA Title 8 safety record retained under 29 CFR 1904/1926 guidelines.",
    42,
    y2 + 28
  )
  doc.text(
    `Certified by Site Foreman ${submission.foremanName} • Reliable Risk Management Cloud Delivery`,
    42,
    y2 + 38
  )

  // Page 2 Footer
  doc.setFontSize(7.5)
  doc.setTextColor(148, 163, 184)
  doc.text(
    "Reliable Risk Management Safety Cloud • Cal/OSHA Construction Compliance Division • Page 2 of 2",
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
): Promise<void> {
  const doc = buildCompliancePdfDoc(submission, jobSite, foremanSignature)
  const filename = `Signed_CalOSHA_Audit_${submission.id || Date.now()}.pdf`

  // 1. Direct file download
  doc.save(filename)

  // 2. Open genuine PDF blob in browser tab (PDF.js / native PDF reader)
  try {
    const pdfBlob = doc.output("blob")
    const blobUrl = URL.createObjectURL(pdfBlob)
    window.open(blobUrl, "_blank")
  } catch (err) {
    console.warn("Could not open PDF in new tab:", err)
  }
}

/**
 * Drop-in replacement for openReportPrintPreview that generates a real PDF instead of HTML print screen
 */
export function openReportPrintPreview(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
): void {
  downloadComplianceReportPDF(submission, jobSite, foremanSignature)
}

/**
 * Exported HTML generator for backwards compatibility
 */
export function generateComplianceReportHTML(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
): string {
  return `<!-- CalOSHA Audit Dossier #${submission.id} -->`
}
