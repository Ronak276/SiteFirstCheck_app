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
    <div className="flex flex-col min-h-full bg-background animate-in fade-in duration-200">
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-border/80 bg-background/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" />
          {language === "es" ? "Volver" : "Back"}
        </button>

        <div className="text-center">
          <h2 className="text-sm font-bold text-foreground">
            {language === "es" ? "Agendar Reunión de Agencia" : "Schedule General Meeting"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            Insurance & Risk Advisory Session
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 8/14
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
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
    </div>
  )
}
