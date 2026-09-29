import * as React from "react"

interface SplashScreenProps {
  onFinish: () => void
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [isFadingOut, setIsFadingOut] = React.useState(false)

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setIsFadingOut(true)
      setTimeout(onFinish, 300)
    }, 1200)

    return () => clearTimeout(timer)
  }, [onFinish])

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-background transition-opacity duration-300 select-none ${
        isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="animate-in fade-in zoom-in-95 duration-500">
        <img
          src="/ssa_logo.png"
          alt="RRM Safety Logo"
          className="h-20 sm:h-24 w-auto object-contain"
        />
      </div>
    </div>
  )
}
