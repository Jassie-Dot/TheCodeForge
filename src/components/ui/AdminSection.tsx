import { useEffect, useState, type FormEvent } from 'react'
import { LockKeyhole, LogOut, Plus, Save, Trash2 } from 'lucide-react'
import { SpotlightPanel } from './SpotlightPanel'
import type { EditableSiteContent } from '../../lib/site-content'
import type { Founder, Work } from '../../data/codeforgers'

type SectionKey = 'services' | 'founders' | 'portfolios' | 'projects' | 'contact'
const sections: { key: SectionKey; label: string; description: string }[] = [
  { key: 'services', label: 'Services', description: 'Edit service titles, descriptions and capability tags.' },
  { key: 'founders', label: 'Team', description: 'Edit founder profiles and photo paths or image URLs.' },
  { key: 'portfolios', label: 'Portfolio', description: 'Manage the founder portfolio cards.' },
  { key: 'projects', label: 'Work', description: 'Add and manage published client projects.' },
  { key: 'contact', label: 'Contact', description: 'Update public contact details.' },
]

async function readApiResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    if (response.status === 404) {
      throw new Error('Admin API routes are missing from this Vercel deployment. Redeploy the latest source with the /api functions included.')
    }
    throw new Error(`Admin API returned ${response.status}. Check the Vercel function logs and environment variables.`)
  }
  const data = await response.json() as T & { error?: string }
  if (!response.ok) throw new Error(data.error || `Admin API returned ${response.status}.`)
  return data
}

const newWork = (id: string): Work => ({
  id, title: 'New project', subtitle: 'Project category', description: '', href: '', image: '', video: '', tags: [], stack: [],
})

export function AdminSection({
  content,
  onSave,
  shouldReduceMotion,
}: {
  content: EditableSiteContent
  onSave: (content: EditableSiteContent) => void
  shouldReduceMotion: boolean
}) {
  const [authenticated, setAuthenticated] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [section, setSection] = useState<SectionKey>('services')
  const [draft, setDraft] = useState(content)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/admin/session').then(readApiResponse<{ authenticated?: boolean }>)
      .then((data: { authenticated?: boolean }) => setAuthenticated(Boolean(data.authenticated)))
      .catch((cause) => setError(cause instanceof Error ? cause.message : 'Admin API is unavailable.'))
      .finally(() => setCheckingSession(false))
  }, [])

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      await readApiResponse<{ authenticated?: boolean }>(response)
      const savedContent = await readApiResponse<EditableSiteContent>(await fetch('/api/admin/content'))
      onSave(savedContent)
      setDraft(savedContent)
      setAuthenticated(true)
      setPassword('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not sign in.')
    }
  }

  const signOut = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined)
    setAuthenticated(false)
  }

  const setArrayItem = (key: Exclude<SectionKey, 'contact'>, index: number, field: string, value: string) => {
    setDraft((current) => {
      const items = [...current[key]] as Array<Record<string, unknown>>
      const item = { ...items[index] }
      item[field] = Array.isArray(item[field]) ? value.split(',').map((part) => part.trim()).filter(Boolean) : value
      items[index] = item
      return { ...current, [key]: items } as EditableSiteContent
    })
    setSaved(false)
  }

  const removeItem = (key: Exclude<SectionKey, 'contact'>, index: number) => {
    setDraft((current) => ({ ...current, [key]: current[key].filter((_, itemIndex) => itemIndex !== index) }))
    setSaved(false)
  }

  const addItem = (key: Exclude<SectionKey, 'contact'>) => {
    setDraft((current) => {
      if (key === 'services') {
        return { ...current, services: [...current.services, { index: String(current.services.length + 1).padStart(2, '0'), title: 'New service', category: '', description: '', deliverables: '', capabilities: [] }] }
      }
      if (key === 'founders') {
        const person: Founder = { name: 'New team member', role: '', specialty: '', description: '', portfolio: '', whatsapp: '', image: '', imageClass: '' }
        return { ...current, founders: [...current.founders, person] }
      }
      if (key === 'portfolios') return { ...current, portfolios: [...current.portfolios, newWork(`portfolio-${Date.now()}`)] }
      return { ...current, projects: [...current.projects, newWork(`project-${Date.now()}`)] }
    })
    setSaved(false)
  }

  const saveChanges = async () => {
    setSaving(true)
    setError('')
    try {
      const response = await fetch('/api/admin/content', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
      })
      await readApiResponse<{ saved?: boolean }>(response)
      onSave(draft)
      setSaved(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save changes.')
    } finally {
      setSaving(false)
    }
  }

  const updateContact = (field: keyof EditableSiteContent['contact'], value: string) => {
    setDraft((current) => ({
      ...current,
      contact: { ...current.contact, [field]: field === 'phones' ? value.split(',').map((item) => item.trim()) : value },
    }))
    setSaved(false)
  }

  return (
    <section className="px-4 pb-20 pt-16 sm:px-8 lg:px-14 lg:pt-28">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-index text-[10px] uppercase tracking-[0.22em] text-[#d96b38]">Private workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Site administration</h1>
            <p className="mt-2 max-w-xl text-sm text-[#9499a6]">Manage the content shown on the CodeForgers site.</p>
          </div>
          {authenticated ? <button onClick={signOut} className="studio-btn-ghost inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs"><LogOut className="h-4 w-4" />Sign out</button> : null}
        </div>

        {!authenticated ? (
          <SpotlightPanel disabled={shouldReduceMotion} className="mt-8 max-w-md p-5 sm:p-7">
            <form onSubmit={signIn} className="grid gap-4">
              <div className="flex items-center gap-3"><LockKeyhole className="h-5 w-5 text-[#d96b38]" /><h2 className="text-lg font-semibold">Admin sign in</h2></div>
              <label className="grid gap-2 text-sm">Username<input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="min-h-11 rounded-xl border border-white/12 bg-[#0a0b0f] px-3" required /></label>
              <label className="grid gap-2 text-sm">Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-11 rounded-xl border border-white/12 bg-[#0a0b0f] px-3" required /></label>
              {error ? <p role="alert" className="text-sm text-rose-300">{error}</p> : checkingSession ? <p className="text-xs text-[#9499a6]">Checking admin session…</p> : null}
              <button disabled={checkingSession} className="studio-btn-primary inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold"><LockKeyhole className="h-4 w-4" />Sign in</button>
            </form>
          </SpotlightPanel>
        ) : (
          <div className="mt-7 grid gap-5 lg:grid-cols-[220px_1fr]">
            <div className="studio-nav-bar grid h-fit grid-cols-2 gap-1 rounded-2xl p-2 lg:grid-cols-1">
              {sections.map((item) => <button key={item.key} onClick={() => setSection(item.key)} className={`min-h-10 rounded-xl px-3 text-left text-sm ${section === item.key ? 'bg-white text-[#08090c]' : 'text-[#a5a8b2] hover:bg-white/[0.06]'}`}>{item.label}</button>)}
            </div>
            <SpotlightPanel disabled={shouldReduceMotion} className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-xl font-semibold">{sections.find((item) => item.key === section)?.label}</h2><p className="mt-1 text-xs text-[#9499a6]">{sections.find((item) => item.key === section)?.description}</p></div>
                {section !== 'contact' ? <button onClick={() => addItem(section)} className="studio-btn-ghost inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs"><Plus className="h-4 w-4" />Add</button> : null}
              </div>

              {section === 'contact' ? (
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <AdminField label="Email" value={draft.contact.email} onChange={(value) => updateContact('email', value)} />
                  <AdminField label="Phone numbers (comma separated)" value={draft.contact.phones.join(', ')} onChange={(value) => updateContact('phones', value)} />
                  <AdminField label="Location" value={draft.contact.location} onChange={(value) => updateContact('location', value)} />
                </div>
              ) : (
                <div className="mt-5 grid gap-3">
                  {draft[section].map((item, index) => (
                    <div key={`${section}-${index}`} className="rounded-2xl border border-white/10 bg-black/15 p-3 sm:p-4">
                      <div className="mb-3 flex items-center justify-between"><span className="font-mono-index text-[10px] uppercase tracking-widest text-[#d99a76]">Entry {String(index + 1).padStart(2, '0')}</span><button aria-label="Remove entry" onClick={() => removeItem(section, index)} className="grid h-8 w-8 place-items-center rounded-full text-[#9499a6] hover:bg-rose-500/10 hover:text-rose-300"><Trash2 className="h-4 w-4" /></button></div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {Object.entries(item).map(([field, value]) => (
                          <AdminField key={field} label={field} value={Array.isArray(value) ? value.join(', ') : String(value ?? '')} multiline={['description', 'deliverables'].includes(field)} onChange={(next) => setArrayItem(section, index, field, next)} />
                        ))}
                      </div>
                    </div>
                  ))}
                  {draft[section].length === 0 ? <p className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-[#9499a6]">No entries yet. Use Add to create one.</p> : null}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                <button onClick={saveChanges} disabled={saving} className="studio-btn-primary inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold"><Save className="h-4 w-4" />{saving ? 'Saving…' : 'Save to MongoDB'}</button>
                {saved ? <span role="status" className="text-xs text-emerald-300">Saved</span> : null}
                {error ? <span role="alert" className="text-xs text-rose-300">{error}</span> : null}
              </div>
            </SpotlightPanel>
          </div>
        )}
      </div>
    </section>
  )
}

function AdminField({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean }) {
  const Field = multiline ? 'textarea' : 'input'
  return <label className="grid min-w-0 gap-1.5 text-xs capitalize text-[#b5b8c1]">{label.replace(/([A-Z])/g, ' $1')}<Field value={value} onChange={(event) => onChange(event.target.value)} className={`w-full rounded-xl border border-white/10 bg-[#090a0d] px-3 py-2.5 text-sm text-white outline-none focus:border-[#d96b38]/60 ${multiline ? 'min-h-24 resize-y' : 'min-h-10'}`} /></label>
}
