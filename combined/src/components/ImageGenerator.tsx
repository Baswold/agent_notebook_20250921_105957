import { useState } from 'react'
import { Image, Wand2, Download, Copy, Trash2, Eye, EyeOff, Loader2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { UnifiedImageService, GeneratedImage } from '../services/imageService'

interface ImageGeneratorProps {
  isOpen: boolean
  onClose: () => void
}

export default function ImageGenerator({ isOpen, onClose }: ImageGeneratorProps) {
  const { settings } = useStore()
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([])
  const [selectedSize, setSelectedSize] = useState<'1024x1024' | '1792x1024' | '1024x1792'>('1024x1024')
  const [selectedStyle, setSelectedStyle] = useState<'vivid' | 'natural'>('vivid')
  const [selectedQuality, setSelectedQuality] = useState<'standard' | 'hd'>('standard')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const imageService = new UnifiedImageService(settings.openaiApiKey)

  const handleGenerate = async () => {
    if (!prompt.trim() || !settings.openaiApiKey) return

    setIsGenerating(true)
    try {
      const enhancedPrompt = await imageService.enhancePrompt(prompt)
      const images = await imageService.generateImage(enhancedPrompt, {
        size: selectedSize,
        style: selectedStyle,
        quality: selectedQuality,
        n: 1
      })
      
      setGeneratedImages(prev => [...images, ...prev])
    } catch (error) {
      console.error('Image generation failed:', error)
      alert('Image generation failed. Please check your API key and try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownload = async (image: GeneratedImage) => {
    try {
      const response = await fetch(image.url)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      
      const a = document.createElement('a')
      a.href = url
      a.download = `generated-image-${image.id}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const handleCopyPrompt = (image: GeneratedImage) => {
    navigator.clipboard.writeText(image.revisedPrompt || prompt)
  }

  const handleDelete = (imageId: string) => {
    setGeneratedImages(prev => prev.filter(img => img.id !== imageId))
  }

  const insertIntoNote = (image: GeneratedImage) => {
    // This would insert the image into the current note
    // For now, we'll just copy the markdown to clipboard
    const markdown = `![Generated Image](${image.url})`
    navigator.clipboard.writeText(markdown)
    alert('Image markdown copied to clipboard!')
  }

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose} />
      
      {/* Dialog */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl max-h-[90vh] bg-background border border-border rounded-lg shadow-lg z-51 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-2">
            <Image className="w-5 h-5" />
            <h2 className="text-xl font-semibold">AI Image Generator</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-accent rounded-md">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {!settings.openaiApiKey ? (
            <div className="text-center py-8">
              <Image className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">OpenAI API Key Required</h3>
              <p className="text-muted-foreground mb-4">
                Configure your OpenAI API key in Settings to generate images
              </p>
              <button 
                onClick={onClose}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
              >
                Go to Settings
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Prompt Input */}
              <div>
                <label className="text-sm font-medium mb-2 block">
                  Describe the image you want to generate
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A futuristic cityscape at sunset with flying cars..."
                  className="w-full h-20 p-3 border border-border rounded-md bg-background text-foreground resize-none"
                  disabled={isGenerating}
                />
              </div>

              {/* Advanced Options */}
              <div>
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center space-x-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  {showAdvanced ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{showAdvanced ? 'Hide' : 'Show'} Advanced Options</span>
                </button>

                {showAdvanced && (
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-medium mb-1 block">Size</label>
                      <select
                        value={selectedSize}
                        onChange={(e) => setSelectedSize(e.target.value as any)}
                        className="w-full p-2 border border-border rounded bg-background text-foreground text-sm"
                      >
                        <option value="1024x1024">Square (1024x1024)</option>
                        <option value="1792x1024">Landscape (1792x1024)</option>
                        <option value="1024x1792">Portrait (1024x1792)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-medium mb-1 block">Style</label>
                      <select
                        value={selectedStyle}
                        onChange={(e) => setSelectedStyle(e.target.value as any)}
                        className="w-full p-2 border border-border rounded bg-background text-foreground text-sm"
                      >
                        <option value="vivid">Vivid</option>
                        <option value="natural">Natural</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-medium mb-1 block">Quality</label>
                      <select
                        value={selectedQuality}
                        onChange={(e) => setSelectedQuality(e.target.value as any)}
                        className="w-full p-2 border border-border rounded bg-background text-foreground text-sm"
                      >
                        <option value="standard">Standard</option>
                        <option value="hd">HD</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>

              {/* Generate Button */}
              <button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="w-full flex items-center justify-center space-x-2 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Generate Image</span>
                  </>
                )}
              </button>

              {/* Generated Images */}
              {generatedImages.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium mb-4">Generated Images</h3>
                  <div className="grid gap-4">
                    {generatedImages.map((image) => (
                      <div key={image.id} className="border border-border rounded-lg overflow-hidden">
                        <img
                          src={image.url}
                          alt="Generated image"
                          className="w-full h-64 object-cover"
                        />
                        <div className="p-4">
                          {image.revisedPrompt && (
                            <p className="text-sm text-muted-foreground mb-3">
                              <strong>Enhanced prompt:</strong> {image.revisedPrompt}
                            </p>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {image.createdAt.toLocaleString()}
                            </span>
                            <div className="flex space-x-2">
                              <button
                                onClick={() => insertIntoNote(image)}
                                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                              >
                                Insert
                              </button>
                              <button
                                onClick={() => handleCopyPrompt(image)}
                                className="p-2 hover:bg-accent rounded"
                                title="Copy prompt"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDownload(image)}
                                className="p-2 hover:bg-accent rounded"
                                title="Download"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(image.id)}
                                className="p-2 hover:bg-accent rounded text-red-600"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  )
}