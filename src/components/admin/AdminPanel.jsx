import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { PAGE_SEPARATOR } from '../../lib/constants'
import styles from './AdminPanel.module.css'

export default function AdminPanel() {
  const [texts, setTexts] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchTexts()
  }, [])

  async function fetchTexts() {
    const { data } = await supabase.from('texts').select('id, title, created_at').order('created_at', { ascending: false })
    if (data) setTexts(data)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    const pageCount = content.split(PAGE_SEPARATOR).filter(p => p.trim()).length

    const { error } = await supabase.from('texts').insert({ title, content })
    if (error) {
      setMessage('저장 실패: ' + error.message)
    } else {
      setMessage(`저장 완료! (${pageCount}페이지)`)
      setTitle('')
      setContent('')
      fetchTexts()
    }
    setSaving(false)
  }

  async function handleDelete(id) {
    if (!confirm('삭제하시겠습니까?')) return
    await supabase.from('texts').delete().eq('id', id)
    fetchTexts()
  }

  return (
    <div className={styles.panel}>
      <h2 className={styles.heading}>텍스트 관리</h2>

      <form onSubmit={handleSubmit} className={styles.form}>
        <input
          type="text"
          placeholder="제목 (예: 논어, 도덕경)"
          value={title}
          onChange={e => setTitle(e.target.value)}
          className={styles.input}
          required
        />
        <textarea
          placeholder={`원문 내용 입력\n\n페이지 구분: ${PAGE_SEPARATOR} 를 새 줄에 단독으로 입력`}
          value={content}
          onChange={e => setContent(e.target.value)}
          className={styles.textarea}
          rows={16}
          required
        />
        <div className={styles.preview}>
          페이지 수: {content.split(PAGE_SEPARATOR).filter(p => p.trim()).length}
        </div>
        {message && <p className={styles.message}>{message}</p>}
        <button type="submit" className={styles.button} disabled={saving}>
          {saving ? '저장 중...' : '등록'}
        </button>
      </form>

      <h3 className={styles.subheading}>등록된 텍스트</h3>
      <ul className={styles.list}>
        {texts.map(t => (
          <li key={t.id} className={styles.listItem}>
            <span>{t.title}</span>
            <button className={styles.deleteBtn} onClick={() => handleDelete(t.id)}>삭제</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
