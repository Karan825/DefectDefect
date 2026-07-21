import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export function formatPct(value: number | null | undefined): string {
  if (value == null) return '—'
  return `${(value * 100).toFixed(1)}%`
}

export function formatConfidence(value: number): string {
  return `${(value * 100).toFixed(1)}%`
}

export function formatMs(ms: number): string {
  return ms < 1000 ? `${ms.toFixed(0)}ms` : `${(ms / 1000).toFixed(2)}s`
}

export function statusColor(status: string): string {
  switch (status) {
    case 'completed': return 'badge-green'
    case 'running':   return 'badge-blue'
    case 'pending':   return 'badge-yellow'
    case 'failed':    return 'badge-red'
    default:          return 'badge-gray'
  }
}

export function backboneLabel(backbone: string): string {
  const labels: Record<string, string> = {
    'efficientnet_b0': 'EfficientNet-B0',
    'convnext_tiny': 'ConvNeXt-Tiny',
    'vit_base_patch16_224': 'ViT-B/16',
    'swin_tiny_patch4_window7_224': 'Swin-T',
  }
  return labels[backbone] || backbone
}
