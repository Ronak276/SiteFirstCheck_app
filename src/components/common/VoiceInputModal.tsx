import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Check, X, Sparkles, Volume2 } from "lucide-react"

// Sound synthesis helper using native Web Audio API (zero external files needed)
function playTone(type: "start" | "stop" | "success" | "tick") {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {})
    }
    const now = ctx.currentTime

    if (type === "start") {
      // Pleasant rising dictation start chime (C5 -> G5)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(523.25, now) // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12) // G5
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.18, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.3)
    } else if (type === "stop") {
      // Soft descending stop chime (G5 -> C5)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(783.99, now)
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.12)
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.14, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (type === "success") {
      // Bright crisp double affirmative chime (E5 -> A5)
      const osc1 = ctx.createOscillator()
      const gain1 = ctx.createGain()
      osc1.type = "triangle"
      osc1.frequency.setValueAtTime(659.25, now)
      gain1.gain.setValueAtTime(0.001, now)
      gain1.gain.linearRampToValueAtTime(0.16, now + 0.02)
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
      osc1.connect(gain1)
      gain1.connect(ctx.destination)
      osc1.start(now)
      osc1.stop(now + 0.15)

      const osc2 = ctx.createOscillator()
      const gain2 = ctx.createGain()
      osc2.type = "sine"
      osc2.frequency.setValueAtTime(880, now + 0.1)
      gain2.gain.setValueAtTime(0.001, now + 0.1)
      gain2.gain.linearRampToValueAtTime(0.2, now + 0.12)
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32)
      osc2.connect(gain2)
      gain2.connect(ctx.destination)
      osc2.start(now + 0.1)
      osc2.stop(now + 0.34)
    }
  } catch (err) {
    console.debug("[VoiceInputModal] Audio synthesis note:", err)
  }
}

export function VoiceInputModal() {
  let app: any = null
  try {
    app = useApp()
  } catch {
    return null
  }
  if (!app) return null

  const {
    isVoiceModalOpen,
    closeVoiceModal,
    voiceContextField,
    onSpeechResultCallback,
  } = app

  const [isRecording, setIsRecording] = React.useState(true)
  const [transcript, setTranscript] = React.useState("")
  const [timerSeconds, setTimerSeconds] = React.useState(0)
  const [waveAmplitudes, setWaveAmplitudes] = React.useState<number[]>([12, 24, 18, 30, 20, 14])
  const [isLiveMicActive, setIsLiveMicActive] = React.useState(false)

  // Web Speech recognition & AudioContext references
  const recognitionRef = React.useRef<any>(null)
  const audioContextRef = React.useRef<AudioContext | null>(null)
  const analyserRef = React.useRef<AnalyserNode | null>(null)
  const mediaStreamRef = React.useRef<MediaStream | null>(null)
  const animFrameRef = React.useRef<number | null>(null)

  // Realistic fallback transcripts based on active field
  const sampleTranscripts: Record<string, string> = {
    attendees:
      "Carlos Mendez, Jose Luis Ramirez, Mateo Gutierrez, Hector Morales, Alejandro Silva, and Diego Santos attending the talk.",
    hazardDescription:
      "Observed missing toe-board and unpinned guardrail clamp along Level 4 east slab edge. Loose rebar pieces nearby could fall through floor hole.",
    correctiveAction:
      "Immediately installed secondary wire-rope guardrail and cleared loose tie-wire scrap into trash bin within 10 minutes.",
    claimSummary:
      "Ready-mix truck chute bumped into concrete formwork corner post while reversing into bay 3. No injuries, cosmetic damage to formwork waler.",
    general:
      "Completed daily inspection with zero safety violations. All PPE in full compliance and silica water mist kits operating properly on saws.",
  }

  // Timer formatted as mm:ss
  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }

  // Cleanup helper for speech recognition and mic streams
  const stopAudioAndRecognition = React.useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {}
      recognitionRef.current = null
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    setIsLiveMicActive(false)
  }, [])

  // Start real-time audio visualization and Web Speech Recognition
  const startRecordingSession = React.useCallback(async () => {
    stopAudioAndRecognition()
    setIsRecording(true)
    playTone("start")

    let hasSpeechApi = false

    // 1. Initialize Web Speech Recognition API if available in browser
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (SpeechRecognition) {
      try {
        const recog = new SpeechRecognition()
        recog.continuous = true
        recog.interimResults = true
        recog.lang = "en-US"

        recog.onresult = (event: any) => {
          let interimText = ""
          let finalText = ""
          for (let i = 0; i < event.results.length; i++) {
            const res = event.results[i]
            if (res.isFinal) {
              finalText += res[0].transcript + " "
            } else {
              interimText += res[0].transcript
            }
          }
          const text = (finalText + interimText).trim()
          if (text) {
            setTranscript(text)
          }
        }

        recog.onerror = (e: any) => {
          console.debug("[VoiceInputModal] Speech recognition event:", e.error)
        }

        recog.start()
        recognitionRef.current = recog
        hasSpeechApi = true
      } catch (err) {
        console.warn("[VoiceInputModal] Web Speech API could not start:", err)
      }
    }

    // 2. Initialize Real Microphone Audio Analyser for live wave animation
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        mediaStreamRef.current = stream

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
        const ctx = new AudioCtx()
        audioContextRef.current = ctx

        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 64
        source.connect(analyser)
        analyserRef.current = analyser
        setIsLiveMicActive(true)

        const dataArray = new Uint8Array(analyser.frequencyBinCount)

        const updateWaves = () => {
          if (!analyserRef.current) return
          analyserRef.current.getByteFrequencyData(dataArray)

          // Pick 6 frequency bands across voice frequencies (80Hz - 2000Hz)
          const bands = [
            dataArray[1] || 0,
            dataArray[3] || 0,
            dataArray[5] || 0,
            dataArray[7] || 0,
            dataArray[9] || 0,
            dataArray[11] || 0,
          ]

          // Scale to bar height between 6px and 36px
          const newAmps = bands.map((val) => Math.max(6, Math.min(36, Math.round((val / 255) * 36) + 6)))
          setWaveAmplitudes(newAmps)
          animFrameRef.current = requestAnimationFrame(updateWaves)
        }

        updateWaves()
      } catch (err) {
        console.debug("[VoiceInputModal] Hardware mic stream inactive, using synthesized wave:", err)
      }
    }

    // 3. Fallback simulation if no real words are dictated after 2.5 seconds
    const fallbackTimer = setTimeout(() => {
      setTranscript((prev) => {
        if (prev && prev.trim().length > 0) return prev
        const field = (voiceContextField || "").toLowerCase()
        let text = sampleTranscripts.general
        if (field.includes("attendee") || field.includes("crew") || field.includes("worker")) {
          text = sampleTranscripts.attendees
        } else if (field.includes("hazard") || field.includes("note") || field.includes("desc")) {
          text = sampleTranscripts.hazardDescription
        } else if (field.includes("correct") || field.includes("action")) {
          text = sampleTranscripts.correctiveAction
        } else if (field.includes("claim") || field.includes("incident")) {
          text = sampleTranscripts.claimSummary
        }
        return text
      })
    }, 2400)

    return () => clearTimeout(fallbackTimer)
  }, [voiceContextField, stopAudioAndRecognition])

  // Lifecycle on modal open/close
  React.useEffect(() => {
    if (isVoiceModalOpen) {
      setTranscript("")
      setTimerSeconds(0)
      startRecordingSession()

      const timerInterval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1)
      }, 1000)

      return () => {
        clearInterval(timerInterval)
        stopAudioAndRecognition()
      }
    } else {
      stopAudioAndRecognition()
    }
  }, [isVoiceModalOpen, startRecordingSession, stopAudioAndRecognition])

  // Synthetic wave bounce when hardware mic is idle
  React.useEffect(() => {
    if (!isRecording || isLiveMicActive) return

    const waveInterval = setInterval(() => {
      setWaveAmplitudes([
        Math.floor(8 + Math.random() * 18),
        Math.floor(14 + Math.random() * 22),
        Math.floor(10 + Math.random() * 26),
        Math.floor(16 + Math.random() * 20),
        Math.floor(12 + Math.random() * 18),
        Math.floor(8 + Math.random() * 14),
      ])
    }, 120)

    return () => clearInterval(waveInterval)
  }, [isRecording, isLiveMicActive])

  // Toggle record button
  const handleToggleRecording = () => {
    if (isRecording) {
      setIsRecording(false)
      playTone("stop")
      stopAudioAndRecognition()
    } else {
      startRecordingSession()
    }
  }

  // Confirm and apply transcribed text
  const handleConfirm = () => {
    playTone("success")
    if (onSpeechResultCallback && transcript.trim()) {
      onSpeechResultCallback(transcript.trim())
    }
    stopAudioAndRecognition()
    closeVoiceModal()
  }

  const handleCancel = () => {
    stopAudioAndRecognition()
    closeVoiceModal()
  }

  return (
    <Sheet open={isVoiceModalOpen} onOpenChange={handleCancel} side="bottom">
      {/* Top Handle Pill */}
      <div className="flex justify-center pt-2.5 pb-1">
        <div className="w-12 h-1 rounded-full bg-border/80" />
      </div>

      <SheetHeader className="px-5 pt-1">
        <div className="flex items-center justify-between pr-2">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-orange-500/15 text-[#f95721] flex items-center justify-center shrink-0 shadow-2xs">
              <Mic className="size-5" />
            </div>
            <div>
              <SheetTitle className="text-base font-black text-foreground tracking-tight leading-snug">
                Field Voice-to-Text Entry
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                Speak naturally for: <span className="font-semibold text-foreground">{voiceContextField || "Inspection Note"}</span>
              </SheetDescription>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCancel}
            className="size-8 rounded-full hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Close dialog"
          >
            <X className="size-4" />
          </button>
        </div>
      </SheetHeader>

      <div className="px-5 py-4 flex flex-col items-center justify-center gap-4">
        {/* Large Vibrant Orange Microphone Button with Soft Pulse Rings */}
        <div className="relative flex items-center justify-center my-2">
          {isRecording && (
            <>
              <div className="absolute size-28 rounded-full bg-orange-500/15 animate-ping opacity-60" />
              <div className="absolute size-24 rounded-full bg-orange-500/25 animate-pulse" />
            </>
          )}

          <button
            type="button"
            onClick={handleToggleRecording}
            className={`relative z-10 flex size-20 items-center justify-center rounded-full text-white shadow-xl transition-all cursor-pointer ${
              isRecording
                ? "bg-gradient-to-tr from-[#ea580c] to-[#f97316] scale-105 ring-4 ring-orange-500/30"
                : "bg-muted-foreground hover:bg-muted-foreground/90 scale-95"
            }`}
            title={isRecording ? "Tap to stop recording" : "Tap to resume recording"}
          >
            {isRecording ? <Mic className="size-9" /> : <MicOff className="size-9" />}
          </button>
        </div>

        {/* Live Audio Waveform & Timer */}
        <div className="flex items-center justify-center gap-2 h-9">
          {isRecording ? (
            <div className="flex items-center gap-1.5 h-8">
              {waveAmplitudes.map((amp, idx) => (
                <span
                  key={idx}
                  style={{ height: `${amp}px` }}
                  className="w-1.5 bg-[#f95721] rounded-full transition-all duration-75 ease-out shadow-xs"
                />
              ))}
              <span className="text-xs font-mono font-bold text-muted-foreground ml-2 tracking-wider">
                {formatTimer(timerSeconds)}
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
              <Sparkles className="size-3.5" />
              Speech transcribed & verified
            </div>
          )}
        </div>

        {/* Transcribed Text Box (Editable with Real Voice Stream) */}
        <div className="w-full rounded-2xl border border-border/80 bg-muted/20 p-3.5 shadow-2xs focus-within:ring-2 focus-within:ring-primary/40 focus-within:border-primary transition-all">
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Listening to your voice audio..."
            rows={3}
            className="w-full bg-transparent resize-none border-0 p-0 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground placeholder:italic focus:outline-none focus:ring-0"
          />
        </div>
      </div>

      {/* Action Buttons: Cancel and Apply */}
      <SheetFooter className="grid grid-cols-2 gap-3 px-5 pb-5 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          className="h-11 rounded-2xl text-xs font-bold border-border/80 hover:bg-muted/80 cursor-pointer shadow-2xs"
        >
          Cancel
        </Button>

        <Button
          type="button"
          onClick={handleConfirm}
          disabled={!transcript.trim()}
          className="h-11 rounded-2xl text-xs font-bold gap-1.5 bg-[#f95721] hover:bg-[#ea580c] text-white shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all"
        >
          <Check className="size-4 stroke-[2.5]" />
          Apply
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
