import type { ViteDevServer } from "vite"
import nodemailer from "nodemailer"

export function emailApiPlugin(env: Record<string, string> = {}) {
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST || "smtp.gmail.com",
    port: Number(env.SMTP_PORT) || 465,
    secure: env.SMTP_SECURE === "true" || true,
    auth: {
      user: env.SMTP_USER || env.GMAIL_USER || "guptaronak243@gmail.com",
      pass: env.SMTP_PASS || env.GMAIL_PASS || "kmqslavutznjeerq",
    },
  })

  return {
    name: "vite-plugin-email-api-safety",
    configureServer(server: ViteDevServer) {
      server.middlewares.use("/api/send-email", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405
          res.setHeader("Content-Type", "application/json")
          res.end(JSON.stringify({ error: "Method Not Allowed" }))
          return
        }

        let body = ""
        req.on("data", (chunk) => {
          body += chunk
        })

        req.on("end", async () => {
          try {
            const data = JSON.parse(body || "{}")
            const { to, cc, subject, html, attachments } = data

            if (!to) {
              res.statusCode = 400
              res.setHeader("Content-Type", "application/json")
              res.end(JSON.stringify({ error: "Recipient 'to' email is required" }))
              return
            }

            const fromAddress = env.SMTP_FROM || "RRM - Reliable Risk Management <guptaronak243@gmail.com>"
            const recipients = Array.isArray(to) ? to.join(", ") : to
            const ccRecipients = cc ? (Array.isArray(cc) ? cc.join(", ") : cc) : undefined

            await transporter.sendMail({
              from: fromAddress,
              to: recipients,
              cc: ccRecipients,
              subject: subject || "Safety Inspection Report • RRM Platform",
              html: html || "<p>Safety Inspection Report</p>",
              attachments: Array.isArray(attachments) ? attachments : undefined,
            })

            console.log(`[Email Service Safety] Dispatched audit email to ${recipients}`)

            res.statusCode = 200
            res.setHeader("Content-Type", "application/json")
            res.end(JSON.stringify({ success: true, message: `Email sent to ${recipients}` }))
          } catch (err: unknown) {
            console.error("[Email Service Safety] Failed to send email:", err)
            res.statusCode = 500
            res.setHeader("Content-Type", "application/json")
            res.end(
              JSON.stringify({
                success: false,
                error: err instanceof Error ? err.message : "Failed to send email",
              })
            )
          }
        })
      })
    },
  }
}

