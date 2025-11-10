"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface OrgItem {
  _id: string
  name: string
  slug: string
  memberCount: number
  isActive: boolean
}

export default function SuperAdminDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<{ totalOrgs: number; totalAdmins: number } | null>(null)
  const [orgs, setOrgs] = useState<OrgItem[]>([])

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        // Fetch organizations
        const orgRes = await fetch('/api/superadmin/organizations?page=1&limit=5')
        if (!orgRes.ok) throw new Error('Failed to load organizations')
        const orgJson = await orgRes.json()
        const list: OrgItem[] = (orgJson.organizations || []).map((o: any) => ({
          _id: o._id,
          name: o.name,
          slug: o.slug,
          memberCount: o.memberCount || 0,
          isActive: !!o.isActive,
        }))

        // Fetch admins count
        const adminRes = await fetch('/api/superadmin/admins?page=1&limit=1')
        if (!adminRes.ok) throw new Error('Failed to load admins')
        const adminJson = await adminRes.json()

        setOrgs(list)
        setStats({
          totalOrgs: orgJson.pagination?.total ?? list.length,
          totalAdmins: adminJson.pagination?.total ?? 0,
        })
        setError(null)
      } catch (e: any) {
        setError(e?.message || 'Failed to load dashboard')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Super Admin Dashboard</h1>

      {loading && (
        <div className="rounded-md border p-4">Loading...</div>
      )}

      {error && (
        <div className="rounded-md border border-red-300 bg-red-50 p-4 text-red-700">{error}</div>
      )}

      {!loading && !error && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">Organizations</div>
              <div className="text-3xl font-semibold">{stats?.totalOrgs ?? '-'}</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">Admins</div>
              <div className="text-3xl font-semibold">{stats?.totalAdmins ?? '-'}</div>
            </div>
            <div className="rounded-lg border p-4">
              <div className="text-sm text-muted-foreground">Status</div>
              <div className="text-3xl font-semibold">Active</div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-medium">Recent Organizations</h2>
              <Link href="/superadmin/organizations" className="text-sm underline">View all</Link>
            </div>
            <div className="rounded-lg border divide-y">
              {orgs.length === 0 ? (
                <div className="p-4 text-sm text-muted-foreground">No organizations found.</div>
              ) : (
                orgs.map((o) => (
                  <div key={o._id} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="font-medium">{o.name}</div>
                      <div className="text-xs text-muted-foreground">/{o.slug} • {o.memberCount} members</div>
                    </div>
                    <Link href={`/superadmin/organizations/${o._id}`} className="text-sm underline">Manage</Link>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <Link href="/superadmin/organizations" className="rounded-md border px-4 py-2 text-sm">Manage Organizations</Link>
            <Link href="/superadmin/admins" className="rounded-md border px-4 py-2 text-sm">Manage Admins</Link>
          </div>
        </div>
      )}
    </div>
  )
}
