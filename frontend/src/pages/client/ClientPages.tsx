import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import {
  CheckCircle2,
  XCircle,
  Volume2,
  IndianRupee,
  AlertTriangle,
  Star,
  PlusCircle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export function ClientDashboardPage() {
  const { user } = useAuth();

  const { data: gigs = [] } = useQuery<any[]>({
    queryKey: ['client-gigs', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => (await api.get(`/gigs?clientId=${user!.id}&limit=50`)).data.data,
  });

  const { data: bids = [] } = useQuery<any[]>({
    queryKey: ['client-received-bids'],
    queryFn: async () => (await api.get('/bids/received')).data.data,
  });

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['client-projects'],
    queryFn: async () => (await api.get('/projects/me')).data.data,
  });

  const { data: paymentBundle } = useQuery<any>({
    queryKey: ['client-payments'],
    queryFn: async () => (await api.get('/payments/history')).data.data,
  });

  const activeProjects = projects.filter((p) => p.status === 'active').length;
  const pendingMilestones = projects
    .flatMap((p) => p.milestones || [])
    .filter((m: any) => m.status === 'submitted' || m.status === 'pending').length;

  const chartData = [
    { name: 'Posted Gigs', value: gigs.length },
    { name: 'Applications', value: bids.length },
    { name: 'Active Projects', value: activeProjects },
    { name: 'Pending Milestones', value: pendingMilestones },
  ];

  return (
    <DashboardLayout
      portal="client"
      title={`Client Hub · ${user?.name || 'Hirer'}`}
      subtitle="Manage posted projects, review Voice-to-Bid applications, and approve milestones."
    >
      <div className="mb-6 flex flex-wrap gap-3">
        <Link
          to="/client/post-gig"
          className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-extrabold text-white"
        >
          <PlusCircle className="h-4 w-4" /> Post a New Phygital Gig
        </Link>
        <Link
          to="/client/applications"
          className="inline-flex items-center gap-2 rounded-xl border border-[#E7D7B9] bg-white px-4 py-2.5 text-xs font-bold"
        >
          Review Applications ({bids.length})
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bharat-card p-4">
          <p className="text-xs text-[#4A5A52]">Total Posted Projects</p>
          <p className="mt-1 text-2xl font-extrabold">{gigs.length}</p>
        </div>
        <div className="bharat-card p-4">
          <p className="text-xs text-[#4A5A52]">Active Contracts</p>
          <p className="mt-1 text-2xl font-extrabold text-[#047857]">{activeProjects}</p>
        </div>
        <div className="bharat-card p-4">
          <p className="text-xs text-[#4A5A52]">Total Applications</p>
          <p className="mt-1 text-2xl font-extrabold text-[#EA580C]">{bids.length}</p>
        </div>
        <div className="bharat-card p-4">
          <p className="text-xs text-[#4A5A52]">Pending Milestones</p>
          <p className="mt-1 text-2xl font-extrabold text-[#B45309]">{pendingMilestones}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="bharat-card p-5 lg:col-span-7">
          <h2 className="text-base font-bold">Project Pipeline Overview</h2>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#047857" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bharat-card p-5 lg:col-span-5">
          <h2 className="text-base font-bold">Recent Payments</h2>
          {paymentBundle?.isDemoMode && (
            <p className="mt-1 text-[11px] font-semibold text-[#B45309]">Demo Mode active</p>
          )}
          <div className="mt-3 space-y-2.5">
            {(paymentBundle?.payments || []).slice(0, 5).map((p: any) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg bg-[#F9F5EB] p-2.5 text-xs">
                <div>
                  <p className="font-bold">Project #{p.projectId}</p>
                  <p className="text-[11px] uppercase text-[#047857]">{p.status}</p>
                </div>
                <span className="font-extrabold">₹{p.amountInr}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function ClientApplicationsPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: bids = [], isLoading } = useQuery<any[]>({
    queryKey: ['client-received-bids'],
    queryFn: async () => (await api.get('/bids/received')).data.data,
  });

  const updateStatus = async (bidId: number, status: 'in_progress' | 'accepted' | 'rejected') => {
    const res = await api.patch(`/bids/${bidId}/status`, { status });
    setFeedback(res.data.message);
    queryClient.invalidateQueries({ queryKey: ['client-received-bids'] });
    queryClient.invalidateQueries({ queryKey: ['client-projects'] });
  };

  return (
    <DashboardLayout
      portal="client"
      title="Manage Worker Applications"
      subtitle="Listen to Voice-to-Bid recordings, review bilingual transcripts, and hire workers."
    >
      {feedback && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{feedback}</p>}
      {isLoading ? (
        <p className="text-sm text-[#4A5A52]">Loading applications...</p>
      ) : bids.length === 0 ? (
        <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">No applications received yet.</div>
      ) : (
        <div className="space-y-4">
          {bids.map((b) => (
            <div key={b.id} className="bharat-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-[#F9F5EB] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#B45309]">
                    {b.status}
                  </span>
                  {b.isVoiceBid && (
                    <span className="ml-2 rounded-full bg-[#EA580C]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#EA580C]">
                      Voice Bid ({b.inputLanguage.toUpperCase()})
                    </span>
                  )}
                  <h2 className="mt-2 text-base font-bold text-[#17211C]">{b.gigTitle}</h2>
                  <p className="text-xs text-[#4A5A52]">
                    Applicant: <strong>{b.worker?.name}</strong> ({b.worker?.district}) · Rating: {Number(b.worker?.avgRating || 0).toFixed(1)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-[#17211C]">₹{b.proposedBudgetInr.toLocaleString('en-IN')}</p>
                  <p className="text-xs text-[#4A5A52]">{b.deliveryDays} days</p>
                </div>
              </div>

              {b.audioUrl && (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#F9F5EB] p-2.5">
                  <Volume2 className="h-4 w-4 text-[#EA580C]" />
                  <audio controls src={b.audioUrl} className="h-8 w-full" />
                </div>
              )}

              <p className="mt-3 text-sm text-[#17211C]">{b.proposalText}</p>
              {b.originalTranscript && (
                <p className="mt-2 rounded-lg bg-[#FFFDF7] p-2.5 text-xs text-[#4A5A52] border border-[#EFE7D6]">
                  <strong>Original Transcript:</strong> {b.originalTranscript}
                </p>
              )}

              {(b.status === 'pending' || b.status === 'in_progress') && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {b.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => updateStatus(b.id, 'in_progress')}
                      className="rounded-lg border border-[#E7D7B9] px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Shortlist (In Progress)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateStatus(b.id, 'accepted')}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accept & Start Project
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(b.id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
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

export function ClientProjectsPage() {
  const { user } = useAuth();
  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['client-projects'],
    queryFn: async () => (await api.get('/projects/me')).data.data,
  });
  const { data: gigs = [] } = useQuery<any[]>({
    queryKey: ['client-gigs', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => (await api.get(`/gigs?clientId=${user!.id}&limit=50`)).data.data,
  });

  return (
    <DashboardLayout portal="client" title="My Projects & Contracts" subtitle="View active contracts, open gigs, and manage milestones.">
      <div className="space-y-6">
        <div className="space-y-4">
          <h2 className="text-base font-extrabold">Active & Completed Contracts ({projects.length})</h2>
          {projects.map((p) => (
            <div key={p.id} className="bharat-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <span className="rounded-full bg-[#047857]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#047857]">
                  {p.status}
                </span>
                <h3 className="mt-1.5 text-base font-bold text-[#17211C]">{p.title}</h3>
                <p className="text-xs text-[#4A5A52]">
                  Worker: {p.worker?.name} · Budget: ₹{p.agreedBudgetInr} · {(p.milestones || []).length} milestones
                </p>
              </div>
              <Link
                to={`/client/projects/${p.id}`}
                className="rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white"
              >
                Manage Milestones →
              </Link>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-extrabold">My Posted Gigs ({gigs.length})</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {gigs.map((g) => (
              <div key={g.id} className="bharat-card p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase text-[#EA580C]">{g.status}</span>
                  <span>{g.applicantsCount} applicants</span>
                </div>
                <Link to={`/gigs/${g.id}`} className="mt-1 block font-bold text-[#17211C] hover:text-[#EA580C]">
                  {g.title}
                </Link>
                <p className="mt-1 text-xs text-[#4A5A52]">₹{g.budgetMinInr} – ₹{g.budgetMaxInr} · {g.district}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function ClientProjectDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDeliverables, setNewDeliverables] = useState('');
  const [newAmount, setNewAmount] = useState(1500);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data: project, isLoading } = useQuery<any>({
    queryKey: ['project-detail', id],
    queryFn: async () => (await api.get(`/projects/${id}`)).data.data,
  });

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/projects/${id}/milestones`, {
      title: newTitle,
      deliverables: newDeliverables,
      amountInr: Number(newAmount),
    });
    setNewTitle('');
    setNewDeliverables('');
    queryClient.invalidateQueries({ queryKey: ['project-detail', id] });
  };

  const handleApproveAndPay = async (m: any) => {
    try {
      const idempotencyKey = `pay-proj-${project.id}-ms-${m.id}`;
      const payRes = await api.post('/payments/create', {
        projectId: project.id,
        milestoneId: m.id,
        amountInr: m.amountInr,
        idempotencyKey,
      });
      const payment = payRes.data.data.payment;

      await api.post('/payments/verify', {
        paymentId: payment.id,
        providerOrderId: payment.providerOrderId,
        providerPaymentId: `demo_pay_${Date.now()}`,
        action: 'release',
      });

      await api.post(`/milestones/${m.id}/approve`);
      setFeedback(`Milestone "${m.title}" approved & Demo Mode payment released!`);
      queryClient.invalidateQueries({ queryKey: ['project-detail', id] });
    } catch (err) {
      setFeedback(getErrorMessage(err));
    }
  };

  const handleRevision = async (milestoneId: number) => {
    await api.post(`/milestones/${milestoneId}/request-revision`);
    setFeedback('Revision requested from worker.');
    queryClient.invalidateQueries({ queryKey: ['project-detail', id] });
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        projectId: project.id,
        revieweeId: project.workerId,
        rating: Number(rating),
        comment,
      });
      setFeedback('Review submitted for worker!');
      setComment('');
    } catch (err) {
      setFeedback(getErrorMessage(err));
    }
  };

  if (isLoading || !project) {
    return (
      <DashboardLayout portal="client" title="Project Details">
        <p className="text-sm text-[#4A5A52]">Loading project...</p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      portal="client"
      title={project.title}
      subtitle={`Worker: ${project.worker?.name} · Status: ${project.status} · Budget: ₹${project.agreedBudgetInr}`}
    >
      {feedback && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{feedback}</p>}

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#D4A72C] bg-[#D4A72C]/15 p-3 text-xs font-semibold">
        <AlertTriangle className="h-4 w-4 text-[#B45309]" />
        DEMO PAYMENT MODE: Approving & paying milestones uses the simulated payment gateway adapter unless Razorpay keys are configured.
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {(project.milestones || []).map((m: any) => (
            <div key={m.id} className="bharat-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-[#F9F5EB] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#B45309]">
                    {m.status}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#17211C]">{m.title}</h3>
                  <p className="text-xs text-[#4A5A52]">{m.deliverables}</p>
                </div>
                <span className="text-lg font-extrabold text-[#047857]">₹{m.amountInr}</span>
              </div>

              {m.proofOfWorkNote && (
                <div className="mt-3 rounded-xl bg-[#F9F5EB] p-3 text-xs">
                  <p className="font-bold text-[#17211C]">Worker Proof of Work:</p>
                  <p className="mt-0.5 text-[#4A5A52]">{m.proofOfWorkNote}</p>
                  {m.proofOfWorkUrl && (
                    <a href={m.proofOfWorkUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block font-bold text-[#EA580C] underline">
                      View Attached Proof →
                    </a>
                  )}
                </div>
              )}

              {m.status !== 'approved' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleApproveAndPay(m)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <IndianRupee className="h-3.5 w-3.5" /> Approve & Release Demo Payment
                  </button>
                  {m.status === 'submitted' && (
                    <button
                      type="button"
                      onClick={() => handleRevision(m.id)}
                      className="rounded-lg border border-[#E7D7B9] px-3 py-2 text-xs font-bold cursor-pointer"
                    >
                      Request Revision
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-5 lg:col-span-4">
          <form onSubmit={handleAddMilestone} className="bharat-card space-y-3 p-5">
            <h3 className="text-sm font-extrabold">Add Milestone</h3>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Milestone title"
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={newDeliverables}
              onChange={(e) => setNewDeliverables(e.target.value)}
              placeholder="Deliverables"
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs"
            />
            <input
              type="number"
              required
              min={100}
              value={newAmount}
              onChange={(e) => setNewAmount(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-xs"
            />
            <button type="submit" className="w-full rounded-xl bg-[#EA580C] py-2 text-xs font-bold text-white cursor-pointer">
              Create Milestone
            </button>
          </form>

          <form onSubmit={handleReview} className="bharat-card space-y-3 p-5">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold">
              <Star className="h-4 w-4 text-[#D4A72C]" /> Rate & Review Worker
            </h3>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-xs"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>{r} Stars</option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share honest feedback..."
              className="w-full rounded-xl border border-[#E7D7B9] p-2.5 text-xs"
            />
            <button type="submit" className="w-full rounded-xl bg-[#047857] py-2 text-xs font-bold text-white cursor-pointer">
              Submit Review
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

export function ClientPaymentsPage() {
  const { data } = useQuery<any>({
    queryKey: ['client-payments'],
    queryFn: async () => (await api.get('/payments/history')).data.data,
  });

  return (
    <DashboardLayout portal="client" title="Payment History" subtitle="Complete record of milestone payments, fees, and Demo Mode notices.">
      {data?.demoDisclaimer && (
        <div className="mb-4 rounded-xl border border-[#D4A72C] bg-[#D4A72C]/15 p-3 text-xs font-semibold">
          {data.demoDisclaimer}
        </div>
      )}
      <div className="bharat-card p-5">
        {(data?.payments || []).length === 0 ? (
          <p className="text-xs text-[#4A5A52]">No payment records yet.</p>
        ) : (
          <div className="divide-y divide-[#F3ECE0]">
            {data.payments.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <p className="font-bold">Project #{p.projectId} · {p.provider}</p>
                  <p className="text-[11px] text-[#4A5A52]">
                    Order: {p.providerOrderId} · Status: <strong className="uppercase">{p.status}</strong>
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#17211C]">₹{p.amountInr}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
