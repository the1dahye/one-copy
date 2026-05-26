import { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react'
import DrawingCanvas from '../canvas/DrawingCanvas'
import Toolbar from '../canvas/Toolbar'
import { CANVAS_TOOLS } from '../../lib/constants'
import styles from './SplitView.module.css'

const AUTO_SAVE_DELAY = 2000

const SplitView = forwardRef(function SplitView(
  { pages, currentPage, savedPages, onSave, saving, onComplete },
  ref
) {
  const [tool, setTool] = useState(CANVAS_TOOLS.PEN)
  const [color, setColor] = useState('#2c2825')
  const [lineWidth, setLineWidth] = useState(2)
  const [saveStatus, setSaveStatus] = useState('idle')
  const canvasRef = useRef(null)
  const localCache = useRef({})
  const prevPageRef = useRef(currentPage)
  const autoSaveTimer = useRef(null)
  const savedPagesRef = useRef({})

  useImperativeHandle(ref, () => ({
    getCanvasData: () => {
      const canvas = canvasRef.current?.getCanvas()
      if (canvas) {
        localCache.current[currentPage] = canvas.toDataURL('image/png')
      }
      return { ...localCache.current }
    },
  }), [currentPage])

  useEffect(() => {
    if (!savedPages || Object.keys(savedPages).length === 0) return
    savedPagesRef.current = savedPages
    Object.entries(savedPages).forEach(([k, v]) => {
      if (localCache.current[k] == null) localCache.current[k] = v
    })
    const img = localCache.current[currentPage]
    if (img) {
      canvasRef.current?.clear()
      canvasRef.current?.loadImage(img)
    }
  }, [savedPages])

  useEffect(() => {
    if (saving) {
      setSaveStatus('saving')
    } else if (saveStatus === 'saving') {
      setSaveStatus('saved')
      const t = setTimeout(() => setSaveStatus('idle'), 2000)
      return () => clearTimeout(t)
    }
  }, [saving])

  useEffect(() => {
    clearTimeout(autoSaveTimer.current)
    const prev = prevPageRef.current
    if (prev !== currentPage) {
      const canvas = canvasRef.current?.getCanvas()
      if (canvas) localCache.current[prev] = canvas.toDataURL('image/png')
    }
    canvasRef.current?.clear()
    const img = localCache.current[currentPage] ?? savedPagesRef.current?.[currentPage]
    if (img) {
      if (localCache.current[currentPage] == null) localCache.current[currentPage] = img
      canvasRef.current?.loadImage(img)
    }
    prevPageRef.current = currentPage
  }, [currentPage])

  useEffect(() => () => clearTimeout(autoSaveTimer.current), [])

  const handleStrokeEnd = useCallback(() => {
    clearTimeout(autoSaveTimer.current)
    autoSaveTimer.current = setTimeout(() => {
      const canvas = canvasRef.current?.getCanvas()
      if (canvas) {
        localCache.current[currentPage] = canvas.toDataURL('image/png')
        onSave(canvas, currentPage)
      }
    }, AUTO_SAVE_DELAY)
  }, [currentPage, onSave])

  function handleSave() {
    clearTimeout(autoSaveTimer.current)
    const canvas = canvasRef.current?.getCanvas()
    if (canvas) {
      localCache.current[currentPage] = canvas.toDataURL('image/png')
      onSave(canvas, currentPage)
    }
  }

  function handleClear() {
    clearTimeout(autoSaveTimer.current)
    canvasRef.current?.clear()
    localCache.current[currentPage] = null
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.split}>
        {/* 좌: 원문 */}
        <div className={styles.textPane}>
          <div className={styles.textContent}>
            {pages[currentPage]?.split('\n').map((line, i) => (
              <p key={i} className={styles.line}>{line || ' '}</p>
            ))}
          </div>
        </div>

        {/* 우: 툴바 + 캔버스 */}
        <div className={styles.canvasSection}>
          <Toolbar
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            lineWidth={lineWidth}
            setLineWidth={setLineWidth}
            onSave={handleSave}
            onClear={handleClear}
            saveStatus={saveStatus}
          />
          <div className={styles.canvasArea}>
            <div className={styles.guideLines} />
            <DrawingCanvas
              ref={canvasRef}
              tool={tool}
              color={color}
              lineWidth={lineWidth}
              onStrokeEnd={handleStrokeEnd}
            />
          </div>
        </div>
      </div>

      {currentPage === pages.length - 1 && (
        <button className={styles.completeBtn} onClick={onComplete}>
          필사 완료
        </button>
      )}
    </div>
  )
})

export default SplitView
