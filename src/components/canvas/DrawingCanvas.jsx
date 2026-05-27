import { useRef, useEffect, useImperativeHandle, forwardRef } from 'react'
import { CANVAS_TOOLS } from '../../lib/constants'
import styles from './DrawingCanvas.module.css'

const DrawingCanvas = forwardRef(function DrawingCanvas({ tool, color, lineWidth, onStrokeEnd }, ref) {
  const canvasRef = useRef(null)
  const isDrawing = useRef(false)
  const lastPoint = useRef(null)
  const lastMid = useRef(null)
  const lastPressure = useRef(0.5)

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

    // 손바닥 터치로 인한 텍스트 선택 방지
    const prevent = (e) => e.preventDefault()
    document.addEventListener('touchstart', prevent, { passive: false })
    document.addEventListener('touchmove', prevent, { passive: false })
    return () => {
      document.removeEventListener('touchstart', prevent)
      document.removeEventListener('touchmove', prevent)
    }
  }, [])

  function getPos(e) {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
  }

  function startDraw(e) {
    if (e.pointerType === 'touch') return
    e.preventDefault()
    isDrawing.current = true
    lastPressure.current = e.pressure > 0 ? e.pressure : 0.5
    const pos = getPos(e)
    lastPoint.current = pos
    lastMid.current = pos

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(pos.x, pos.y)
  }

  function draw(e) {
    if (e.pointerType === 'touch') return
    e.preventDefault()
    if (!isDrawing.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const current = getPos(e)
    const prev = lastPoint.current

    const midX = (prev.x + current.x) / 2
    const midY = (prev.y + current.y) / 2

    // pressure가 0이면 마지막 유효 압력값 유지 (선 끊김 방지)
    if (e.pressure > 0) lastPressure.current = e.pressure
    const pressure = lastPressure.current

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
    if (e.pointerType === 'touch') return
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
