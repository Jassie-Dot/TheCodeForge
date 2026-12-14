import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Eye, EyeOff, ImagePlus, LockKeyhole, LogOut, Plus, Save, Trash2 } from 'lucide-react'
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
const fieldLabels: Record<string, string> = {
  index: 'Display order', id: 'Project ID', title: 'Title', subtitle: 'Category / subtitle',
  description: 'Description', href: 'Project URL', video: 'Preview video URL', tags: 'Tags', stack: 'Tools and platform',
  name: 'Name', role: 'Role', specialty: 'Specialty', portfolio: 'Portfolio URL', whatsapp: 'WhatsApp URL',
  category: 'Service category', deliverables: 'Deliverables', capabilities: 'Capabilities',
}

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

const maxImageBytes = 700 * 1024
const maxContentBytes = 3_500_000

async function imageFileToDataUrl(file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file to upload.')
  if (file.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB.')

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser could not prepare the image.')

  let blob: Blob | null = null
  for (let attempt = 0; attempt < 5; attempt += 1) {
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const quality = [0.84, 0.76, 0.68, 0.6, 0.52][attempt]
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
    if (blob && blob.size <= maxImageBytes) break
    canvas.width = Math.max(320, Math.round(canvas.width * 0.82))
    canvas.height = Math.max(320, Math.round(canvas.height * 0.82))
  }
  bitmap.close()
  if (!blob || blob.size > maxImageBytes) throw new Error('This image is still too large after compression. Try a smaller image.')

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read the image.'))
    reader.onerror = () => reject(new Error('Could not read the image.'))
    reader.readAsDataURL(blob)
  })
}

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
  const [showPassword, setShowPassword] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState('')
  const [section, setSection] = useState<SectionKey>('services')
  const [draft, setDraft] = useState(content)
  const [saving, setSaving] = useState(false)
  const [uploadingImages, setUploadingImages] = useState(0)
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
    setSigningIn(true)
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
    } finally {
      setSigningIn(false)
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
      const contentSize = new Blob([JSON.stringify(draft)]).size
      if (contentSize > maxContentBytes) {
        throw new Error('This content is too large to save. Reduce the number of uploaded images and try again.')
      }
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
          <SpotlightPanel disabled={shouldReduceMotion} className="mt-9 max-w-xl overflow-hidden p-0">
            <div className="border-b border-white/10 bg-gradient-to-r from-white/[0.045] to-transparent px-5 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#d96b38]/25 bg-[#d96b38]/10 text-[#e77b49]"><LockKeyhole className="h-5 w-5" /></span>
                <div><p className="font-mono-index text-[10px] uppercase tracking-[0.2em] text-[#d96b38]">CodeForgers control room</p><h2 className="mt-1 text-lg font-semibold">Admin sign in</h2></div>
              </div>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#9499a6]">Manage the live site content, team profiles, project cards, and contact details from one place.</p>
            </div>
            <form onSubmit={signIn} className="grid gap-4 p-5 sm:p-8">
              <label className="grid gap-2 text-sm font-medium text-[#d7d9df]">Username
                <input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} className="min-h-12 rounded-xl border border-white/12 bg-[#090a0d] px-4 text-base text-white outline-none transition focus:border-[#d96b38]/70 focus:ring-2 focus:ring-[#d96b38]/15" required />
              </label>
              <label className="grid gap-2 text-sm font-medium text-[#d7d9df]">Password
                <span className="relative block">
                  <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-12 w-full rounded-xl border border-white/12 bg-[#090a0d] px-4 pr-12 text-base text-white outline-none transition focus:border-[#d96b38]/70 focus:ring-2 focus:ring-[#d96b38]/15" required />
                  <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)} className="absolute inset-y-0 right-1 grid w-11 place-items-center rounded-lg text-[#9499a6] transition hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d96b38]">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </span>
              </label>
              {error ? <p role="alert" className="rounded-xl border border-rose-300/15 bg-rose-300/[0.06] px-3 py-2 text-sm text-rose-300">{error}</p> : checkingSession ? <p className="text-xs text-[#9499a6]">Checking your secure session…</p> : <p className="text-xs text-[#737987]">Use the admin credentials configured for this deployment.</p>}
              <button disabled={checkingSession || signingIn} className="studio-btn-primary mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold disabled:cursor-wait disabled:opacity-60"><LockKeyhole className="h-4 w-4" />{signingIn ? 'Signing in…' : 'Sign in to admin'}</button>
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
                {section !== 'contact' ? <button onClick={() => addItem(section)} disabled={uploadingImages > 0} className="studio-btn-ghost inline-flex min-h-9 items-center gap-2 rounded-full px-3 text-xs disabled:opacity-50"><Plus className="h-4 w-4" />Add</button> : null}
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
                      <div className="mb-3 flex items-center justify-between"><span className="font-mono-index text-[10px] uppercase tracking-widest text-[#d99a76]">Entry {String(index + 1).padStart(2, '0')}</span><button aria-label="Remove entry" disabled={uploadingImages > 0} onClick={() => removeItem(section, index)} className="grid h-8 w-8 place-items-center rounded-full text-[#9499a6] hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button></div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {Object.entries(item).filter(([field]) => !(section === 'founders' && field === 'imageClass')).map(([field, value]) => field === 'image' ? (
                          <AdminImageField key={field} label={section === 'founders' ? 'Profile photo' : 'Project image'} value={String(value ?? '')} id={`admin-image-${section}-${index}`} onUploading={(active) => setUploadingImages((count) => Math.max(0, count + (active ? 1 : -1)))} onChange={(next) => setArrayItem(section, index, field, next)} />
                        ) : (
                          <AdminField key={field} label={fieldLabels[field] ?? field} value={Array.isArray(value) ? value.join(', ') : String(value ?? '')} helper={Array.isArray(value) ? 'Separate items with commas.' : undefined} multiline={['description', 'deliverables'].includes(field)} onChange={(next) => setArrayItem(section, index, field, next)} />
                        ))}
                      </div>
                    </div>
                  ))}
                  {draft[section].length === 0 ? <p className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-[#9499a6]">No entries yet. Use Add to create one.</p> : null}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                <button onClick={saveChanges} disabled={saving || uploadingImages > 0} className="studio-btn-primary inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold disabled:cursor-wait disabled:opacity-60"><Save className="h-4 w-4" />{uploadingImages ? 'Preparing images…' : saving ? 'Saving…' : 'Save changes'}</button>
                {saved ? <span role="status" className="text-xs text-emerald-300">Live site content saved</span> : null}
                {error ? <span role="alert" className="text-xs text-rose-300">{error}</span> : null}
              </div>
            </SpotlightPanel>
          </div>
        )}
      </div>
    </section>
  )
}

function AdminImageField({ label, value, id, onChange, onUploading }: { label: string; value: string; id: string; onChange: (value: string) => void; onUploading: (active: boolean) => void }) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [failedPreviewValue, setFailedPreviewValue] = useState('')
  const isStoredImage = value.startsWith('data:image/')
  const previewFailed = failedPreviewValue === value

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setUploading(true)
    onUploading(true)
    setUploadError('')
    try {
      onChange(await imageFileToDataUrl(file))
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : 'Could not upload this image.')
    } finally {
      setUploading(false)
      onUploading(false)
    }
  }

  return (
    <div className="grid min-w-0 gap-2 text-xs text-[#b5b8c1] sm:col-span-2">
      <span>{label}</span>
      {value && !previewFailed ? <img src={value} alt={`${label} preview`} className={`max-h-48 w-full rounded-xl border border-white/10 bg-black/20 object-cover ${label === 'Profile photo' ? 'aspect-square max-w-36' : 'aspect-[16/7]'}`} onError={() => setFailedPreviewValue(value)} /> : (
        <div className={`grid place-items-center rounded-xl border border-dashed border-white/15 bg-black/15 text-[#737987] ${label === 'Profile photo' ? 'aspect-square max-w-36' : 'aspect-[16/7]'}`}><ImagePlus className="h-5 w-5" /></div>
      )}
      <input aria-label={`${label} URL or path`} value={isStoredImage ? '' : value} onChange={(event) => onChange(event.target.value)} placeholder={isStoredImage ? 'Uploaded image is stored with this item' : 'Paste an image URL or public path'} className="min-h-10 w-full min-w-0 rounded-xl border border-white/10 bg-[#090a0d] px-3 py-2.5 text-sm text-white outline-none focus:border-[#d96b38]/60" />
      <div className="flex flex-wrap items-center gap-2">
        <input id={id} type="file" accept="image/*" onChange={upload} className="sr-only" />
        <label htmlFor={id} className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-white transition hover:bg-white/[0.09] ${uploading ? 'pointer-events-none opacity-60' : ''}`}>
          <ImagePlus className="h-4 w-4" />{uploading ? 'Preparing image…' : 'Choose image'}
        </label>
        {value ? <button type="button" onClick={() => onChange('')} className="min-h-9 rounded-full px-3 text-xs text-[#aeb2bc] hover:bg-rose-400/10 hover:text-rose-300">Remove image</button> : null}
        {isStoredImage ? <span className="text-[11px] text-emerald-300">Compressed and ready to save</span> : null}
      </div>
      {uploadError ? <p role="alert" className="text-xs text-rose-300">{uploadError}</p> : null}
      <p className="text-[11px] leading-relaxed text-[#737987]">Images are resized and compressed before being saved with the site content.</p>
    </div>
  )
}

function AdminField({ label, value, onChange, multiline = false, helper }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; helper?: string }) {
  const Field = multiline ? 'textarea' : 'input'
  return <label className="grid min-w-0 gap-1.5 text-xs text-[#b5b8c1]">{label}<Field value={value} onChange={(event) => onChange(event.target.value)} className={`w-full rounded-xl border border-white/10 bg-[#090a0d] px-3 py-2.5 text-sm text-white outline-none focus:border-[#d96b38]/60 ${multiline ? 'min-h-24 resize-y' : 'min-h-10'}`} />{helper ? <span className="text-[11px] text-[#737987]">{helper}</span> : null}</label>
}
