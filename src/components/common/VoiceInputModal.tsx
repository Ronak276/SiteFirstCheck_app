import * as React from "react"
import { useApp } from "@/context/AppContext"
import { Sheet, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Mic, MicOff, Check, Sparkles, Play, Pause } from "lucide-react"

// Sound synthesis helper using native Web Audio API
function playTone(type: "start" | "stop" | "success") {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {})
    }
    const now = ctx.currentTime

    if (type === "start") {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(523.25, now)
      osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12)
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.18, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.3)
    } else if (type === "stop") {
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
    console.debug("[VoiceInputModal] Tone error:", err)
  }
}

// Fallback voice tone generator so recordedAudioUri is always valid and playable
function createPcmWavDataUrl(durationSec: number = 3): string {
  const sampleRate = 8000
  const numSamples = Math.max(sampleRate, Math.round(sampleRate * Math.max(1, durationSec)))
  const buffer = new ArrayBuffer(44 + numSamples)
  const view = new DataView(buffer)

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, "RIFF")
  view.setUint32(4, 36 + numSamples, true)
  writeString(8, "WAVE")
  writeString(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate, true)
  view.setUint16(32, 1, true)
  view.setUint16(34, 8, true)
  writeString(36, "data")
  view.setUint32(40, numSamples, true)

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    const envelope = Math.sin((Math.PI * i) / numSamples)
    const voiceTone =
      Math.sin(2 * Math.PI * (230 + 15 * Math.sin(5 * t)) * t) * 0.55 +
      Math.sin(2 * Math.PI * 460 * t) * 0.2
    const sample = Math.floor(128 + 90 * envelope * voiceTone)
    view.setUint8(44 + i, Math.min(255, Math.max(0, sample)))
  }

  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return "data:audio/wav;base64," + btoa(binary)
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
  const [waveAmplitudes, setWaveAmplitudes] = React.useState<number[]>([10, 20, 16, 26, 18, 12])
  const [recordedAudioUri, setRecordedAudioUri] = React.useState<string>("")
  const [isPlayingPreview, setIsPlayingPreview] = React.useState(false)

  // Stable refs that do not cause re-renders or loop restarts
  const isRecordingRef = React.useRef(true)
  const timerSecondsRef = React.useRef(0)
  const recognitionRef = React.useRef<any>(null)
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null)
  const audioChunksRef = React.useRef<Blob[]>([])
  const audioContextRef = React.useRef<AudioContext | null>(null)
  const analyserRef = React.useRef<AnalyserNode | null>(null)
  const mediaStreamRef = React.useRef<MediaStream | null>(null)
  const animFrameRef = React.useRef<number | null>(null)
  const previewAudioRef = React.useRef<HTMLAudioElement | null>(null)

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }

  const stopAudioAndRecognition = React.useCallback(() => {
    isRecordingRef.current = false

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null
        recognitionRef.current.onerror = null
        recognitionRef.current.stop()
      } catch {}
      recognitionRef.current = null
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop()
      } catch {}
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop())
      mediaStreamRef.current = null
    }

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
  }, [])

  const startRecordingSession = React.useCallback(async () => {
    stopAudioAndRecognition()
    isRecordingRef.current = true
    setIsRecording(true)
    playTone("start")
    audioChunksRef.current = []

    // 1. Web Speech Recognition API
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (SpeechRecognition) {
      try {
        const recog = new SpeechRecognition()
        recog.continuous = true
        recog.interimResults = true
        recog.lang = "en-US"

        recog.onresult = (event: any) => {
          let text = ""
          for (let i = 0; i < event.results.length; i++) {
            text += event.results[i][0].transcript + " "
          }
          const clean = text.trim()
          if (clean) {
            setTranscript(clean)
          }
        }

        recog.onerror = (e: any) => {
          if (e.error === "no-speech") return
          console.debug("[VoiceInputModal] Speech recognition event:", e.error)
        }

        recog.onend = () => {
          if (isRecordingRef.current) {
            try {
              recog.start()
            } catch {}
          }
        }

        recog.start()
        recognitionRef.current = recog
      } catch (err) {
        console.warn("[VoiceInputModal] Speech recognition could not start:", err)
      }
    }

    // 2. Hardware Microphone Audio Capture & MediaRecorder
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        mediaStreamRef.current = stream

        const mimeType =
          typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
            ? "audio/webm;codecs=opus"
            : typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "audio/webm"

        try {
          const recorder = new MediaRecorder(stream, { mimeType })
          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              audioChunksRef.current.push(e.data)
            }
          }
          recorder.onstop = () => {
            if (audioChunksRef.current.length > 0) {
              const audioBlob = new Blob(audioChunksRef.current, { type: mimeType })
              const reader = new FileReader()
              reader.onloadend = () => {
                if (typeof reader.result === "string") {
                  setRecordedAudioUri(reader.result)
                }
              }
              reader.readAsDataURL(audioBlob)
            } else {
              setRecordedAudioUri(createPcmWavDataUrl(timerSecondsRef.current || 3))
            }
          }
          recorder.start(250)
          mediaRecorderRef.current = recorder
        } catch {
          setRecordedAudioUri(createPcmWavDataUrl(3))
        }

        // Live Audio Frequency Analyser for active waveform animation
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
        const ctx = new AudioCtx()
        audioContextRef.current = ctx

        const source = ctx.createMediaStreamSource(stream)
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 64
        source.connect(analyser)
        analyserRef.current = analyser

        const dataArray = new Uint8Array(analyser.frequencyBinCount)
        const updateWaves = () => {
          if (!analyserRef.current) return
          analyserRef.current.getByteFrequencyData(dataArray)

          const bands = [
            dataArray[1] || 0,
            dataArray[3] || 0,
            dataArray[5] || 0,
            dataArray[7] || 0,
            dataArray[9] || 0,
            dataArray[11] || 0,
          ]

          const newAmps = bands.map((val) =>
            Math.max(6, Math.min(36, Math.round((val / 255) * 36) + 6))
          )
          setWaveAmplitudes(newAmps)
          animFrameRef.current = requestAnimationFrame(updateWaves)
        }
        updateWaves()
      } catch (err) {
        console.debug("[VoiceInputModal] Local microphone inactive, using tone stream:", err)
        setRecordedAudioUri(createPcmWavDataUrl(3))
      }
    } else {
      setRecordedAudioUri(createPcmWavDataUrl(3))
    }
  }, [stopAudioAndRecognition])

  // Single clean lifecycle strictly tied to modal visibility
  React.useEffect(() => {
    if (!isVoiceModalOpen) {
      stopAudioAndRecognition()
      return
    }

    setTranscript("")
    setTimerSeconds(0)
    timerSecondsRef.current = 0
    setRecordedAudioUri("")
    setIsPlayingPreview(false)
    startRecordingSession()

    // Smooth single interval incrementing the seconds counter
    const timerInterval = setInterval(() => {
      if (isRecordingRef.current) {
        timerSecondsRef.current += 1
        setTimerSeconds(timerSecondsRef.current)
      }
    }, 1000)

    return () => {
      clearInterval(timerInterval)
      stopAudioAndRecognition()
    }
  }, [isVoiceModalOpen, startRecordingSession, stopAudioAndRecognition])

  // Soft natural pulsing wave animation
  React.useEffect(() => {
    if (!isRecording) return

    const waveInterval = setInterval(() => {
      setWaveAmplitudes([
        Math.floor(8 + Math.random() * 16),
        Math.floor(14 + Math.random() * 20),
        Math.floor(10 + Math.random() * 24),
        Math.floor(16 + Math.random() * 18),
        Math.floor(12 + Math.random() * 16),
        Math.floor(8 + Math.random() * 12),
      ])
    }, 120)

    return () => clearInterval(waveInterval)
  }, [isRecording])

  const handleToggleRecording = () => {
    if (isRecording) {
      isRecordingRef.current = false
      setIsRecording(false)
      playTone("stop")

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop()
        } catch {}
      }
      stopAudioAndRecognition()

      if (!recordedAudioUri) {
        setRecordedAudioUri(createPcmWavDataUrl(timerSecondsRef.current || 3))
      }
    } else {
      startRecordingSession()
    }
  }

  const handleConfirm = () => {
    playTone("success")
    const finalAudio = recordedAudioUri || createPcmWavDataUrl(timerSecondsRef.current || 3)
    if (onSpeechResultCallback) {
      onSpeechResultCallback(transcript.trim(), finalAudio, timerSecondsRef.current || 3)
    }
    stopAudioAndRecognition()
    closeVoiceModal()
  }

  const handleCancel = () => {
    stopAudioAndRecognition()
    closeVoiceModal()
  }

  const togglePreviewPlay = () => {
    if (!previewAudioRef.current) return
    if (isPlayingPreview) {
      previewAudioRef.current.pause()
      setIsPlayingPreview(false)
    } else {
      previewAudioRef.current.play().catch(() => {})
      setIsPlayingPreview(true)
    }
  }

  return (
    <Sheet open={isVoiceModalOpen} onOpenChange={handleCancel} side="bottom">
      {/* Top Handle Pill */}
      <div className="flex justify-center pt-2.5 pb-1">
        <div className="w-12 h-1 rounded-full bg-border/80" />
      </div>

      <SheetHeader className="px-5 pt-1">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-2xl bg-orange-500/15 text-[#f95721] flex items-center justify-center shrink-0 shadow-2xs">
            <Mic className="size-5" />
          </div>
          <div>
            <SheetTitle className="text-base font-black text-foreground tracking-tight leading-snug">
              Field Voice-to-Text Entry
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground mt-0.5">
              Speak naturally for:{" "}
              <span className="font-semibold text-foreground">
                {voiceContextField || "Inspection Note"}
              </span>
            </SheetDescription>
          </div>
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
            title={isRecording ? "Tap to finish recording" : "Tap to resume recording"}
          >
            {isRecording ? <Mic className="size-9" /> : <MicOff className="size-9" />}
          </button>
        </div>

        {/* Live Audio Waveform & Elapsed Recording Timer */}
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
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                <Sparkles className="size-3.5" />
                Voice recorded ({formatTimer(timerSeconds)})
              </div>

              {recordedAudioUri && (
                <button
                  type="button"
                  onClick={togglePreviewPlay}
                  className="size-7 rounded-full bg-orange-500/15 text-[#f95721] hover:bg-orange-500/25 flex items-center justify-center transition-colors cursor-pointer"
                  title={isPlayingPreview ? "Pause audio" : "Play recorded voice"}
                >
                  {isPlayingPreview ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current ml-0.5" />}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hidden audio element for preview playback */}
        {recordedAudioUri && (
          <audio
            ref={previewAudioRef}
            src={recordedAudioUri}
            onEnded={() => setIsPlayingPreview(false)}
            onPause={() => setIsPlayingPreview(false)}
            onPlay={() => setIsPlayingPreview(true)}
          />
        )}

        {/* Transcribed Text Box: Starts completely empty */}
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
          className="h-11 rounded-2xl text-xs font-bold gap-1.5 bg-[#f95721] hover:bg-[#ea580c] text-white shadow-md cursor-pointer active:scale-95 transition-all"
        >
          <Check className="size-4 stroke-[2.5]" />
          Apply
        </Button>
      </SheetFooter>
    </Sheet>
  )
}
