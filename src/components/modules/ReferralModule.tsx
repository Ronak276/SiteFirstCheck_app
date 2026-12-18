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
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-card p-4 text-foreground shadow-2xs border border-amber-500/30 space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <Gift className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
                {language === "es" ? "Recomendar Empresa" : "Refer a Company"}
              </h2>
              <Badge variant="warning" className="text-[9.5px] font-bold shrink-0">
                {language === "es" ? "12 Camisetas High-Vis" : "12 High-Vis Shirts"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              {language === "es"
                ? "Recomienda otra empresa de construcción y entregaremos una caja de 12 camisetas de seguridad de alta visibilidad personalizadas para tu cuadrilla."
                : "Refer another construction contractor and we will deliver a box of 12 custom High-Vis safety shirts directly to your jobsite crew."}
            </p>
          </div>
        </div>
      </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-primary">
              {language === "es" ? "Información del Contratista Referido" : "Contractor Lead Information"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-0 text-xs">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Nombre de la Empresa:" : "Company Name:"}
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
                  {language === "es" ? "Contacto / Dueño:" : "Contact Person / Owner:"}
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
                  {language === "es" ? "Oficio Principal:" : "Primary Trade:"}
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
                  {language === "es" ? "Teléfono:" : "Phone Number:"}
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
                  {language === "es" ? "Correo Electrónico:" : "Email Address:"}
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
                {language === "es" ? "Tallas de Camiseta para tu Cuadrilla:" : "Your Crew T-Shirt Size Breakdown for Reward Box:"}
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
                {language === "es" ? "Notas / Detalles de Presentación:" : "Notes / Introduction Details:"}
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
            {language === "es" ? "Enviar Referencia y Reclamar Camisetas" : "Submit Referral & Claim Crew Reward Box"}
          </Button>
        </div>
      </div>
  )
}
