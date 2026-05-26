import { useState } from 'react'
import { useAuth } from './hooks/useAuth'
import AuthForm from './components/auth/AuthForm'
import TextSelectPage from './pages/TextSelectPage'
import TranscriptionPage from './pages/TranscriptionPage'
import AdminPanel from './components/admin/AdminPanel'
import './styles/global.css'

const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL ?? ''

export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth()
  const [view, setView] = useState('select') // 'select' | 'transcription' | 'admin'
  const [selectedText, setSelectedText] = useState(null)

  if (loading) return null

  if (!user) {
    return <AuthForm onSignIn={signIn} onSignUp={signUp} />
  }

  const isAdmin = user.email === ADMIN_EMAIL

  if (view === 'admin') {
    return (
      <div>
        <button onClick={() => setView('select')} style={{ margin: '16px 24px', fontSize: 14, cursor: 'pointer', background: 'none', border: '1px solid #ccc', padding: '6px 14px', borderRadius: 8 }}>
          ← 뒤로
        </button>
        <AdminPanel />
      </div>
    )
  }

  if (view === 'transcription' && selectedText) {
    return (
      <TranscriptionPage
        user={user}
        textId={selectedText.id}
        textTitle={selectedText.title}
        onBack={() => { setView('select'); setSelectedText(null) }}
        onSignOut={signOut}
      />
    )
  }

  return (
    <TextSelectPage
      onSelect={(id, title) => { setSelectedText({ id, title }); setView('transcription') }}
      onAdmin={() => setView('admin')}
      isAdmin={isAdmin}
      onSignOut={signOut}
    />
  )
}
