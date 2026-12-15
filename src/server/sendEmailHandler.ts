import type { IncomingMessage, ServerResponse } from "node:http"
import nodemailer from "nodemailer"

type RequestWithBody = IncomingMessage & { body?: unknown }

function readJsonBody(req: RequestWithBody): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body as Record<string, unknown>)
  }
  if (typeof req.body === "string") {
    return Promise.resolve(JSON.parse(req.body || "{}") as Record<string, unknown>)
  }

  return new Promise((resolve, reject) => {
    let body = ""
    req.on("data", (chunk: unknown) => {
      body += String(chunk)
    })
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}") as Record<string, unknown>)
      } catch (err) {
        reject(err)
      }
    })
    req.on("error", reject)
  })
}

function sendJson(res: ServerResponse, statusCode: number, payload: Record<string, unknown>) {
  res.statusCode = statusCode
  res.setHeader("Content-Type", "application/json")
  res.end(JSON.stringify(payload))
}

/**
 * Shared Node HTTP handler for POST /api/send-email (Vite dev, Vite preview, and serverless).
 */
export async function handleSendEmailRequest(
  req: RequestWithBody,
  res: ServerResponse,
  env: Record<string, string | undefined> = {}
) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204
    res.end()
    return
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS")
    sendJson(res, 405, { success: false, error: "Method Not Allowed" })
    return
  }

  try {
    const data = await readJsonBody(req)
    const { to, cc, subject, html, attachments } = data

    if (!to || (Array.isArray(to) && to.length === 0)) {
      sendJson(res, 400, { success: false, error: "Recipient 'to' email is required" })
      return
    }

    const port = Number(env.SMTP_PORT) || 465
    const secure = env.SMTP_SECURE ? env.SMTP_SECURE === "true" : port === 465

    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure,
      auth: {
        user: env.SMTP_USER || env.GMAIL_USER || "guptaronak243@gmail.com",
        pass: env.SMTP_PASS || env.GMAIL_PASS || "kmqslavutznjeerq",
      },
    })

    const fromAddress = env.SMTP_FROM || "SiteFirstCheck <guptaronak243@gmail.com>"
    const recipients = Array.isArray(to) ? to.join(", ") : String(to)
    const ccRecipients = cc
      ? Array.isArray(cc)
        ? cc.join(", ")
        : String(cc)
      : undefined

    await transporter.sendMail({
      from: fromAddress,
      to: recipients,
      cc: ccRecipients,
      subject: typeof subject === "string" && subject ? subject : "Safety Inspection Report • SiteFirstCheck",
      html: typeof html === "string" && html ? html : "<p>Safety Inspection Report</p>",
      attachments: Array.isArray(attachments) ? attachments : undefined,
    })

    console.log(`[Email Service Safety] Dispatched audit email to ${recipients}`)
    sendJson(res, 200, { success: true, message: `Email sent to ${recipients}` })
  } catch (err: unknown) {
    console.error("[Email Service Safety] Failed to send email:", err)
    sendJson(res, 500, {
      success: false,
      error: err instanceof Error ? err.message : "Failed to send email",
    })
  }
}
