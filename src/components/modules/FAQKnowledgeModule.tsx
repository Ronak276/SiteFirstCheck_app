import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ArrowLeft,
  HelpCircle,
  ChevronDown,
  Loader2,
  RefreshCw,
  AlertCircle,
  FileQuestion,
} from "lucide-react"
import { faqService, type FAQItem } from "@/services/faqService"

const CATEGORY_MAP: Record<string, { label: string; color: string }> = {
  general: { label: "General", color: "bg-muted text-muted-foreground border-border" },
  mobile_app: { label: "Field Guidance", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  toolbox_talks: { label: "Toolbox Talks", color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  coi_insurance: { label: "Insurance & COI", color: "bg-purple-500/10 text-purple-600 border-purple-500/20" },
  incidents_claims: { label: "Claims & Alerts", color: "bg-rose-500/10 text-rose-600 border-rose-500/20" },
  osha_compliance: { label: "OSHA Safety", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
}

export function FAQKnowledgeModule() {
  const { closeModule, role, language } = useApp()
  const [faqs, setFaqs] = React.useState<FAQItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [expandedId, setExpandedId] = React.useState<string | null>(null)

  const loadFaqs = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await faqService.getFaqsForRole(role)
    if (err) {
      setError(err.message)
    } else {
      setFaqs(data)
      // Open first FAQ by default for quick view
      if (data.length > 0) {
        setExpandedId(data[0].id)
      }
    }
    setLoading(false)
  }, [role])

  React.useEffect(() => {
    loadFaqs()
  }, [loadFaqs])

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  const roleTitle = role === "superintendent" ? (language === "es" ? "Superintendente" : "Superintendent") : role === "boss" ? (language === "es" ? "Vista Jefe / Dueño" : "Boss / Owner View") : role === "super_admin" ? (language === "es" ? "Vista Admin" : "Admin View") : (language === "es" ? "Vista Capataz" : "Foreman Field View")

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-12">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={closeModule}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3.5 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="text-[10px] font-semibold border-primary/30 text-primary bg-primary/5">
          {roleTitle}
        </Badge>
      </div>

      {/* Screen Title Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/20 space-y-1.5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/15 text-primary shrink-0 mt-0.5">
            <HelpCircle className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-foreground tracking-tight leading-snug">
              {language === "es" ? "Preguntas Frecuentes y Guía" : "FAQ & Field Guidance"}
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
              {language === "es"
                ? "Respuestas oficiales sobre seguridad, reportes, firmas y procedimientos en obra."
                : "Official safety procedures, toolbox talk rules, incident steps, and mobile app help."}
            </p>
          </div>
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center text-center space-y-2">
          <Loader2 className="size-7 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground font-medium">
            {language === "es" ? "Cargando preguntas de Supabase..." : "Loading FAQs from Supabase..."}
          </p>
        </div>
      ) : error ? (
        <div className="p-4 rounded-3xl border border-destructive/30 bg-destructive/5 text-center space-y-3">
          <AlertCircle className="size-6 text-destructive mx-auto" />
          <p className="text-xs text-destructive font-medium">{error}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={loadFaqs}
            className="h-8 text-xs gap-1.5 border-destructive/40 text-destructive"
          >
            <RefreshCw className="size-3.5" />
            {language === "es" ? "Reintentar" : "Retry"}
          </Button>
        </div>
      ) : faqs.length === 0 ? (
        <div className="py-16 text-center space-y-2 border border-dashed rounded-3xl border-border/80 p-6">
          <FileQuestion className="size-8 text-muted-foreground/60 mx-auto" />
          <h4 className="text-xs font-bold text-foreground">
            {language === "es" ? "No hay preguntas disponibles" : "No FAQs Available"}
          </h4>
          <p className="text-[11px] text-muted-foreground">
            {language === "es"
              ? "No se encontraron preguntas asignadas a tu rol actual en Supabase."
              : "No published questions found for your current role."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => {
            const isExpanded = expandedId === faq.id
            const cat = CATEGORY_MAP[faq.category] || {
              label: faq.category,
              color: "bg-muted text-muted-foreground border-border",
            }

            return (
              <div
                key={faq.id}
                className="rounded-2xl border border-border/80 bg-card overflow-hidden shadow-2xs transition-all"
              >
                {/* Question Row Header */}
                <button
                  type="button"
                  onClick={() => toggleExpand(faq.id)}
                  className="w-full text-left p-3.5 flex items-start justify-between gap-3 cursor-pointer hover:bg-muted/30 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9.5px] font-semibold border ${cat.color}`}
                      >
                        {cat.label}
                      </span>
                    </div>

                    <h3 className="text-xs font-bold text-foreground leading-snug">
                      {faq.question}
                    </h3>
                  </div>

                  <div className="pt-1 shrink-0 text-muted-foreground">
                    <ChevronDown
                      className={`size-4 transition-transform duration-200 ${
                        isExpanded ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </div>
                </button>

                {/* Answer Content */}
                {isExpanded && (
                  <div className="px-3.5 pb-3.5 pt-1 text-xs text-muted-foreground border-t border-border/50 bg-muted/15 leading-relaxed">
                    <p className="whitespace-pre-line text-foreground/90 font-normal">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
