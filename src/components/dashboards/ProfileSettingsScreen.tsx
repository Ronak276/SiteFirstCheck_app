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
    return role === "foreman" ? "SF" : role === "boss" ? "MG" : "AD"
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
    showToast(isDarkMode ? "Light Mode Active" : "Dark Mode Active", isDarkMode ? "Switched to clean daytime theme" : "Switched to high-contrast night theme", "info")
  }

  const handleSelectLanguage = (newLang: "en" | "es") => {
    setLanguage(newLang)
    showToast(newLang === "es" ? "Idioma Actualizado" : "Language Updated", newLang === "es" ? "Cambiado a Español" : "Switched to English", "success")
  }

  const handleOpenEmergency = () => {
    openModule("emergency_info")
  }

  return (
    <div className="px-4 py-4 space-y-4 animate-in fade-in duration-200 w-full max-w-full overflow-hidden pb-8">
      {/* Top Header Navigation Bar */}
      <div className="flex items-center justify-between pb-0.5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-muted/60 hover:bg-muted px-3 py-1.5 rounded-full border border-border/60"
        >
          <ArrowLeft className="size-3.5" />
          <span>{language === "es" ? "Volver" : "Back"}</span>
        </button>

        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 text-[10px] font-bold px-2.5 py-0.5">
          {language === "es" ? "Configuración" : "Settings & Profile"}
        </Badge>
      </div>

      {/* Hero Profile Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-primary/5 to-card p-4 text-foreground shadow-2xs border border-primary/25 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white font-black text-sm shadow-xs">
              {getInitials()}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug truncate" title={foremanName}>
                {foremanName}
              </h2>
              <p className="text-[11px] text-muted-foreground font-medium truncate mt-0.5" title={companyName}>
                {companyName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setIsEditProfileOpen(!isEditProfileOpen)}
              className="text-[10px] font-bold h-7 rounded-lg border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap px-2.5"
            >
              {isEditProfileOpen ? "Cancel" : "Edit Profile"}
            </Button>
            <Badge className="bg-primary text-white text-[10px] font-bold px-2.5 py-1 shadow-2xs whitespace-nowrap">
              {role === "foreman" ? t.foreman : role === "boss" ? t.boss : t.superAdmin}
            </Badge>
          </div>
        </div>

        {/* Dynamic Inline Profile Editor */}
        {isEditProfileOpen && (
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

        <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/60 pt-2.5 font-medium gap-2">
          <span className="text-[10.5px] font-mono shrink-0">ID: #RRM-9941</span>
          <span className="font-semibold text-foreground text-[10.5px] font-mono truncate" title={foremanEmail}>
            {foremanEmail}
          </span>
        </div>
      </div>

      {/* Section 1: User Perspective / Role Switcher (Hidden as requested)
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        ...
      </div>
      */}

      {/* Section 2: Bilingual Language Selection */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="size-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Idioma de la Aplicación" : "App Language (Bilingual)"}
            </h3>
          </div>
          <Badge variant="outline" className="text-[9.5px] font-bold px-2 py-0.5">
            {language.toUpperCase()}
          </Badge>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {language === "es"
            ? "Selecciona el idioma predeterminado para pláticas de seguridad, checklists y firmas."
            : "Select language for safety briefs, OSHA protocols, inspection checklists, and sign-offs."}
        </p>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => handleSelectLanguage("en")}
            className={`flex items-center justify-between p-3 rounded-2xl border font-bold transition-all cursor-pointer active:scale-98 ${
              language === "en"
                ? "bg-primary/10 text-primary border-primary shadow-2xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-base leading-none">🇺🇸</span>
              <span className="text-xs">English (US)</span>
            </div>
            {language === "en" && <CheckCircle2 className="size-4 text-primary shrink-0 ml-1" />}
          </button>

          <button
            type="button"
            onClick={() => handleSelectLanguage("es")}
            className={`flex items-center justify-between p-3 rounded-2xl border font-bold transition-all cursor-pointer active:scale-98 ${
              language === "es"
                ? "bg-primary/10 text-primary border-primary shadow-2xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-base leading-none">🇲🇽</span>
              <span className="text-xs">Español</span>
            </div>
            {language === "es" && <CheckCircle2 className="size-4 text-primary shrink-0 ml-1" />}
          </button>
        </div>
      </div>

      {/* Section 2.5: Appearance & Dark Mode Toggle */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isDarkMode ? <Moon className="size-4 text-primary" /> : <Sun className="size-4 text-primary" />}
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Apariencia y Modo Oscuro" : "Theme & Dark Mode"}
            </h3>
          </div>
          <Badge variant="outline" className="text-[9.5px] font-bold px-2 py-0.5">
            {isDarkMode ? (language === "es" ? "Oscuro" : "Dark Mode") : (language === "es" ? "Claro" : "Light Mode")}
          </Badge>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {language === "es"
            ? "Cambia entre el modo claro de alto contraste y el modo oscuro para trabajo nocturno."
            : "Toggle between high-contrast daylight mode and low-glare dark mode for night work."}
        </p>

        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/30 border border-border/80">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {isDarkMode ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
            </div>
            <div>
              <p className="text-xs font-bold text-foreground leading-snug">
                {isDarkMode ? "Dark Mode Active" : "Light Mode Active"}
              </p>
              <p className="text-[10.5px] text-muted-foreground">
                {isDarkMode ? "Optimized for low-light conditions" : "Optimized for outdoor sunlight"}
              </p>
            </div>
          </div>

          <Switch
            checked={isDarkMode}
            onCheckedChange={handleToggleTheme}
          />
        </div>
      </div>

      {/* Section 3: Field Connectivity & Offline Sync */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wifi className="size-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Conectividad y Sincronización" : "Field Connectivity & Cloud Sync"}
            </h3>
          </div>
          <Badge className={`text-[9.5px] font-bold px-2 py-0.5 border-0 ${
            isOnline ? "bg-emerald-500/15 text-emerald-800" : "bg-amber-500/15 text-amber-800 animate-pulse"
          }`}>
            {isOnline ? (language === "es" ? "En Línea" : "Online") : (language === "es" ? "Sin Red" : "Offline")}
          </Badge>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/30 border border-border/80 gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {isOnline ? (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700">
                <Wifi className="size-4.5" />
              </div>
            ) : (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 animate-pulse">
                <WifiOff className="size-4.5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="font-bold text-foreground text-xs truncate">
                {isOnline
                  ? language === "es"
                    ? "En Línea y Sincronizado"
                    : "Online & Cloud Synced"
                  : language === "es"
                  ? "Sin Conexión (Borradores Locales)"
                  : "Offline Mode (Local Storage)"}
              </p>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {pendingCount > 0
                  ? `${pendingCount} ${language === "es" ? "formularios pendientes" : "submissions waiting for sync"}`
                  : language === "es"
                  ? "Todos los registros respaldados"
                  : "All submissions up to date"}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant={isOnline ? "outline" : "default"}
            onClick={toggleOnlineStatus}
            className="text-xs h-8 px-3 font-bold rounded-xl shrink-0 whitespace-nowrap"
          >
            {isOnline
              ? language === "es"
                ? "Simular Offline"
                : "Simulate Offline"
              : language === "es"
              ? "Restaurar Red"
              : "Restore Online"}
          </Button>
        </div>
      </div>

      {/* Section: FAQ Knowledge Base */}
      <div className="rounded-3xl border border-primary/30 bg-primary/5 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HelpCircle className="size-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Preguntas Frecuentes y Ayuda" : "FAQ & Knowledge Base"}
            </h3>
          </div>
          <Badge className="bg-primary/20 text-primary border-primary/30 font-bold text-[9.5px] px-2 py-0.5" variant="outline">
            {role === "boss" ? "Boss View" : role === "super_admin" ? "Admin View" : "Foreman View"}
          </Badge>
        </div>

        <div
          onClick={() => openModule("faq_knowledge")}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-primary/20 bg-card hover:bg-primary/10 cursor-pointer transition-all active:scale-98 shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-black text-xs shadow-xs">
              <HelpCircle className="size-5" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-foreground text-xs">
                {language === "es" ? "Ver Preguntas y Respuestas" : "Open FAQs & Guidance"}
              </h4>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {language === "es" ? "Procedimientos y reglas de seguridad" : "Official safety answers & mobile app help"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-primary shrink-0" />
        </div>

        {/* Support Desk Action Card */}
        <div
          onClick={() => navigate("/support")}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-primary/20 bg-card hover:bg-primary/10 cursor-pointer transition-all active:scale-98 shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-white font-black text-xs shadow-xs">
              <Shield className="size-5" />
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-foreground text-xs">
                {language === "es" ? "Centro de Soporte Técnico" : "Field Support Desk"}
              </h4>
              <p className="text-[10.5px] text-muted-foreground truncate">
                {language === "es" ? "Reportar problemas y tickets de seguridad" : "Report issues, sync problems & live supervisor chat"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-primary shrink-0" />
        </div>
      </div>

      {/* Section 4: Jobsite Emergency 911 Action */}
      <div className="rounded-3xl border border-rose-500/30 bg-rose-500/5 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-rose-600" />
            <h3 className="text-xs font-bold text-rose-900">
              {language === "es" ? "Emergencias de Seguridad en Obra" : "Jobsite Emergency Protocol"}
            </h3>
          </div>
          <Badge className="bg-rose-600 text-white font-bold text-[9.5px] px-2 py-0.5">
            911 Active
          </Badge>
        </div>

        <div
          onClick={handleOpenEmergency}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-rose-500/30 bg-card hover:bg-rose-500/10 cursor-pointer transition-all active:scale-98 shadow-xs"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white font-black text-xs shadow-xs">
              911
            </div>
            <div className="min-w-0">
              <h4 className="font-bold text-rose-900 text-xs">
                {language === "es" ? "Acción de Emergencia 911 y Hospital" : "Emergency 911 & Trauma Center"}
              </h4>
              <p className="text-[10.5px] text-rose-700 truncate">
                {language === "es" ? "Hospital de trauma más cercano y marcación rápida" : "Nearest Level 1 Trauma Center & rapid dialing"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-rose-600 shrink-0" />
        </div>
      </div>

      {/* Interactive App Tour / Onboarding Replay */}
      <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-card p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Guía Rápida de la Aplicación" : "App Feature Tour & Overview"}
            </h3>
          </div>
          <Badge variant="outline" className="text-[10px] text-primary border-primary/30 bg-primary/5">
            3 Slides
          </Badge>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {language === "es"
            ? "Vuelve a ver la presentación de funciones clave: Checklists de 2 minutos, emisión de COI y trabajo offline."
            : "Replay the feature walkthrough for 2-minute safety checklists, instant COI certificates, and offline mode."}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              restartOnboarding(false)
              navigate("/")
            }}
            className="w-full text-xs font-bold gap-1.5 h-9 rounded-xl border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
          >
            <Sparkles className="size-3.5" />
            <span>{language === "es" ? "Ver Walkthrough" : "Replay Walkthrough"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              restartOnboarding(true)
              navigate("/")
            }}
            className="w-full text-xs font-bold gap-1.5 h-9 rounded-xl border-amber-500/30 text-amber-600 hover:bg-amber-500/10 cursor-pointer"
          >
            <RefreshCw className="size-3.5" />
            <span>{language === "es" ? "Probar Onboarding → Login" : "Test Onboarding → Login"}</span>
          </Button>
        </div>
      </div>

      {/* Account Session & Authentication Control */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Sesión y Cuenta de Usuario" : "Account & Authentication"}
            </h3>
          </div>
          <Badge variant="outline" className="text-[9.5px] font-bold px-2 py-0.5 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
            {isAuthenticated ? (language === "es" ? "Autenticado" : "Active Session") : "Logged Out"}
          </Badge>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {language === "es"
            ? "Inicia sesión con otra cuenta de supervisor, cambia de empresa o cierra sesión de este dispositivo."
            : "Sign in with a different supervisor profile, switch company access, or sign out on this device."}
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={openAuthModal}
            className="h-10 text-xs font-bold gap-1.5 rounded-2xl border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
          >
            <User className="size-3.5" />
            <span>{language === "es" ? "Cambiar Cuenta" : "Login / Signup"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={logout}
            className="h-10 text-xs font-bold gap-1.5 rounded-2xl border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>{language === "es" ? "Cerrar Sesión" : "Sign Out"}</span>
          </Button>
        </div>
      </div>

      {/* Section 5: App Information Footer */}
      <div className="p-4 rounded-3xl border border-border/80 bg-muted/20 text-center text-xs text-muted-foreground space-y-1">
        <p className="font-bold text-foreground">RRM Service & Safety Field Hub</p>
        <p className="text-[11px]">Version 1.2.4 Enterprise Build • Client Account #RRM-9941</p>
        <p className="text-[10.5px] font-mono text-muted-foreground pt-1">
          Broker Support: {brokerEmail}
        </p>
      </div>

      {/* Return Action Button */}
      <Button
        type="button"
        onClick={() => navigate(-1)}
        className="w-full h-11 text-xs sm:text-sm font-bold bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-transform"
      >
        <ArrowLeft className="size-4" />
        <span>{language === "es" ? "Guardar y Volver a la Obra" : "Done & Return to Jobsite"}</span>
      </Button>
    </div>
  )
}


