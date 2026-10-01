import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
} from "lucide-react"

interface AuthScreenProps {
  onSuccess?: () => void
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const {
    login,
    signup,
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

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setTimeout(() => {
      login(loginEmail, "foreman", "Carlos Vance", "Titan Concrete & Masonry Contractors LLC")
      setIsLoading(false)
      onSuccess?.()
    }, 400)
  }

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!signupName || !signupEmail) {
      showToast("Missing Fields", "Please provide your name and email to proceed", "warning")
      return
    }
    setIsLoading(true)
    setTimeout(() => {
      signup({
        name: signupName,
        company: signupCompany || "Titan Concrete & Masonry Contractors LLC",
        email: signupEmail,
        phone: signupPhone || "(555) 329-8800",
        role: signupRole,
      })
      setIsLoading(false)
      onSuccess?.()
    }, 400)
  }

  return (
    <div className="absolute inset-0 z-45 bg-background text-foreground flex flex-col justify-between overflow-y-auto px-5 py-6 sm:px-6 w-full h-full max-w-full">
      <div className="space-y-5 w-full max-w-md mx-auto">
        {/* Top Header: Brand & Language Toggle */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-primary text-white shadow-xs">
              <ShieldCheck className="size-5.5" />
            </div>
            <div>
              <span className="text-sm font-black tracking-tight text-foreground uppercase block leading-none">
                Reliable Risk
              </span>
              <span className="text-[10px] font-bold text-primary tracking-wider uppercase mt-0.5 block">
                Safety Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "es" : "en")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-muted/70 hover:bg-muted border border-border/80 text-foreground transition-all cursor-pointer"
          >
            <Globe className="size-3.5 text-primary" />
            <span>{language === "en" ? "🇲🇽 ES" : "🇺🇸 EN"}</span>
          </button>
        </div>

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
          <p className="text-xs text-muted-foreground">
            {mode === "signin"
              ? language === "es"
                ? "Ingresa tus credenciales para acceder a la plataforma."
                : "Sign in to access safety briefs, inspections, and COIs."
              : language === "es"
              ? "Regístrate para comenzar a gestionar la seguridad en obra."
              : "Join your jobsite crew to submit JHAs and safety checklists."}
          </p>
        </div>

        {/* Segmented Switcher */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-muted/60 border border-border/60 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("signin")}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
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
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              mode === "signup"
                ? "bg-background text-foreground shadow-xs font-black"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {language === "es" ? "Registrarse" : "Sign Up"}
          </button>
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
                    onClick={() => showToast("Reset Link Sent", "Check your email for reset instructions", "info")}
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
                className="w-full h-11 px-3 text-xs font-bold rounded-2xl border border-border/80 bg-background text-foreground"
              >
                <option value="foreman">👷 Lead Foreman / Supervisor</option>
                <option value="boss">🏢 Contractor Boss / Owner</option>
                <option value="super_admin">🛡️ Broker Safety Admin</option>
              </select>
            </div>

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
                  placeholder="cvance@titanconcrete-ca.com"
                  className="pl-10 h-11 text-xs rounded-2xl border-border/80 bg-background"
                />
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

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-sm font-black bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-2xl active:scale-98 transition-all cursor-pointer mt-3"
            >
              <span>{isLoading ? "Creating..." : language === "es" ? "Crear Cuenta" : "Create Account"}</span>
              <Check className="size-4" />
            </Button>
          </form>
        )}
      </div>

      {/* Bottom Switch Link */}
      <div className="pt-4 text-center text-xs text-muted-foreground w-full max-w-md mx-auto border-t border-border/50">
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
  )
}
