"use client"

import { useEffect, useState } from 'react'

type Org = {
  _id: string
  name: string
  slug: string
  domain?: string
  isActive: boolean
  memberCount?: number
}

export default function SuperAdminOrganizationsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orgs, setOrgs] = useState<Org[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [search, setSearch] = useState('')

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [domain, setDomain] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [creating, setCreating] = useState(false)

  const load = async (p = 1, s = '') => {
    try {
      setLoading(true)
      setError(null)
      const params = new URLSearchParams({ page: String(p), limit: '10' })
      if (s) params.set('search', s)
      const res = await fetch(`/api/superadmin/organizations?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load organizations')
      const json = await res.json()
      setOrgs(json.organizations || [])
      setPages(json.pagination?.pages || 1)
    } catch (e: any) {
      setError(e?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load(page, search) }, [page])

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setCreating(true)
      setError(null)
      const res = await fetch('/api/superadmin/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, slug, domain, ownerEmail }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Failed to create organization')
      }
      setName('')
      setSlug('')
      setDomain('')
      setOwnerEmail('')
      await load(page, search)
    } catch (e: any) {
      setError(e?.message || 'Failed to create')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Organizations</h1>

      <div className="mb-6 rounded-lg border p-4">
        <h2 className="text-lg font-medium mb-3">Create Organization</h2>
        <form onSubmit={onCreate} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input className="rounded border px-3 py-2" placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
          <input className="rounded border px-3 py-2" placeholder="Slug" value={slug} onChange={e => setSlug(e.target.value)} required />
          <input className="rounded border px-3 py-2" placeholder="Domain (optional)" value={domain} onChange={e => setDomain(e.target.value)} />
          <input className="rounded border px-3 py-2" placeholder="Owner admin email" value={ownerEmail} onChange={e => setOwnerEmail(e.target.value)} required />
          <button disabled={creating} className="rounded border px-3 py-2 bg-[var(--black)] text-[var(--black-foreground)] hover:opacity-90 disabled:opacity-50">{creating ? 'Creating...' : 'Create'}</button>
        </form>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <input className="rounded border px-3 py-2 w-full md:w-80" placeholder="Search by name or slug" value={search} onChange={e => setSearch(e.target.value)} />
        <button className="rounded border px-3 py-2" onClick={() => { setPage(1); load(1, search) }}>Search</button>
      </div>

      {loading && <div className="rounded-md border p-4">Loading...</div>}
      {error && <div className="rounded-md border border-red-300 bg-red-50 p-4 text-red-700">{error}</div>}

      {!loading && !error && (
        <div className="rounded-lg border divide-y">
          {orgs.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground">No organizations found.</div>
          ) : (
            orgs.map(o => (
              <div key={o._id} className="p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{o.name}</div>
                  <div className="text-xs text-muted-foreground">/{o.slug} • {o.memberCount ?? 0} members {o.isActive ? '• Active' : '• Inactive'}</div>
                </div>
                <a className="text-sm underline" href={`/superadmin/organizations/${o._id}`}>Manage</a>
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
