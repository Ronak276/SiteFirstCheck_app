export type UserRole = "foreman" | "boss" | "superintendent" | "super_admin"
export type Language = "en" | "es"
export type SyncStatus = "draft" | "pending" | "synced" | "failed"

export interface JobSite {
  id: string
  name: string
  jobNumber: string
  address: string
  cityStateZip: string
  superintendent: string
  superPhone: string
  gcCompany: string
  gcContact: string
  gcPhone: string
  gcEmail: string
  trade: string
  assignedTrades?: string[]
  status: "active" | "completed" | "paused"
  emergencyHospital: {
    name: string
    address: string
    phone: string
    distanceMiles: number
    customChecklist?: ChecklistItem[]
  }
  urgentCare: {
    name: string
    address: string
    phone: string
  }
  musterPoint: string
  utilityEmergency: string
  accessGateInstructions?: string
  companyName?: string
  activeCrewCount: number
}

export type CertStatus = "valid" | "expiring_soon" | "expired" | "pending_verification" | "rejected"
export type VerificationStatus = "verified" | "pending" | "rejected"

export interface Worker {
  id: string
  name: string
  role: string
  phone: string
  trade: string
  active: boolean
  companyName?: string | null
  jobSiteId?: string | null
  documentUrl?: string | null
  certifications: {
    name: string
    issuedDate: string
    expiresDate: string
    status: CertStatus
    verificationStatus?: VerificationStatus
    verifiedBy?: string | null
    verifiedAt?: string | null
    rejectionReason?: string | null
    fileUrl?: string | null
  }[]
}

export interface ToolboxTopicSection {
  heading: string
  headingEs?: string
  summary?: string
  summaryEs?: string
  bullets: string[]
  bulletsEs?: string[]
}

export interface ToolboxTopic {
  id: string
  number: number
  trade: string
  titleEn: string
  titleEs: string
  durationMinutes: number
  lastCovered?: string
  status?: string
  assignedCompanies?: string[]
  overviewEn?: string
  overviewEs?: string
  sections?: ToolboxTopicSection[]
  wordCount?: number
  keyHazards: string[]
  discussionPoints: string[]
  oshaStandard: string
  recommendedActionItems: string[]
}

export type ChecklistPhase = "one_time_setup" | "daily_check"

export type ChecklistTriggerType =
  | "pre_work"
  | "daily_active"
  | "before_new_phase"
  | "when_operation_occurs"
  | "on_incident_or_defect"
  | "scheduled_renewal"

export type SetupReopenReason =
  | "work_area"
  | "phase"
  | "crew"
  | "equipment"
  | "site_conditions"
  | "renewal"

export type SetupItemStatus = "pending" | "completed" | "reopened" | "renewal_due"

export interface ChecklistItem {
  id: string
  category: "ppe" | "housekeeping" | "fall_protection" | "ladders_scaffolds" | "electrical_tools" | "excavation" | "heavy_equipment" | "fire_hazards"
  labelEn: string
  labelEs: string
  tradeSpecific?: string
  checklistPhase?: ChecklistPhase
  sectionTitle?: string
  triggerType?: ChecklistTriggerType
  triggerKey?: string
  renewalIntervalDays?: number | null
  renewalRuleNote?: string
  revisitOnChange?: boolean
  jobsiteId?: string | null
  sortOrder?: number
  isActive?: boolean
  status: "pass" | "fail" | "na" | "unanswered"
  notes?: string
  photoUri?: string
  audioUri?: string
  audioDuration?: number
  severity?: "low" | "medium" | "high" | "critical"
  oshaRef?: string
}

export interface JobsiteTradeAssignment {
  id: string
  jobsiteId: string
  trade: string
  workStatus: "pending_setup" | "active" | "standby" | "completed"
  isActiveToday: boolean
  activeOperations: string[]
  startedAt?: string | null
  updatedAt?: string | null
}

export interface SetupAuditHistoryEntry {
  action: "completed" | "reopened" | "renewal_due"
  status: SetupItemStatus
  actor: string
  reason?: SetupReopenReason | null
  notes?: string
  timestamp: string
}

export interface JobsiteSetupItemState {
  id: string
  jobsiteId: string
  trade: string
  templateItemId: string
  status: SetupItemStatus
  completedAt?: string | null
  completedBy?: string | null
  nextDueAt?: string | null
  reopenReason?: SetupReopenReason | null
  reopenNotes?: string | null
  reopenedAt?: string | null
  reopenedBy?: string | null
  history: SetupAuditHistoryEntry[]
}

export type AuditApprovalStatus = "pending_approval" | "approved" | "revision_requested" | "rejected"

export interface SubmissionRecord {
  id: string
  moduleType:
    | "daily_checklist"
    | "toolbox_talk"
    | "customer_coi"
    | "subcontractor_coi"
    | "claim_alert"
    | "add_equipment"
    | "loss_control"
    | "schedule_meeting"
    | "referral"
    | "near_miss"
    | "jha"
    | "equipment_inspection"
  title: string
  companyName: string
  foremanName: string
  foremanEmail: string
  jobSiteId: string
  jobSiteName: string
  timestamp: string
  syncStatus: SyncStatus
  emailStatus?: "pending" | "sent" | "failed"
  smsStatus?: "sent" | "failed" | "skipped"
  smsError?: string
  smsSid?: string
  smsSentAt?: string
  data: any
  recipients: string[]
  signatureUri?: string
  pdfGenerated?: boolean
  createdAt?: string
  approvalStatus?: AuditApprovalStatus
  approvedBy?: string
  approvedAt?: string
  approvalNotes?: string
}

export interface CertificationRecord {
  id: string
  workerId: string
  workerName: string
  certType: string
  certNumber: string
  issueDate: string
  expirationDate: string
  issuer: string
  cardPhotoUri?: string
  status: CertStatus
  verificationStatus?: VerificationStatus
  verifiedBy?: string | null
  verifiedAt?: string | null
  rejectionReason?: string | null
}

export interface EquipmentFleetItem {
  id: string
  unitNumber: string
  year: string
  make: string
  model: string
  type: string
  vinOrSerial: string
  estimatedValue: number
  dateAdded: string
  status: "active" | "in_repair" | "inspection_due"
  insuranceStatus: "insured" | "pending_backoffice" | "under_review" | "endorsed" | "declined"
  companyName?: string
  jobSiteId?: string
  jobSiteName?: string
  ownership?: "owned" | "rented" | "sub"
  disclaimerAcknowledged?: boolean
  disclaimerTimestamp?: string
  platePhotoUri?: string
  deliveryPhotoUri?: string
  lastInspectionDate?: string
  photoUri?: string
  endorsementNotes?: string
  endorsementStatusDate?: string
  reviewedBy?: string
}

export interface EmailDispatchLog {
  id: string
  submissionId?: string
  to: string[]
  cc?: string[]
  subject: string
  bodySummary: string
  timestamp: string
  priority: "normal" | "high" | "critical"
  type: string
}

export * from "./ticket"

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day';

export interface WorkerAttendanceRecord {
  id: string;
  workerId: string;
  workerName: string;
  jobSiteId: string;
  jobSiteName: string;
  date: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  notes?: string;
  markedBy: string;
  companyName: string;
  createdAt?: string;
}


export type CoiRequestStatus = 'pending_underwriter' | 'in_review' | 'issued' | 'rejected';
export type CoiUrgency = 'normal' | 'crew_stopped';

export interface CoiCoverages {
  gl: boolean;
  wc: boolean;
  auto: boolean;
  umbrella: boolean;
  glLimit?: string;
  autoLimit?: string;
  umbrellaLimit?: string;
  wcLimit?: string;
}

export interface CoiEndorsements {
  additionalInsured: boolean;
  waiverSubrogation: boolean;
  primaryNonContributory: boolean;
}

export interface CoiRequestRecord {
  id: string;
  companyName: string;
  jobSiteId: string;
  jobSiteName: string;
  jobNumber?: string;
  requestedByUserId?: string;
  requestedByName: string;
  requestedByRole: UserRole;
  holderName: string;
  holderAddress: string;
  holderContactName?: string;
  holderEmail: string;
  ccEmails: string[];
  coverages: CoiCoverages;
  endorsements: CoiEndorsements;
  urgency: CoiUrgency;
  notes?: string;
  contractDocUrl?: string | null;
  status: CoiRequestStatus;
  underwriterNotes?: string | null;
  issuedCoiUrl?: string | null;
  issuedByName?: string | null;
  issuedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}
