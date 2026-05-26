import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { PAGE_SEPARATOR } from '../lib/constants'

export function useTexts(textId) {
  const [pages, setPages] = useState([])
  const [title, setTitle] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!textId) return

    async function fetchText() {
      setLoading(true)
      const { data, error } = await supabase
        .from('texts')
        .select('*')
        .eq('id', textId)
        .single()

      if (!error && data) {
        setTitle(data.title)
        setPages(data.content.split(PAGE_SEPARATOR).map(p => p.trim()).filter(Boolean))
      }
      setLoading(false)
    }

    fetchText()
  }, [textId])

  return { pages, title, loading }
}
