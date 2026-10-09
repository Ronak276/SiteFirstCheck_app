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
    bossEmail,
    brokerEmail,
    restartOnboarding,
    openAuthModal,
    logout,
    isAuthenticated,
    showToast,
    t,
  } = useApp()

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
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-white font-black text-sm shadow-xs">
              {role === "foreman" ? "SF" : role === "boss" ? "MG" : "AD"}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-foreground tracking-tight leading-snug truncate">
                {foremanName}
              </h2>
              <p className="text-[11px] text-muted-foreground font-medium truncate mt-0.5">
                {companyName}
              </p>
            </div>
          </div>

          <Badge className="bg-primary text-white text-[10px] font-bold px-2.5 py-1 shrink-0 shadow-2xs">
            {role === "foreman" ? t.foreman : role === "boss" ? t.boss : t.superAdmin}
          </Badge>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border/60 pt-2.5 font-medium">
          <span className="text-[10.5px] font-mono">ID: #RRM-9941</span>
          <span className="font-semibold text-foreground text-[10.5px] font-mono truncate max-w-[180px]">
            {foremanEmail}
          </span>
        </div>
      </div>

      {/* Section 1: User Perspective / Role Switcher */}
      <div className="rounded-3xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="size-4 text-primary" />
            <h3 className="text-xs font-bold text-foreground">
              {language === "es" ? "Perspectiva de Rol" : "User Perspective / Role"}
            </h3>
          </div>
          <span className="text-[10px] text-muted-foreground font-medium">
            {language === "es" ? "3 Perfiles" : "3 Modes"}
          </span>
        </div>

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {language === "es"
            ? "Cambia al instante la vista de la app entre Capataz en obra, Gerencia y Portal de Administrador."
            : "Switch between field foreman checklist mode, management oversight, or broker admin portal."}
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleSelectRole("foreman")}
            className={`p-3 rounded-2xl border text-center font-bold transition-all cursor-pointer active:scale-95 ${
              role === "foreman"
                ? "bg-primary text-white border-primary shadow-xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="text-xs font-bold">{t.foreman}</div>
            <div className="text-[9.5px] opacity-85 font-normal mt-0.5">Field Mode</div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole("boss")}
            className={`p-3 rounded-2xl border text-center font-bold transition-all cursor-pointer active:scale-95 ${
              role === "boss"
                ? "bg-primary text-white border-primary shadow-xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="text-xs font-bold">{t.boss}</div>
            <div className="text-[9.5px] opacity-85 font-normal mt-0.5">Management</div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectRole("super_admin")}
            className={`p-3 rounded-2xl border text-center font-bold transition-all cursor-pointer active:scale-95 ${
              role === "super_admin"
                ? "bg-primary text-white border-primary shadow-xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="text-xs font-bold">{t.superAdmin}</div>
            <div className="text-[9.5px] opacity-85 font-normal mt-0.5">Broker Hub</div>
          </button>
        </div>
      </div>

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
            className={`flex items-center justify-between p-3.5 rounded-2xl border font-bold transition-all cursor-pointer active:scale-98 ${
              language === "en"
                ? "bg-primary/10 text-primary border-primary shadow-2xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-lg">🇺🇸</span>
              <span className="text-xs">English (US)</span>
            </div>
            {language === "en" && <CheckCircle2 className="size-4 text-primary" />}
          </button>

          <button
            type="button"
            onClick={() => handleSelectLanguage("es")}
            className={`flex items-center justify-between p-3.5 rounded-2xl border font-bold transition-all cursor-pointer active:scale-98 ${
              language === "es"
                ? "bg-primary/10 text-primary border-primary shadow-2xs ring-2 ring-primary/20"
                : "bg-muted/30 text-muted-foreground border-border/80 hover:bg-muted/50"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-lg">🇲🇽</span>
              <span className="text-xs">Español</span>
            </div>
            {language === "es" && <CheckCircle2 className="size-4 text-primary" />}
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

        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-muted/30 border border-border/80">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            {isOnline ? (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700">
                <Wifi className="size-4.5" />
              </div>
            ) : (
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 animate-pulse">
                <WifiOff className="size-4.5" />
              </div>
            )}
            <div className="min-w-0">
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
            className="text-xs h-8 px-3 font-bold rounded-xl shrink-0"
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
