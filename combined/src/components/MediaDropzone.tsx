import { useState, useRef, DragEvent } from 'react'
import { Upload, Link, Image, FileText, Music, Video, X } from 'lucide-react'
import { EmbeddedMedia, createEmbeddedMedia, detectMediaType } from './MediaEmbed'

interface MediaDropzoneProps {
  onMediaAdded: (media: EmbeddedMedia) => void
  className?: string
  disabled?: boolean
}

export default function MediaDropzone({ onMediaAdded, className = '', disabled = false }: MediaDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDragEnter = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!disabled) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    if (disabled) return

    const files = Array.from(e.dataTransfer.files)
    const urls = e.dataTransfer.getData('text/uri-list').split('\n').filter(url => url.trim())
    const text = e.dataTransfer.getData('text/plain')

    if (files.length > 0) {
      handleFiles(files)
    } else if (urls.length > 0) {
      urls.forEach(url => handleUrl(url.trim()))
    } else if (text && isValidUrl(text)) {
      handleUrl(text)
    }
  }

  const handleFiles = async (files: File[]) => {
    setIsLoading(true)
    
    for (const file of files) {
      try {
        const url = await uploadFile(file)
        const media = createEmbeddedMedia(url, {
          title: file.name,
          type: getFileType(file),
          metadata: {
            size: file.size,
            lastModified: file.lastModified
          }
        })
        onMediaAdded(media)
      } catch (error) {
        console.error('File upload failed:', error)
        alert(`Failed to upload ${file.name}`)
      }
    }
    
    setIsLoading(false)
  }

  const uploadFile = async (file: File): Promise<string> => {
    // In a real implementation, this would upload to a file storage service
    // For now, create a blob URL for local testing
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => {
        resolve(reader.result as string)
      }
      reader.readAsDataURL(file)
    })
  }

  const handleUrl = async (url: string) => {
    if (!isValidUrl(url)) return

    setIsLoading(true)
    try {
      // Fetch metadata for the URL
      const metadata = await fetchUrlMetadata(url)
      const media = createEmbeddedMedia(url, metadata)
      onMediaAdded(media)
    } catch (error) {
      console.error('URL processing failed:', error)
      // Still create the media even if metadata fetch fails
      const media = createEmbeddedMedia(url)
      onMediaAdded(media)
    }
    setIsLoading(false)
  }

  const fetchUrlMetadata = async (url: string): Promise<Partial<EmbeddedMedia>> => {
    // In a real implementation, this would call a metadata API
    // For now, return basic metadata
    const domain = new URL(url).hostname
    return {
      title: `Content from ${domain}`,
      description: `External content from ${domain}`
    }
  }

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (urlInput.trim()) {
      handleUrl(urlInput.trim())
      setUrlInput('')
      setShowUrlInput(false)
    }
  }

  const handleFileSelect = () => {
    fileInputRef.current?.click()
  }

  const getFileType = (file: File): EmbeddedMedia['type'] => {
    if (file.type.startsWith('image/')) return 'image'
    if (file.type.startsWith('video/')) return 'video'
    if (file.type.startsWith('audio/')) return 'audio'
    if (file.type === 'application/pdf') return 'pdf'
    return 'link'
  }

  const isValidUrl = (string: string): boolean => {
    try {
      new URL(string)
      return true
    } catch {
      return false
    }
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'image': return <Image className="w-8 h-8" />
      case 'video': return <Video className="w-8 h-8" />
      case 'audio': return <Music className="w-8 h-8" />
      case 'pdf': return <FileText className="w-8 h-8" />
      default: return <Upload className="w-8 h-8" />
    }
  }

  return (
    <div className={className}>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,video/*,audio/*,.pdf"
        onChange={(e) => {
          if (e.target.files) {
            handleFiles(Array.from(e.target.files))
          }
        }}
        className="hidden"
      />

      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragging
            ? 'border-blue-400 bg-blue-50 dark:bg-blue-950'
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={disabled ? undefined : handleFileSelect}
      >
        {isLoading ? (
          <div className="flex flex-col items-center space-y-2">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <div className="text-sm text-muted-foreground">Processing...</div>
          </div>
        ) : (
          <>
            <div className="text-muted-foreground mb-4">
              {getIcon('upload')}
            </div>
            
            <div className="text-sm">
              <p className="font-medium mb-1">
                Drop files here or click to select
              </p>
              <p className="text-muted-foreground text-xs">
                Images, videos, audio files, PDFs
              </p>
            </div>

            <div className="mt-4 flex items-center justify-center space-x-2">
              <div className="h-px bg-border flex-1" />
              <span className="text-xs text-muted-foreground px-2">or</span>
              <div className="h-px bg-border flex-1" />
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowUrlInput(true)
              }}
              className="mt-4 flex items-center space-x-2 px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-md transition-colors"
            >
              <Link className="w-3 h-3" />
              <span>Add from URL</span>
            </button>
          </>
        )}
      </div>

      {showUrlInput && (
        <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <form onSubmit={handleUrlSubmit} className="flex space-x-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste URL (image, video, website, etc.)"
              className="flex-1 px-3 py-2 border border-border rounded-md bg-background text-foreground text-sm"
              autoFocus
            />
            <button
              type="submit"
              disabled={!urlInput.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setShowUrlInput(false)
                setUrlInput('')
              }}
              className="p-2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  )
}