export type TicketPriority = "low" | "medium" | "high" | "urgent"

export type TicketStatus = "open" | "in_progress" | "resolved" | "escalated"

export type TicketCategory =
  | "app_sync"
  | "site_hazard"
  | "badge_access"
  | "general"
  | "mobile_app"

export interface SupportTicket {
  id: string
  ticket_number?: string
  subject: string
  description: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  stage?: string
  user_id?: string | null
  user_name: string
  user_email?: string
  user_role: "foreman" | "boss" | "superintendent" | "super_admin"
  company_name: string
  jobsite_name: string
  assigned_to?: string | null
  resolution_notes?: string | null
  resolved_by?: string | null
  resolved_at?: string | null
  created_at: string
  updated_at: string
}

export interface SupportTicketMessage {
  id: string
  ticket_id: string
  sender_name: string
  sender_role: "foreman" | "boss" | "superintendent" | "super_admin"
  message: string
  created_at: string
}

export interface CreateTicketDTO {
  subject: string
  description: string
  category: TicketCategory
  priority: TicketPriority
  user_name: string
  user_role: "foreman" | "boss" | "superintendent" | "super_admin"
  user_email?: string
  company_name: string
  jobsite_name: string
}

export interface TicketFilterOptions {
  company_name?: string
  status?: TicketStatus
  priority?: TicketPriority
}
