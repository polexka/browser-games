import { memo, useEffect, useRef } from 'react'

export const NoiseOverlay = memo(function NoiseOverlay() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    let timer = 0
    const paint = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const img = ctx.createImageData(canvas.width, canvas.height)
      const data = img.data
      for (let i = 0; i < data.length; i += 4) {
        const n = (Math.random() * 40) | 0
        data[i] = n
        data[i + 1] = n
        data[i + 2] = n
        data[i + 3] = 10
      }
      ctx.putImageData(img, 0, 0)
    }
    paint()
    timer = window.setInterval(paint, 160)
    return () => clearInterval(timer)
  }, [])

  return (
    <canvas
      ref={ref}
      className="pointer-events-none fixed inset-0 z-[900] opacity-[0.14] mix-blend-overlay"
      aria-hidden
    />
  )
})
