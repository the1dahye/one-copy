import { useRef, useEffect, useImperativeHandle, forwardRef } from 'react'
import { CANVAS_TOOLS } from '../../lib/constants'
import styles from './DrawingCanvas.module.css'

const DrawingCanvas = forwardRef(function DrawingCanvas({ tool, color, lineWidth, onStrokeEnd }, ref) {
  const canvasRef = useRef(null)
  const isDrawing = useRef(false)
  const lastPoint = useRef(null)
  const lastMid = useRef(null)

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
    clear: () => {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.restore()
    },
    loadImage: (dataUrl) => {
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      const img = new Image()
      img.onload = () => {
        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        ctx.restore()
      }
      img.src = dataUrl
    },
  }))

  useEffect(() => {
    const canvas = canvasRef.current
    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
  }, [])

  function getPos(e) {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const touch = e.touches?.[0] ?? e
    return {
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    }
  }

  function startDraw(e) {
    e.preventDefault()
    isDrawing.current = true
    const pos = getPos(e)
    lastPoint.current = pos
    lastMid.current = pos

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
  }

  function draw(e) {
    e.preventDefault()
    if (!isDrawing.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const current = getPos(e)
    const prev = lastPoint.current

    const midX = (prev.x + current.x) / 2
    const midY = (prev.y + current.y) / 2

    // 필압 (Apple Pencil: 0~1, 마우스: 0 → 0.5로 처리)
    const pressure = e.pressure > 0 ? e.pressure : 0.5

    ctx.beginPath()
    ctx.moveTo(lastMid.current.x, lastMid.current.y)
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY)

    if (tool === CANVAS_TOOLS.ERASER) {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = 'rgba(0,0,0,1)'
      ctx.lineWidth = lineWidth * 4
      ctx.globalAlpha = 1
    } else if (tool === CANVAS_TOOLS.HIGHLIGHT) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.28
      ctx.lineWidth = lineWidth * 3
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = color
      ctx.globalAlpha = 1
      // 필압에 따른 굵기 변화
      ctx.lineWidth = Math.max(0.5, lineWidth * (0.4 + pressure * 1.2))
    }

    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.globalAlpha = 1

    lastMid.current = { x: midX, y: midY }
    lastPoint.current = current
  }

  function stopDraw(e) {
    e.preventDefault()
    if (isDrawing.current) {
      isDrawing.current = false
      lastPoint.current = null
      lastMid.current = null
      onStrokeEnd?.()
    }
  }

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      onPointerDown={startDraw}
      onPointerMove={draw}
      onPointerUp={stopDraw}
      onPointerLeave={stopDraw}
    />
  )
})

export default DrawingCanvas
