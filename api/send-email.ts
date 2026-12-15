import type { IncomingMessage, ServerResponse } from "node:http"
import { handleSendEmailRequest } from "../src/server/sendEmailHandler"

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  await handleSendEmailRequest(req, res, process.env)
}
