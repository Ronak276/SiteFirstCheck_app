import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  ShieldCheck,
  Lock,
  Mail,
  User,
  Building2,
  Phone,
  Eye,
  EyeOff,
  Globe,
  ArrowRight,
  Check,
  Sparkles,
  HardHat,
  Briefcase,
  ShieldAlert,
  LogOut,
  ChevronRight,
} from "lucide-react"

interface AuthScreenProps {
  onSuccess?: () => void
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const navigate = useNavigate()
  const {
    isAuthenticated,
    foremanName,
    role,
    login,
    signup,
    logout,
    restartOnboarding,
    language,
    setLanguage,
    showToast,
  } = useApp()

  const [mode, setMode] = React.useState<"signin" | "signup">("signin")
  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)

  // Sign In state
  const [loginEmail, setLoginEmail] = React.useState("cvance@titanconcrete-ca.com")
  const [loginPassword, setLoginPassword] = React.useState("••••••••••••")
  const [rememberMe, setRememberMe] = React.useState(true)

  // Sign Up state
  const [signupName, setSignupName] = React.useState("")
  const [signupCompany, setSignupCompany] = React.useState("")
  const [signupEmail, setSignupEmail] = React.useState("")
  const [signupPhone, setSignupPhone] = React.useState("")
  const [signupRole, setSignupRole] = React.useState<"foreman" | "boss" | "super_admin">("foreman")
  const [signupPassword, setSignupPassword] = React.useState("")
  const [agreeTerms, setAgreeTerms] = React.useState(true)

  const handleQuickDemoLogin = (roleType: "foreman" | "boss" | "super_admin") => {
    setIsLoading(true)
    setTimeout(() => {
      if (roleType === "foreman") {
        login("cvance@titanconcrete-ca.com", "foreman", "Carlos Vance", "Titan Concrete & Masonry Contractors LLC")
      } else if (roleType === "boss") {
        login("mvance.boss@titanconcrete-ca.com", "boss", "Marcus Vance", "Titan Concrete & Masonry Contractors LLC")
      } else {
        login("alex.drake@reliableriskmgmt.com", "super_admin", "Alex Drake", "Reliable Risk Management HQ")
      }
      setIsLoading(false)
      onSuccess?.()
    }, 300)
  }

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      await login(
        loginEmail,
        "foreman",
        loginEmail.split("@")[0] || "Carlos Vance",
        "Titan Concrete & Masonry Contractors LLC",
        loginPassword
      )
      setIsLoading(false)
      onSuccess?.()
    } catch {
      setIsLoading(false)
    }
  }

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signupName || !signupEmail) {
      showToast("Missing Fields", "Please provide your name and email to proceed", "warning")
      return
    }
    if (!agreeTerms) {
      showToast("Terms Required", "Please agree to the Safety & Compliance policies", "warning")
      return
    }
    setIsLoading(true)
    try {
      await signup({
        name: signupName,
        company: signupCompany || "Titan Concrete & Masonry Contractors LLC",
        email: signupEmail,
        phone: signupPhone || "(555) 329-8800",
        role: signupRole,
        password: signupPassword,
      })
      setIsLoading(false)
      onSuccess?.()
    } catch {
      setIsLoading(false)
    }
  }

  const handleGoToDashboard = () => {
    if (role === "boss") {
      navigate("/boss-portal")
    } else if (role === "super_admin") {
      navigate("/admin-portal")
    } else {
      navigate("/")
    }
  }

  return (
    <div className="relative w-full min-h-full bg-background text-foreground flex flex-col justify-between px-5 py-6 sm:px-6 overflow-y-auto">
      <div className="space-y-5 w-full max-w-md mx-auto">
        {/* Top Header: Brand & Language Toggle */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/85 text-white shadow-md shadow-primary/20">
              <ShieldCheck className="size-6" />
            </div>
            <div>
              <span className="text-sm font-black tracking-tight text-foreground uppercase block leading-none">
                Reliable Risk
              </span>
              <span className="text-[10px] font-bold text-primary tracking-wider uppercase mt-1 block">
                Safety Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "es" : "en")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-muted/80 hover:bg-muted border border-border/80 text-foreground transition-all cursor-pointer shadow-2xs"
          >
            <Globe className="size-3.5 text-primary" />
            <span>{language === "en" ? "🇲🇽 Español" : "🇺🇸 English"}</span>
          </button>
        </div>

        {/* Onboarding Tour Prompt */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-gradient-to-r from-primary/15 via-primary/5 to-card border border-primary/25 shadow-2xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-foreground block leading-tight">
                {language === "es" ? "¿Primera vez en la app?" : "First time here?"}
              </span>
              <span className="text-[10px] text-muted-foreground block truncate">
                {language === "es" ? "Mira las 3 pantallas de Onboarding" : "View the 3-step Onboarding tour"}
              </span>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => restartOnboarding(false)}
            className="h-8 text-xs font-bold rounded-xl shadow-xs cursor-pointer gap-1 shrink-0"
          >
            <span>{language === "es" ? "Ver Onboarding" : "Start Tour"}</span>
            <ArrowRight className="size-3" />
          </Button>
        </div>

        {/* If already authenticated, show friendly notice */}
        {isAuthenticated && (
          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 space-y-3 shadow-2xs animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-foreground">
                  {language === "es" ? "Sesión Activa:" : "Already Signed In:"}
                </span>
              </div>
              <Badge variant="outline" className="text-[10px] uppercase font-bold border-primary/30 text-primary">
                {role === "foreman" ? "Lead Foreman" : role === "boss" ? "Boss / Owner" : "Broker Admin"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {language === "es"
                ? `Actualmente has iniciado sesión como ${foremanName}.`
                : `You are currently logged in as ${foremanName}.`}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                onClick={handleGoToDashboard}
                className="flex-1 h-10 text-xs font-bold rounded-xl gap-1.5 shadow-xs cursor-pointer"
              >
                <span>{language === "es" ? "Ir al Panel Principal" : "Go to Dashboard"}</span>
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={logout}
                className="h-10 text-xs font-bold rounded-xl gap-1.5 border-border/80 text-destructive hover:bg-destructive/10 cursor-pointer"
              >
                <LogOut className="size-3.5" />
                <span>{language === "es" ? "Cerrar" : "Sign Out"}</span>
              </Button>
            </div>
          </div>
        )}

        {/* Title */}
        <div className="space-y-1">
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            {mode === "signin"
              ? language === "es"
                ? "Iniciar Sesión"
                : "Welcome Back"
              : language === "es"
              ? "Crear Cuenta"
              : "Create Account"}
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {mode === "signin"
              ? language === "es"
                ? "Accede a tus charlas de seguridad, inspecciones de obra y pólizas COI."
                : "Sign in to access safety briefs, jobsite inspections, and COIs."
              : language === "es"
              ? "Regístrate para comenzar a gestionar la seguridad y el personal de obra."
              : "Join your jobsite crew to submit JHAs and daily safety checklists."}
          </p>
        </div>

        {/* Segmented Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-bold shadow-inner">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`py-2.5 rounded-xl transition-all cursor-pointer ${
              mode === "signin"
                ? "bg-background text-foreground shadow-xs font-black"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {language === "es" ? "Iniciar Sesión" : "Sign In"}
          </button>
          <button
            type="button"
            onClick={() => setMode("signup")}
            className={`py-2.5 rounded-xl transition-all cursor-pointer ${
              mode === "signup"
                ? "bg-background text-foreground shadow-xs font-black"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {language === "es" ? "Registrarse" : "Sign Up"}
          </button>
        </div>

        {/* ================= QUICK 1-TAP DEMO LOGINS ================= */}
        <div className="rounded-2xl border border-border/80 bg-card p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-primary" />
              <span className="text-[11px] font-bold text-foreground">
                {language === "es" ? "Acceso Rápido Demo (1 Clic)" : "Quick 1-Tap Demo Crew Logins"}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground font-medium">
              {language === "es" ? "Prueba cualquier rol" : "Instant preview"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickDemoLogin("foreman")}
              className="flex flex-col items-center justify-center p-2 rounded-xl border border-border/70 hover:border-primary/50 hover:bg-primary/5 active:scale-95 transition-all text-center cursor-pointer group"
            >
              <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors mb-1">
                <HardHat className="size-4" />
              </div>
              <span className="text-[11px] font-bold text-foreground block leading-tight">Carlos</span>
              <span className="text-[9px] text-muted-foreground">Foreman</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickDemoLogin("boss")}
              className="flex flex-col items-center justify-center p-2 rounded-xl border border-border/70 hover:border-amber-500/50 hover:bg-amber-500/5 active:scale-95 transition-all text-center cursor-pointer group"
            >
              <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors mb-1">
                <Briefcase className="size-4" />
              </div>
              <span className="text-[11px] font-bold text-foreground block leading-tight">Marcus</span>
              <span className="text-[9px] text-muted-foreground">Boss</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleQuickDemoLogin("super_admin")}
              className="flex flex-col items-center justify-center p-2 rounded-xl border border-border/70 hover:border-blue-500/50 hover:bg-blue-500/5 active:scale-95 transition-all text-center cursor-pointer group"
            >
              <div className="flex size-7 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors mb-1">
                <ShieldAlert className="size-4" />
              </div>
              <span className="text-[11px] font-bold text-foreground block leading-tight">Alex</span>
              <span className="text-[9px] text-muted-foreground">Admin</span>
            </button>
          </div>
        </div>

        {/* ================= SIGN IN FORM ================= */}
        {mode === "signin" && (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  {language === "es" ? "Correo Electrónico o Teléfono" : "Email or Phone"}
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="foreman@titanconcrete.com"
                    className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-muted-foreground">
                    {language === "es" ? "Contraseña" : "Password"}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(
                        language === "es" ? "Enlace Enviado" : "Reset Link Sent",
                        language === "es"
                          ? "Revisa tu bandeja de entrada para restablecer tu contraseña"
                          : "Check your email for reset instructions",
                        "info"
                      )
                    }
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {language === "es" ? "¿Olvidaste tu contraseña?" : "Forgot Password?"}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="pl-10 pr-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center pt-1">
                <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="size-4 rounded border-border/80 text-primary accent-primary cursor-pointer"
                  />
                  <span>{language === "es" ? "Mantener sesión iniciada" : "Keep me signed in"}</span>
                </label>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-sm font-black bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer mt-2"
            >
              <span>{isLoading ? "Signing In..." : language === "es" ? "Iniciar Sesión" : "Sign In"}</span>
              <ArrowRight className="size-4" />
            </Button>
          </form>
        )}

        {/* ================= SIGN UP FORM ================= */}
        {mode === "signup" && (
          <form onSubmit={handleSignUpSubmit} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Nombre Completo" : "Full Name"}
              </label>
              <div className="relative">
                <User className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  required
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="Carlos Vance"
                  className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Empresa / Contratista" : "Company / Contractor"}
              </label>
              <div className="relative">
                <Building2 className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  required
                  value={signupCompany}
                  onChange={(e) => setSignupCompany(e.target.value)}
                  placeholder="Titan Concrete Contractors LLC"
                  className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Rol en la Obra" : "Role on Jobsite"}
              </label>
              <select
                value={signupRole}
                onChange={(e) => setSignupRole(e.target.value as any)}
                className="w-full h-11 px-3 text-xs font-bold rounded-2xl border border-border/80 bg-background text-foreground cursor-pointer"
              >
                <option value="foreman">👷 Lead Foreman / Supervisor</option>
                <option value="boss">🏢 Contractor Boss / Owner</option>
                <option value="super_admin">🛡️ Broker Safety Admin</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  {language === "es" ? "Correo Electrónico" : "Email Address"}
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="cvance@titanconcrete.com"
                    className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  {language === "es" ? "Teléfono" : "Phone"}
                </label>
                <div className="relative">
                  <Phone className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="tel"
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    placeholder="(555) 329-8800"
                    className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Contraseña" : "Password"}
              </label>
              <div className="relative">
                <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type={showPassword ? "text" : "password"}
                  required
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="pl-10 pr-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="pt-1">
              <label className="flex items-start gap-2 text-xs font-medium text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="size-4 mt-0.5 rounded border-border/80 text-primary accent-primary cursor-pointer shrink-0"
                />
                <span>
                  {language === "es"
                    ? "Acepto las normas de seguridad OSHA y políticas de la empresa."
                    : "I agree to OSHA safety guidelines and corporate compliance policies."}
                </span>
              </label>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-sm font-black bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer mt-2"
            >
              <span>{isLoading ? "Creating..." : language === "es" ? "Crear Cuenta" : "Create Account"}</span>
              <Check className="size-4" />
            </Button>
          </form>
        )}
      </div>

      {/* Bottom Switch Link */}
      <div className="pt-6 pb-2 text-center text-xs text-muted-foreground w-full max-w-md mx-auto border-t border-border/50">
        {mode === "signin" ? (
          <p>
            {language === "es" ? "¿No tienes una cuenta? " : "Don't have an account? "}
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="font-bold text-primary hover:underline cursor-pointer"
            >
              {language === "es" ? "Regístrate" : "Sign Up"}
            </button>
          </p>
        ) : (
          <p>
            {language === "es" ? "¿Ya tienes una cuenta? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="font-bold text-primary hover:underline cursor-pointer"
            >
              {language === "es" ? "Inicia Sesión" : "Sign In"}
            </button>
          </p>
        )}

        <div className="pt-3">
          <button
            type="button"
            onClick={() => {
              restartOnboarding(true)
              navigate("/")
            }}
            className="text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>🔄</span>
            <span>
              {language === "es"
                ? "Reiniciar y probar flujo completo (Onboarding → Login)"
                : "Reset & Test full initial flow (Onboarding → Login)"}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
