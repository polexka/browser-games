export interface WindowEntity {
  id: string
  fileId: string
  title: string
  x: number
  y: number
  width: number
  height: number
  minimized: boolean
  zIndex: number
}

export function createWindowId(fileId: string): string {
  return `${fileId}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}
