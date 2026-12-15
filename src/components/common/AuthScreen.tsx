import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useApp } from "@/context/AppContext"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  KeyRound,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react"
import { authService } from "@/services/authService"
import { supabase } from "@/lib/supabase"
import { validateEmailAddress } from "@/lib/utils"

interface AuthScreenProps {
  onSuccess?: () => void
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const navigate = useNavigate()
  const {
    isAuthenticated,
    role,
    login,
    language,
    setLanguage,
    showToast,
  } = useApp()

  const [mode, setMode] = React.useState<"signin" | "forgot" | "update_password">("signin")
  const [showPassword, setShowPassword] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [authErrorMessage, setAuthErrorMessage] = React.useState("")

  // Sign In inputs
  const [loginEmail, setLoginEmail] = React.useState("")
  const [loginEmailTouched, setLoginEmailTouched] = React.useState(false)
  const [loginPassword, setLoginPassword] = React.useState("")
  const [rememberMe, setRememberMe] = React.useState(true)

  // Forgot password inputs
  const [forgotEmail, setForgotEmail] = React.useState("")
  const [forgotEmailTouched, setForgotEmailTouched] = React.useState(false)
  const [isForgotSuccess, setIsForgotSuccess] = React.useState(false)

  const emailFieldLabel = language === "es" ? "correo electrónico" : "email"
  const loginEmailValidation = validateEmailAddress(loginEmail, emailFieldLabel, language, true)
  const showLoginEmailError =
    Boolean(loginEmailValidation) && (loginEmailTouched || loginEmail.trim().length > 0)
  const forgotEmailValidation = validateEmailAddress(forgotEmail, emailFieldLabel, language, true)
  const showForgotEmailError =
    Boolean(forgotEmailValidation) && (forgotEmailTouched || forgotEmail.trim().length > 0)

  // Update password inputs (after clicking email reset link)
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")

  // Listen for Supabase password recovery link in URL hash
  React.useEffect(() => {
    if (window.location.hash.includes("type=recovery")) {
      setMode("update_password")
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setMode("update_password")
      }
    })

    return () => {
      authListener?.subscription.unsubscribe()
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated && mode !== "update_password") {
      navigate("/", { replace: true })
    }
  }, [isAuthenticated, navigate, mode])

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginEmailTouched(true)
    if (!loginEmail.trim()) {
      showToast(
        language === "es" ? "Correo Requerido" : "Email Required",
        language === "es" ? "Por favor ingresa tu correo corporativo" : "Please enter your registered email address",
        "warning"
      )
      return
    }
    if (loginEmailValidation) {
      showToast(
        language === "es" ? "Correo Inválido" : "Invalid Email",
        loginEmailValidation,
        "warning"
      )
      return
    }
    if (!loginPassword) {
      showToast(
        language === "es" ? "Contraseña Requerida" : "Password Required",
        language === "es" ? "Por favor ingresa tu contraseña" : "Please enter your password",
        "warning"
      )
      return
    }

    setIsLoading(true)
    try {
      // Role is automatically determined from the Supabase profile
      setAuthErrorMessage("")
      await login(loginEmail.trim(), undefined, undefined, undefined, loginPassword)
      setIsLoading(false)
      onSuccess?.()
    } catch (err: any) {
      setAuthErrorMessage(
        err?.message ||
          (language === "es"
            ? "No se pudo iniciar sesión. Verifica tus credenciales."
            : "Failed to sign in. Please verify your credentials.")
      )
      setIsLoading(false)
    }
  }

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotEmailTouched(true)
    if (!forgotEmail.trim()) {
      showToast(
        language === "es" ? "Correo Requerido" : "Email Required",
        language === "es" ? "Por favor ingresa tu correo registrado" : "Please enter your registered email address",
        "warning"
      )
      return
    }
    if (forgotEmailValidation) {
      showToast(
        language === "es" ? "Correo Inválido" : "Invalid Email",
        forgotEmailValidation,
        "warning"
      )
      return
    }
    setIsLoading(true)
    try {
      const res = await authService.resetPassword(forgotEmail.trim())
      if (res.error) {
        showToast(language === "es" ? "Error al Restablecer" : "Reset Failed", res.error.message, "error")
      } else {
        setIsForgotSuccess(true)
        showToast(
          language === "es" ? "Correo Enviado" : "Reset Link Sent",
          language === "es"
            ? "Revisa tu bandeja de entrada para restablecer tu contraseña."
            : "Check your inbox for password reset instructions.",
          "success"
        )
      }
    } catch (err: any) {
      showToast(
        language === "es" ? "Error al Restablecer" : "Reset Error",
        err?.message ||
          (language === "es" ? "No se pudieron enviar las instrucciones" : "Could not send reset instructions"),
        "error"
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdatePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword || newPassword.length < 6) {
      showToast(
        language === "es" ? "Contraseña Débil" : "Weak Password",
        language === "es" ? "La contraseña debe tener al menos 6 caracteres" : "Password must be at least 6 characters long",
        "warning"
      )
      return
    }
    if (newPassword !== confirmPassword) {
      showToast(
        language === "es" ? "No Coinciden" : "Passwords Do Not Match",
        language === "es" ? "Las contraseñas ingresadas no coinciden" : "Please ensure both password fields match",
        "warning"
      )
      return
    }

    setIsLoading(true)
    try {
      const res = await authService.updatePassword(newPassword)
      if (res.error) {
        showToast(language === "es" ? "Error al Actualizar" : "Update Failed", res.error.message, "error")
      } else {
        showToast(
          language === "es" ? "Contraseña Actualizada" : "Password Updated",
          language === "es" ? "Tu nueva contraseña ha sido guardada. Ya puedes iniciar sesión." : "Your password has been reset successfully. Please sign in.",
          "success"
        )
        // Clear hash and switch to sign in
        window.history.replaceState(null, "", window.location.pathname)
        setMode("signin")
        setLoginPassword("")
      }
    } catch (err: any) {
      showToast(
        language === "es" ? "Error al Actualizar" : "Update Error",
        err?.message || (language === "es" ? "No se pudo actualizar la contraseña" : "Failed to update password"),
        "error"
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full flex-1 min-h-full flex flex-col justify-center items-center px-5 py-8 sm:px-6 bg-background">
      {/* Compact Native Card Container */}
      <div className="w-full max-w-sm mx-auto space-y-6 sm:rounded-3xl sm:border sm:border-border/70 sm:bg-card sm:p-7 sm:shadow-xs">
        {/* Top Centered Brand Header & Language Toggle */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="dark:rounded-xl dark:bg-white dark:px-3 dark:py-1.5">
            <img
              src="/sitefirstcheck_logo.png"
              alt="SiteFirstCheck"
              className="h-14 w-auto max-w-[260px] object-contain mx-auto"
            />
          </div>

          <span className="inline-flex items-center px-3 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-extrabold text-primary tracking-[0.16em] uppercase whitespace-nowrap">
            {language === "es" ? "Portal de Seguridad" : "Safety Portal"}
          </span>

          <div
            role="group"
            aria-label="Language selection"
            className="inline-grid grid-cols-2 items-center gap-1 p-1 rounded-full border border-border/80 bg-muted/40"
          >
            <button
              type="button"
              onClick={() => setLanguage("en")}
              aria-pressed={language === "en"}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                language === "en"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <svg viewBox="0 0 18 12" className="w-4 h-3 rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]" aria-hidden="true">
                <rect width="18" height="12" fill="#fff" />
                <rect width="18" height="1.7" y="0" fill="#B22234" />
                <rect width="18" height="1.7" y="3.4" fill="#B22234" />
                <rect width="18" height="1.7" y="6.8" fill="#B22234" />
                <rect width="18" height="1.8" y="10.2" fill="#B22234" />
                <rect width="8" height="6.8" fill="#3C3B6E" />
                <circle cx="2" cy="1.8" r="0.45" fill="#fff" />
                <circle cx="4" cy="1.8" r="0.45" fill="#fff" />
                <circle cx="6" cy="1.8" r="0.45" fill="#fff" />
                <circle cx="3" cy="3.4" r="0.45" fill="#fff" />
                <circle cx="5" cy="3.4" r="0.45" fill="#fff" />
                <circle cx="2" cy="5" r="0.45" fill="#fff" />
                <circle cx="4" cy="5" r="0.45" fill="#fff" />
                <circle cx="6" cy="5" r="0.45" fill="#fff" />
              </svg>
              <span>English</span>
            </button>
            <button
              type="button"
              onClick={() => setLanguage("es")}
              aria-pressed={language === "es"}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                language === "es"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <svg viewBox="0 0 18 12" className="w-4 h-3 rounded-[2px] shrink-0 shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]" aria-hidden="true">
                <rect width="6" height="12" x="0" fill="#006847" />
                <rect width="6" height="12" x="6" fill="#fff" />
                <rect width="6" height="12" x="12" fill="#CE1126" />
                <circle cx="9" cy="6" r="1.25" fill="#8B5A2B" />
              </svg>
              <span>Español</span>
            </button>
          </div>
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-0.5 pt-4 border-t border-border/50">
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            {mode === "signin"
              ? language === "es"
                ? "Iniciar Sesión"
                : "Welcome Back"
              : mode === "forgot"
                ? language === "es"
                  ? "Recuperar Contraseña"
                  : "Reset Password"
                : language === "es"
                  ? "Nueva Contraseña"
                  : "Set New Password"}
          </h1>
          <p className="text-xs text-muted-foreground">
            {mode === "signin"
              ? language === "es"
                ? "Ingresa para continuar."
                : "Sign in to continue."
              : mode === "forgot"
                ? language === "es"
                  ? "Ingresa tu correo para restablecer."
                  : "Enter your email to receive reset instructions."
                : language === "es"
                  ? "Crea una contraseña segura para tu cuenta."
                  : "Create a new secure password for your account."}
          </p>
        </div>

        {/* ================= SIGN IN FORM ================= */}
        {mode === "signin" && (
          <form onSubmit={handleSignInSubmit} noValidate className="space-y-4">
            <div className="space-y-3">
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
                    aria-invalid={showLoginEmailError}
                    onChange={(e) => {
                      setLoginEmail(e.target.value)
                      if (!loginEmailTouched) setLoginEmailTouched(true)
                      if (authErrorMessage) setAuthErrorMessage("")
                    }}
                    onBlur={() => setLoginEmailTouched(true)}
                    placeholder={language === "es" ? "nombre@empresa.com" : "name@company.com"}
                    className={`pl-10 h-11 text-xs rounded-xl border-border/80 bg-background ${
                      showLoginEmailError ? "border-destructive focus-visible:ring-destructive/30" : ""
                    }`}
                  />
                </div>
                {showLoginEmailError && (
                  <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                    {loginEmailValidation}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  {language === "es" ? "Contraseña" : "Password"}
                </label>
                <div className="relative flex items-center">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="pl-10 pr-10 h-11 text-xs rounded-xl border-border/80 bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer rounded-lg hover:bg-muted/60 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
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

                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(loginEmail)
                    setForgotEmailTouched(false)
                    setIsForgotSuccess(false)
                    setMode("forgot")
                  }}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  {language === "es" ? "¿Olvidaste tu contraseña?" : "Forgot password?"}
                </button>
              </div>
            </div>

            {authErrorMessage && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/25 text-xs font-medium text-destructive">
                {authErrorMessage}
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 text-sm font-bold bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-xl active:scale-98 transition-all cursor-pointer"
            >
              <span>
                {isLoading
                  ? language === "es"
                    ? "Iniciando..."
                    : "Signing In..."
                  : language === "es"
                    ? "Iniciar Sesión"
                    : "Sign In"}
              </span>
              <ArrowRight className="size-4" />
            </Button>
          </form>
        )}

        {/* ================= FORGOT PASSWORD FORM ================= */}
        {mode === "forgot" && (
          <form onSubmit={handleForgotPasswordSubmit} noValidate className="space-y-4">
            {isForgotSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2.5">
                <div className="size-10 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="size-5" />
                </div>
                <h3 className="text-sm font-bold text-foreground">
                  {language === "es" ? "Revisa tu correo" : "Check Your Email"}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {language === "es"
                    ? `Hemos enviado las instrucciones para restablecer tu contraseña a ${forgotEmail}.`
                    : `We've sent a password reset link to ${forgotEmail}.`}
                </p>
                <Button
                  type="button"
                  onClick={() => setMode("signin")}
                  className="w-full h-10 text-xs font-bold bg-primary text-white rounded-xl mt-2 cursor-pointer"
                >
                  {language === "es" ? "Volver a Iniciar Sesión" : "Back to Sign In"}
                </Button>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                    {language === "es" ? "Correo Electrónico" : "Email Address"}
                  </label>
                  <div className="relative">
                    <Mail className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      required
                      value={forgotEmail}
                      aria-invalid={showForgotEmailError}
                      onChange={(e) => {
                        setForgotEmail(e.target.value)
                        if (!forgotEmailTouched) setForgotEmailTouched(true)
                      }}
                      onBlur={() => setForgotEmailTouched(true)}
                      placeholder={language === "es" ? "nombre@empresa.com" : "name@company.com"}
                      className={`pl-10 h-11 text-xs rounded-xl border-border/80 bg-background ${
                        showForgotEmailError ? "border-destructive focus-visible:ring-destructive/30" : ""
                      }`}
                    />
                  </div>
                  {showForgotEmailError && (
                    <p role="alert" className="text-[11px] font-medium text-destructive mt-1 px-0.5">
                      {forgotEmailValidation}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 text-sm font-bold bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-xl active:scale-98 transition-all cursor-pointer"
                >
                  <KeyRound className="size-4" />
                  <span>
                    {isLoading
                      ? language === "es"
                        ? "Enviando enlace..."
                        : "Sending reset link..."
                      : language === "es"
                        ? "Enviar Instrucciones"
                        : "Send Reset Link"}
                  </span>
                </Button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setMode("signin")}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>{language === "es" ? "Volver a Iniciar Sesión" : "Back to Sign In"}</span>
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        {/* ================= UPDATE PASSWORD FORM (RECOVERY) ================= */}
        {mode === "update_password" && (
          <form onSubmit={handleUpdatePasswordSubmit} className="space-y-4">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  {language === "es" ? "Nueva Contraseña" : "New Password"}
                </label>
                <div className="relative flex items-center">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={language === "es" ? "Mínimo 6 caracteres" : "At least 6 characters"}
                    className="pl-10 pr-10 h-11 text-xs rounded-xl border-border/80 bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer rounded-lg hover:bg-muted/60 transition-colors"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
                  {language === "es" ? "Confirmar Contraseña" : "Confirm Password"}
                </label>
                <div className="relative">
                  <Lock className="size-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={language === "es" ? "Vuelve a escribir tu contraseña" : "Re-enter your password"}
                    className="pl-10 h-11 text-xs rounded-xl border-border/80 bg-background"
                  />
                </div>
              </div>
            </div>

            {authErrorMessage && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/25 text-xs font-medium text-destructive">
                {authErrorMessage}
              </div>
            )}

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 text-sm font-bold bg-primary hover:bg-primary/90 text-white shadow-md gap-2 rounded-xl active:scale-98 transition-all cursor-pointer"
            >
              <ShieldCheck className="size-4" />
              <span>
                {isLoading
                  ? language === "es"
                    ? "Actualizando..."
                    : "Updating..."
                  : language === "es"
                    ? "Guardar Nueva Contraseña"
                    : "Save New Password"}
              </span>
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
