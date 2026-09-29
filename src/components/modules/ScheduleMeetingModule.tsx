import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  ArrowLeft,
  Video,
  MapPin,
  Send,
  Phone,
  Calendar,
} from "lucide-react"

export function ScheduleMeetingModule() {
  const {
    closeModule,
    foremanName,
    companyName,
    brokerEmail,
    addSubmission,
    language,
  } = useApp()

  const meetingReasons = [
    { id: "policy", label: "Policy Question" },
    { id: "coverage", label: "Coverage Increase" },
    { id: "claim", label: "Open Claim Review" },
    { id: "contract", label: "Contract Indemnity Review" },
    { id: "audit", label: "Payroll / Annual Audit" },
    { id: "bonding", label: "Bid & Performance Bonding" },
    { id: "other", label: "General Account Review" },
  ]

  const timeSlots = [
    "08:00 AM",
    "09:30 AM",
    "11:00 AM",
    "01:30 PM",
    "03:00 PM",
    "04:30 PM",
  ]

  const [selectedReason, setSelectedReason] = React.useState("contract")
  const [meetingType, setMeetingType] = React.useState<"virtual" | "phone" | "in_person">("virtual")
  const [selectedDate, setSelectedDate] = React.useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0]
  )
  const [selectedTime, setSelectedTime] = React.useState("09:30 AM")
  const [notes, setNotes] = React.useState("Need quick review of wrap-up OCIP insurance requirements for GC contract.")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "schedule_meeting",
      title: `Meeting Booking: ${selectedReason.toUpperCase()} (${companyName})`,
      data: {
        reason: selectedReason,
        meetingFormat: meetingType,
        date: selectedDate,
        time: selectedTime,
        requestedBy: foremanName,
        notes,
      },
      recipients: [brokerEmail],
    })
    setIsSubmitting(false)
    closeModule()
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          Module 8/14
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-2">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <Calendar className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Agendar Reunión de Agencia" : "Schedule Agency Meeting"}
              </h2>
              <Badge variant="outline" className="text-[9.5px] text-primary border-primary/30 bg-primary/5 shrink-0">
                1-on-1 Advisory
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Coordine una sesión con su corredor de seguros o especialista en riesgos para revisar pólizas o renovaciones."
                : "Book a strategic consultation with your Dedicated Risk Advisor for renewal planning, audits, or coverage review."}
            </p>
          </div>
        </div>
      </div>
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            Select Meeting Reason:
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {meetingReasons.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedReason(r.id)}
                className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  selectedReason === r.id
                    ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                    : "border-border bg-card text-muted-foreground hover:bg-muted/40"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            Meeting Format:
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMeetingType("virtual")}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                meetingType === "virtual"
                  ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              <Video className="size-4" />
              <span>Video Call (Zoom)</span>
            </button>
            <button
              type="button"
              onClick={() => setMeetingType("phone")}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                meetingType === "phone"
                  ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              <Phone className="size-4" />
              <span>Phone Call</span>
            </button>
            <button
              type="button"
              onClick={() => setMeetingType("in_person")}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center gap-1 transition-all ${
                meetingType === "in_person"
                  ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/30"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              <MapPin className="size-4" />
              <span>Jobsite / Office</span>
            </button>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Select Date & Live Available Timeslots
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Requested Date:
              </label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                Available Open Slots:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {timeSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedTime(slot)}
                    className={`py-2 px-1 rounded-xl border text-xs font-mono font-medium text-center transition-all ${
                      selectedTime === slot
                        ? "border-primary bg-primary text-primary-foreground font-bold shadow-xs"
                        : "border-border bg-muted/20 text-foreground hover:bg-muted"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Specific Questions / Notes for Broker:
              </label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="text-xs"
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        <div className="pt-2">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Send Calendar Booking Request
          </Button>
        </div>
      </div>
  )
}
