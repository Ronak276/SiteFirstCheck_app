interface Env {
  RESEND_API_KEY?: string
  RESEND_FROM_EMAIL?: string
  SMTP_FROM?: string
}

interface PagesContext {
  request: Request
  env: Env
}

interface EmailAttachment {
  filename?: string
  content?: string
  contentType?: string
}

interface EmailPayload {
  to?: string | string[]
  cc?: string | string[]
  subject?: string
  html?: string
  attachments?: EmailAttachment[]
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
}

function jsonResponse(payload: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS,
    },
  })
}

function normalizeEmailList(value: string | string[] | undefined): string[] {
  if (!value) return []
  const list = Array.isArray(value) ? value : value.split(",")
  return list.map((item) => item.trim()).filter(Boolean)
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

/** Cloudflare Pages Function handler for POST /api/send-email via Resend HTTP API. */
export async function onRequestPost(context: PagesContext): Promise<Response> {
  const apiKey = context.env.RESEND_API_KEY?.trim()
  if (!apiKey) {
    return jsonResponse(
      { success: false, error: "RESEND_API_KEY is not configured in Cloudflare Pages environment variables." },
      500
    )
  }

  try {
    const data = (await context.request.json()) as EmailPayload
    const to = normalizeEmailList(data.to)
    if (to.length === 0) {
      return jsonResponse({ success: false, error: "Recipient 'to' email is required" }, 400)
    }

    const cc = normalizeEmailList(data.cc)
    const from =
      context.env.RESEND_FROM_EMAIL?.trim() ||
      context.env.SMTP_FROM?.trim() ||
      "SiteFirstCheck <onboarding@resend.dev>"

    const attachments = Array.isArray(data.attachments)
      ? data.attachments
          .filter((att) => Boolean(att?.filename && att?.content))
          .map((att) => ({
            filename: String(att.filename),
            content: String(att.content),
          }))
      : undefined

    const resendBody: Record<string, unknown> = {
      from,
      to,
      subject:
        typeof data.subject === "string" && data.subject
          ? data.subject
          : "Safety Inspection Report • SiteFirstCheck",
      html: typeof data.html === "string" && data.html ? data.html : "<p>Safety Inspection Report</p>",
    }

    if (cc.length > 0) {
      resendBody.cc = cc
    }
    if (attachments && attachments.length > 0) {
      resendBody.attachments = attachments
    }

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(resendBody),
    })

    const resendText = await resendRes.text()
    let resendParsed: { id?: string; message?: string; error?: string } | null = null
    if (resendText) {
      try {
        resendParsed = JSON.parse(resendText) as { id?: string; message?: string; error?: string }
      } catch {
        resendParsed = null
      }
    }

    if (!resendRes.ok) {
      return jsonResponse(
        {
          success: false,
          error: resendParsed?.message || resendParsed?.error || resendText || "Resend API request failed",
        },
        resendRes.status
      )
    }

    return jsonResponse({
      success: true,
      id: resendParsed?.id,
      message: `Email sent to ${to.join(", ")}`,
    })
  } catch (err: unknown) {
    return jsonResponse(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to send email",
      },
      500
    )
  }
}
