import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import type {
  SupportTicket,
  SupportTicketMessage,
  CreateTicketDTO,
  TicketFilterOptions,
  TicketStatus,
  TicketPriority,
} from "@/types/ticket"

/** Generate a UUID compatible with both TEXT and UUID primary key columns in Supabase. */
function generateRecordId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export const ticketService = {
  /**
   * Fetch tickets from Supabase database matching active schema
   */
  async getTickets(filters?: TicketFilterOptions): Promise<SupportTicket[]> {
    if (!isSupabaseConfigured) {
      console.warn("[ticketService] Supabase is not configured.")
      return []
    }

    try {
      let query = supabase
        .from("support_tickets")
        .select("*")
        .order("created_at", { ascending: false })

      if (filters?.company_name) {
        // Normalize company name (handle typos like Construictions vs Constructions and ignore casing)
        const normalized = filters.company_name.trim().toLowerCase()
        if (normalized.includes("abc constru")) {
          query = query.ilike("company_name", "%ABC Constru%")
        } else {
          query = query.ilike("company_name", `%${filters.company_name.trim()}%`)
        }
      }
      if (filters?.status) {
        query = query.eq("status", filters.status)
      }
      if (filters?.priority) {
        query = query.eq("priority", filters.priority)
      }

      const { data, error } = await query

      if (error) {
        console.error("[ticketService] Error fetching tickets:", error.message)
        throw error
      }

      return (data || []) as SupportTicket[]
    } catch (err) {
      console.error("[ticketService] getTickets error:", err)
      return []
    }
  },

  /**
   * Fetch single ticket by ID
   */
  async getTicketById(ticketId: string): Promise<SupportTicket | null> {
    if (!isSupabaseConfigured) return null

    try {
      const { data, error } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("id", ticketId)
        .single()

      if (error) {
        console.error("[ticketService] Error fetching ticket by id:", error.message)
        return null
      }

      return data as SupportTicket
    } catch (err) {
      console.error("[ticketService] getTicketById error:", err)
      return null
    }
  },

  /**
   * Directly insert ticket into database matching active Supabase columns:
   * (subject, description, category, priority, status, stage, user_name, user_role, user_email, company_name, jobsite_name)
   */
  async createTicket(dto: CreateTicketDTO): Promise<SupportTicket | null> {
    if (!isSupabaseConfigured) {
      console.warn("[ticketService] Supabase not configured.")
      return null
    }

    try {
      const ticketNumber = `TKT-${Math.floor(1000 + Math.random() * 9000)}`

      const newTicket = {
        id: generateRecordId(),
        ticket_number: ticketNumber,
        subject: dto.subject,
        description: dto.description,
        category: dto.category === "app_sync" ? "mobile_app" : dto.category,
        priority: dto.priority,
        status: "open",
        stage: "company_level",
        user_name: dto.user_name || "Field User",
        user_role: dto.user_role || "foreman",
        user_email: dto.user_email || "user@contractor.com",
        company_name: dto.company_name,
        jobsite_name: dto.jobsite_name,
      }

      const { data, error } = await supabase
        .from("support_tickets")
        .insert(newTicket)
        .select()
        .single()

      if (error) {
        console.error("[ticketService] Error creating ticket:", error.message)
        throw error
      }

      return data as SupportTicket
    } catch (err) {
      console.error("[ticketService] createTicket error:", err)
      throw err
    }
  },

  /**
   * Update ticket status or stage/escalation
   */
  async updateTicket(
    ticketId: string,
    updates: {
      status?: TicketStatus
      priority?: TicketPriority
      stage?: string
    }
  ): Promise<boolean> {
    if (!isSupabaseConfigured) return false

    try {
      const { error } = await supabase
        .from("support_tickets")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", ticketId)

      if (error) {
        console.error("[ticketService] Error updating ticket:", error.message)
        throw error
      }

      return true
    } catch (err) {
      console.error("[ticketService] updateTicket error:", err)
      return false
    }
  },

  /**
   * Fetch thread messages for a ticket
   */
  async getMessages(ticketId: string): Promise<SupportTicketMessage[]> {
    if (!isSupabaseConfigured) return []

    try {
      const { data, error } = await supabase
        .from("support_ticket_messages")
        .select("*")
        .eq("ticket_id", ticketId)
        .order("created_at", { ascending: true })

      if (error) {
        console.error("[ticketService] Error fetching messages:", error.message)
        return []
      }

      return (data || []) as SupportTicketMessage[]
    } catch (err) {
      console.error("[ticketService] getMessages error:", err)
      return []
    }
  },

  /**
   * Send a reply message directly into database
   */
  async sendMessage(params: {
    ticket_id: string
    sender_name: string
    sender_role: "foreman" | "boss" | "superintendent" | "super_admin"
    message: string
  }): Promise<SupportTicketMessage | null> {
    if (!isSupabaseConfigured) return null

    try {
      const newMessage = {
        id: generateRecordId(),
        ticket_id: params.ticket_id,
        sender_name: params.sender_name,
        sender_role: params.sender_role,
        message: params.message.trim(),
      }

      const { data, error } = await supabase
        .from("support_ticket_messages")
        .insert(newMessage)
        .select()
        .single()

      if (error) {
        console.error("[ticketService] Error sending message:", error.message)
        throw error
      }

      // Touch ticket updated_at
      await supabase
        .from("support_tickets")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", params.ticket_id)

      return data as SupportTicketMessage
    } catch (err) {
      console.error("[ticketService] sendMessage error:", err)
      throw err
    }
  },

  /**
   * Subscribe to real-time messages for a ticket
   */
  subscribeToTicketMessages(
    ticketId: string,
    onNewMessage: (msg: SupportTicketMessage) => void
  ) {
    if (!isSupabaseConfigured) return () => {}

    const channel = supabase
      .channel(`ticket_messages_${ticketId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_ticket_messages",
          filter: `ticket_id=eq.${ticketId}`,
        },
        (payload) => {
          if (payload.new) {
            onNewMessage(payload.new as SupportTicketMessage)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  },

  /**
   * Subscribe to real-time company tickets (for live badges & status updates)
   */
  subscribeToCompanyTickets(
    companyName: string,
    onTicketChange: (ticket: SupportTicket, eventType: string) => void
  ) {
    if (!isSupabaseConfigured) return () => {}

    const channel = supabase
      .channel(`company_tickets_${(companyName || "all").toLowerCase().replace(/[^a-z0-9]/g, "_")}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "support_tickets",
        },
        (payload) => {
          if (payload.new) {
            const ticket = payload.new as SupportTicket
            const cleanUserComp = (companyName || "").toLowerCase().trim()
            const cleanTicketComp = (ticket.company_name || "").toLowerCase().trim()
            if (
              !companyName ||
              cleanTicketComp === cleanUserComp ||
              cleanTicketComp.includes(cleanUserComp.slice(0, 8)) ||
              cleanUserComp.includes(cleanTicketComp.slice(0, 8))
            ) {
              onTicketChange(ticket, payload.eventType)
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  },
}
