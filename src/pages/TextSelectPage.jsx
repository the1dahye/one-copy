import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import styles from './TextSelectPage.module.css'

export default function TextSelectPage({ onSelect, onAdmin, isAdmin, onSignOut }) {
  const [texts, setTexts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('texts').select('id, title').order('created_at', { ascending: false }).then(({ data }) => {
      if (data) setTexts(data)
      setLoading(false)
    })
  }, [])

  if (loading) return <div className={styles.loading}>불러오는 중...</div>

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>One Copy</h1>
        <p className={styles.subtitle}>필사할 텍스트를 선택하세요</p>
        <div className={styles.actions}>
          {isAdmin && (
            <button className={styles.adminBtn} onClick={onAdmin}>관리자 패널</button>
          )}
          <button className={styles.signOutBtn} onClick={onSignOut}>로그아웃</button>
        </div>
      </div>

      <div className={styles.grid}>
        {texts.map(t => (
          <button key={t.id} className={styles.card} onClick={() => onSelect(t.id, t.title)}>
            <span className={styles.cardTitle}>{t.title}</span>
            <span className={styles.arrow}>→</span>
          </button>
        ))}
        {texts.length === 0 && (
          <p className={styles.empty}>등록된 텍스트가 없습니다.</p>
        )}
      </div>
    </div>
  )
}
