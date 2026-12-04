import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  Award,
  Clock,
  Star,
  Upload,
  BadgeCheck,
  AlertTriangle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { GigCard } from '../../components/GigCard';
import { useAuth } from '../../contexts/AuthContext';
import { api, getErrorMessage } from '../../services/api';
import { INDIAN_DISTRICTS, type Category, type Skill } from '../../types';

export function WorkerDashboardPage() {
  const { user, profile } = useAuth();
  const wp = profile?.workerProfile;

  const { data: bids = [] } = useQuery<any[]>({
    queryKey: ['worker-bids'],
    queryFn: async () => (await api.get('/bids/me')).data.data,
  });

  const { data: wallet } = useQuery<any>({
    queryKey: ['worker-wallet'],
    queryFn: async () => (await api.get('/wallet')).data.data,
  });

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['worker-projects'],
    queryFn: async () => (await api.get('/projects/me')).data.data,
  });

  const { data: recommendations = [] } = useQuery<any[]>({
    queryKey: ['worker-recommendations'],
    queryFn: async () => (await api.get('/recommendations/gigs?limit=4')).data.data,
  });

  const pendingCount = bids.filter((b) => b.status === 'pending' || b.status === 'in_progress').length;
  const acceptedCount = bids.filter((b) => b.status === 'accepted' || b.status === 'completed').length;
  const rejectedCount = bids.filter((b) => b.status === 'rejected').length;
  const activeProjectsCount = projects.filter((p) => p.status === 'active').length;

  const completionFields = [
    Boolean(wp?.headline),
    Boolean(wp?.bio),
    Boolean(wp?.district),
    Boolean(wp?.hourlyRateInr),
    (profile?.skills?.length ?? 0) > 0,
    (wp?.portfolioItems?.length ?? 0) > 0,
  ];
  const completionPct = Math.round((completionFields.filter(Boolean).length / completionFields.length) * 100);

  const chartData = [
    { name: 'Total Bids', count: bids.length },
    { name: 'Pending', count: pendingCount },
    { name: 'Accepted', count: acceptedCount },
    { name: 'Rejected', count: rejectedCount },
    { name: 'Active', count: activeProjectsCount },
  ];

  return (
    <DashboardLayout
      portal="worker"
      title={`Welcome back, ${user?.name || 'Worker'}`}
      subtitle="Track your bids, heuristic gig matches, credibility badges, and earnings."
    >
      {/* Top KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bharat-card p-4">
          <p className="text-xs font-semibold text-[#4A5A52]">Total Earnings</p>
          <p className="mt-1 text-2xl font-extrabold text-[#047857]">
            ₹{(wallet?.totalEarnedInr ?? 0).toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] text-[#4A5A52]">
            {wallet?.isDemoMode ? 'Demo Mode Ledger' : 'Verified Payouts'}
          </p>
        </div>

        <div className="bharat-card p-4">
          <p className="text-xs font-semibold text-[#4A5A52]">Total / Pending Bids</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17211C]">
            {bids.length} <span className="text-sm font-bold text-[#EA580C]">({pendingCount} pending)</span>
          </p>
          <p className="mt-1 text-[11px] text-[#4A5A52]">{acceptedCount} accepted</p>
        </div>

        <div className="bharat-card p-4">
          <p className="text-xs font-semibold text-[#4A5A52]">Active Projects</p>
          <p className="mt-1 text-2xl font-extrabold text-[#17211C]">{activeProjectsCount}</p>
          <p className="mt-1 text-[11px] text-[#4A5A52]">{wp?.completedProjectsCount ?? 0} completed</p>
        </div>

        <div className="bharat-card p-4">
          <p className="text-xs font-semibold text-[#4A5A52]">Profile Completion</p>
          <p className="mt-1 text-2xl font-extrabold text-[#B45309]">{completionPct}%</p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F9F5EB]">
            <div className="h-full bg-[#EA580C]" style={{ width: `${completionPct}%` }} />
          </div>
        </div>
      </div>

      {/* Chart + Badges */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="bharat-card p-5 lg:col-span-7">
          <h2 className="text-base font-bold text-[#17211C]">Bid & Project Activity</h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#EA580C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bharat-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#17211C]">Credibility Badges</h2>
            <Link to="/worker/badges" className="text-xs font-bold text-[#047857] hover:underline">
              View All →
            </Link>
          </div>
          <p className="mt-1 text-xs text-[#4A5A52]">
            Trust Tier: <span className="font-bold uppercase text-[#B45309]">{wp?.trustTier || 'silver'}</span> ·{' '}
            Identity: <span className="font-bold">{wp?.identityVerified ? 'Verified' : 'Unverified'}</span>
          </p>
          <div className="mt-4 space-y-2.5">
            {(profile?.badges ?? []).length === 0 ? (
              <p className="text-xs text-[#4A5A52]">Complete projects or request verification to earn badges.</p>
            ) : (
              profile!.badges.map((b) => (
                <div key={b.id} className="rounded-xl bg-[#F9F5EB] p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17211C]">
                      <Award className="h-4 w-4 text-[#047857]" /> {b.nameEn}
                    </span>
                    <span className="text-[10px] font-bold uppercase text-[#B45309]">{b.tier}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#4A5A52]">{b.awardedReason}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recommended Gigs */}
      <div className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#17211C]">Recommended Gigs for You</h2>
            <p className="text-xs text-[#4A5A52]">
              Ranked transparently using heuristic scoring (district, category, skills, budget, verified client).
            </p>
          </div>
          <Link to="/gigs" className="text-xs font-bold text-[#EA580C] hover:underline">
            Browse All Gigs →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {recommendations.map((rec) => (
            <GigCard
              key={rec.gigId}
              gig={rec.gig}
              matchScore={rec.score}
              matchReasons={rec.reasons}
            />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function WorkerProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const wp = profile?.workerProfile || {};

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const [headline, setHeadline] = useState(wp.headline || '');
  const [bio, setBio] = useState(wp.bio || '');
  const [district, setDistrict] = useState(wp.district || 'Bankura');
  const [stateName, setStateName] = useState(wp.state || 'West Bengal');
  const [city, setCity] = useState(wp.city || '');
  const [pincode, setPincode] = useState(wp.pincode || '');
  const [preferredCategoryId, setPreferredCategoryId] = useState<number>(wp.preferredCategoryId || 1);
  const [preferredProjectType, setPreferredProjectType] = useState(wp.preferredProjectType || 'hybrid');
  const [hourlyRateInr, setHourlyRateInr] = useState(wp.hourlyRateInr || 300);
  const experienceYears = wp.experienceYears || 1;
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.patch('/users/me', {
      workerProfile: {
        headline,
        bio,
        district,
        state: stateName,
        city,
        pincode,
        preferredCategoryId: Number(preferredCategoryId),
        preferredProjectType,
        hourlyRateInr: Number(hourlyRateInr),
        experienceYears: Number(experienceYears),
      },
    });
    await refreshProfile();
    setMsg('Worker profile saved to PostgreSQL.');
  };

  return (
    <DashboardLayout portal="worker" title="My Worker Profile" subtitle="Keep your district, craft bio, and preferred work mode up to date.">
      <div className="bharat-card max-w-2xl p-6">
        {msg && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{msg}</p>}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold">Professional Headline</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Terracotta Artisan & Field Catalog Photographer"
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Bio & Experience</label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-[#E7D7B9] p-3 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold">District</label>
              <select
                value={district}
                onChange={(e) => {
                  const found = INDIAN_DISTRICTS.find((d) => d.district === e.target.value);
                  setDistrict(e.target.value);
                  if (found) setStateName(found.state);
                }}
                className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
              >
                {INDIAN_DISTRICTS.map((d) => (
                  <option key={d.district} value={d.district}>{d.district}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">City / Block</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">PIN Code</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold">Preferred Category</label>
              <select
                value={preferredCategoryId}
                onChange={(e) => setPreferredCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E7D7B9] bg-white px-2.5 py-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.nameEn}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Preferred Mode</label>
              <select
                value={preferredProjectType}
                onChange={(e) => setPreferredProjectType(e.target.value)}
                className="w-full rounded-xl border border-[#E7D7B9] bg-white px-2.5 py-2 text-xs"
              >
                <option value="digital">Digital</option>
                <option value="physical">Physical</option>
                <option value="hybrid">Hybrid / Phygital</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Hourly Rate (₹)</label>
              <input
                type="number"
                value={hourlyRateInr}
                onChange={(e) => setHourlyRateInr(Number(e.target.value))}
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white cursor-pointer">
            Save Profile
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}

export function WorkerSkillsPage() {
  const { profile, refreshProfile } = useAuth();
  const [selectedIds, setSelectedIds] = useState<number[]>(
    (profile?.skills || []).map((s) => s.skillId)
  );
  const [saved, setSaved] = useState(false);

  const { data: allSkills = [] } = useQuery<Skill[]>({
    queryKey: ['all-skills'],
    queryFn: async () => (await api.get('/skills')).data.data,
  });

  const toggleSkill = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setSaved(false);
  };

  const handleSave = async () => {
    await api.patch('/users/me', { skillIds: selectedIds });
    await refreshProfile();
    setSaved(true);
  };

  return (
    <DashboardLayout portal="worker" title="My Skills" subtitle="Select skills to improve your heuristic gig recommendation scores.">
      <div className="bharat-card p-6">
        <div className="flex flex-wrap gap-2.5">
          {allSkills.map((s) => {
            const active = selectedIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleSkill(s.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#047857] bg-[#047857] text-white'
                    : 'border-[#E7D7B9] bg-white text-[#17211C] hover:bg-[#F9F5EB]'
                }`}
              >
                {s.nameEn} {s.nameBn ? `(${s.nameBn})` : ''}
              </button>
            );
          })}
        </div>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            Save Skills ({selectedIds.length})
          </button>
          {saved && <span className="text-xs font-bold text-[#047857]">Skills updated!</span>}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function WorkerPortfolioPage() {
  const { profile, refreshProfile } = useAuth();
  const items: any[] = profile?.workerProfile?.portfolioItems || [];
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('assetType', 'portfolio_image');
      const res = await api.post('/uploads', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImageUrl(res.data.data.url);
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = [
      ...items,
      { id: `pf-${Date.now()}`, title, description, imageUrl: imageUrl || 'https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=800&q=80' },
    ];
    await api.patch('/users/me', { workerProfile: { portfolioItems: next } });
    await refreshProfile();
    setTitle('');
    setDescription('');
    setImageUrl('');
  };

  const handleRemove = async (id: string) => {
    const next = items.filter((i) => i.id !== id);
    await api.patch('/users/me', { workerProfile: { portfolioItems: next } });
    await refreshProfile();
  };

  return (
    <DashboardLayout portal="worker" title="My Portfolio" subtitle="Upload craft photos, audio links, or sample work to earn buyer trust.">
      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleAdd} className="bharat-card space-y-3 p-5 lg:col-span-5">
          <h2 className="text-base font-bold">Add Portfolio Item</h2>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project / Craft Title"
            className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
          />
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you created or delivered..."
            className="w-full rounded-xl border border-[#E7D7B9] p-3 text-xs"
          />
          <div>
            <label className="mb-1 block text-xs font-bold">Upload Image (JPEG/PNG/WEBP)</label>
            <input type="file" accept="image/*" onChange={handleFileUpload} className="text-xs" />
            {uploading && <p className="mt-1 text-[11px] text-[#EA580C]">Uploading...</p>}
          </div>
          <input
            type="text"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Or paste image URL"
            className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs"
          />
          <button type="submit" className="w-full rounded-xl bg-[#047857] py-2.5 text-xs font-bold text-white cursor-pointer">
            Add to Portfolio
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {items.map((item) => (
            <div key={item.id} className="bharat-card overflow-hidden">
              <img src={item.imageUrl} alt={item.title} className="h-40 w-full object-cover" />
              <div className="p-4">
                <h3 className="text-sm font-bold text-[#17211C]">{item.title}</h3>
                <p className="mt-1 text-xs text-[#4A5A52]">{item.description}</p>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  className="mt-3 text-xs font-bold text-red-700 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

export function WorkerBidsPage() {
  const queryClient = useQueryClient();
  const { data: bids = [], isLoading } = useQuery<any[]>({
    queryKey: ['worker-bids'],
    queryFn: async () => (await api.get('/bids/me')).data.data,
  });

  const withdrawBid = async (bidId: number) => {
    await api.post(`/bids/${bidId}/withdraw`);
    queryClient.invalidateQueries({ queryKey: ['worker-bids'] });
  };

  const statusColor: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-800',
    in_progress: 'bg-sky-50 text-sky-800',
    accepted: 'bg-emerald-50 text-emerald-800',
    completed: 'bg-emerald-100 text-emerald-900',
    rejected: 'bg-red-50 text-red-800',
    withdrawn: 'bg-gray-100 text-gray-700',
  };

  return (
    <DashboardLayout portal="worker" title="My Bids & Status Tracking" subtitle="Track every proposal from Pending to Accepted or Completed.">
      {isLoading ? (
        <p className="text-sm text-[#4A5A52]">Loading bids...</p>
      ) : bids.length === 0 ? (
        <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">
          You haven’t submitted any proposals yet. <Link to="/gigs" className="font-bold text-[#EA580C]">Explore gigs →</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bids.map((b) => (
            <div key={b.id} className="bharat-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${statusColor[b.status] || ''}`}>
                      {b.status.replace('_', ' ')}
                    </span>
                    {b.isVoiceBid && (
                      <span className="rounded-full bg-[#EA580C]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#EA580C]">
                        Voice-to-Bid ({b.inputLanguage.toUpperCase()})
                      </span>
                    )}
                  </div>
                  <Link to={`/gigs/${b.gigId}`} className="mt-2 block text-base font-bold text-[#17211C] hover:text-[#EA580C]">
                    {b.gig?.title}
                  </Link>
                  <p className="text-xs text-[#4A5A52]">
                    Client: {b.clientName} · {b.gig?.district} · Proposed on {new Date(b.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-extrabold text-[#17211C]">₹{b.proposedBudgetInr.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-[#4A5A52]">{b.deliveryDays} days delivery</p>
                </div>
              </div>

              <p className="mt-3 rounded-xl bg-[#F9F5EB] p-3 text-xs text-[#17211C]">{b.proposalText}</p>

              {/* Progress Timeline */}
              {Array.isArray(b.statusHistory) && b.statusHistory.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3 border-t border-[#F3ECE0] pt-3 text-[11px] text-[#4A5A52]">
                  {b.statusHistory.map((h: any, idx: number) => (
                    <span key={idx} className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-[#047857]" />
                      <strong className="uppercase">{h.status}</strong> ({new Date(h.timestamp).toLocaleDateString('en-IN')})
                    </span>
                  ))}
                </div>
              )}

              {(b.status === 'pending' || b.status === 'in_progress') && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => withdrawBid(b.id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    Withdraw Bid
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function WorkerProjectsPage({ completedOnly = false }: { completedOnly?: boolean }) {
  const queryClient = useQueryClient();
  const [proofNote, setProofNote] = useState<Record<number, string>>({});
  const [proofUrl, setProofUrl] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: projects = [], isLoading } = useQuery<any[]>({
    queryKey: ['worker-projects'],
    queryFn: async () => (await api.get('/projects/me')).data.data,
  });

  const filtered = projects.filter((p) => (completedOnly ? p.status === 'completed' : p.status !== 'completed'));

  const submitMilestone = async (milestoneId: number) => {
    const note = proofNote[milestoneId] || '';
    if (note.trim().length < 5) {
      setFeedback('Please describe your proof of work (at least 5 characters).');
      return;
    }
    await api.post(`/milestones/${milestoneId}/submit`, {
      proofOfWorkNote: note,
      proofOfWorkUrl: proofUrl[milestoneId] || undefined,
    });
    setFeedback('Proof of work submitted for client approval.');
    queryClient.invalidateQueries({ queryKey: ['worker-projects'] });
  };

  return (
    <DashboardLayout
      portal="worker"
      title={completedOnly ? 'Completed Projects' : 'Active Projects & Milestones'}
      subtitle="Submit milestone proof of work and track client approvals."
    >
      {feedback && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{feedback}</p>}
      {isLoading ? (
        <p className="text-sm text-[#4A5A52]">Loading projects...</p>
      ) : filtered.length === 0 ? (
        <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">
          No {completedOnly ? 'completed' : 'active'} projects found.
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((p) => (
            <div key={p.id} className="bharat-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#17211C]">{p.title}</h2>
                  <p className="text-xs text-[#4A5A52]">Client: {p.client?.name} · Agreed Budget: ₹{p.agreedBudgetInr}</p>
                </div>
                <span className="rounded-full bg-[#047857]/10 px-3 py-1 text-xs font-bold uppercase text-[#047857]">
                  {p.status}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {(p.milestones || []).map((m: any) => (
                  <div key={m.id} className="rounded-xl border border-[#F3ECE0] bg-[#FFFDF7] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#17211C]">{m.title}</p>
                        <p className="text-xs text-[#4A5A52]">{m.deliverables}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-[#047857]">₹{m.amountInr}</p>
                        <span className="text-[11px] font-bold uppercase text-[#B45309]">{m.status}</span>
                      </div>
                    </div>

                    {(m.status === 'pending' || m.status === 'revision_requested') && (
                      <div className="mt-3 space-y-2 border-t border-[#F3ECE0] pt-3">
                        <input
                          type="text"
                          value={proofNote[m.id] || ''}
                          onChange={(e) => setProofNote((prev) => ({ ...prev, [m.id]: e.target.value }))}
                          placeholder="Proof of work summary (deliverables completed, photo notes...)"
                          className="w-full rounded-lg border border-[#E7D7B9] px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <input
                            type="text"
                            value={proofUrl[m.id] || ''}
                            onChange={(e) => setProofUrl((prev) => ({ ...prev, [m.id]: e.target.value }))}
                            placeholder="Optional deliverable link / image URL"
                            className="flex-1 rounded-lg border border-[#E7D7B9] px-3 py-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => submitMilestone(m.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                          >
                            <Upload className="h-3.5 w-3.5" /> Submit Proof
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export function WorkerFinancePage({ mode }: { mode: 'earnings' | 'wallet' }) {
  const { data: wallet, isLoading } = useQuery<any>({
    queryKey: ['worker-wallet'],
    queryFn: async () => (await api.get('/wallet')).data.data,
  });

  return (
    <DashboardLayout
      portal="worker"
      title={mode === 'wallet' ? 'Worker Wallet & Payouts' : 'Earnings Overview'}
      subtitle="Transparent ledger of milestone releases, platform fees, and payouts."
    >
      {wallet?.isDemoMode && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#D4A72C] bg-[#D4A72C]/15 p-3 text-xs font-semibold text-[#17211C]">
          <AlertTriangle className="h-4 w-4 text-[#B45309]" />
          DEMO MODE: Payouts and wallet balances shown here are simulated development records (not real bank transfers).
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-[#4A5A52]">Loading wallet...</p>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <div className="bharat-card p-5">
              <p className="text-xs font-semibold text-[#4A5A52]">Total Net Credited</p>
              <p className="mt-1 text-3xl font-extrabold text-[#047857]">
                ₹{(wallet?.totalEarnedInr ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
            <div className="bharat-card p-5">
              <p className="text-xs font-semibold text-[#4A5A52]">Total Contracted Volume</p>
              <p className="mt-1 text-3xl font-extrabold text-[#17211C]">
                ₹{(wallet?.totalContractedInr ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="bharat-card p-5">
            <h2 className="mb-3 text-base font-bold text-[#17211C]">Transaction History</h2>
            {(wallet?.transactions || []).length === 0 ? (
              <p className="text-xs text-[#4A5A52]">No transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-[#F3ECE0]">
                {wallet.transactions.map((tx: any) => (
                  <div key={tx.id} className="flex items-center justify-between py-3 text-xs">
                    <div>
                      <p className="font-bold text-[#17211C]">{tx.description}</p>
                      <p className="text-[11px] text-[#4A5A52]">
                        {new Date(tx.createdAt).toLocaleString('en-IN')} · {tx.status}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#047857]">
                      +₹{tx.amountInr.toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

export function WorkerTrustPage({ mode }: { mode: 'reviews' | 'badges' }) {
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [verType, setVerType] = useState<'identity' | 'skill' | 'field'>('identity');
  const [docLabel, setDocLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const { data: reviews = [] } = useQuery<any[]>({
    queryKey: ['worker-reviews', user?.id],
    enabled: Boolean(user?.id) && mode === 'reviews',
    queryFn: async () => (await api.get(`/users/${user!.id}/reviews`)).data.data,
  });

  const { data: verifications = [] } = useQuery<any[]>({
    queryKey: ['my-verifications'],
    enabled: mode === 'badges',
    queryFn: async () => (await api.get('/verifications/me')).data.data,
  });

  const submitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/verifications', {
        verificationType: verType,
        documentLabel: docLabel,
        notes,
      });
      setStatusMsg(res.data.message);
      setDocLabel('');
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['my-verifications'] });
    } catch (err) {
      setStatusMsg(getErrorMessage(err));
    }
  };

  if (mode === 'reviews') {
    return (
      <DashboardLayout portal="worker" title="My Client Reviews" subtitle="Verified feedback linked to completed BharatSkill-Grid contracts.">
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">No reviews yet.</div>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="bharat-card p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[#17211C]">{r.reviewerName}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D4A72C]">
                    <Star className="h-4 w-4 fill-current" /> {r.rating}/5
                  </span>
                </div>
                <p className="text-[11px] text-[#047857]">{r.projectTitle}</p>
                <p className="mt-2 text-sm text-[#4A5A52]">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout portal="worker" title="Credibility Badges & Verification" subtitle="Identity verification and skill verification are reviewed separately by platform admins.">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="bharat-card p-5">
            <h2 className="text-base font-bold">Earned Badges</h2>
            <div className="mt-3 space-y-3">
              {(profile?.badges || []).length === 0 ? (
                <p className="text-xs text-[#4A5A52]">No badges earned yet.</p>
              ) : (
                profile!.badges.map((b) => (
                  <div key={b.id} className="rounded-xl border border-[#EFE7D6] bg-[#FFFDF7] p-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857]">
                        <BadgeCheck className="h-4 w-4" /> {b.nameEn}
                      </span>
                      <span className="text-[11px] font-bold uppercase text-[#B45309]">{b.tier}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#4A5A52]">Reason: {b.awardedReason}</p>
                    <p className="mt-0.5 text-[11px] text-[#4A5A52]">Criteria: {b.criteriaSummary}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bharat-card p-5">
            <h2 className="text-base font-bold">My Verification Requests</h2>
            <div className="mt-3 space-y-2">
              {verifications.map((v) => (
                <div key={v.id} className="flex items-center justify-between rounded-lg bg-[#F9F5EB] p-3 text-xs">
                  <div>
                    <p className="font-bold capitalize">{v.verificationType}: {v.documentLabel}</p>
                    {v.reviewNote && <p className="text-[11px] text-[#4A5A52]">Admin Note: {v.reviewNote}</p>}
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold uppercase text-[#047857]">
                    {v.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={submitVerification} className="bharat-card space-y-4 p-5 lg:col-span-6">
          <h2 className="text-base font-bold">Request Admin Verification</h2>
          {statusMsg && <p className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{statusMsg}</p>}
          <div>
            <label className="mb-1 block text-xs font-bold">Verification Track</label>
            <select
              value={verType}
              onChange={(e) => setVerType(e.target.value as 'identity' | 'skill' | 'field')}
              className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
            >
              <option value="identity">Identity Verification (Artisan / Student ID)</option>
              <option value="skill">Skill Verification (Portfolio / Certificate)</option>
              <option value="field">Field Readiness Verification</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Document / Evidence Label</label>
            <input
              type="text"
              required
              value={docLabel}
              onChange={(e) => setDocLabel(e.target.value)}
              placeholder="e.g. College Student ID Card / Artisan Registry Card"
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold">Notes for Reviewer</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-[#E7D7B9] p-3 text-xs"
            />
          </div>
          <button type="submit" className="rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-bold text-white cursor-pointer">
            Submit Verification Evidence
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
