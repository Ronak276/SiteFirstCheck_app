import type { jsPDF } from "jspdf"

export interface PdfActionResult {
  ok: boolean
  blobUrl?: string
  filename: string
  method: "opened" | "downloaded" | "shared" | "fallback"
}

function triggerAnchorDownload(blobUrl: string, filename: string, openInNewTab = false) {
  const link = document.createElement("a")
  link.href = blobUrl
  if (!openInNewTab) {
    link.download = filename
  } else {
    link.target = "_blank"
  }
  link.rel = "noopener noreferrer"
  link.style.display = "none"
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Cross-browser PDF blob delivery for Desktop, iOS Safari/PWA, and Android Chrome.
 */
export async function deliverJsPdfDocument(
  doc: jsPDF,
  filename: string
): Promise<PdfActionResult> {
  const pdfBlob = doc.output("blob")
  const blobUrl = URL.createObjectURL(pdfBlob)
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)

  const ua = typeof navigator !== "undefined" ? navigator.userAgent : ""
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (typeof navigator !== "undefined" &&
      navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1)
  const isMobile = isIOS || /Android|Mobile/i.test(ua)

  if (isIOS) {
    const opened = window.open(blobUrl, "_blank", "noopener,noreferrer")
    if (opened) {
      return { ok: true, blobUrl, filename, method: "opened" }
    }

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        const pdfFile = new File([pdfBlob], filename, { type: "application/pdf" })
        if (!navigator.canShare || navigator.canShare({ files: [pdfFile] })) {
          await navigator.share({ files: [pdfFile], title: filename })
          return { ok: true, blobUrl, filename, method: "shared" }
        }
      } catch (shareErr) {
        if ((shareErr as Error)?.name === "AbortError") {
          return { ok: true, blobUrl, filename, method: "shared" }
        }
      }
    }

    triggerAnchorDownload(blobUrl, filename, true)
    return { ok: true, blobUrl, filename, method: "fallback" }
  }

  if (isMobile) {
    triggerAnchorDownload(blobUrl, filename, false)
    return { ok: true, blobUrl, filename, method: "downloaded" }
  }

  triggerAnchorDownload(blobUrl, filename, false)
  try {
    window.open(blobUrl, "_blank", "noopener,noreferrer")
  } catch (err) {
    console.warn("Could not open PDF in new tab:", err)
  }

  return { ok: true, blobUrl, filename, method: "downloaded" }
}
