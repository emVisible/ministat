import { useEffect, useRef } from 'react'
import { telemetry } from '../lib/telemetry'
import { useSyncExternalStore } from 'react'

interface SparklineProps {
  kind: 'cpu' | 'down' | 'ram'
  color: string
  width?: number
  height?: number
}

export function Sparkline({ kind, color, width = 300, height = 64 }: SparklineProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useSyncExternalStore(telemetry.subscribe, telemetry.getSnapshot)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    const data = telemetry.getHistory(kind)
    const n = Math.max(data.length, 2)
    const max = kind === 'down' ? Math.max(...data, 1) : 100
    const min = kind === 'down' ? 0 : Math.min(...data) * 0.9
    const px = (i: number): number => (i / (n - 1)) * width
    const py = (v: number): number => height - ((v - min) / (max - min || 1)) * (height - 6) - 3

    ctx.clearRect(0, 0, width, height)
    if (data.length > 1) {
      ctx.beginPath()
      ctx.moveTo(px(0), py(data[0]))
      for (let i = 1; i < data.length; i++) {
        const cx = (px(i - 1) + px(i)) / 2
        ctx.bezierCurveTo(cx, py(data[i - 1]), cx, py(data[i]), px(i), py(data[i]))
      }
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.lineTo(width, height)
      ctx.lineTo(0, height)
      ctx.closePath()
      const grad = ctx.createLinearGradient(0, 0, 0, height)
      grad.addColorStop(0, color + '33')
      grad.addColorStop(1, color + '00')
      ctx.fillStyle = grad
      ctx.fill()
    }
  })

  return <canvas ref={canvasRef} style={{ width, height }} aria-hidden />
}
