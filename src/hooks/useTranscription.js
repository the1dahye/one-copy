import { useState, useCallback, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { STORAGE_BUCKET } from '../lib/constants'

export function useTranscription(user, textId) {
  const [saving, setSaving] = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const [startDate, setStartDate] = useState(null)
  const [savedPages, setSavedPages] = useState({})
  const [sessionLoading, setSessionLoading] = useState(true)

  useEffect(() => {
    if (!user || !textId) return

    async function init() {
      setSessionLoading(true)

      // 1. 가장 최근 미완료 세션 조회
      const { data: incomplete, error: e1 } = await supabase
        .from('transcription_sessions')
        .select('id, started_at')
        .eq('user_id', user.id)
        .eq('text_id', textId)
        .is('completed_at', null)
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (e1) console.error('[restore] 미완료 세션 조회 실패:', e1)

      let activeId, sdate, displaySessionId

      if (incomplete) {
        // 미완료 세션 → 그대로 이어서 사용
        activeId = incomplete.id
        sdate = new Date(incomplete.started_at)
        displaySessionId = incomplete.id
        console.log('[restore] 기존 미완료 세션 재개:', activeId)
      } else {
        // 미완료 세션 없음 → 새 세션 생성
        activeId = crypto.randomUUID()
        sdate = new Date()
        const { error: insertErr } = await supabase.from('transcription_sessions').insert({
          id: activeId,
          user_id: user.id,
          text_id: textId,
          started_at: sdate.toISOString(),
        })
        if (insertErr) console.error('[restore] 새 세션 생성 실패:', insertErr)

        // 가장 최근 완료 세션에서 페이지 복원 (이전 작업 표시용)
        const { data: lastCompleted } = await supabase
          .from('transcription_sessions')
          .select('id')
          .eq('user_id', user.id)
          .eq('text_id', textId)
          .not('completed_at', 'is', null)
          .order('started_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        displaySessionId = lastCompleted?.id ?? null
        console.log('[restore] 새 세션 생성:', activeId, '| 이전 완료 세션:', displaySessionId)
      }

      // 복원할 세션의 페이지 다운로드
      if (displaySessionId) {
        const { data: pages, error: e2 } = await supabase
          .from('transcription_pages')
          .select('page_index, storage_path')
          .eq('session_id', displaySessionId)

        if (e2) console.error('[restore] 페이지 목록 조회 실패:', e2)
        console.log('[restore] 저장된 페이지 수:', pages?.length ?? 0)

        if (pages?.length > 0) {
          const loaded = {}
          await Promise.all(pages.map(async (p) => {
            const { data, error: dlErr } = await supabase.storage
              .from(STORAGE_BUCKET)
              .download(p.storage_path)
            if (dlErr) console.error(`[restore] 페이지 ${p.page_index} 다운로드 실패:`, dlErr)
            if (data) loaded[p.page_index] = await blobToDataUrl(data)
          }))
          console.log('[restore] 복원 완료 페이지:', Object.keys(loaded))
          setSavedPages(loaded)
        }
      }

      setSessionId(activeId)
      setStartDate(sdate)
      setSessionLoading(false)
    }

    init()
  }, [user, textId])

  const saveCanvas = useCallback(async (canvasEl, pageIndex) => {
    if (!user || !canvasEl || !sessionId) return

    setSaving(true)
    try {
      const blob = await new Promise(resolve => canvasEl.toBlob(resolve, 'image/png'))
      const path = `${user.id}/${textId}/${sessionId}/page_${pageIndex}.png`

        const { error: uploadErr } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(path, blob, { upsert: true })
      if (uploadErr) {
        console.error('[save] Storage 업로드 실패:', uploadErr)
      } else {
        console.log('[save] Storage 업로드 성공 - 페이지:', pageIndex, '경로:', path)
      }

      const { error: upsertErr } = await supabase.from('transcription_pages').upsert({
        user_id: user.id,
        text_id: textId,
        session_id: sessionId,
        page_index: pageIndex,
        storage_path: path,
        saved_at: new Date().toISOString(),
      }, { onConflict: 'user_id,text_id,session_id,page_index' })
      if (upsertErr) {
        console.error('[save] DB 저장 실패:', upsertErr)
      } else {
        console.log('[save] DB 저장 성공 - 페이지:', pageIndex, '세션:', sessionId)
      }
    } finally {
      setSaving(false)
    }
  }, [user, textId, sessionId])

  const complete = useCallback(async () => {
    if (!sessionId) return
    await supabase.from('transcription_sessions').update({
      completed_at: new Date().toISOString(),
    }).eq('id', sessionId)
  }, [sessionId])

  return { saving, sessionId, startDate, savedPages, sessionLoading, saveCanvas, complete }
}

function blobToDataUrl(blob) {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result)
    reader.readAsDataURL(blob)
  })
}
