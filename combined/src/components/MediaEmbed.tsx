import { useState, useEffect } from 'react'
import { Link, Image, Play, X, ExternalLink, Download } from 'lucide-react'

export interface EmbeddedMedia {
  id: string
  type: 'image' | 'video' | 'link' | 'audio' | 'pdf' | 'embed'
  url: string
  title?: string
  description?: string
  thumbnail?: string
  metadata?: any
  createdAt: Date
}

interface MediaEmbedProps {
  media: EmbeddedMedia
  onRemove?: (id: string) => void
  isEditable?: boolean
}

export function MediaEmbed({ media, onRemove, isEditable = false }: MediaEmbedProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [previewData, setPreviewData] = useState<any>(null)

  useEffect(() => {
    if (media.type === 'link') {
      fetchLinkPreview()
    } else {
      setIsLoading(false)
    }
  }, [media.url])

  const fetchLinkPreview = async () => {
    try {
      // In a real implementation, this would call a link preview API
      // For now, we'll simulate the preview data
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setPreviewData({
        title: media.title || 'Link Preview',
        description: media.description || 'Preview description',
        image: media.thumbnail || 'https://via.placeholder.com/400x200?text=Preview',
        domain: new URL(media.url).hostname
      })
    } catch (err) {
      setError('Failed to load preview')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemove = () => {
    if (onRemove) {
      onRemove(media.id)
    }
  }

  const renderContent = () => {
    switch (media.type) {
      case 'image':
        return (
          <div className="relative group">
            <img
              src={media.url}
              alt={media.title || 'Embedded image'}
              className="w-full max-h-96 object-contain rounded-lg"
              onLoad={() => setIsLoading(false)}
              onError={() => setError('Failed to load image')}
            />
            {isEditable && (
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={handleRemove}
                  className="p-1 bg-red-600 text-white rounded-full hover:bg-red-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            {media.title && (
              <div className="mt-2 text-sm text-muted-foreground">
                {media.title}
              </div>
            )}
          </div>
        )

      case 'video':
        return (
          <div className="relative group">
            {media.url.includes('youtube.com') || media.url.includes('youtu.be') ? (
              <iframe
                src={getYouTubeEmbedUrl(media.url)}
                className="w-full h-64 rounded-lg"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => setIsLoading(false)}
              />
            ) : media.url.includes('vimeo.com') ? (
              <iframe
                src={getVimeoEmbedUrl(media.url)}
                className="w-full h-64 rounded-lg"
                frameBorder="0"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
                onLoad={() => setIsLoading(false)}
              />
            ) : (
              <video
                controls
                className="w-full max-h-96 rounded-lg"
                onLoadedData={() => setIsLoading(false)}
                onError={() => setError('Failed to load video')}
              >
                <source src={media.url} />
                Your browser does not support the video tag.
              </video>
            )}
            {isEditable && (
              <button
                onClick={handleRemove}
                className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )

      case 'audio':
        return (
          <div className="relative group border border-border rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-full">
                <Play className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex-1">
                <audio
                  controls
                  className="w-full"
                  onLoadedData={() => setIsLoading(false)}
                  onError={() => setError('Failed to load audio')}
                >
                  <source src={media.url} />
                  Your browser does not support the audio tag.
                </audio>
                {media.title && (
                  <div className="mt-1 text-sm font-medium">{media.title}</div>
                )}
              </div>
              {isEditable && (
                <button
                  onClick={handleRemove}
                  className="p-1 bg-red-600 text-white rounded-full hover:bg-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )

      case 'pdf':
        return (
          <div className="border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 dark:bg-red-900 rounded-full">
                  <ExternalLink className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <div className="font-medium">{media.title || 'PDF Document'}</div>
                  <div className="text-sm text-muted-foreground">
                    {new URL(media.url).hostname}
                  </div>
                </div>
              </div>
              <div className="flex space-x-2">
                <a
                  href={media.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 hover:bg-accent rounded-full"
                  title="Open PDF"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
                {isEditable && (
                  <button
                    onClick={handleRemove}
                    className="p-2 hover:bg-accent rounded-full text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )

      case 'link':
        return (
          <div className="border border-border rounded-lg overflow-hidden hover:border-accent transition-colors group">
            {isLoading ? (
              <div className="p-4 animate-pulse">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-3/4"></div>
              </div>
            ) : error ? (
              <div className="p-4">
                <div className="flex items-center space-x-2 text-red-600">
                  <Link className="w-4 h-4" />
                  <span className="text-sm">Failed to load preview</span>
                </div>
                <a
                  href={media.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline text-sm"
                >
                  {media.url}
                </a>
              </div>
            ) : previewData ? (
              <a
                href={media.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                {previewData.image && (
                  <img
                    src={previewData.image}
                    alt={previewData.title}
                    className="w-full h-48 object-cover"
                  />
                )}
                <div className="p-4">
                  <div className="font-medium line-clamp-2 mb-1">
                    {previewData.title}
                  </div>
                  {previewData.description && (
                    <div className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {previewData.description}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground flex items-center">
                    <Link className="w-3 h-3 mr-1" />
                    {previewData.domain}
                  </div>
                </div>
              </a>
            ) : null}
            {isEditable && (
              <button
                onClick={handleRemove}
                className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )

      case 'embed':
        return (
          <div className="relative group">
            <iframe
              src={media.url}
              className="w-full h-96 rounded-lg border border-border"
              frameBorder="0"
              onLoad={() => setIsLoading(false)}
              onError={() => setError('Failed to load embed')}
            />
            {isEditable && (
              <button
                onClick={handleRemove}
                className="absolute top-2 right-2 p-1 bg-red-600 text-white rounded-full hover:bg-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="my-4">
      {isLoading && media.type !== 'link' && (
        <div className="w-full h-32 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" />
      )}
      {renderContent()}
    </div>
  )
}

// Utility functions for video embeds
function getYouTubeEmbedUrl(url: string): string {
  const videoId = extractYouTubeVideoId(url)
  return `https://www.youtube.com/embed/${videoId}`
}

function getVimeoEmbedUrl(url: string): string {
  const videoId = extractVimeoVideoId(url)
  return `https://player.vimeo.com/video/${videoId}`
}

function extractYouTubeVideoId(url: string): string {
  const regex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/
  const match = url.match(regex)
  return match ? match[1] : ''
}

function extractVimeoVideoId(url: string): string {
  const regex = /vimeo\.com\/(\d+)/
  const match = url.match(regex)
  return match ? match[1] : ''
}

// URL detection utilities
export function detectMediaType(url: string): EmbeddedMedia['type'] {
  const lowerUrl = url.toLowerCase()
  
  if (lowerUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)$/)) {
    return 'image'
  }
  
  if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be') || lowerUrl.includes('vimeo.com') || lowerUrl.match(/\.(mp4|webm|ogg|mov)$/)) {
    return 'video'
  }
  
  if (lowerUrl.match(/\.(mp3|wav|ogg|aac|m4a)$/)) {
    return 'audio'
  }
  
  if (lowerUrl.match(/\.pdf$/)) {
    return 'pdf'
  }
  
  if (lowerUrl.includes('embed') || lowerUrl.includes('iframe')) {
    return 'embed'
  }
  
  return 'link'
}

export function createEmbeddedMedia(url: string, metadata?: Partial<EmbeddedMedia>): EmbeddedMedia {
  return {
    id: crypto.randomUUID(),
    type: detectMediaType(url),
    url,
    createdAt: new Date(),
    ...metadata
  }
}