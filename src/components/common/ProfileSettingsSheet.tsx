import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  User,
  UserCheck,
  Globe,
  Wifi,
  WifiOff,
  AlertTriangle,
  RefreshCw,
  Building,
  Shield,
  PhoneCall,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Moon,
  Sun,
  LogOut,
} from "lucide-react"

export function ProfileSettingsSheet() {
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
    isSettingsOpen,
    setIsSettingsOpen,
    companyName,
    foremanName,
    foremanEmail,
    bossEmail,
    brokerEmail,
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
    setIsSettingsOpen(false)
    openModule("emergency_info")
  }

  return (
    <Sheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen} side="bottom">
      <SheetHeader>
        <div className="flex items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-xs">
            {role === "foreman" ? "SF" : role === "boss" ? "MG" : "AD"}
          </div>
          <div>
            <SheetTitle>
              {language === "es" ? "Perfil y Configuración" : "Profile & App Settings"}
            </SheetTitle>
            <SheetDescription>
              {language === "es"
                ? "Gestiona tu perspectiva de usuario, idioma y estado de conexión"
                : "Manage your user role, language, connectivity and safety emergency shortcuts"}
            </SheetDescription>
          </div>
        </div>
      </SheetHeader>

      <div className="space-y-4 py-3 text-xs">
        {/* User Card */}
        <div className="p-3.5 rounded-2xl border border-border/80 bg-muted/30 space-y-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-bold text-foreground text-sm">{foremanName}</p>
              <p className="text-[11px] text-muted-foreground font-medium">{companyName}</p>
            </div>
            <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px] font-bold">
              {role === "foreman" ? t.foreman : role === "boss" ? t.boss : t.superAdmin}
            </Badge>
          </div>
          <div className="text-[10.5px] text-muted-foreground pt-1 border-t border-border/40 font-mono">
            {foremanEmail}
          </div>
        </div>

        {/* Perspective / Role Selector */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <UserCheck className="size-3.5 text-primary" />
            <span>{language === "es" ? "Perspectiva de Rol" : "User Perspective / Role"}</span>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleSelectRole("foreman")}
              className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                role === "foreman"
                  ? "bg-primary text-white border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border/80 hover:bg-muted/40"
              }`}
            >
              <div className="text-xs">{t.foreman}</div>
              <div className="text-[9.5px] opacity-85 font-normal">Field Mode</div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRole("boss")}
              className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                role === "boss"
                  ? "bg-primary text-white border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border/80 hover:bg-muted/40"
              }`}
            >
              <div className="text-xs">{t.boss}</div>
              <div className="text-[9.5px] opacity-85 font-normal">Management</div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRole("super_admin")}
              className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                role === "super_admin"
                  ? "bg-primary text-white border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border/80 hover:bg-muted/40"
              }`}
            >
              <div className="text-xs">{t.superAdmin}</div>
              <div className="text-[9.5px] opacity-85 font-normal">Broker Hub</div>
            </button>
          </div>
        </div>

        {/* Language Selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Globe className="size-3.5 text-primary" />
            <span>{language === "es" ? "Idioma de la Aplicación" : "App Language"}</span>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleSelectLanguage("en")}
              className={`flex items-center justify-between p-3 rounded-xl border font-bold transition-all cursor-pointer ${
                language === "en"
                  ? "bg-primary/10 text-primary border-primary shadow-2xs"
                  : "bg-card text-muted-foreground border-border/80 hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-base">🇺🇸</span>
                <span>English (US)</span>
              </div>
              {language === "en" && <CheckCircle2 className="size-4 text-primary" />}
            </button>

            <button
              type="button"
              onClick={() => handleSelectLanguage("es")}
              className={`flex items-center justify-between p-3 rounded-xl border font-bold transition-all cursor-pointer ${
                language === "es"
                  ? "bg-primary/10 text-primary border-primary shadow-2xs"
                  : "bg-card text-muted-foreground border-border/80 hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-base">🇲🇽</span>
                <span>Español</span>
              </div>
              {language === "es" && <CheckCircle2 className="size-4 text-primary" />}
            </button>
          </div>
        </div>

        {/* Theme & Dark Mode Selection */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            {isDarkMode ? <Moon className="size-3.5 text-primary" /> : <Sun className="size-3.5 text-primary" />}
            <span>{language === "es" ? "Modo Oscuro / Tema" : "Theme & Dark Mode"}</span>
          </label>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-card border border-border/80">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {isDarkMode ? <Moon className="size-4" /> : <Sun className="size-4" />}
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">
                  {isDarkMode ? "Dark Mode Active" : "Light Mode Active"}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {isDarkMode ? "Low-light & night pours" : "High-contrast daylight"}
                </p>
              </div>
            </div>

            <Switch
              checked={isDarkMode}
              onCheckedChange={handleToggleTheme}
            />
          </div>
        </div>

        {/* Connectivity & Offline Sync */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Wifi className="size-3.5 text-primary" />
            <span>{language === "es" ? "Conectividad de Campo" : "Field Connectivity & Sync"}</span>
          </label>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-card border border-border/80">
            <div className="flex items-center gap-2.5">
              {isOnline ? (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700">
                  <Wifi className="size-4" />
                </div>
              ) : (
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 animate-pulse">
                  <WifiOff className="size-4" />
                </div>
              )}
              <div>
                <p className="font-bold text-foreground">
                  {isOnline
                    ? language === "es"
                      ? "En Línea y Sincronizado"
                      : "Online & Cloud Synced"
                    : language === "es"
                    ? "Sin Conexión (Borradores Locales)"
                    : "Offline Mode (Local Storage)"}
                </p>
                <p className="text-[10.5px] text-muted-foreground">
                  {pendingCount > 0
                    ? `${pendingCount} ${language === "es" ? "formularios pendientes" : "forms waiting for sync"}`
                    : language === "es"
                    ? "Todo respaldado en la nube"
                    : "All records backed up"}
                </p>
              </div>
            </div>

            <Button
              size="xs"
              variant={isOnline ? "outline" : "default"}
              onClick={toggleOnlineStatus}
              className="text-xs h-8 px-2.5 font-bold"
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

        {/* Emergency 911 Trigger */}
        <div className="space-y-1.5 pt-1">
          <label className="text-[11px] font-bold uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
            <AlertTriangle className="size-3.5 text-rose-600" />
            <span>{language === "es" ? "Emergencias de Seguridad en Obra" : "Jobsite Emergency Action"}</span>
          </label>

          <div
            onClick={handleOpenEmergency}
            className="flex items-center justify-between p-3.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/15 cursor-pointer transition-all active:scale-98 shadow-xs"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white font-black text-xs shadow-xs">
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

        {/* Account Session Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsSettingsOpen(false)
              openAuthModal()
            }}
            className="h-9 text-xs font-bold gap-1.5 rounded-xl border-primary/30 text-primary hover:bg-primary/10 cursor-pointer"
          >
            <User className="size-3.5" />
            <span>{language === "es" ? "Cambiar Cuenta" : "Login / Signup"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsSettingsOpen(false)
              logout()
            }}
            className="h-9 text-xs font-bold gap-1.5 rounded-xl border-rose-500/30 text-rose-600 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="size-3.5" />
            <span>{language === "es" ? "Cerrar Sesión" : "Sign Out"}</span>
          </Button>
        </div>

        {/* App Info Footer */}
        <div className="pt-2 text-center text-[10.5px] text-muted-foreground border-t border-border/40 space-y-0.5">
          <p className="font-semibold text-foreground">RRM Service & Safety Field Hub</p>
          <p>Version 1.2.4 Enterprise Build • Broker SLA &lt; 8 mins</p>
        </div>
      </div>
    </Sheet>
  )
}
