import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  ArrowLeft,
  Gift,
  Send,
} from "lucide-react"

export function ReferralModule() {
  const {
    closeModule,
    foremanName,
    brokerEmail,
    addSubmission,
    language,
  } = useApp()

  const [refCompany, setRefCompany] = React.useState("")
  const [refContact, setRefContact] = React.useState("")
  const [refPhone, setRefPhone] = React.useState("")
  const [refEmail, setRefEmail] = React.useState("")
  const [refTrade, setRefTrade] = React.useState("")
  const [shirtSizes, setShirtSizes] = React.useState("L (4), XL (6), 2XL (2)")
  const [notes, setNotes] = React.useState("Great framing contractor working across our site, looking for better risk management.")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async () => {
    setIsSubmitting(true)
    await addSubmission({
      moduleType: "referral",
      title: `Contractor Referral: ${refCompany} (Referred by ${foremanName})`,
      data: {
        referralCompany: refCompany,
        contactName: refContact,
        phone: refPhone,
        email: refEmail,
        trade: refTrade,
        crewShirtSizes: shirtSizes,
        notes,
      },
      recipients: ["referrals@reliableriskmgmt.com", brokerEmail],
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
            {language === "es" ? "Programa de Referidos" : "Crew Referral Program"}
          </h2>
          <p className="text-[10px] text-muted-foreground font-medium">
            Refer a Contractor & Earn Free High-Vis Crew Shirts
          </p>
        </div>

        <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/20">
          Module 9/14
        </Badge>
      </div>

      <div className="p-4 space-y-4 flex-1 pb-20">
        <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-card p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-400">
                <Gift className="size-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground">
                  Free Crew Reward Box!
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Refer another construction company and we will ship a box of 12 custom High-Vis ANSI safety shirts to your crew.
                </p>
              </div>
            </div>
            <Badge variant="warning" className="text-[10px] h-5">
              12 High-Vis Shirts
            </Badge>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              Contractor Lead Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Company Name:
              </label>
              <Input
                value={refCompany}
                onChange={(e) => setRefCompany(e.target.value)}
                className="text-xs"
                placeholder="e.g. Apex Framing & Drywall LLC"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Contact Person / Owner:
                </label>
                <Input
                  value={refContact}
                  onChange={(e) => setRefContact(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. Jason Miller"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Primary Trade:
                </label>
                <Input
                  value={refTrade}
                  onChange={(e) => setRefTrade(e.target.value)}
                  className="text-xs"
                  placeholder="e.g. Framing, Roofing, Electrical"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Phone Number:
                </label>
                <Input
                  value={refPhone}
                  onChange={(e) => setRefPhone(e.target.value)}
                  className="text-xs"
                  placeholder="(555) 000-0000"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Email Address:
                </label>
                <Input
                  type="email"
                  value={refEmail}
                  onChange={(e) => setRefEmail(e.target.value)}
                  className="text-xs"
                  placeholder="jason@apexframing.com"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Your Crew T-Shirt Size Breakdown for Reward Box:
              </label>
              <Input
                value={shirtSizes}
                onChange={(e) => setShirtSizes(e.target.value)}
                className="text-xs"
                placeholder="e.g. M (2), L (4), XL (4), 2XL (2)"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Notes / Introduction Details:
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
            disabled={isSubmitting || !refCompany || !refPhone}
            className="w-full text-xs font-bold gap-2 shadow-lg h-11"
          >
            <Send className="size-4" />
            Submit Referral & Claim Crew Reward Box
          </Button>
        </div>
      </div>
    </div>
  )
}
