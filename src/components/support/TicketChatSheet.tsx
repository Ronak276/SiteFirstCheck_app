import * as React from "react"
import { useApp } from "@/context/AppContext"
import { useSupport } from "@/context/SupportContext"
import { BottomSheet } from "@/components/common/BottomSheet"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  Send,
  Building2,
  Zap,
  CheckCircle2,
  Clock,
  Loader2,
  Shield,
  User,
} from "lucide-react"

export function TicketChatSheet() {
  const { role, foremanName, language } = useApp()
  const {
    activeSheet,
    closeSupportSheet,
    openListSheet,
    selectedTicket,
    messages,
    isLoadingMessages,
    sendMessage,
    updateTicketStatus,
  } = useSupport()

  const isOpen = activeSheet === "chat" && !!selectedTicket

  const [inputMessage, setInputMessage] = React.useState("")
  const [isSending, setIsSending] = React.useState(false)
  const messagesEndRef = React.useRef<HTMLDivElement>(null)

  // Auto scroll to bottom of chat when new message arrives
  React.useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages, isOpen])

  if (!selectedTicket) return null

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMessage.trim() || isSending) return

    setIsSending(true)
    try {
      await sendMessage(inputMessage)
      setInputMessage("")
    } finally {
      setIsSending(false)
    }
  }

  const handleEscalate = async () => {
    if (!selectedTicket) return
    await updateTicketStatus(selectedTicket.id, "escalated", true)
  }

  const handleMarkResolved = async () => {
    if (!selectedTicket) return
    await updateTicketStatus(selectedTicket.id, "resolved")
  }

  const handleMarkInProgress = async () => {
    if (!selectedTicket) return
    await updateTicketStatus(selectedTicket.id, "in_progress")
  }

  const isBossOrAdmin = role === "boss" || role === "super_admin"

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={closeSupportSheet}
      maxHeight="max-h-[92vh]"
      title={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openListSheet}
            className="size-7 rounded-full bg-muted/60 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Back to tickets"
          >
            <ArrowLeft className="size-4" />
          </button>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-foreground truncate">
              {selectedTicket.subject}
            </h3>
            <span className="text-[10px] font-mono text-muted-foreground block truncate">
              Ticket #{selectedTicket.id.slice(0, 8)} â€¢ {selectedTicket.jobsite_name}
            </span>
          </div>
        </div>
      }
    >
      <div className="flex flex-col h-[70vh] -mx-1">
        {/* Ticket Context Header Bar */}
        <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 mb-3 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <StatusBadge status={selectedTicket.status} />
              <StatusBadge priority={selectedTicket.priority} showIcon={false} />
            </div>

            <div className="text-[10.5px] text-muted-foreground font-medium">
              Reported by <span className="font-bold text-foreground">{selectedTicket.user_name}</span>
            </div>
          </div>

          <p className="text-xs text-foreground bg-card p-2.5 rounded-xl border border-border/50 leading-relaxed">
            {selectedTicket.description}
          </p>

          {/* Boss / Admin Quick Actions Bar */}
          {isBossOrAdmin && (
            <div className="flex items-center gap-1.5 pt-1 border-t border-border/40 overflow-x-auto no-scrollbar">
              {selectedTicket.status !== "resolved" && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleMarkResolved}
                  className="h-7 text-[10.5px] font-bold rounded-lg border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 gap-1 shrink-0"
                >
                  <CheckCircle2 className="size-3" />
                  <span>{language === "es" ? "Marcar Resuelto" : "Resolve Issue"}</span>
                </Button>
              )}

              {selectedTicket.status !== "in_progress" && selectedTicket.status !== "resolved" && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleMarkInProgress}
                  className="h-7 text-[10.5px] font-bold rounded-lg border-amber-500/40 text-amber-600 hover:bg-amber-500/10 gap-1 shrink-0"
                >
                  <Clock className="size-3" />
                  <span>{language === "es" ? "En Proceso" : "In Progress"}</span>
                </Button>
              )}

              {selectedTicket.stage !== "escalated_to_admin" && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleEscalate}
                  className="h-7 text-[10.5px] font-bold rounded-lg border-purple-500/40 text-purple-600 hover:bg-purple-500/10 gap-1 shrink-0"
                >
                  <Zap className="size-3" />
                  <span>{language === "es" ? "Escalar a Super Admin" : "Escalate to Super Admin"}</span>
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Real-Time Message Bubbles Area */}
        <div className="flex-1 overflow-y-auto overscroll-contain space-y-3 pr-1 py-1">
          {isLoadingMessages && messages.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
              <Loader2 className="size-5 animate-spin mx-auto text-primary" />
              <p>{language === "es" ? "Cargando conversación..." : "Loading messages..."}</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground">
                {language === "es" ? "Comienza la conversación" : "No replies yet"}
              </p>
              <p className="text-[11px]">
                {language === "es"
                  ? "Escribe un mensaje abajo para comunicarte con supervisores o soporte."
                  : "Type a response below to communicate in real-time."}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMe =
                msg.sender_name.toLowerCase() === (foremanName || "").toLowerCase() ||
                (role === "foreman" && msg.sender_role === "foreman")

              const isSuperAdmin = msg.sender_role === "super_admin"
              const isBoss = msg.sender_role === "boss"

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  {/* Sender Metadata */}
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-muted-foreground font-medium">
                    <span className="font-bold text-foreground">{msg.sender_name}</span>
                    <span className="opacity-75">
                      {isSuperAdmin
                        ? "(Super Admin)"
                        : isBoss
                        ? "(Boss / Owner)"
                        : "(Foreman)"}
                    </span>
                    <span>â€¢</span>
                    <span>
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Bubble */}
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs font-medium leading-relaxed shadow-2xs ${
                      isMe
                        ? "bg-primary text-primary-foreground rounded-tr-none"
                        : isSuperAdmin
                        ? "bg-purple-50 text-purple-900 border border-purple-200/80 rounded-tl-none dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800"
                        : "bg-muted text-foreground border border-border/60 rounded-tl-none"
                    }`}
                  >
                    {msg.message}
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Box */}
        <form onSubmit={handleSend} className="pt-2 flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder={
              language === "es" ? "Escribe un mensaje de respuesta..." : "Type reply message..."
            }
            className="flex-1 h-11 px-3.5 rounded-2xl bg-card border border-border/80 text-xs font-medium focus:outline-hidden focus:border-primary text-foreground"
          />
          <Button
            type="submit"
            disabled={!inputMessage.trim() || isSending}
            size="icon"
            className="size-11 rounded-2xl bg-primary hover:bg-primary/90 text-white shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isSending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Send className="size-4" />
            )}
          </Button>
        </form>
      </div>
    </BottomSheet>
  )
}
