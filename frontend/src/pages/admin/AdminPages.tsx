import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { ShieldCheck, CheckCircle2, XCircle, Award } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { api, getErrorMessage } from '../../services/api';

export function AdminDashboardPage({ analyticsView = false }: { analyticsView?: boolean }) {
  const { data, isLoading } = useQuery<any>({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/admin/analytics')).data.data,
  });

  if (isLoading || !data) {
    return (
      <DashboardLayout portal="admin" title={analyticsView ? 'Platform Analytics' : 'Admin Dashboard'}>
        <p className="text-sm text-[#4A5A52]">Loading live PostgreSQL analytics...</p>
      </DashboardLayout>
    );
  }

  const s = data.summary;
  const ratio = s.totalClients > 0 ? (s.totalWorkers / s.totalClients).toFixed(1) : s.totalWorkers;

  return (
    <DashboardLayout
      portal="admin"
      title={analyticsView ? 'Platform Analytics & Trends' : 'Admin Control Center'}
      subtitle="Server-verified administration powered by live PostgreSQL metrics."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Users (W:C Ratio)', value: `${s.totalUsers} (${ratio}:1)` },
          { label: 'Active / Total Gigs', value: `${s.activeGigs} / ${s.totalGigs}` },
          { label: 'Completed Projects', value: s.completedProjects },
          { label: 'Platform Commission (Demo)', value: `₹${s.platformCommissionInr.toLocaleString('en-IN')}` },
          { label: 'Payment Volume', value: `₹${s.totalPaymentVolumeInr.toLocaleString('en-IN')}` },
          { label: 'Pending Verifications', value: s.pendingVerifications },
          { label: 'Open Disputes', value: s.openDisputes },
          { label: 'Reported Gigs', value: s.reportedGigs },
        ].map((card) => (
          <div key={card.label} className="bharat-card p-4">
            <p className="text-xs font-semibold text-[#4A5A52]">{card.label}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#17211C]">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="bharat-card p-5 lg:col-span-7">
          <h2 className="text-base font-bold">Gigs by Category</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryDistribution || []}>
                <XAxis dataKey="categoryName" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="gigsCount" fill="#EA580C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bharat-card p-5 lg:col-span-5">
          <h2 className="text-base font-bold">Recent Registrations</h2>
          <div className="mt-3 space-y-2.5">
            {(data.recentUsers || []).map((u: any) => (
              <div key={u.id} className="flex items-center justify-between rounded-lg bg-[#F9F5EB] p-2.5 text-xs">
                <div>
                  <p className="font-bold">{u.name}</p>
                  <p className="text-[11px] text-[#4A5A52]">{u.email}</p>
                </div>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-[#047857]">
                  {u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function AdminUsersPage({ roleFilter }: { roleFilter?: 'client' | 'worker' }) {
  const queryClient = useQueryClient();
  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users')).data.data,
  });

  const filtered = roleFilter ? users.filter((u) => u.role === roleFilter) : users;

  const setStatus = async (userId: number, status: 'active' | 'suspended') => {
    await api.patch(`/admin/users/${userId}/status`, { status });
    queryClient.invalidateQueries({ queryKey: ['admin-users'] });
  };

  return (
    <DashboardLayout
      portal="admin"
      title={roleFilter === 'client' ? 'Client Management' : 'User Management'}
      subtitle="Inspect accounts, verification statuses, and suspend or activate users."
    >
      <div className="bharat-card overflow-x-auto p-4">
        {isLoading ? (
          <p className="text-sm text-[#4A5A52]">Loading users...</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE7D6] text-[#4A5A52]">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3ECE0]">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-bold text-[#17211C]">{u.name}</td>
                  <td className="py-3 pr-4 text-[#4A5A52]">{u.email}</td>
                  <td className="py-3 pr-4 uppercase font-semibold">{u.role}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                        u.status === 'active' ? 'bg-emerald-50 text-[#047857]' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => setStatus(u.id, u.status === 'active' ? 'suspended' : 'active')}
                        className="rounded-lg border border-[#E7D7B9] px-2.5 py-1 text-[11px] font-bold hover:bg-[#F9F5EB] cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminVerificationsPage() {
  const queryClient = useQueryClient();
  const [badgeWorkerId, setBadgeWorkerId] = useState('');
  const [badgeId, setBadgeId] = useState('1');
  const [awardReason, setAwardReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const { data: verifications = [] } = useQuery<any[]>({
    queryKey: ['admin-verifications'],
    queryFn: async () => (await api.get('/admin/verifications')).data.data,
  });

  const { data: badges = [] } = useQuery<any[]>({
    queryKey: ['badges'],
    queryFn: async () => (await api.get('/badges')).data.data,
  });

  const { data: users = [] } = useQuery<any[]>({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users')).data.data,
  });

  const reviewReq = async (id: number, status: 'approved' | 'rejected') => {
    await api.patch(`/admin/verifications/${id}`, {
      status,
      reviewNote: status === 'approved' ? 'Verified by admin' : 'Insufficient evidence',
    });
    queryClient.invalidateQueries({ queryKey: ['admin-verifications'] });
    queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
  };

  const awardBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/badges/award', {
        workerId: Number(badgeWorkerId),
        badgeId: Number(badgeId),
        awardedReason: awardReason,
      });
      setMsg('Credibility badge awarded successfully.');
      setAwardReason('');
    } catch (err) {
      setMsg(getErrorMessage(err));
    }
  };

  const workers = users.filter((u) => u.role === 'worker');

  return (
    <DashboardLayout
      portal="admin"
      title="Worker Verification & Badge Management"
      subtitle="Review identity/skill evidence and award activity-backed credibility badges."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-base font-extrabold">Verification Requests</h2>
          {verifications.map((v) => (
            <div key={v.id} className="bharat-card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-[#F9F5EB] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#B45309]">
                    {v.verificationType} · {v.status}
                  </span>
                  <h3 className="mt-2 text-sm font-bold text-[#17211C]">{v.userName} ({v.userEmail})</h3>
                  <p className="text-xs font-semibold text-[#047857]">{v.documentLabel}</p>
                  {v.notes && <p className="mt-1 text-xs text-[#4A5A52]">{v.notes}</p>}
                </div>
                <ShieldCheck className="h-5 w-5 text-[#047857]" />
              </div>

              {v.status === 'pending' && (
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => reviewReq(v.id, 'approved')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewReq(v.id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={awardBadge} className="bharat-card h-fit space-y-3 p-5 lg:col-span-5">
          <h2 className="flex items-center gap-1.5 text-base font-extrabold">
            <Award className="h-5 w-5 text-[#EA580C]" /> Award Credibility Badge
          </h2>
          {msg && <p className="rounded-lg bg-emerald-50 p-2.5 text-xs font-bold text-[#047857]">{msg}</p>}
          <select
            required
            value={badgeWorkerId}
            onChange={(e) => setBadgeWorkerId(e.target.value)}
            className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-xs"
          >
            <option value="">Select Worker...</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>{w.name} ({w.email})</option>
            ))}
          </select>
          <select
            value={badgeId}
            onChange={(e) => setBadgeId(e.target.value)}
            className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-xs"
          >
            {badges.map((b) => (
              <option key={b.id} value={b.id}>{b.nameEn} ({b.tier})</option>
            ))}
          </select>
          <textarea
            rows={3}
            required
            value={awardReason}
            onChange={(e) => setAwardReason(e.target.value)}
            placeholder="Measurable evidence reason for awarding this badge..."
            className="w-full rounded-xl border border-[#E7D7B9] p-2.5 text-xs"
          />
          <button type="submit" className="w-full rounded-xl bg-[#EA580C] py-2.5 text-xs font-bold text-white cursor-pointer">
            Award Badge
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}

export function AdminGigsAndCategoriesPage({ mode }: { mode: 'gigs' | 'categories' | 'reports' }) {
  const queryClient = useQueryClient();
  const [slug, setSlug] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [nameHi, setNameHi] = useState('');

  const { data: gigs = [] } = useQuery<any[]>({
    queryKey: ['admin-gigs'],
    queryFn: async () => (await api.get('/admin/gigs')).data.data,
  });

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/admin/categories', { slug, nameEn, nameBn, nameHi });
    setSlug('');
    setNameEn('');
    setNameBn('');
    setNameHi('');
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  if (mode === 'categories') {
    return (
      <DashboardLayout portal="admin" title="Category Management" subtitle="Manage multilingual regional skill categories.">
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={addCategory} className="bharat-card h-fit space-y-3 p-5 lg:col-span-4">
            <h2 className="text-base font-bold">Add Category</h2>
            <input type="text" required value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-name" className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs" />
            <input type="text" required value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="English Name" className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs" />
            <input type="text" required value={nameBn} onChange={(e) => setNameBn(e.target.value)} placeholder="বাংলা নাম" className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs" />
            <input type="text" required value={nameHi} onChange={(e) => setNameHi(e.target.value)} placeholder="हिन्दी नाम" className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs" />
            <button type="submit" className="w-full rounded-xl bg-[#047857] py-2 text-xs font-bold text-white cursor-pointer">
              Create Category
            </button>
          </form>

          <div className="bharat-card space-y-2 p-5 lg:col-span-8">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg bg-[#F9F5EB] p-3 text-xs">
                <div>
                  <p className="font-bold">{c.nameEn} · {c.nameBn} · {c.nameHi}</p>
                  <p className="text-[11px] text-[#4A5A52]">/{c.slug}</p>
                </div>
                <span className="uppercase font-bold text-[#047857]">{c.projectMode}</span>
              </div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const list = mode === 'reports' ? gigs.filter((g) => g.isReported) : gigs;

  return (
    <DashboardLayout
      portal="admin"
      title={mode === 'reports' ? 'Reported Gigs & Flags' : 'Gig Management'}
      subtitle="Monitor posted digital and phygital projects across districts."
    >
      <div className="bharat-card space-y-3 p-5">
        {list.length === 0 ? (
          <p className="text-xs text-[#4A5A52]">No gigs to show.</p>
        ) : (
          list.map((g) => (
            <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE7D6] p-3.5 text-xs">
              <div>
                <p className="font-bold text-[#17211C]">{g.title}</p>
                <p className="text-[#4A5A52]">
                  {g.categoryName} · {g.district}, {g.state} · Client: {g.clientName}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-bold">₹{g.budgetMinInr}–₹{g.budgetMaxInr}</span>
                <span className="rounded-full bg-[#F9F5EB] px-2.5 py-0.5 font-bold uppercase text-[#047857]">
                  {g.status}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminPaymentsAndDisputesPage({ mode }: { mode: 'payments' | 'disputes' | 'reviews' }) {
  const queryClient = useQueryClient();
  const [resolutionNote, setResolutionNote] = useState<Record<number, string>>({});

  const { data: payments = [] } = useQuery<any[]>({
    queryKey: ['admin-payments'],
    enabled: mode === 'payments',
    queryFn: async () => (await api.get('/admin/payments')).data.data,
  });

  const { data: disputes = [] } = useQuery<any[]>({
    queryKey: ['admin-disputes'],
    enabled: mode === 'disputes',
    queryFn: async () => (await api.get('/admin/disputes')).data.data,
  });

  const { data: reviews = [] } = useQuery<any[]>({
    queryKey: ['admin-reviews'],
    enabled: mode === 'reviews',
    queryFn: async () => (await api.get('/admin/reviews')).data.data,
  });

  const resolveDispute = async (id: number, status: string) => {
    await api.patch(`/admin/disputes/${id}`, {
      status,
      resolutionNote: resolutionNote[id] || 'Resolved by admin review.',
    });
    queryClient.invalidateQueries({ queryKey: ['admin-disputes'] });
    queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
  };

  const toggleReview = async (id: number, isHidden: boolean) => {
    await api.patch(`/admin/reviews/${id}/moderate`, { isHidden });
    queryClient.invalidateQueries({ queryKey: ['admin-reviews'] });
  };

  if (mode === 'payments') {
    return (
      <DashboardLayout portal="admin" title="Payment Records" subtitle="Audit all gateway and Demo Mode payment intents.">
        <div className="bharat-card space-y-2.5 p-5">
          {payments.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl bg-[#F9F5EB] p-3 text-xs">
              <div>
                <p className="font-bold">Payment #{p.id} · Project #{p.projectId}</p>
                <p className="text-[11px] text-[#4A5A52]">
                  {p.provider} ({p.isDemoMode ? 'DEMO MODE' : 'LIVE'}) · Fee: ₹{p.platformFeeInr}
                </p>
              </div>
              <div className="text-right">
                <p className="font-extrabold">₹{p.amountInr}</p>
                <span className="uppercase font-bold text-[#047857]">{p.status}</span>
              </div>
            </div>
          ))}
        </div>
      </DashboardLayout>
    );
  }

  if (mode === 'reviews') {
    return (
      <DashboardLayout portal="admin" title="Review Moderation" subtitle="Ensure honest, verified project feedback.">
        <div className="bharat-card space-y-3 p-5">
          {reviews.map((r) => (
            <div key={r.id} className="flex items-start justify-between gap-4 rounded-xl border border-[#EFE7D6] p-4 text-xs">
              <div>
                <p className="font-bold">{r.reviewerName} · {r.rating}/5 Stars</p>
                <p className="text-[11px] text-[#047857]">{r.projectTitle}</p>
                <p className="mt-1 text-[#4A5A52]">{r.comment}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleReview(r.id, !r.isHidden)}
                className="rounded-lg border border-[#E7D7B9] px-3 py-1.5 font-bold cursor-pointer"
              >
                {r.isHidden ? 'Unhide' : 'Hide Review'}
              </button>
            </div>
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout portal="admin" title="Dispute Resolution" subtitle="Review project disputes and record official resolution notes.">
      <div className="space-y-4">
        {disputes.length === 0 ? (
          <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">No disputes recorded.</div>
        ) : (
          disputes.map((d) => (
            <div key={d.id} className="bharat-card p-5 text-xs">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#EA580C]/10 px-2.5 py-0.5 font-bold uppercase text-[#EA580C]">
                  {d.status}
                </span>
                <span>Raised by: {d.raisedByName}</span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-[#17211C]">{d.projectTitle}</h3>
              <p className="mt-1 text-[#4A5A52]">{d.reason}</p>

              {d.status === 'open' || d.status === 'under_review' ? (
                <div className="mt-3 space-y-2 border-t border-[#F3ECE0] pt-3">
                  <input
                    type="text"
                    value={resolutionNote[d.id] || ''}
                    onChange={(e) => setResolutionNote((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    placeholder="Official resolution note..."
                    className="w-full rounded-lg border border-[#E7D7B9] px-3 py-2"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => resolveDispute(d.id, 'resolved_worker')}
                      className="rounded-lg bg-[#047857] px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Resolve for Worker
                    </button>
                    <button
                      type="button"
                      onClick={() => resolveDispute(d.id, 'resolved_client')}
                      className="rounded-lg bg-[#EA580C] px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Resolve for Client
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 font-semibold text-[#047857]">Resolution: {d.resolutionNote}</p>
              )}
            </div>
          ))
        )}
      </div>
    </DashboardLayout>
  );
}

export function AdminAuditAndSettingsPage({ mode }: { mode: 'audit' | 'settings' }) {
  const queryClient = useQueryClient();
  const [editVal, setEditVal] = useState<Record<string, string>>({});

  const { data: logs = [] } = useQuery<any[]>({
    queryKey: ['admin-audit'],
    enabled: mode === 'audit',
    queryFn: async () => (await api.get('/admin/audit-logs')).data.data,
  });

  const { data: settings = [] } = useQuery<any[]>({
    queryKey: ['admin-settings'],
    enabled: mode === 'settings',
    queryFn: async () => (await api.get('/admin/settings')).data.data,
  });

  const saveSetting = async (key: string) => {
    const raw = editVal[key];
    if (raw === undefined) return;
    let parsed: unknown = raw;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = raw;
    }
    await api.patch(`/admin/settings/${key}`, { value: parsed });
    queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
  };

  if (mode === 'audit') {
    return (
      <DashboardLayout portal="admin" title="Security Audit Logs" subtitle="Immutable trail of authentication, verification, payment, and moderation actions.">
        <div className="bharat-card space-y-2 p-5">
          {logs.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F9F5EB] p-3 text-xs">
              <div>
                <span className="font-extrabold text-[#17211C]">{l.action}</span>
                <span className="ml-2 text-[#4A5A52]">({l.entityType} #{l.entityId || '-'})</span>
              </div>
              <span className="text-[11px] text-[#4A5A52]">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
            </div>
          ))}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout portal="admin" title="Platform Settings" subtitle="Configure platform commission rate, Voice-to-Bid duration, and Demo Mode notices.">
      <div className="bharat-card space-y-4 p-5">
        {settings.map((s) => (
          <div key={s.key} className="rounded-xl border border-[#EFE7D6] p-4 text-xs">
            <p className="font-extrabold text-[#17211C]">{s.key}</p>
            <p className="mt-0.5 text-[#4A5A52]">{s.description}</p>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                defaultValue={JSON.stringify(s.value)}
                onChange={(e) => setEditVal((prev) => ({ ...prev, [s.key]: e.target.value }))}
                className="flex-1 rounded-lg border border-[#E7D7B9] px-3 py-1.5 font-mono"
              />
              <button
                type="button"
                onClick={() => saveSetting(s.key)}
                className="rounded-lg bg-[#047857] px-4 py-1.5 font-bold text-white cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
