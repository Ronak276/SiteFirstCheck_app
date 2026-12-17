import * as React from "react"
import { useApp } from "@/context/AppContext"
import { ticketService } from "@/services/ticketService"
import type {
  SupportTicket,
  SupportTicketMessage,
  CreateTicketDTO,
  TicketStatus,
  TicketPriority,
} from "@/types/ticket"

export type SupportSheetMode = "none" | "create" | "list" | "chat"

interface SupportContextType {
  // Sheet presentation state
  activeSheet: SupportSheetMode
  openCreateSheet: () => void
  openListSheet: () => void
  openChatSheet: (ticket: SupportTicket) => void
  closeSupportSheet: () => void

  // Selected ticket for active chat
  selectedTicket: SupportTicket | null
  setSelectedTicket: (ticket: SupportTicket | null) => void

  // Tickets state
  tickets: SupportTicket[]
  isLoadingTickets: boolean
  unreadCount: number
  refreshTickets: () => Promise<void>

  // Ticket actions
  createTicket: (payload: {
    category: CreateTicketDTO["category"]
    priority: TicketPriority
    subject: string
    description: string
  }) => Promise<SupportTicket | null>
  updateTicketStatus: (
    ticketId: string,
    status: TicketStatus,
    escalated?: boolean
  ) => Promise<boolean>

  // Messages state
  messages: SupportTicketMessage[]
  isLoadingMessages: boolean
  sendMessage: (messageText: string) => Promise<SupportTicketMessage | null>
}

const SupportContext = React.createContext<SupportContextType | null>(null)

export function SupportProvider({ children }: { children: React.ReactNode }) {
  let appState: any = null
  try {
    appState = useApp()
  } catch {
    // Graceful fallback if called during early hydration
    appState = null
  }

  const isAuthenticated = Boolean(appState?.isAuthenticated)
  const companyName = appState?.companyName || "Titan Concrete & Masonry Contractors LLC"
  const role = appState?.role || "foreman"
  const foremanName = appState?.foremanName || "Carlos Vance"
  const foremanEmail = appState?.foremanEmail || "cvance@titanconcrete-ca.com"
  const activeJob = appState?.activeJob || { name: "Jobsite", id: "job-101" }
  const showToast = appState?.showToast || ((_t: string, _m: string) => {})

  const [activeSheet, setActiveSheet] = React.useState<SupportSheetMode>("none")
  const [selectedTicket, setSelectedTicket] = React.useState<SupportTicket | null>(null)
  const [tickets, setTickets] = React.useState<SupportTicket[]>([])
  const [isLoadingTickets, setIsLoadingTickets] = React.useState(false)
  const [messages, setMessages] = React.useState<SupportTicketMessage[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = React.useState(false)

  // Calculate unread/pending tickets: Open or in_progress tickets for this company/role
  const unreadCount = React.useMemo(() => {
    return tickets.filter((t) => t.status === "open" || t.status === "escalated").length
  }, [tickets])

  // Fetch tickets for current company
  const refreshTickets = React.useCallback(async () => {
    if (!isAuthenticated || !companyName) {
      setTickets([])
      return
    }
    setIsLoadingTickets(true)
    try {
      const data = await ticketService.getTickets({
        company_name: companyName,
      })
      setTickets(role === "superintendent" ? data.filter(t=>t.user_email===foremanEmail && t.jobsite_name===activeJob?.name) : data)
    } catch (err) {
      console.error("[SupportContext] Failed to load tickets:", err)
    } finally {
      setIsLoadingTickets(false)
    }
  }, [isAuthenticated, companyName, role, foremanEmail, activeJob?.name])

  // Initial fetch and Realtime Company listener
  React.useEffect(() => {
    if (!isAuthenticated) {
      setTickets([])
      setSelectedTicket(null)
      setMessages([])
      return
    }

    refreshTickets()

    // Subscribe to live changes in company support tickets
    const unsubscribe = ticketService.subscribeToCompanyTickets(
      companyName,
      (changedTicket, eventType) => {
        setTickets((prev) => {
          if (eventType === "INSERT") {
            // New ticket inserted
            if (prev.some((t) => t.id === changedTicket.id)) return prev
            return [changedTicket, ...prev]
          }
          if (eventType === "UPDATE") {
            return prev.map((t) => (t.id === changedTicket.id ? changedTicket : t))
          }
          if (eventType === "DELETE") {
            return prev.filter((t) => t.id !== changedTicket.id)
          }
          return prev
        })

        // Also update selected ticket if active
        setSelectedTicket((current) => {
          if (current && current.id === changedTicket.id) {
            return changedTicket
          }
          return current
        })
      }
    )

    return () => {
      unsubscribe()
    }
  }, [isAuthenticated, companyName, refreshTickets])

  // Fetch and subscribe to messages when a ticket is selected
  React.useEffect(() => {
    if (!isAuthenticated || !selectedTicket?.id) {
      setMessages([])
      return
    }

    let isMounted = true
    setIsLoadingMessages(true)

    // Initial messages load
    ticketService
      .getMessages(selectedTicket.id)
      .then((msgs) => {
        if (isMounted) setMessages(msgs)
      })
      .finally(() => {
        if (isMounted) setIsLoadingMessages(false)
      })

    // Realtime message listener
    const unsubscribe = ticketService.subscribeToTicketMessages(
      selectedTicket.id,
      (newMsg) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === newMsg.id)) return prev
          return [...prev, newMsg]
        })
      }
    )

    return () => {
      isMounted = false
      unsubscribe()
    }
  }, [isAuthenticated, selectedTicket?.id])

  // Navigation sheet helpers
  const openCreateSheet = () => setActiveSheet("create")
  const openListSheet = () => setActiveSheet("list")
  const openChatSheet = (ticket: SupportTicket) => {
    setSelectedTicket(ticket)
    setActiveSheet("chat")
  }
  const closeSupportSheet = () => {
    setActiveSheet("none")
  }

  // Create ticket
  const createTicket = async (payload: {
    category: CreateTicketDTO["category"]
    priority: TicketPriority
    subject: string
    description: string
  }): Promise<SupportTicket | null> => {
    try {
      const ticketRole = role
      const created = await ticketService.createTicket({
        company_name: companyName || "Titan Concrete & Masonry Contractors LLC",
        jobsite_name: activeJob?.name || "Main Jobsite HQ",
        user_name: foremanName || "Field Foreman",
        user_role: ticketRole,
        user_email: foremanEmail || "foreman@contractor.com",
        category: payload.category,
        priority: payload.priority,
        subject: payload.subject,
        description: payload.description,
      })

      if (created) {
        setTickets((prev) => [created, ...prev])
        showToast("Ticket Created", `#${created.ticket_number || created.id.slice(0, 6)} submitted to support desk`, "success")
        return created
      }
      return null
    } catch (err: any) {
      console.error("[SupportContext] createTicket failed:", err)
      showToast("Submission Error", err?.message || "Failed to submit ticket", "error")
      return null
    }
  }

  // Update ticket status or escalate
  const updateTicketStatus = async (
    ticketId: string,
    status: TicketStatus,
    escalated?: boolean
  ): Promise<boolean> => {
    try {
      const ok = await ticketService.updateTicket(ticketId, {
        status,
        ...(escalated ? { stage: "escalated_to_admin" } : {}),
      })

      if (ok) {
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status,
                  ...(escalated ? { stage: "escalated_to_admin" } : {}),
                }
              : t
          )
        )
        if (selectedTicket && selectedTicket.id === ticketId) {
          setSelectedTicket((prev) =>
            prev
              ? {
                  ...prev,
                  status,
                  ...(escalated ? { stage: "escalated_to_admin" } : {}),
                }
              : null
          )
        }
        showToast("Ticket Updated", `Status updated to ${status.replace("_", " ")}`, "success")
        return true
      }
      return false
    } catch (err: any) {
      showToast("Update Failed", "Could not update ticket status", "error")
      return false
    }
  }

  // Send real-time chat message
  const sendMessage = async (messageText: string): Promise<SupportTicketMessage | null> => {
    if (!selectedTicket?.id || !messageText.trim()) return null
    try {
      const ticketRole = role
      const sent = await ticketService.sendMessage({
        ticket_id: selectedTicket.id,
        sender_name: foremanName || "Field Foreman",
        sender_role: ticketRole,
        message: messageText.trim(),
      })

      if (sent) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === sent.id)) return prev
          return [...prev, sent]
        })
      }
      return sent
    } catch (err: any) {
      showToast("Message Error", "Failed to send message", "error")
      return null
    }
  }

  return (
    <SupportContext.Provider
      value={{
        activeSheet,
        openCreateSheet,
        openListSheet,
        openChatSheet,
        closeSupportSheet,
        selectedTicket,
        setSelectedTicket,
        tickets,
        isLoadingTickets,
        unreadCount,
        refreshTickets,
        createTicket,
        updateTicketStatus,
        messages,
        isLoadingMessages,
        sendMessage,
      }}
    >
      {children}
    </SupportContext.Provider>
  )
}

export function useSupport() {
  const context = React.useContext(SupportContext)
  if (!context) {
    throw new Error("useSupport must be used within a SupportProvider")
  }
  return context
}
