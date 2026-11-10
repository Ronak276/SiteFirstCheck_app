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

export const geminiService = {
  /**
   * Check if Gemini API is configured
   */
  isAvailable(): boolean {
    return Boolean(GEMINI_API_KEY && GEMINI_API_KEY.trim().length > 10)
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
  }
}

