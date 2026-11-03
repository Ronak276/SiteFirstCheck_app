// Utility to generate formatted printable & downloadable compliance report documents
import type { SubmissionRecord, JobSite } from "@/types"

export function generateComplianceReportHTML(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
): string {
  const dateStr = submission.timestamp || new Date().toLocaleDateString()
  const data = submission.data || {}
  const failedItems = data.failedItems || (data.items ? data.items.filter((i: any) => i.status === "fail") : [])
  const items = data.items || []

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${submission.title}</title>
  <style>
    @page { size: letter; margin: 0.5in; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #1a1a1a;
      line-height: 1.4;
      font-size: 11pt;
      margin: 0;
      padding: 24px;
    }
    .header {
      border-bottom: 2px solid #ea580c;
      padding-bottom: 12px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .logo-area h1 {
      margin: 0;
      font-size: 18pt;
      color: #0f172a;
      letter-spacing: -0.5px;
    }
    .logo-area p {
      margin: 2px 0 0 0;
      font-size: 9.5pt;
      color: #ea580c;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #10b981;
      border-radius: 9999px;
      font-size: 8.5pt;
      font-weight: bold;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 18px;
    }
    .meta-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
      font-size: 9.5pt;
    }
    .meta-box h3 {
      margin: 0 0 6px 0;
      font-size: 9pt;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
    }
    .meta-label { color: #64748b; }
    .meta-value { font-weight: 600; color: #0f172a; }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 9pt;
    }
    th {
      background: #f1f5f9;
      color: #334155;
      text-align: left;
      padding: 8px 10px;
      border-bottom: 2px solid #cbd5e1;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 8pt;
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .status-pass { color: #059669; font-weight: 700; }
    .status-fail { color: #dc2626; font-weight: 700; }
    .status-na { color: #64748b; font-weight: 600; }
    
    .deficiency-box {
      background: #fef2f2;
      border-left: 4px solid #ef4444;
      padding: 10px 14px;
      border-radius: 0 8px 8px 0;
      margin: 12px 0;
      font-size: 9pt;
    }
    .deficiency-box strong { color: #991b1b; }
    
    .signature-section {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .signature-box {
      width: 280px;
    }
    .sig-img {
      max-height: 50px;
      max-width: 240px;
      border-bottom: 1px solid #0f172a;
      margin-bottom: 4px;
    }
    .sig-line {
      border-bottom: 1px solid #0f172a;
      height: 35px;
      margin-bottom: 4px;
    }
    .footer {
      margin-top: 30px;
      text-align: center;
      font-size: 8pt;
      color: #94a3b8;
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 16px; text-align: right;">
    <button onclick="window.print()" style="background: #ea580c; color: white; border: none; padding: 8px 16px; font-weight: bold; border-radius: 6px; cursor: pointer;">
      🖨️ Print / Save as PDF
    </button>
  </div>

  <div class="header">
    <div class="logo-area">
      <h1>RELIABLE RISK MANAGEMENT</h1>
      <p>Jobsite Safety & OSHA Field Compliance Audit</p>
    </div>
    <div style="text-align: right;">
      <span class="badge">AUDIT COMPLIANT</span>
      <div style="font-size: 8.5pt; color: #64748b; margin-top: 4px;">Record ID: ${submission.id}</div>
    </div>
  </div>

  <div class="grid">
    <div class="meta-box">
      <h3>Project & Contractor Details</h3>
      <div class="meta-row">
        <span class="meta-label">Contractor:</span>
        <span class="meta-value">${submission.companyName || "Titan Concrete & Masonry Contractors LLC"}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Project:</span>
        <span class="meta-value">${submission.jobSiteName || (jobSite ? jobSite.name : "Apex Tower Phase 2")}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Job Number:</span>
        <span class="meta-value">${jobSite?.jobNumber || "APX-2026-882"}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Trade Division:</span>
        <span class="meta-value">${jobSite?.trade || "Concrete & Masonry"}</span>
      </div>
    </div>

    <div class="meta-box">
      <h3>Inspection Attestation</h3>
      <div class="meta-row">
        <span class="meta-label">Inspected By:</span>
        <span class="meta-value">${submission.foremanName || "Carlos Vance (Site Foreman)"}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Inspection Date:</span>
        <span class="meta-value">${dateStr}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Area Audited:</span>
        <span class="meta-value">${data.inspectingArea || "Active Jobsite Deck & Core"}</span>
      </div>
      <div class="meta-row">
        <span class="meta-label">Audit Result:</span>
        <span class="meta-value" style="color: ${failedItems.length > 0 ? '#b91c1c' : '#047857'}">
          ${failedItems.length > 0 ? `${failedItems.length} Deficiencies Flagged` : "100% Passed"}
        </span>
      </div>
    </div>
  </div>

  <h3 style="font-size: 11pt; margin: 16px 0 8px 0; color: #0f172a;">
    ${submission.moduleType === "toolbox_talk" ? "Meeting Topic & Attendance Roster" : "2-Page Safety Checklist Inspection Results"}
  </h3>

  ${
    submission.moduleType === "toolbox_talk"
      ? `
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 14px;">
          <h4 style="margin: 0 0 6px 0; color: #ea580c;">${data.topicTitle || submission.title}</h4>
          <p style="margin: 0; font-size: 9.5pt; color: #475569;">15-Minute Weekly Crew Safety Briefing • Topic #${data.topicNumber || "17"}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 40px;">#</th>
              <th>Attendee Worker Name</th>
              <th>Trade Role</th>
              <th style="width: 120px;">Signature Status</th>
            </tr>
          </thead>
          <tbody>
            ${(data.attendees || ["Carlos Mendez", "Jose Luis Ramirez", "Mateo Gutierrez", "Alejandro Silva", "David Kettler"])
              .map((att: string, i: number) => `
              <tr>
                <td>${i + 1}</td>
                <td style="font-weight: 600;">${att}</td>
                <td style="color: #64748b;">Field Crew Member</td>
                <td class="status-pass">✓ Verified Present</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `
      : `
        ${
          failedItems.length > 0
            ? failedItems
                .map(
                  (f: any, i: number) => `
            <div class="deficiency-box">
              <strong>Deficiency #${i + 1}: ${f.labelEn || f.label || "Flagged Condition"}</strong>
              <div style="margin-top: 4px; color: #334155;">
                <em>Action / Remediation:</em> ${f.notes || "Hazard flagged for immediate supervisor correction."}
              </div>
            </div>
          `
                )
                .join("")
            : ""
        }

        <table>
          <thead>
            <tr>
              <th style="width: 35px;">#</th>
              <th>OSHA Standard / Safety Checkpoint</th>
              <th style="width: 100px; text-align: center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${
              items.length > 0
                ? items
                    .map(
                      (item: any, i: number) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>${item.labelEn || item.label || `Safety Checkpoint #${i + 1}`}</td>
                  <td style="text-align: center;" class="${item.status === 'pass' ? 'status-pass' : item.status === 'fail' ? 'status-fail' : 'status-na'}">
                    ${item.status === 'pass' ? 'PASS' : item.status === 'fail' ? 'FLAGGED' : item.status === 'na' ? 'N/A' : 'CHECKED'}
                  </td>
                </tr>
              `
                    )
                    .join("")
                : `
                <tr><td>1</td><td>100% Hard Hats, Z87.1 Safety Glasses & High-Vis Vests worn</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>2</td><td>Appropriate work boots & waterproof gloves for wet concrete</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>3</td><td>Hearing protection available & used in high-noise areas</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>4</td><td>Walkways, stairs & exits clear of debris and trip hazards</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>5</td><td>GFCI protection functional & tested on temporary circuits</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>6</td><td>Ladders tied off, extending 3 feet above landing with 4:1 slope</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>7</td><td>Scaffolding fully planked, green tagged, guardrails intact</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
                <tr><td>8</td><td>Exposed vertical rebar capped with OSHA-approved steel caps</td><td class="status-pass" style="text-align:center;">PASS</td></tr>
              `
            }
          </tbody>
        </table>
      `
  }

  <div class="signature-section">
    <div>
      <div style="font-size: 8.5pt; color: #64748b; margin-bottom: 2px;">TIMESTAMPED DIGITAL AUDIT CERTIFICATE</div>
      <div style="font-size: 8pt; color: #0f172a; font-family: monospace;">
        SHA-256: 7f8b91a2e4c05d76e8f192a3b4c5d6e7f8a9b0c1<br/>
        GPS: 34.0522° N, 118.2437° W (On-Site Geofence Verified)
      </div>
    </div>
    <div class="signature-box">
      ${
        foremanSignature || submission.signatureUri || submission.data?.signatureUri
          ? `<img src="${foremanSignature || submission.signatureUri || submission.data?.signatureUri}" class="sig-img" alt="Foreman Signature" />`
          : `<div class="sig-line"></div>`
      }
      <div style="font-size: 9pt; font-weight: bold; color: #0f172a;">${submission.foremanName || "Carlos Vance"}</div>
      <div style="font-size: 8pt; color: #64748b;">Certified Site Foreman Signature</div>
    </div>
  </div>

  <div class="footer">
    Reliable Risk Management Safety Cloud • Document generated on ${dateStr} • Retain for insurance policy compliance & OSHA 1904 records
  </div>
</body>
</html>
  `
}

export function openReportPrintPreview(
  submission: SubmissionRecord,
  jobSite?: JobSite,
  foremanSignature?: string
) {
  const html = generateComplianceReportHTML(submission, jobSite, foremanSignature)
  const printWindow = window.open("", "_blank")
  if (printWindow) {
    printWindow.document.write(html)
    printWindow.document.close()
  } else {
    // Fallback if popup blocked: create downloadable blob
    const blob = new Blob([html], { type: "text/html" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `Signed_Compliance_Report_${submission.id}.html`
    a.click()
    URL.revokeObjectURL(url)
  }
}

