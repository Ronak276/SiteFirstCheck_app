import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  ArrowLeft,
  User,
  UserCheck,
  Globe,
  Wifi,
  WifiOff,
  AlertTriangle,
  RefreshCw,
  Building2,
  Shield,
  PhoneCall,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Info,
  Check,
  LogOut,
  Moon,
  Sun,
  HelpCircle,
  Type,
} from "lucide-react"

export function ProfileSettingsScreen() {
  const navigate = useNavigate()
  const {
    role,
    setRole,
    language,
    setLanguage,
    isDarkMode,
    toggleDarkMode,
    fontSize,
    setFontSize,
    isOnline,
    toggleOnlineStatus,
    pendingCount,
    syncAllPending,
    openModule,
    companyName,
    foremanName,
    foremanEmail,
    updateProfile,
    bossEmail,
    brokerEmail,
    restartOnboarding,
    openAuthModal,
    logout,
    isAuthenticated,
    showToast,
    t,
  } = useApp()

  const isSuperintendent = role === "superintendent"
  const [isEditProfileOpen, setIsEditProfileOpen] = React.useState(false)
  const [editName, setEditName] = React.useState(foremanName)
  const [editCompany, setEditCompany] = React.useState(companyName)
  const [editEmail, setEditEmail] = React.useState(foremanEmail)

  React.useEffect(() => {
    setEditName(foremanName)
    setEditCompany(companyName)
    setEditEmail(foremanEmail)
  }, [foremanName, companyName, foremanEmail])

  const getInitials = () => {
    if (foremanName && foremanName.trim()) {
      const parts = foremanName.trim().split(" ")
      if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase()
      }
      return parts[0].slice(0, 2).toUpperCase()
    }
    return role === "foreman" ? "SF" : role === "boss" ? "MG" : role === "superintendent" ? "SU" : "AD"
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editName.trim()) {
      showToast("Name Required", "Please enter a valid name", "warning")
      return
    }
    updateProfile({
      foremanName: editName.trim(),
      companyName: editCompany.trim() || "Titan Concrete & Masonry Contractors LLC",
      foremanEmail: editEmail.trim() || foremanEmail,
    })
    setIsEditProfileOpen(false)
  }

  const handleSelectRole = (newRole: "foreman" | "boss" | "super_admin") => {
    setRole(newRole)
    const roleName = newRole === "foreman" ? "Foreman" : newRole === "boss" ? "Owner / Boss" : "Safety Super Admin"
    showToast("Role Switched", `Switched active role to ${roleName}`, "info")
  }

  const handleToggleTheme = () => {
    toggleDarkMode()
    const isEs = language === "es"
    showToast(
      isDarkMode
        ? (isEs ? "Modo Claro Activo" : "Light Mode Active")
        : (isEs ? "Modo Oscuro Activo" : "Dark Mode Active"),
      isDarkMode
        ? (isEs ? "Cambiado al tema diurno limpio" : "Switched to clean daytime theme")
        : (isEs ? "Cambiado al tema nocturno de alto contraste" : "Switched to high-contrast night theme"),
      "info"
    )
  }

  const handleSelectLanguage = (newLang: "en" | "es") => {
    setLanguage(newLang)
    showToast(newLang === "es" ? "Idioma Actualizado" : "Language Updated", newLang === "es" ? "Cambiado a Español" : "Switched to English", "success")
  }

  const handleOpenEmergency = () => {
    openModule("emergency_info")
  }

  return (
    <div className="px-4 py-2 space-y-3 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-2.5 py-1 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2 py-0.5">
          {language === "es" ? "Configuración" : "Settings & Profile"}
        </Badge>
      </div>

      {/* Hero Profile Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-3">
        {/* Top: Avatar + Full Name + Role Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white font-black text-sm shadow-xs">
              {getInitials()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="text-sm sm:text-base font-black text-foreground tracking-tight leading-tight truncate">
                  {foremanName}
                </h2>
                <Badge className="bg-primary text-white text-[9.5px] font-bold px-2 py-0.5 shadow-2xs whitespace-nowrap">
                  {role === "foreman" ? t.foreman : role === "boss" ? t.boss : role === "superintendent" ? (language === "es" ? "Superintendente" : "Superintendent") : t.superAdmin}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground font-medium truncate mt-0.5" title={companyName}>
                {companyName}
              </p>
            </div>
          </div>
        </div>

        {/* Profile Meta & Actions: Email, ID & Edit Button */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
          {isSuperintendent ? (
            <span className="min-w-0 text-xs font-medium [overflow-wrap:anywhere]">{foremanEmail}</span>
          ) : (
            <>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-[10px] font-mono text-muted-foreground shrink-0 bg-muted/60 px-1.5 py-0.5 rounded border border-border/50">
                  #SFC-9941
                </span>
                <span className="font-semibold text-foreground text-[10.5px] font-mono truncate" title={foremanEmail}>
                  {foremanEmail}
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setIsEditProfileOpen(!isEditProfileOpen)}
                className="text-[10.5px] font-bold h-7 rounded-lg border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap px-2.5 shrink-0"
              >
                {isEditProfileOpen ? "Cancel" : "Edit Details"}
              </Button>
            </>
          )}
        </div>

        {/* Dynamic Inline Profile Editor */}
        {!isSuperintendent && isEditProfileOpen && (
          <form onSubmit={handleSaveProfile} className="p-3.5 rounded-2xl bg-background/95 border border-primary/30 space-y-3 animate-in fade-in duration-150">
            <h4 className="text-xs font-bold text-foreground">Edit Account & Contractor Details</h4>
            <div className="space-y-2">
              <div>
                <label className="text-[10.5px] font-semibold text-muted-foreground block mb-1">
                  Full Name / Foreman Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-primary"
                  placeholder="Carlos Vance"
                  required
                />
              </div>

              <div>
                <label className="text-[10.5px] font-semibold text-muted-foreground block mb-1">
                  Company / Organization Name
                </label>
                <input
                  type="text"
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-primary"
                  placeholder="ABC Construction LLC"
                  required
                />
              </div>

              <div>
                <label className="text-[10.5px] font-semibold text-muted-foreground block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded-xl border border-border/80 bg-background px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-primary"
                  placeholder="foreman@company.com"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setIsEditProfileOpen(false)}
                className="text-[11px] h-7"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="xs"
                className="bg-primary text-white text-[11px] font-bold h-7 px-3 rounded-lg shadow-2xs"
              >
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </div>

      {/* Section 1: User Perspective / Role Switcher (Hidden as requested)
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        ...
      </div>
      */}

      {/* Compact Preferences: Language, Theme & Connectivity */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3.5">
        <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <Globe className="size-3.5 text-primary" />
          <span>{language === "es" ? "Preferencias y Conectividad" : "Preferences & Connectivity"}</span>
        </h3>

        {/* 1. App Language */}
        <div className="flex items-center justify-between gap-3 pt-0.5">
          <div className="min-w-0">
            <p className="text-xs font-bold text-foreground leading-tight">
              {language === "es" ? "Idioma" : "App Language"}
            </p>
            <p className="text-[10.5px] text-muted-foreground truncate">
              {language === "es" ? "Español seleccionado" : "English (US) active"}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-muted/60 border border-border/70 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectLanguage("en")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                language === "en"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>🇺🇸</span>
              <span>EN</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectLanguage("es")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                language === "es"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span>🇲🇽</span>
              <span>ES</span>
            </button>
          </div>
        </div>

        <div className="h-px bg-border/60" />

        {/* 2. Theme & Dark Mode */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {isDarkMode ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground leading-tight">
                {isDarkMode
                  ? (language === "es" ? "Modo Oscuro" : "Dark Mode")
                  : (language === "es" ? "Modo Claro" : "Light Mode")}
              </p>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {isDarkMode
                  ? (language === "es" ? "Trabajo nocturno con bajo reflejo" : "Low-glare night work")
                  : (language === "es" ? "Luz diurna de alto contraste" : "High-contrast daylight")}
              </p>
            </div>
          </div>

          <Switch
            checked={isDarkMode}
            onCheckedChange={handleToggleTheme}
          />
        </div>

        <div className="h-px bg-border/60" />

        {/* 3. App Text Size */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Type className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground leading-tight">
                {language === "es" ? "Tamaño del texto" : "Text Size"}
              </p>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {language === "es" ? "Ajusta el texto de la aplicación" : "Adjust app text size"}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label={language === "es" ? "Tamaño del texto" : "Text size"}
            className="inline-flex shrink-0 rounded-xl border border-border/70 bg-muted/60 p-1"
          >
            {(["small", "medium", "large"] as const).map((size) => (
              <button
                key={size}
                type="button"
                aria-pressed={fontSize === size}
                onClick={() => setFontSize(size)}
                className={`min-h-8 rounded-lg px-2 text-[10px] font-bold capitalize transition-all ${
                  fontSize === size
                    ? "bg-primary text-white shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {language === "es"
                  ? size === "small" ? "Pequeño" : size === "medium" ? "Mediano" : "Grande"
                  : size}
              </button>
            ))}
          </div>
        </div>

        <div className="h-px bg-border/60" />

        {/* 4. Field Connectivity & Sync */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${
              isOnline ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700 animate-pulse"
            }`}>
              {isOnline ? <Wifi className="size-4" /> : <WifiOff className="size-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-foreground leading-tight truncate">
                  {isOnline ? (language === "es" ? "En Línea" : "Online & Synced") : (language === "es" ? "Sin Red" : "Offline Mode")}
                </p>
                <Badge className={`text-[8.5px] font-bold px-1.5 py-0 border-0 ${
                  isOnline ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700"
                }`}>
                  {isOnline ? "Cloud" : "Local"}
                </Badge>
              </div>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {pendingCount > 0 ? `${pendingCount} drafts pending` : "All submissions synced"}
              </p>
            </div>
          </div>

          <Button
            size="xs"
            variant={isOnline ? "outline" : "default"}
            onClick={toggleOnlineStatus}
            className="text-[11px] h-7 px-2.5 font-bold rounded-lg shrink-0 whitespace-nowrap"
          >
            {isOnline ? "Simulate Offline" : "Restore Online"}
          </Button>
        </div>
      </div>

      {/* Help, Support & Emergency Protocol */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-2.5">
        <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
          <HelpCircle className="size-3.5 text-primary" />
          <span>{language === "es" ? "Ayuda y Emergencias" : "Support & Emergency"}</span>
        </h3>

        {/* FAQ Item */}
        <div
          onClick={() => openModule("faq_knowledge")}
          className="flex items-center justify-between p-2.5 rounded-2xl bg-muted/30 hover:bg-muted/60 border border-border/60 cursor-pointer transition-colors active:scale-98"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <HelpCircle className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground leading-tight truncate">
                {language === "es" ? "Preguntas y Guía" : "FAQs & OSHA Guidance"}
              </p>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {language === "es" ? "Reglas y respuestas rápidas" : "Safety answers & procedures"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground shrink-0" />
        </div>

        {/* Support Desk Item */}
        <div
          onClick={() => navigate("/support")}
          className="flex items-center justify-between p-2.5 rounded-2xl bg-muted/30 hover:bg-muted/60 border border-border/60 cursor-pointer transition-colors active:scale-98"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Shield className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground leading-tight truncate">
                {language === "es" ? "Soporte Técnico" : "Field Support Desk"}
              </p>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {language === "es" ? "Reportar problemas o tickets" : "Report issues & sync tickets"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground shrink-0" />
        </div>

        {/* Emergency 911 Item */}
        <div
          onClick={handleOpenEmergency}
          className="flex items-center justify-between p-2.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/25 cursor-pointer transition-colors active:scale-98"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white font-black text-[11px] shadow-2xs">
              911
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-rose-950 leading-tight truncate">
                {language === "es" ? "Emergencia 911 y Hospital" : "Emergency 911 & Trauma Clinic"}
              </p>
              <p className="text-[10.5px] text-rose-700 truncate">
                {language === "es" ? "Marcación rápida de emergencia" : "Nearest Level 1 center & dispatch"}
              </p>
            </div>
          </div>
          <Badge className="bg-rose-600 text-white text-[9px] font-bold px-1.5 py-0.5 shrink-0">
            Active
          </Badge>
        </div>
      </div>

      {/* Account Session & Sign Out */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            <div>
              <h3 className="text-xs font-bold text-foreground">
                {language === "es" ? "Cuenta y Sesión" : "Account & Authentication"}
              </h3>
              <p className="text-[10.5px] text-muted-foreground [overflow-wrap:anywhere]">
                {isAuthenticated ? foremanEmail : "Not authenticated"}
              </p>
            </div>
          </div>

          <Badge variant="outline" className="text-[9.5px] font-bold px-2 py-0.5 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
            {isAuthenticated ? (language === "es" ? "Activa" : "Active Session") : "Logged Out"}
          </Badge>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={logout}
          className="w-full h-10 text-xs font-bold gap-2 rounded-2xl border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer active:scale-98 transition-all"
        >
          <LogOut className="size-4" />
          <span>{language === "es" ? "Cerrar Sesión en este Dispositivo" : "Sign Out of Account"}</span>
        </Button>
      </div>

      {/* Minimal Footer */}
      {!isSuperintendent && (
        <div className="pt-2 text-center text-xs text-muted-foreground space-y-0.5">
          <p className="text-[11px] font-semibold text-foreground/80">SiteFirstCheck Field Hub v1.2.4 • Client #SFC-9941</p>
          <p className="text-[10px] text-muted-foreground/70 font-mono">
            Broker: John Grace at Reliable Risk Management • {brokerEmail}
          </p>
        </div>
      )}
    </div>
  )
}


