import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    
    timeout = setTimeout(() => {
      func(...args)
    }, wait)
  }
}

export function formatDate(date: Date): string {
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  
  return date.toLocaleDateString()
}

export function generateId(): string {
  return crypto.randomUUID()
}

export function extractQuestions(text: string): string[] {
  const questionRegex = /[^.!?]*\?[^.!?]*/g
  return text.match(questionRegex) || []
}

export function detectContentType(text: string): 'creative' | 'analytical' | 'planning' | 'research' | 'casual' {
  const lowerText = text.toLowerCase()
  
  // Planning keywords
  if (lowerText.includes('plan') || lowerText.includes('build') || lowerText.includes('create') || 
      lowerText.includes('implement') || lowerText.includes('develop') || lowerText.includes('roadmap')) {
    return 'planning'
  }
  
  // Creative keywords
  if (lowerText.includes('story') || lowerText.includes('character') || lowerText.includes('design') ||
      lowerText.includes('creative') || lowerText.includes('imagine') || lowerText.includes('brainstorm')) {
    return 'creative'
  }
  
  // Research keywords
  if (lowerText.includes('research') || lowerText.includes('study') || lowerText.includes('analyze') ||
      lowerText.includes('investigate') || lowerText.includes('explore') || text.includes('?')) {
    return 'research'
  }
  
  // Analytical keywords
  if (lowerText.includes('analysis') || lowerText.includes('compare') || lowerText.includes('evaluate') ||
      lowerText.includes('assess') || lowerText.includes('review') || lowerText.includes('pros and cons')) {
    return 'analytical'
  }
  
  return 'casual'
}