import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  ShieldCheck,
  FileCheck,
  WifiOff,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  ArrowRight,
} from "lucide-react"

interface OnboardingScreenProps {
  onComplete: () => void
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const { language, setLanguage } = useApp()
  const [currentSlide, setCurrentSlide] = React.useState(0)

  const slides = [
    {
      id: "safety",
      titleEn: "Field Safety in 2 Minutes",
      titleEs: "Seguridad en Obra en 2 Minutos",
      subtitleEn: "Daily digital checklists, 26 OSHA trade toolbox talks with QR code self-service worker sign-in, and pre-task JHA safety plans.",
      subtitleEs: "Checklists digitales diarios, 26 charlas OSHA con firma QR por celular y planes de análisis de riesgos JHA.",
      badgeEn: "Zero OSHA Violations",
      badgeEs: "Cero Infracciones OSHA",
      icon: ShieldCheck,
      imageSrc: "/images/onboarding/field_safety.jpg",
      color: "primary",
    },
    {
      id: "insurance",
      titleEn: "Instant Insurance & Fast COI",
      titleEs: "Seguros y Emisión Inmediata de COI",
      subtitleEn: "Request Certificates of Insurance for General Contractors in 30 seconds, audit subcontractor coverage limits, and broadcast instant claim notices.",
      subtitleEs: "Solicite certificados COI para clientes en 30 segundos, verifique pólizas de subcontratistas y emita alertas de siniestros.",
      badgeEn: "Full Liability Shield",
      badgeEs: "Blindaje de Responsabilidad",
      icon: FileCheck,
      imageSrc: "/images/onboarding/insurance_coi.jpg",
      color: "amber",
    },
    {
      id: "offline",
      titleEn: "100% Offline-First Reliability",
      titleEs: "100% Funcional Sin Señal (Offline)",
      subtitleEn: "Work seamlessly in basements and steel structures with zero signal. All inspections and signed PDFs queue securely and auto-sync when reconnected.",
      subtitleEs: "Trabaje en sótanos y obras sin internet. Todas las firmas e inspecciones se guardan y se sincronizan automáticamente al recuperar señal.",
      badgeEn: "Auto Cloud Sync",
      badgeEs: "Sincronización Automática",
      icon: WifiOff,
      imageSrc: "/images/onboarding/offline_sync.jpg",
      color: "emerald",
    },
  ]

  const slide = slides[currentSlide]

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide((prev) => prev + 1)
    } else {
      onComplete()
    }
  }

  const handleSkip = () => {
    onComplete()
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-between bg-background text-foreground select-none overflow-hidden animate-in fade-in duration-300">
      {/* Top Header: Language Switcher + Skip Button */}
      <div className="flex items-center justify-between p-4 z-10">
        <div
          role="group"
          aria-label="Language selection"
          className="inline-flex items-center p-0.5 rounded-full bg-muted/60 border border-border/60"
        >
          <button
            type="button"
            onClick={() => setLanguage("en")}
            aria-pressed={language === "en"}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
              language === "en"
                ? "bg-primary text-white shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>🇺🇸</span>
            <span>English</span>
          </button>
          <button
            type="button"
            onClick={() => setLanguage("es")}
            aria-pressed={language === "es"}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
              language === "es"
                ? "bg-primary text-white shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>🇲🇽</span>
            <span>Español</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="text-xs font-bold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-full transition-colors cursor-pointer"
        >
          {language === "es" ? "Omitir" : "Skip"}
        </button>
      </div>

      {/* Main Slide Carousel Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 max-w-lg mx-auto w-full min-h-0 overflow-y-auto">
        {/* Visual Illustration Card */}
        <div className="relative w-full aspect-4/3 max-h-[300px] rounded-3xl overflow-hidden shadow-md border border-border/80 bg-card mb-4 group">
          <img
            src={slide.imageSrc}
            alt={language === "es" ? slide.titleEs : slide.titleEn}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />

          {/* Floating Pill on image */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            <Badge className="bg-background/90 backdrop-blur-md text-foreground font-bold text-[10px] px-2.5 py-1 border border-border/50 shadow-xs">
              <slide.icon className="size-3 text-primary mr-1" />
              {language === "es" ? slide.badgeEs : slide.badgeEn}
            </Badge>
            <span className="text-[10px] font-bold text-white/90 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full">
              {currentSlide + 1} / {slides.length}
            </span>
          </div>
        </div>

        {/* Text Content */}
        <div className="text-center space-y-2 px-2">
          <h2 className="text-lg sm:text-xl font-black text-foreground tracking-tight leading-snug">
            {language === "es" ? slide.titleEs : slide.titleEn}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium leading-relaxed max-w-sm mx-auto">
            {language === "es" ? slide.subtitleEs : slide.subtitleEn}
          </p>
        </div>
      </div>

      {/* Bottom Controls: Step Dots Indicator & Next / Get Started Button */}
      <div className="p-4 sm:p-6 bg-background/95 backdrop-blur-md border-t border-border/40 space-y-4 max-w-lg mx-auto w-full">
        {/* Pagination Dots */}
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentSlide(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                currentSlide === idx
                  ? "w-7 bg-primary"
                  : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
              }`}
              title={`Slide ${idx + 1}`}
            />
          ))}
        </div>

        {/* Action Button */}
        <Button
          type="button"
          onClick={handleNext}
          className="w-full h-12 text-sm font-bold gap-2 shadow-lg rounded-2xl cursor-pointer"
        >
          <span>
            {currentSlide === slides.length - 1
              ? language === "es"
                ? "Comenzar e Iniciar Sesión"
                : "Get Started & Sign In"
              : language === "es"
              ? "Siguiente"
              : "Next"}
          </span>
          <ArrowRight className="size-4" />
        </Button>

        {currentSlide === slides.length - 1 && (
          <div className="flex items-center justify-center pt-1 text-center">
            <button
              type="button"
              onClick={handleSkip}
              className="text-xs text-muted-foreground hover:text-foreground font-semibold cursor-pointer transition-colors"
            >
              {language === "es"
                ? "¿Ya eres miembro? Iniciar Sesión o Registrarse"
                : "Already a member? Sign In or Register"}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
