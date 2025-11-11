"use client"

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'

type OrgDetail = {
  _id: string
  name: string
  slug: string
  domain?: string
  isActive: boolean
  settings?: { logo?: string | null; primaryColor?: string }
  subscription?: { plan?: string; status?: string; expiresAt?: string }
  owner?: { name?: string; email?: string }
  members?: Array<{ _id?: string; name?: string; email?: string; role?: string }>
  memberCount?: number
}

export default function SuperAdminOrgDetailPage() {
  const router = useRouter()
  const params = useParams() as { id?: string }
  const id = params?.id as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [org, setOrg] = useState<OrgDetail | null>(null)

  const [name, setName] = useState('')
  const [domain, setDomain] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#000000')
  const [isActive, setIsActive] = useState(true)

  const loadOrg = useCallback(async () => {
    if (!id) return
    try {
      setLoading(true)
      const res = await fetch(`/api/superadmin/organizations/${id}`)
      if (!res.ok) throw new Error('Failed to load organization')
      const json = await res.json()
      const o: OrgDetail = json.organization
      setOrg(o)
      setName(o.name)
      setDomain(o.domain || '')
      setPrimaryColor(o.settings?.primaryColor || '#000000')
      setIsActive(!!o.isActive)
      setError(null)
    } catch (e: any) {
      setError(e?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { loadOrg() }, [loadOrg])

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      const res = await fetch(`/api/superadmin/organizations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, domain, isActive, settings: { primaryColor } }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Failed to update organization')
      }
      // Reload full organization to retain populated members/owner
      await loadOrg()
      setError(null)
    } catch (e: any) {
      setError(e?.message || 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async () => {
    if (!confirm('Delete this organization? This cannot be undone.')) return
    try {
      setDeleting(true)
      const res = await fetch(`/api/superadmin/organizations/${id}`, { method: 'DELETE' })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Failed to delete organization')
      }
      router.push('/superadmin/organizations')
    } catch (e: any) {
      setError(e?.message || 'Failed to delete')
    } finally {
      setDeleting(false)
    }
  }

  const isDirty = (
    (org && name !== org.name) ||
    (org && (domain || '') !== (org.domain || '')) ||
    (org && primaryColor !== (org.settings?.primaryColor || '#000000')) ||
    (org && isActive !== !!org.isActive)
  )

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <button onClick={() => router.back()} className="mb-4 rounded border px-3 py-2 text-sm">Back</button>
      <h1 className="text-2xl font-bold mb-6">Organization</h1>

      {loading && <div className="rounded-md border p-4">Loading...</div>}
      {error && <div className="rounded-md border border-red-300 bg-red-50 p-4 text-red-700">{error}</div>}

      {org && (
        <div className="space-y-6">
          <form onSubmit={onSave} className="rounded-lg border p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm">Name</label>
                <input className="w-full rounded border px-3 py-2" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div>
                <label className="text-sm">Domain</label>
                <input className="w-full rounded border px-3 py-2" value={domain} onChange={e => setDomain(e.target.value)} />
              </div>
              <div>
                <label className="text-sm">Primary Color</label>
                <input type="color" className="h-10 w-16 rounded border" value={primaryColor} onChange={e => setPrimaryColor(e.target.value)} />
              </div>
              <div className="flex items-center gap-2">
                <input id="active" type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
                <label htmlFor="active" className="text-sm">Active</label>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                disabled={saving || !isDirty}
                className={`rounded border px-4 py-2 text-sm ${
                  saving || !isDirty
                    ? 'bg-muted text-muted-foreground cursor-not-allowed'
                    : 'bg-[var(--black)] text-[var(--black-foreground)] hover:opacity-90'
                }`}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button type="button" disabled={deleting} onClick={onDelete} className="rounded border px-4 py-2 text-sm">{deleting ? 'Deleting...' : 'Delete Organization'}</button>
            </div>
          </form>

          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-medium mb-2">Owner</h2>
            <div className="text-sm">{org.owner?.name} ({org.owner?.email})</div>
          </div>

          <div className="rounded-lg border p-4">
            <h2 className="text-lg font-medium mb-2">Members ({org.memberCount ?? org.members?.length ?? 0})</h2>
            <div className="divide-y">
              {(org.members || []).map((m, i) => (
                <div key={(m as any)._id || (m as any).email || i} className="py-2 text-sm flex items-center justify-between">
                  <div>{(m as any).name} <span className="text-muted-foreground">({(m as any).email})</span></div>
                  <div className="text-xs rounded border px-2 py-1">{(m as any).role}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
