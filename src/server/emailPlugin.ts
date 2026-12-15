import type { ViteDevServer, PreviewServer } from "vite"
import { handleSendEmailRequest } from "./sendEmailHandler.ts"

export function emailApiPlugin(env: Record<string, string> = {}) {
  const attachMiddleware = (server: ViteDevServer | PreviewServer) => {
    server.middlewares.use("/api/send-email", (req, res) => {
      void handleSendEmailRequest(req, res, env)
    })
  }

  return {
    name: "vite-plugin-email-api-safety",
    configureServer(server: ViteDevServer) {
      attachMiddleware(server)
    },
    configurePreviewServer(server: PreviewServer) {
      attachMiddleware(server)
    },
  }
}
