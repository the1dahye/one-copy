import { useState, useRef } from 'react'
import Header from '../components/layout/Header'
import SplitView from '../components/layout/SplitView'
import { useTexts } from '../hooks/useTexts'
import { useTranscription } from '../hooks/useTranscription'
import { generateTranscriptionPDF } from '../components/pdf/generatePDF'
import { supabase } from '../lib/supabase'
import { STORAGE_BUCKET } from '../lib/constants'
import styles from './TranscriptionPage.module.css'

export default function TranscriptionPage({ user, textId, textTitle, onBack, onSignOut }) {
  const [currentPage, setCurrentPage] = useState(0)
  const [completing, setCompleting] = useState(false)
  const splitViewRef = useRef(null)
  const { pages, title, loading: textLoading } = useTexts(textId)
  const { saving, sessionId, startDate, savedPages, sessionLoading, saveCanvas, complete } = useTranscription(user, textId)

  async function handleComplete() {
    setCompleting(true)

    // localCache에서 모든 페이지 데이터 수집 (현재 페이지 포함)
    const canvasData = splitViewRef.current?.getCanvasData() ?? {}
    const entries = Object.entries(canvasData).filter(([, v]) => v != null)

    // 모든 페이지를 Supabase에 일괄 저장
    await Promise.all(entries.map(async ([k, dataUrl]) => {
      const pageIndex = Number(k)
      const blob = dataUrlToBlob(dataUrl)
      const path = `${user.id}/${textId}/${sessionId}/page_${pageIndex}.png`

      await supabase.storage.from(STORAGE_BUCKET).upload(path, blob, { upsert: true })
      await supabase.from('transcription_pages').upsert({
        user_id: user.id,
        text_id: textId,
        session_id: sessionId,
        page_index: pageIndex,
        storage_path: path,
        saved_at: new Date().toISOString(),
      }, { onConflict: 'user_id,text_id,session_id,page_index' })
    }))

    await complete()

    const { data: sessionData } = await supabase
      .from('transcription_sessions')
      .select('started_at, completed_at')
      .eq('id', sessionId)
      .single()

    // PDF는 Supabase 다운로드 없이 localCache 데이터 직접 사용
    const pageImages = new Array(pages.length).fill(null)
    entries.forEach(([k, v]) => { pageImages[Number(k)] = v })

    await generateTranscriptionPDF({
      title: textTitle,
      sessionData: { startDate: sessionData?.started_at, completedDate: sessionData?.completed_at },
      pageImages,
      highlightedSentences: [],
    })

    setCompleting(false)
    onBack()
  }

  if (textLoading || sessionLoading) {
    return (
      <div className={styles.loading}>
        {sessionLoading ? '이전 필사 기록 불러오는 중...' : '텍스트 불러오는 중...'}
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <Header
        title={title}
        currentPage={currentPage}
        totalPages={pages.length}
        onPageChange={setCurrentPage}
        onBack={onBack}
        onSignOut={onSignOut}
      />
      <SplitView
        ref={splitViewRef}
        pages={pages}
        currentPage={currentPage}
        savedPages={savedPages}
        onSave={saveCanvas}
        saving={saving}
        onComplete={handleComplete}
      />
      {completing && (
        <div className={styles.overlay}>
          <p>PDF 생성 중...</p>
        </div>
      )}
    </div>
  )
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',')
  const mime = header.match(/:(.*?);/)[1]
  const binary = atob(base64)
  const array = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) array[i] = binary.charCodeAt(i)
  return new Blob([array], { type: mime })
}
