import * as React from "react"
import { useApp } from "@/context/AppContext"
import { useSupport } from "@/context/SupportContext"
import { BottomSheet } from "@/components/common/BottomSheet"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import {
  Plus,
  MessageSquare,
  Building2,
  Calendar,
  Filter,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  X,
} from "lucide-react"
import type { TicketStatus, SupportTicket } from "@/types/ticket"

export function TicketListSheet() {
  const { role, language } = useApp()
  const {
    activeSheet,
    closeSupportSheet,
    openCreateSheet,
    openChatSheet,
    tickets,
    isLoadingTickets,
    refreshTickets,
  } = useSupport()

  const isOpen = activeSheet === "list"

  const [filterStatus, setFilterStatus] = React.useState<"all" | TicketStatus>("all")
  const [searchQuery, setSearchQuery] = React.useState("")

  const filteredTickets = tickets.filter((ticket) => {
    if (filterStatus !== "all" && ticket.status !== filterStatus) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const matchSubject = ticket.subject.toLowerCase().includes(q)
      const matchJobsite = ticket.jobsite_name.toLowerCase().includes(q)
      const matchAuthor = (ticket.user_name || "").toLowerCase().includes(q)
      if (!matchSubject && !matchJobsite && !matchAuthor) return false
    }
    return true
  })

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={closeSupportSheet}
      title={
        <div className="flex items-center justify-between w-full pr-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-5 text-primary" />
            <span>{language === "es" ? "Centro de Soporte Técnico" : "Field Support Desk"}</span>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground font-semibold">
            {tickets.length} {language === "es" ? "totales" : "tickets"}
          </span>
        </div>
      }
      description={
        role === "boss"
          ? language === "es"
            ? "Supervisa incidentes reportados en tus obras y gestiona escalaciones"
            : "Monitor issues across your jobsites & escalate to Super Admin"
          : language === "es"
          ? "Historial de incidentes y respuestas de supervisión"
          : "Incident tracking & supervisor responses"
      }
    >
      <div className="space-y-3.5">
        {/* Search & Actions Bar */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={language === "es" ? "Buscar por tema u obra..." : "Search tickets or site..."}
              className={`w-full h-9 pl-8 ${searchQuery ? "pr-9" : "pr-3"} text-xs bg-muted/40 border border-border/70 rounded-xl focus:outline-hidden focus:border-primary text-foreground`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <Button
            type="button"
            onClick={openCreateSheet}
            size="xs"
            className="h-9 px-3 rounded-xl font-bold bg-primary text-white gap-1.5 shrink-0 shadow-2xs cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>{language === "es" ? "Nuevo" : "New Ticket"}</span>
          </Button>

          <button
            type="button"
            onClick={refreshTickets}
            className="size-9 rounded-xl border border-border/70 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/40 shrink-0 cursor-pointer"
            aria-label="Refresh tickets"
          >
            <RefreshCw className={`size-3.5 ${isLoadingTickets ? "animate-spin text-primary" : ""}`} />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {[
            { id: "all", label: language === "es" ? "Todos" : "All" },
            { id: "open", label: language === "es" ? "Abiertos" : "Open" },
            { id: "in_progress", label: language === "es" ? "En Proceso" : "In Progress" },
            { id: "resolved", label: language === "es" ? "Resueltos" : "Resolved" },
            { id: "escalated", label: language === "es" ? "Escalados" : "Escalated" },
          ].map((tab) => {
            const isSelected = filterStatus === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id as any)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary text-white border-primary shadow-2xs"
                    : "bg-muted/40 text-muted-foreground border-border/60 hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Ticket Feed List */}
        <div className="space-y-2.5 pt-1">
          {isLoadingTickets && tickets.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
              <RefreshCw className="size-6 animate-spin mx-auto text-primary" />
              <p>{language === "es" ? "Cargando tickets de soporte..." : "Loading support tickets..."}</p>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-2xl p-6 space-y-2">
              <CheckCircle2 className="size-8 mx-auto text-emerald-500/70" />
              <p className="font-bold text-foreground">
                {language === "es" ? "Sin incidentes pendientes" : "No Tickets Found"}
              </p>
              <p className="text-[11px] max-w-xs mx-auto">
                {language === "es"
                  ? "Todos los sistemas y reportes están al día. Toca 'Nuevo' para reportar cualquier problema."
                  : "All safety and sync issues are addressed. Tap 'New Ticket' to log a request."}
              </p>
            </div>
          ) : (
            filteredTickets.map((ticket) => (
              <div
                key={ticket.id}
                onClick={() => openChatSheet(ticket)}
                className="p-3.5 rounded-2xl border border-border/80 bg-card hover:border-primary/50 transition-all cursor-pointer shadow-2xs active:scale-98 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      <StatusBadge status={ticket.status} />
                      <StatusBadge priority={ticket.priority} showIcon={false} />
                      {ticket.stage === "escalated_to_admin" && (
                        <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                          Super Admin
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-foreground leading-snug truncate">
                      {ticket.subject}
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                    {new Date(ticket.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>

                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                  {ticket.description}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10.5px] text-muted-foreground font-medium">
                  <span className="flex items-center gap-1 truncate max-w-[170px]">
                    <Building2 className="size-3 text-primary shrink-0" />
                    <span className="truncate">{ticket.jobsite_name}</span>
                  </span>
                  <span className="shrink-0 text-foreground font-semibold">
                    By: {ticket.user_name}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
