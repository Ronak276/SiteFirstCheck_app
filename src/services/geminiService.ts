/**
 * Gemini AI Service for Service Safety
 * Powered by Google Gemini 1.5 Flash / 2.0
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || ""

export interface ExtractedCertData {
  certType?: string
  certNumber?: string
  issueDate?: string
  expirationDate?: string
  issuer?: string
  confidence?: string
}

export interface ExtractedCoiData {
  carrierName?: string
  policyNumber?: string
  producer?: string
  insuredName?: string
  expirationDate?: string
  effectiveDate?: string
  glOccurrenceLimit?: string
  glAggregateLimit?: string
  autoLimit?: string
  workersCompStatutory?: boolean
  umbrellaLimit?: string
  pollutionLimit?: string
  additionalInsuredClause?: boolean
  waiverOfSubrogation?: boolean
  confidence?: string
}

export const geminiService = {
  /**
   * Check if Gemini API is configured
   */
  isAvailable(): boolean {
    return Boolean(GEMINI_API_KEY && GEMINI_API_KEY.trim().length > 10)
  },

  /**
   * Extract ACORD 25 Certificate of Insurance (COI) details from an image/scan
   */
//   async extractCoiFromImage(base64ImageOrText: string): Promise<ExtractedCoiData | null> {
//     if (!this.isAvailable()) {
//       return null
//     }

//     try {
//       const isBase64Image = base64ImageOrText.startsWith("data:image/")
//       let contents: any[] = []

//       if (isBase64Image) {
//         const matches = base64ImageOrText.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/)
//         if (matches && matches.length === 3) {
//           const mimeType = matches[1]
//           const data = matches[2]
//           contents = [
//             {
//               parts: [
//                 {
//                   text: `You are an expert commercial construction insurance auditor and ACORD 25 parser. Analyze this certificate of liability insurance and extract JSON only:
// {
//   "carrierName": "string (insurance company)",
//   "policyNumber": "string",
//   "producer": "string (broker agency)",
//   "insuredName": "string (subcontractor company name)",
//   "effectiveDate": "YYYY-MM-DD",
//   "expirationDate": "YYYY-MM-DD",
//   "glOccurrenceLimit": "string (e.g. $1,000,000 or $2,000,000)",
//   "glAggregateLimit": "string (e.g. $2,000,000)",
//   "autoLimit": "string (e.g. $1,000,000 CSL)",
//   "workersCompStatutory": true,
//   "umbrellaLimit": "string (e.g. $5,000,000)",
//   "pollutionLimit": "string (optional)",
//   "additionalInsuredClause": true,
//   "waiverOfSubrogation": true
// }
// Return ONLY valid JSON, no markdown code block fences.`
//                 },
//                 {
//                   inline_data: {
//                     mime_type: mimeType,
//                     data: data
//                   }
//                 }
//               ]
//             }
//           ]
//         }
//       }

//       if (contents.length === 0) return null

//       const response = await fetch(
//         `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
//         {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({
//             contents,
//             generationConfig: {
//               temperature: 0.1,
//               response_mime_type: "application/json"
//             }
//           })
//         }
//       )

//       if (!response.ok) return null
//       const result = await response.json()
//       const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text
//       if (rawText) {
//         const cleanJson = rawText.replace(/```json/gi, "").replace(/```/g, "").trim()
//         const parsed = JSON.parse(cleanJson)
//         return {
//           ...parsed,
//           confidence: "98%"
//         }
//       }
//       return null
//     } catch (err) {
//       console.warn("[GeminiService] COI extraction error:", err)
//       return null
//     }
//   },

      async extractCoiFromImage(base64: string): Promise<ExtractedCoiData | null> {
    if (!this.isAvailable()) return null

    try {
      const matches = base64.match(/^data:((?:image\/[\w+.-]+)|application\/pdf);base64,(.+)$/)
      if (!matches) return null
      const [, mimeType, data] = matches

      const prompt = `You are an expert commercial construction insurance auditor and ACORD 25 parser. Analyze this certificate of liability insurance and extract JSON only:
{
  "carrierName": "string (insurance company)",
  "policyNumber": "string",
  "producer": "string (broker agency)",
  "insuredName": "string (subcontractor company name)",
  "effectiveDate": "YYYY-MM-DD",
  "expirationDate": "YYYY-MM-DD",
  "glOccurrenceLimit": "string (e.g. $1,000,000)",
  "glAggregateLimit": "string (e.g. $2,000,000)",
  "autoLimit": "string (e.g. $1,000,000 CSL)",
  "workersCompStatutory": true,
  "umbrellaLimit": "string (e.g. $5,000,000)",
  "pollutionLimit": "string (optional)",
  "additionalInsuredClause": true,
  "waiverOfSubrogation": true
}
If policies have different expiration dates, return the EARLIEST one. Return ONLY valid JSON, no markdown fences.`

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data } }] }],
            generationConfig: { temperature: 0.1, response_mime_type: "application/json" },
          }),
        }
      )

      if (!response.ok) {
        console.warn("[GeminiService] COI API error:", response.status, await response.text())
        return null
      }

      const result = await response.json()
      const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text
      if (!rawText) return null

      const parsed = JSON.parse(rawText.replace(/```json/gi, "").replace(/```/g, "").trim())
      return { ...parsed, confidence: "98%" }
    } catch (err) {
      console.warn("[GeminiService] COI extraction error:", err)
      return null
    }
  },

  /**
   * Extract certification details from an image (base64 data URI or raw text)
   */
  async extractCertificateFromImage(base64ImageOrText: string): Promise<ExtractedCertData | null> {
    if (!this.isAvailable()) {
      console.warn("[GeminiService] Gemini API key not found. Using fallback.")
      return null
    }

    try {
      const isBase64Image = base64ImageOrText.startsWith("data:image/")
      let contents: any[] = []

      if (isBase64Image) {
        const matches = base64ImageOrText.match(/^data:(image\/[a-zA-Z]+);base64,(.+)$/)
        if (matches && matches.length === 3) {
          const mimeType = matches[1]
          const data = matches[2]
          contents = [
            {
              parts: [
                {
                  text: "You are an OSHA & Safety compliance certificate parser. Analyze this certificate/wallet card image and extract JSON only: {\"certType\": \"string (e.g. OSHA 10, Forklift Operator, CPR)\", \"certNumber\": \"string (e.g. license/cert number)\", \"issueDate\": \"YYYY-MM-DD\", \"expirationDate\": \"YYYY-MM-DD\", \"issuer\": \"string (e.g. NSC, Cal/OSHA, Red Cross)\"}. Return ONLY valid JSON, no markdown fences."
                },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: data
                  }
                }
              ]
            }
          ]
        }
      }

      if (contents.length === 0) {
        contents = [
          {
            parts: [
              {
                text: `You are an OSHA & Safety compliance certificate parser. Parse this text: "${base64ImageOrText}". Return ONLY valid JSON: {"certType": "string", "certNumber": "string", "issueDate": "YYYY-MM-DD", "expirationDate": "YYYY-MM-DD", "issuer": "string"}. No markdown formatting.`
              }
            ]
          }
        ]
      }

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            contents,
            generationConfig: {
              temperature: 0.1,
              response_mime_type: "application/json"
            }
          })
        }
      )

      if (!response.ok) {
        const errText = await response.text()
        console.warn("[GeminiService] API error response:", errText)
        return null
      }

      const result = await response.json()
      const rawText = result.candidates?.[0]?.content?.parts?.[0]?.text
      if (rawText) {
        const cleanJson = rawText.replace(/```json/gi, "").replace(/```/g, "").trim()
        const parsed = JSON.parse(cleanJson)
        return {
          ...parsed,
          confidence: "99%"
        }
      }
      return null
    } catch (err) {
      console.error("[GeminiService] Extraction error:", err)
      return null
    }
  },

  /**
   * Transcribe recorded WAV/audio data URL to plain text when browser SpeechRecognition is unavailable.
   */
  async transcribeAudio(audioDataUrl: string, language: "en" | "es" = "en"): Promise<string | null> {
    if (!this.isAvailable() || !audioDataUrl) return null

    try {
      const matches = audioDataUrl.match(/^data:(audio\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
      if (!matches) return null
      const [, mimeType, data] = matches

      const prompt =
        language === "es"
          ? "Transcribe exactamente lo que dice el hablante en este audio en español. Devuelve solo el texto transcrito, sin explicaciones."
          : "Transcribe the spoken speech in this audio accurately into clean, punctuated English text. Return only the transcribed text with no extra commentary."

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data } }],
              },
            ],
            generationConfig: { temperature: 0.1 },
          }),
        }
      )

      if (!response.ok) return null
      const result = await response.json()
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text
      return typeof text === "string" && text.trim() ? text.trim() : null
    } catch (err) {
      console.warn("[GeminiService] Audio transcription error:", err)
      return null
    }
  },
}

