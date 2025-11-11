"use client"

import { useEffect, useState } from 'react'

type Admin = {
  _id: string
  name: string
  email: string
  organization?: { _id: string; name: string; slug: string }
}

type Org = { _id: string; name: string }

export default function SuperAdminAdminsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [admins, setAdmins] = useState<Admin[]>([])
  const [orgs, setOrgs] = useState<Org[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [organizationId, setOrganizationId] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('admin123')
  const [creating, setCreating] = useState(false)

  const load = async (p = 1, orgId = '') => {
    try {
      setLoading(true)
      setError(null)
      const orgRes = await fetch('/api/superadmin/organizations?page=1&limit=100')
      if (orgRes.ok) {
        const j = await orgRes.json()
        setOrgs(j.organizations || [])
      }
      const params = new URLSearchParams({ page: String(p), limit: '10' })
      if (orgId) params.set('organizationId', orgId)
      const res = await fetch(`/api/superadmin/admins?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load admins')
      const json = await res.json()
      setAdmins(json.admins || [])
      setPages(json.pagination?.pages || 1)
    } catch (e: any) {
      setError(e?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(page, organizationId) }, [page])

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      const res = await fetch('/api/superadmin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId, name, email, password }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Failed to create admin')
      }
      setName('')
      setEmail('')
      setPassword('admin123')
      await load(page, organizationId)
    } catch (e: any) {
      setError(e?.message || 'Failed to create admin')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Admins</h1>

      <div className="mb-6 rounded-lg border p-4">
        <h2 className="text-lg font-medium mb-3">Create Admin</h2>
        <form onSubmit={onCreate} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <select className="rounded border px-3 py-2" value={organizationId} onChange={e => setOrganizationId(e.target.value)} required>
            <option value="">Select organization</option>
            {orgs.map(o => (<option key={o._id} value={o._id}>{o.name}</option>))}
          </select>
          <input className="rounded border px-3 py-2" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
          <input className="rounded border px-3 py-2" placeholder="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input className="rounded border px-3 py-2" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          <button disabled={creating} className="rounded border px-3 py-2 bg-[var(--black)] text-[var(--black-foreground)] hover:opacity-90 disabled:opacity-50">{creating ? 'Creating...' : 'Create'}</button>
        </form>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <select className="rounded border px-3 py-2" value={organizationId} onChange={e => { setOrganizationId(e.target.value); setPage(1); load(1, e.target.value) }}>
          <option value="">All organizations</option>
          {orgs.map(o => (<option key={o._id} value={o._id}>{o.name}</option>))}
        </select>
      </div>

      {loading && <div className="rounded-md border p-4">Loading...</div>}
      {error && <div className="rounded-md border border-red-300 bg-red-50 p-4 text-red-700">{error}</div>}

      {!loading && !error && (
        <div className="rounded-lg border divide-y">
          {admins.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground">No admins found.</div>
          ) : (
            admins.map(a => (
              <div key={a._id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{a.name}</div>
                  <div className="text-xs text-muted-foreground">{a.email} • {a.organization?.name || '—'}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <button disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))} className="rounded border px-3 py-2">Prev</button>
        <div className="px-2 py-2 text-sm">Page {page} / {pages}</div>
        <button disabled={page >= pages} onClick={() => setPage(p => Math.min(pages, p + 1))} className="rounded border px-3 py-2">Next</button>
      </div>
    </div>
  )
}
