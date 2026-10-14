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
  Briefcase,
  HardHat,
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
    language,
    setLanguage,
    showToast,
  } = useApp()

  const [mode, setMode] = React.useState<"signin" | "signup">("signin")
  const [showLoginPassword, setShowLoginPassword] = React.useState(false)
  const [showSignupPassword, setShowSignupPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)

  // Clean empty inputs
  const [loginEmail, setLoginEmail] = React.useState("")
  const [loginPassword, setLoginPassword] = React.useState("")
  const [rememberMe, setRememberMe] = React.useState(true)

  // Sign Up state
  const [signupName, setSignupName] = React.useState("")
  const [signupCompany, setSignupCompany] = React.useState("")
  const [signupEmail, setSignupEmail] = React.useState("")
  const [signupPhone, setSignupPhone] = React.useState("")
  const [signupRole, setSignupRole] = React.useState<"foreman" | "boss">("foreman")
  const [signupPassword, setSignupPassword] = React.useState("")
  const [agreeTerms, setAgreeTerms] = React.useState(true)

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginEmail.trim()) {
      showToast("Email Required", "Please enter your registered email address", "warning")
      return
    }
    if (!loginPassword) {
      showToast("Password Required", "Please enter your password", "warning")
      return
    }
    setIsLoading(true)
    try {
      await login(
        loginEmail.trim(),
        "foreman",
        loginEmail.split("@")[0] || "Field User",
        "",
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
    if (!signupName.trim() || !signupEmail.trim()) {
      showToast("Required Fields", "Please provide your Full Name and Email Address", "warning")
      return
    }
    if (!signupPassword || signupPassword.length < 6) {
      showToast("Password Error", "Password must be at least 6 characters long", "warning")
      return
    }
    if (!agreeTerms) {
      showToast("Terms Required", "Please accept the jobsite safety & compliance agreement", "warning")
      return
    }
    setIsLoading(true)
    try {
      await signup({
        name: signupName.trim(),
        company: signupCompany.trim() || "General Contractor",
        email: signupEmail.trim(),
        phone: signupPhone.trim(),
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
    <div className="w-full min-h-full flex flex-col justify-center items-center px-4 py-8 sm:px-6">
      {/* Centered Mobile Card Container */}
      <div className="w-full max-w-sm sm:max-w-md mx-auto space-y-6">
        {/* Top Header: Brand & Language Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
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
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/80 bg-muted/40 hover:bg-muted text-xs font-bold transition-colors cursor-pointer text-foreground"
          >
            <Globe className="size-3.5 text-primary" />
            <span>{language === "en" ? "🇲🇽 Español" : "🇺🇸 English"}</span>
          </button>
        </div>

        {/* If already authenticated, show session card */}
        {isAuthenticated && (
          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 space-y-3 shadow-2xs animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold text-foreground">
                  {language === "es" ? "Sesión Activa:" : "Active Session:"}
                </span>
              </div>
              <Badge variant="outline" className="text-[10px] uppercase font-bold border-primary/30 text-primary">
                {role === "foreman" ? "Lead Foreman" : role === "boss" ? "Boss / Owner" : "Broker Admin"}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-foreground">{foremanName}</p>
                <p className="text-[11px] text-muted-foreground">{role === "boss" ? "Management Portal" : "Field Checklist Mode"}</p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleGoToDashboard}
                  className="h-8 text-xs font-bold gap-1 rounded-xl cursor-pointer"
                >
                  <span>{language === "es" ? "Continuar" : "Continue"}</span>
                  <ChevronRight className="size-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={logout}
                  className="h-8 text-xs font-bold rounded-xl border-border/80 text-muted-foreground hover:text-destructive cursor-pointer px-2.5"
                  title="Sign Out"
                >
                  <LogOut className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Title */}
        <div className="space-y-1.5 text-left">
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
              ? "Regístrate para comenzar a gestionar la seguridad en obra de tu cuadrilla."
              : "Register your crew to start submitting digital safety briefs and checklists."}
          </p>
        </div>

        {/* Mode Selector Tab (Sign In vs Sign Up) */}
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
            {language === "es" ? "Crear Cuenta" : "Sign Up"}
          </button>
        </div>

        {/* ================= SIGN IN FORM ================= */}
        {mode === "signin" && (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  {language === "es" ? "Correo Electrónico" : "Email Address"}
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    {language === "es" ? "Contraseña" : "Password"}
                  </label>
                </div>
                <div className="relative flex items-center">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="pl-10 pr-12 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      setShowLoginPassword(!showLoginPassword)
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-2 text-muted-foreground hover:text-foreground cursor-pointer rounded-lg hover:bg-muted/60 transition-colors"
                    aria-label={showLoginPassword ? "Hide password" : "Show password"}
                  >
                    {showLoginPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none text-muted-foreground font-medium">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="size-4 rounded border-border/80 text-primary accent-primary cursor-pointer"
                  />
                  <span>{language === "es" ? "Recordarme" : "Keep me signed in"}</span>
                </label>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-sm font-black bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer mt-1"
            >
              <span>{isLoading ? (language === "es" ? "Iniciando..." : "Signing In...") : language === "es" ? "Iniciar Sesión" : "Sign In"}</span>
              <ArrowRight className="size-4" />
            </Button>
          </form>
        )}

        {/* ================= SIGN UP FORM ================= */}
        {mode === "signup" && (
          <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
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
                  placeholder="John Doe"
                  className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Empresa / Contratista" : "Company / Contractor Name"}
              </label>
              <div className="relative">
                <Building2 className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type="text"
                  required
                  value={signupCompany}
                  onChange={(e) => setSignupCompany(e.target.value)}
                  placeholder="Acme Construction LLC"
                  className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Rol en la Obra" : "Role on Jobsite"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSignupRole("foreman")}
                  className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    signupRole === "foreman"
                      ? "bg-primary text-white border-primary shadow-xs"
                      : "bg-background text-muted-foreground border-border/80 hover:bg-muted/40"
                  }`}
                >
                  <HardHat className="size-4" />
                  <span className="text-xs">Site Foreman</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSignupRole("boss")}
                  className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    signupRole === "boss"
                      ? "bg-primary text-white border-primary shadow-xs"
                      : "bg-background text-muted-foreground border-border/80 hover:bg-muted/40"
                  }`}
                >
                  <Briefcase className="size-4" />
                  <span className="text-xs">Boss / Owner</span>
                </button>
              </div>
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
                    placeholder="foreman@acme.com"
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
                    placeholder="(555) 000-0000"
                    className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                {language === "es" ? "Contraseña" : "Password"}
              </label>
              <div className="relative flex items-center">
                <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  type={showSignupPassword ? "text" : "password"}
                  required
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className="pl-10 pr-12 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    setShowSignupPassword(!showSignupPassword)
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 p-2 text-muted-foreground hover:text-foreground cursor-pointer rounded-lg hover:bg-muted/60 transition-colors"
                  aria-label={showSignupPassword ? "Hide password" : "Show password"}
                >
                  {showSignupPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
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
              className="w-full h-12 text-sm font-black bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer mt-1"
            >
              <span>{isLoading ? (language === "es" ? "Creando..." : "Creating...") : language === "es" ? "Crear Cuenta" : "Create Account"}</span>
              <Check className="size-4" />
            </Button>
          </form>
        )}

        {/* Bottom Switch Link */}
        <div className="pt-4 text-center text-xs text-muted-foreground w-full border-t border-border/50">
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
        </div>
      </div>
    </div>
  )
}
