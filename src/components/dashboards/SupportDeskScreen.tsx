import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { useSupport } from "@/context/SupportContext"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { validateDescriptiveText } from "@/lib/utils"
import {
  ArrowLeft,
  Plus,
  Send,
  Building2,
  Search,
  CheckCircle2,
  Clock,
  Zap,
  RefreshCw,
  MessageSquare,
  ShieldAlert,
  Smartphone,
  AlertTriangle,
  CreditCard,
  HelpCircle,
  Loader2,
  X,
  ChevronRight,
} from "lucide-react"
import type { TicketCategory, TicketPriority, SupportTicket } from "@/types/ticket"

export function SupportDeskScreen() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { role, foremanName, activeJob, language, companyName, showToast } = useApp()
  const isEs = language === "es"
  const lang: "en" | "es" = isEs ? "es" : "en"
  const {
    tickets,
    isLoadingTickets,
    refreshTickets,
    createTicket,
    messages,
    isLoadingMessages,
    sendMessage,
    updateTicketStatus,
    selectedTicket,
    setSelectedTicket,
  } = useSupport()

  // Views: "list" | "create" | "chat"
  const [activeView, setActiveView] = React.useState<"list" | "create" | "chat">("list")
  const [activeTicket, setActiveTicket] = React.useState<SupportTicket | null>(null)

  // Filters & Search
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [searchQuery, setSearchQuery] = React.useState("")

  // Form State for "create"
  const [category, setCategory] = React.useState<TicketCategory>("app_sync")
  const [priority, setPriority] = React.useState<TicketPriority>("medium")
  const [subject, setSubject] = React.useState("")
  const [subjectTouched, setSubjectTouched] = React.useState(false)
  const [description, setDescription] = React.useState("")
  const [descriptionTouched, setDescriptionTouched] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const subjectError = validateDescriptiveText(
    subject,
    isEs ? "el Asunto" : "Subject / Headline",
    lang,
    3,
    true
  )
  const showSubjectError =
    Boolean(subjectError) && (subjectTouched || subject.trim().length > 0)

  const descriptionError = validateDescriptiveText(
    description,
    isEs ? "la Descripción Detallada" : "Detailed Description",
    lang,
    5,
    true
  )
  const showDescriptionError =
    Boolean(descriptionError) && (descriptionTouched || description.trim().length > 0)

  // Chat message input
  const [inputMsg, setInputMsg] = React.useState("")
  const [isSendingMsg, setIsSendingMsg] = React.useState(false)
  const messagesEndRef = React.useRef<HTMLDivElement>(null)

  // Auto-scroll chat
  React.useEffect(() => {
    if (activeView === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages, activeView])

  // Sync activeTicket and selectedTicket if updated in background
  React.useEffect(() => {
    if (activeTicket) {
      const updated = tickets.find((t) => t.id === activeTicket.id)
      if (updated) {
        setActiveTicket(updated)
        setSelectedTicket(updated)
      } else if (!selectedTicket || selectedTicket.id !== activeTicket.id) {
        setSelectedTicket(activeTicket)
      }
    }
  }, [tickets, activeTicket?.id, selectedTicket, setSelectedTicket])

  // If URL has ?new=true
  React.useEffect(() => {
    if (searchParams.get("action") === "create") {
      setActiveView("create")
    }
  }, [searchParams])

  const categoryPresets: { id: TicketCategory; label: string; icon: any; defaultSub: string }[] = [
    {
      id: "app_sync",
      label: language === "es" ? "Sincronización App" : "App Sync Issue",
      icon: Smartphone,
      defaultSub: "Inspection / Offline sync queue not uploading",
    },
    {
      id: "site_hazard",
      label: language === "es" ? "Peligro en Obra" : "Jobsite Hazard",
      icon: AlertTriangle,
      defaultSub: "Urgent physical safety hazard flagged on site",
    },
    {
      id: "badge_access",
      label: language === "es" ? "Pases / Credencial" : "Badge / Access",
      icon: CreditCard,
      defaultSub: "Worker QR badge verification problem",
    },
    {
      id: "general",
      label: language === "es" ? "Consulta General" : "General Help",
      icon: HelpCircle,
      defaultSub: "Question regarding OSHA safety policy",
    },
  ]

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubjectTouched(true)
    setDescriptionTouched(true)
    const firstErr = subjectError || descriptionError
    if (firstErr) {
      showToast(isEs ? "Campos Inválidos" : "Validation Error", firstErr, "warning")
      return
    }

    setIsSubmitting(true)
    try {
      const created = await createTicket({
        category,
        priority,
        subject: subject.trim(),
        description: description.trim(),
      })

      if (created) {
        setSubject("")
        setSubjectTouched(false)
        setDescription("")
        setDescriptionTouched(false)
        setActiveTicket(created)
        setSelectedTicket(created)
        setActiveView("chat")
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMsg.trim() || isSendingMsg) return

    setIsSendingMsg(true)
    try {
      await sendMessage(inputMsg.trim())
      setInputMsg("")
    } finally {
      setIsSendingMsg(false)
    }
  }

  const filteredTickets = tickets.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        t.subject.toLowerCase().includes(q) ||
        t.jobsite_name.toLowerCase().includes(q) ||
        (t.user_name && t.user_name.toLowerCase().includes(q))
      )
    }
    return true
  })

  // ================= VIEW: CHAT VIEW =================
  if (activeView === "chat" && activeTicket) {
    const isBossOrAdmin = role === "boss" || role === "super_admin"

    return (
      <div className="flex flex-col h-full min-h-[calc(100vh-140px)] max-w-full bg-background animate-in fade-in duration-200">
        {/* Unified Ticket Header & Details Card */}
        <div className="p-3.5 border-b border-border/80 bg-card/95 backdrop-blur-md space-y-3 shrink-0">
          {/* Top Bar: Back Action, Ticket ID, Status */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveView("list")}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer bg-muted/70 hover:bg-muted px-3 py-1.5 rounded-full border border-border/70 transition-colors shrink-0"
            >
              <ArrowLeft className="size-3.5" />
              <span>{language === "es" ? "Volver" : "Back"}</span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-mono text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded border border-border/50">
                #{activeTicket.id.slice(0, 8)}
              </span>
              <StatusBadge status={activeTicket.status} />
              <StatusBadge priority={activeTicket.priority} showIcon={false} />
            </div>
          </div>

          {/* Ticket Subject Headline */}
          <div>
            <h3 className="text-xs sm:text-sm font-black text-foreground leading-snug break-words">
              {activeTicket.subject}
            </h3>
            <div className="flex items-center justify-between gap-2 text-[10.5px] text-muted-foreground font-medium mt-1">
              <span className="flex items-center gap-1 truncate max-w-[200px]" title={activeTicket.jobsite_name}>
                <Building2 className="size-3 text-primary shrink-0" />
                <span className="truncate">{activeTicket.jobsite_name}</span>
              </span>
              <span className="shrink-0 text-muted-foreground">
                By <span className="font-semibold text-foreground">{activeTicket.user_name}</span> ({activeTicket.user_role})
              </span>
            </div>
          </div>

          {/* Initial Ticket Problem Statement */}
          <div className="p-2.5 rounded-xl bg-muted/40 border border-border/60 text-[11px] leading-relaxed text-foreground break-words">
            {activeTicket.description}
          </div>

          {/* Boss / Admin Status Action Controls */}
          {isBossOrAdmin && (
            <div className="flex items-center gap-1.5 pt-0.5 overflow-x-auto no-scrollbar">
              {activeTicket.status !== "resolved" && (
                <button
                  type="button"
                  onClick={() => updateTicketStatus(activeTicket.id, "resolved")}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 hover:bg-emerald-500/20 cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <CheckCircle2 className="size-3" />
                  <span>{language === "es" ? "Marcar Resuelto" : "Resolve Issue"}</span>
                </button>
              )}

              {activeTicket.status !== "in_progress" && activeTicket.status !== "resolved" && (
                <button
                  type="button"
                  onClick={() => updateTicketStatus(activeTicket.id, "in_progress")}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Clock className="size-3" />
                  <span>{language === "es" ? "En Proceso" : "In Progress"}</span>
                </button>
              )}

              {activeTicket.stage !== "escalated_to_admin" && (
                <button
                  type="button"
                  onClick={() => updateTicketStatus(activeTicket.id, "escalated", true)}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold bg-purple-500/10 text-purple-600 border border-purple-500/30 hover:bg-purple-500/20 cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Zap className="size-3" />
                  <span>{language === "es" ? "Escalar a Admin" : "Escalate to Super Admin"}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Live Conversation Thread */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3">
          {isLoadingMessages && messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
              <Loader2 className="size-5 animate-spin mx-auto text-primary" />
              <p>Connecting to live support thread...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-2xl p-6">
              <MessageSquare className="size-8 mx-auto text-primary/40 mb-2" />
              <p className="font-bold text-foreground">No replies yet</p>
              <p className="text-[11px] mt-1">
                Your ticket has been routed to the safety desk. Supervisors or admins can reply here in real-time.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isMe =
                m.sender_name.toLowerCase() === (foremanName || "").toLowerCase() ||
                (role === "foreman" && m.sender_role === "foreman")

              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-muted-foreground font-medium">
                    <span className="font-bold text-foreground">{m.sender_name}</span>
                    <span className="capitalize opacity-80">({m.sender_role})</span>
                    <span>â€¢</span>
                    <span>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs font-medium shadow-2xs leading-relaxed ${
                      isMe
                        ? "bg-primary text-white rounded-tr-none"
                        : m.sender_role === "super_admin"
                        ? "bg-purple-100 text-purple-950 dark:bg-purple-950 dark:text-purple-200 border border-purple-300 dark:border-purple-800 rounded-tl-none"
                        : "bg-muted text-foreground border border-border/80 rounded-tl-none"
                    }`}
                  >
                    {m.message}
                  </div>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input Bottom Bar */}
        <form
          onSubmit={handleSendMessage}
          className="p-2.5 pb-4 border-t border-border/80 bg-card/95 backdrop-blur-md flex items-center gap-2 shrink-0 sticky bottom-0"
        >
          <input
            type="text"
            value={inputMsg}
            onChange={(e) => setInputMsg(e.target.value)}
            placeholder={language === "es" ? "Escribe un mensaje..." : "Type reply to supervisor..."}
            className="flex-1 h-11 px-3.5 rounded-2xl bg-muted/50 border border-border/80 text-xs text-foreground focus:outline-hidden focus:border-primary"
          />
          <button
            type="submit"
            disabled={!inputMsg.trim() || isSendingMsg}
            className="size-11 rounded-2xl bg-primary hover:bg-primary/90 text-white flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer shadow-xs active:scale-95 transition-all"
          >
            {isSendingMsg ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </button>
        </form>
      </div>
    )
  }

  // ================= VIEW: CREATE TICKET =================
  if (activeView === "create") {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto animate-in fade-in duration-200 pb-12">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-1">
          <button
            type="button"
            onClick={() => setActiveView("list")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer bg-muted/60 px-3 py-1.5 rounded-full border border-border/60"
          >
            <ArrowLeft className="size-3.5" />
            <span>{language === "es" ? "Cancelar" : "Back to Tickets"}</span>
          </button>
          <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
            FAST 20-SEC DISPATCH
          </Badge>
        </div>

        <div>
          <h2 className="text-base font-black text-foreground tracking-tight">
            {language === "es" ? "Reportar Problema en Obra" : "Report Jobsite Issue"}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5 font-medium">
            Directly alerts your safety supervisor, company boss, and Super Admin team.
          </p>
        </div>

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {/* Pre-filled Jobsite Banner */}
          <div className="p-3 rounded-2xl bg-primary/5 border border-primary/20 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                <Building2 className="size-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  Active Clocked Jobsite
                </span>
                <p className="text-xs font-bold text-foreground truncate">
                  {activeJob?.name || "Main Construction HQ"}
                </p>
              </div>
            </div>
            <span className="text-[9.5px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shrink-0">
              Auto-filled
            </span>
          </div>

          {/* Quick Category Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Select Issue Type</label>
            <div className="grid grid-cols-2 gap-2">
              {categoryPresets.map((p) => {
                const Icon = p.icon
                const isSelected = category === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setCategory(p.id)
                      if (!subject || categoryPresets.some((c) => c.defaultSub === subject)) {
                        setSubject(p.defaultSub)
                      }
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-2xl text-left border text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? "bg-primary text-white border-primary shadow-xs"
                        : "bg-card border-border/80 text-foreground hover:bg-muted/40"
                    }`}
                  >
                    <Icon className="size-4 shrink-0" />
                    <span className="truncate">{p.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Priority Level */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Urgency Level</label>
            <div className="grid grid-cols-3 gap-2">
              {(["low", "medium", "urgent"] as TicketPriority[]).map((p) => {
                const isSelected = priority === p
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 px-2 rounded-xl text-center text-xs font-bold capitalize border transition-all cursor-pointer ${
                      isSelected
                        ? p === "urgent"
                          ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                          : "bg-primary text-white border-primary shadow-xs"
                        : "bg-card border-border/80 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {p}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Subject Input */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Subject / Headline *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={subject}
              aria-invalid={showSubjectError}
              onChange={(e) => {
                setSubject(e.target.value)
                if (!subjectTouched) setSubjectTouched(true)
              }}
              onBlur={() => setSubjectTouched(true)}
              placeholder="e.g. Scaffolding inspection sign-off blocked"
              className={`w-full h-11 px-3.5 rounded-2xl bg-card border text-xs font-medium text-foreground focus:outline-hidden ${
                showSubjectError ? "border-destructive focus:border-destructive" : "border-border/80 focus:border-primary"
              }`}
            />
            {showSubjectError && (
              <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                {subjectError}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-foreground">Detailed Description *</label>
            <textarea
              required
              rows={4}
              maxLength={600}
              value={description}
              aria-invalid={showDescriptionError}
              onChange={(e) => {
                setDescription(e.target.value)
                if (!descriptionTouched) setDescriptionTouched(true)
              }}
              onBlur={() => setDescriptionTouched(true)}
              placeholder="Describe the issue, location on site, or error message..."
              className={`w-full p-3.5 rounded-2xl bg-card border text-xs font-medium text-foreground focus:outline-hidden resize-none ${
                showDescriptionError ? "border-destructive focus:border-destructive" : "border-border/80 focus:border-primary"
              }`}
            />
            {showDescriptionError && (
              <p role="alert" className="text-[11px] font-medium text-destructive px-0.5">
                {descriptionError}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 rounded-2xl text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-white shadow-md gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Submitting to Live Desk...</span>
              </>
            ) : (
              <>
                <Send className="size-4" />
                <span>Submit Ticket</span>
              </>
            )}
          </Button>
        </form>
      </div>
    )
  }

  // ================= VIEW: TICKET LIST =================
  return (
    <div className="px-4 py-4 space-y-3.5 max-w-full w-full animate-in fade-in duration-200 pb-12">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          SUPPORT DESK
        </Badge>
      </div>

      {/* Hero Header Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-3.5 text-foreground shadow-2xs border border-primary/25">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="size-9 rounded-2xl bg-primary text-white flex items-center justify-center font-black shadow-xs shrink-0">
              <MessageSquare className="size-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xs sm:text-sm font-black tracking-tight text-foreground truncate">
                {language === "es" ? "Centro de Soporte Técnico" : "Field Support Desk"}
              </h2>
              <p className="text-[10.5px] text-muted-foreground font-medium truncate mt-0.5" title={`${companyName} • Real-time Supervisor & Super Admin Link`}>
                {companyName} • Real-time Supervisor Link
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => setActiveView("create")}
            size="xs"
            className="h-8 px-2.5 rounded-xl font-bold bg-primary text-white gap-1 shrink-0 shadow-2xs cursor-pointer text-xs whitespace-nowrap"
          >
            <Plus className="size-3.5" />
            <span>New Ticket</span>
          </Button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by topic, site, or author..."
              className={`w-full h-9 pl-8 ${searchQuery ? "pr-9" : "pr-3"} text-xs bg-card border border-border/80 rounded-xl text-foreground focus:outline-hidden focus:border-primary placeholder:text-muted-foreground/70`}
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

          <button
            type="button"
            onClick={refreshTickets}
            className="size-9 rounded-xl border border-border/80 bg-card hover:bg-muted/40 flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 cursor-pointer transition-colors"
            aria-label="Refresh tickets"
          >
            <RefreshCw className={`size-3.5 ${isLoadingTickets ? "animate-spin text-primary" : ""}`} />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-xs">
          {[
            { id: "all", label: "All" },
            { id: "open", label: "Open" },
            { id: "in_progress", label: "In Progress" },
            { id: "resolved", label: "Resolved" },
            { id: "escalated", label: "Escalated" },
          ].map((tab) => {
            const isSelected = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary text-white border-primary shadow-2xs"
                    : "bg-muted/40 text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Ticket List Cards */}
      <div className="space-y-2.5">
        {isLoadingTickets && tickets.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground space-y-2">
            <RefreshCw className="size-6 animate-spin mx-auto text-primary" />
            <p>Loading support tickets...</p>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border/80 rounded-3xl p-6 space-y-2">
            <CheckCircle2 className="size-7 mx-auto text-emerald-500/70" />
            <p className="font-bold text-foreground">No Tickets Found</p>
            <p className="text-[11px] max-w-xs mx-auto">
              Everything is clear. If you encounter any OSHA hazards or app bugs, tap "New Ticket".
            </p>
          </div>
        ) : (
          filteredTickets.map((t) => (
            <div
              key={t.id}
              onClick={() => {
                setActiveTicket(t)
                setSelectedTicket(t)
                setActiveView("chat")
              }}
              className="p-3.5 rounded-2xl border border-border/80 bg-card hover:border-primary/50 transition-all cursor-pointer shadow-2xs active:scale-98 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <StatusBadge status={t.status} />
                    <StatusBadge priority={t.priority} showIcon={false} />
                    {t.stage === "escalated_to_admin" && (
                      <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                        Admin Escalated
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-bold text-foreground leading-snug line-clamp-1" title={t.subject}>
                    {t.subject}
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-muted-foreground shrink-0 whitespace-nowrap">
                  {new Date(t.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>

              <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                {t.description}
              </p>

              <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[10.5px] text-muted-foreground font-medium gap-2">
                <span className="flex items-center gap-1 min-w-0 flex-1">
                  <Building2 className="size-3 text-primary shrink-0" />
                  <span className="truncate" title={t.jobsite_name}>{t.jobsite_name}</span>
                </span>
                <span className="shrink-0 text-foreground font-semibold flex items-center gap-1 whitespace-nowrap">
                  <span>Open Thread</span>
                  <ChevronRight className="size-3 text-primary" />
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
