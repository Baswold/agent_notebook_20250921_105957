// Voice-to-Text Service
export class VoiceService {
  private recognition: SpeechRecognition | null = null
  private isListening = false

  constructor() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition
      this.recognition = new SpeechRecognition()
      this.setupRecognition()
    }
  }

  private setupRecognition() {
    if (!this.recognition) return

    this.recognition.continuous = true
    this.recognition.interimResults = true
    this.recognition.lang = 'en-US'
  }

  async startListening(onResult: (text: string, isFinal: boolean) => void): Promise<void> {
    if (!this.recognition || this.isListening) return

    return new Promise((resolve, reject) => {
      this.recognition!.onresult = (event) => {
        let transcript = ''
        let isFinal = false

        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript
          if (event.results[i].isFinal) {
            isFinal = true
          }
        }

        onResult(transcript, isFinal)
      }

      this.recognition!.onstart = () => {
        this.isListening = true
        resolve()
      }

      this.recognition!.onerror = (event) => {
        this.isListening = false
        reject(new Error(`Speech recognition error: ${event.error}`))
      }

      this.recognition!.onend = () => {
        this.isListening = false
      }

      this.recognition!.start()
    })
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop()
      this.isListening = false
    }
  }

  isSupported(): boolean {
    return this.recognition !== null
  }

  getIsListening(): boolean {
    return this.isListening
  }
}

// Text-to-Speech Service
export class TextToSpeechService {
  private synthesis = window.speechSynthesis

  speak(text: string, options: { voice?: string; rate?: number; pitch?: number } = {}) {
    if (!this.synthesis) return

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = options.rate || 1
    utterance.pitch = options.pitch || 1

    if (options.voice) {
      const voices = this.synthesis.getVoices()
      const selectedVoice = voices.find(voice => voice.name === options.voice)
      if (selectedVoice) {
        utterance.voice = selectedVoice
      }
    }

    this.synthesis.speak(utterance)
  }

  stop() {
    if (this.synthesis) {
      this.synthesis.cancel()
    }
  }

  getVoices() {
    return this.synthesis ? this.synthesis.getVoices() : []
  }

  isSupported(): boolean {
    return 'speechSynthesis' in window
  }
}

// ElevenLabs Integration (Premium)
export class ElevenLabsService {
  private apiKey: string

  constructor(apiKey: string) {
    this.apiKey = apiKey
  }

  async generateSpeech(text: string, voice = 'Rachel'): Promise<string> {
    try {
      const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM', {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.5
          }
        })
      })

      if (!response.ok) {
        throw new Error('ElevenLabs API error')
      }

      const audioBlob = await response.blob()
      return URL.createObjectURL(audioBlob)
    } catch (error) {
      console.error('ElevenLabs speech generation failed:', error)
      throw error
    }
  }
}

declare global {
  interface Window {
    webkitSpeechRecognition: any
    SpeechRecognition: any
  }
}