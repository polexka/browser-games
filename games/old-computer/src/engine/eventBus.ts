type Handler = (payload?: unknown) => void

const listeners = new Map<string, Set<Handler>>()

export function onEvent(event: string, handler: Handler): () => void {
  let set = listeners.get(event)
  if (!set) {
    set = new Set()
    listeners.set(event, set)
  }
  set.add(handler)
  return () => {
    set?.delete(handler)
    if (set?.size === 0) listeners.delete(event)
  }
}

export function emitEvent(event: string, payload?: unknown): void {
  listeners.get(event)?.forEach((h) => h(payload))
}
