import { CANVAS_TOOLS } from '../../lib/constants'
import styles from './Toolbar.module.css'

const HIGHLIGHT_COLORS = ['#FFE066', '#A8E6CF', '#FFB3BA', '#B5C8F0']

const PenIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3a2.828 2.828 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
  </svg>
)

const HighlightIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/>
    <path d="M15 5l3 3"/>
  </svg>
)

const EraserIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 20H7L3 16l10-10 7 7-3.5 3.5"/>
    <path d="M6.5 17.5l4-4"/>
  </svg>
)

const SaveIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
    <path d="M17 21v-8H7v8M7 3v5h8"/>
  </svg>
)

const ClearIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
  </svg>
)

export default function Toolbar({ tool, setTool, color, setColor, lineWidth, setLineWidth, onSave, onClear, saveStatus }) {
  return (
    <div className={styles.toolbar}>
      {/* 도구 선택 */}
      <div className={styles.group}>
        <button
          className={`${styles.iconBtn} ${tool === CANVAS_TOOLS.PEN ? styles.active : ''}`}
          onClick={() => setTool(CANVAS_TOOLS.PEN)}
          title="펜"
        >
          <PenIcon />
        </button>
        <button
          className={`${styles.iconBtn} ${tool === CANVAS_TOOLS.HIGHLIGHT ? styles.active : ''}`}
          onClick={() => setTool(CANVAS_TOOLS.HIGHLIGHT)}
          title="형광펜"
        >
          <HighlightIcon />
        </button>
        <button
          className={`${styles.iconBtn} ${tool === CANVAS_TOOLS.ERASER ? styles.active : ''}`}
          onClick={() => setTool(CANVAS_TOOLS.ERASER)}
          title="지우개"
        >
          <EraserIcon />
        </button>
      </div>

      <div className={styles.sep} />

      {/* 색상 */}
      <div className={styles.group}>
        {tool === CANVAS_TOOLS.HIGHLIGHT ? (
          HIGHLIGHT_COLORS.map(c => (
            <button
              key={c}
              className={`${styles.colorDot} ${color === c ? styles.activeDot : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))
        ) : (
          <label className={styles.colorWrap} title="색상">
            <span className={styles.colorPreview} style={{ background: color }} />
            <input
              type="color"
              value={color}
              onChange={e => setColor(e.target.value)}
              className={styles.colorInput}
            />
          </label>
        )}
      </div>

      <div className={styles.sep} />

      {/* 굵기 */}
      <div className={styles.group}>
        <input
          type="range"
          min="1"
          max="10"
          value={lineWidth}
          onChange={e => setLineWidth(Number(e.target.value))}
          className={styles.slider}
          title="굵기"
        />
      </div>

      <div className={styles.spacer} />

      {/* 액션 */}
      <div className={styles.group}>
        <button
          className={`${styles.iconBtn} ${saveStatus === 'saved' ? styles.saved : ''}`}
          onClick={onSave}
          disabled={saveStatus === 'saving'}
          title="저장"
        >
          {saveStatus === 'saved' ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          ) : (
            <SaveIcon />
          )}
        </button>
        <button className={styles.iconBtn} onClick={onClear} title="지우기">
          <ClearIcon />
        </button>
      </div>
    </div>
  )
}
