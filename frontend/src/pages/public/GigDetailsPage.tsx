import { useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Calendar,
  Users,
  BadgeCheck,
  Star,
  Mic,
  Send,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { LocationMapCard } from '../../components/LocationMapCard';
import { VoiceToBidModal } from '../../components/VoiceToBidModal';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import type { Gig } from '../../types';

export function GigDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [voiceOpen, setVoiceOpen] = useState(searchParams.get('voice') === '1');
  const [proposalText, setProposalText] = useState('');
  const [proposedBudgetInr, setProposedBudgetInr] = useState<number>(0);
  const [deliveryDays, setDeliveryDays] = useState<number>(7);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const { data: gig, isLoading } = useQuery<Gig>({
    queryKey: ['gig', id],
    queryFn: async () => {
      const res = await api.get(`/gigs/${id}`);
      const g = res.data.data as Gig;
      setProposedBudgetInr(g.budgetMinInr);
      return g;
    },
  });

  const handleTextBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.post(`/gigs/${id}/bids`, {
        proposedBudgetInr: Number(proposedBudgetInr),
        deliveryDays: Number(deliveryDays),
        proposalText,
        inputLanguage: 'en',
        isVoiceBid: false,
      });
      setFeedback({ type: 'success', msg: 'Your proposal has been submitted! Track it in My Bids.' });
      setProposalText('');
      queryClient.invalidateQueries({ queryKey: ['gig', id] });
    } catch (err) {
      setFeedback({ type: 'error', msg: getErrorMessage(err, 'Could not submit proposal.') });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFFDF7]">
        <Header />
        <div className="py-20 text-center text-sm text-[#4A5A52]">Loading gig details...</div>
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="min-h-screen bg-[#FFFDF7]">
        <Header />
        <div className="py-20 text-center">
          <p className="text-lg font-bold">Gig not found</p>
          <Link to="/gigs" className="mt-3 inline-block text-sm font-bold text-[#EA580C]">
            ← Back to Explore Gigs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Link to="/gigs" className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Explore Gigs
        </Link>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Details */}
          <div className="space-y-6 lg:col-span-8">
            <div className="bharat-card p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#EA580C]/10 px-3 py-1 text-xs font-bold uppercase text-[#EA580C]">
                  {gig.projectType}
                </span>
                <span className="rounded-full bg-[#F9F5EB] px-3 py-1 text-xs font-bold text-[#B45309]">
                  {gig.category?.nameEn}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#047857]">
                  Status: {gig.status}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold text-[#17211C] sm:text-3xl">{gig.title}</h1>
              {gig.titleBn && <p className="mt-1 text-sm font-semibold text-[#047857]">{gig.titleBn}</p>}

              <div className="mt-4 flex flex-wrap gap-5 border-y border-[#F3ECE0] py-3 text-xs font-semibold text-[#4A5A52]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#EA580C]" />
                  {gig.city ? `${gig.city}, ` : ''}{gig.district}, {gig.state}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#B45309]" />
                  Deadline: {new Date(gig.deadline).toLocaleDateString('en-IN')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#047857]" />
                  {gig.applicantsCount} applicants
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <h2 className="text-base font-bold text-[#17211C]">Project Scope & Description</h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#4A5A52]">
                  {gig.description}
                </p>
                {gig.descriptionBn && (
                  <p className="rounded-xl bg-[#F9F5EB] p-3 text-sm text-[#17211C]">
                    <span className="block text-[11px] font-bold text-[#047857]">বাংলা বিবরণ:</span>
                    {gig.descriptionBn}
                  </p>
                )}
              </div>

              {gig.skills && gig.skills.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5A52]">Required Skills</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {gig.skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-[#E7D7B9] bg-[#FFFDF7] px-3 py-1 text-xs font-semibold"
                      >
                        {s.nameEn}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Milestones Plan */}
            {gig.milestoneTemplates && gig.milestoneTemplates.length > 0 && (
              <div className="bharat-card p-6">
                <h2 className="text-base font-bold text-[#17211C]">Proposed Milestone Schedule</h2>
                <div className="mt-3 space-y-3">
                  {gig.milestoneTemplates.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-4 rounded-xl border border-[#F3ECE0] bg-[#FFFDF7] p-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#17211C]">
                          Milestone {idx + 1}: {m.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#4A5A52]">{m.deliverables}</p>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold text-[#047857]">
                        ₹{m.amountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Location Card / Map */}
            <LocationMapCard
              district={gig.district}
              state={gig.state}
              city={gig.city}
              pincode={gig.pincode}
              lat={gig.lat}
              lng={gig.lng}
            />
          </div>

          {/* Right Apply & Client Info */}
          <div className="space-y-6 lg:col-span-4">
            <div className="bharat-card p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4A5A52]">Project Budget</p>
              <p className="mt-1 text-2xl font-extrabold text-[#17211C]">
                ₹{gig.budgetMinInr.toLocaleString('en-IN')} – ₹{gig.budgetMaxInr.toLocaleString('en-IN')}
              </p>

              <div className="mt-5 space-y-2">
                {user?.role === 'worker' || !user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          navigate('/login');
                          return;
                        }
                        setVoiceOpen(true);
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#C2410C] cursor-pointer"
                    >
                      <Mic className="h-4 w-4" /> Apply via Voice (BN / HI / EN)
                    </button>
                    <p className="text-center text-[11px] text-[#4A5A52]">
                      Speak in your mother tongue — AI transcribes & formats your bid cleanly.
                    </p>
                  </>
                ) : (
                  <p className="rounded-xl bg-[#F9F5EB] p-3 text-xs text-[#4A5A52]">
                    Signed in as <span className="font-bold">{user.role}</span>. Worker accounts can submit proposals.
                  </p>
                )}
              </div>

              {(user?.role === 'worker' || !user) && gig.status === 'open' && (
                <form onSubmit={handleTextBid} className="mt-6 space-y-3 border-t border-[#F3ECE0] pt-5">
                  <h3 className="text-sm font-bold text-[#17211C]">Or Submit Written Proposal</h3>
                  {feedback && (
                    <div
                      className={`rounded-xl p-3 text-xs font-semibold ${
                        feedback.type === 'success'
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-red-50 text-red-800'
                      }`}
                    >
                      {feedback.type === 'success' && <CheckCircle2 className="mr-1 inline h-4 w-4" />}
                      {feedback.msg}
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-bold">Proposed Budget (₹)</label>
                    <input
                      type="number"
                      min={100}
                      required
                      value={proposedBudgetInr}
                      onChange={(e) => setProposedBudgetInr(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">Delivery Days</label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      required
                      value={deliveryDays}
                      onChange={(e) => setDeliveryDays(Number(e.target.value))}
                      className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold">Your Proposal</label>
                    <textarea
                      rows={4}
                      required
                      minLength={10}
                      value={proposalText}
                      onChange={(e) => setProposalText(e.target.value)}
                      placeholder="Explain your local experience, tools, and timeline..."
                      className="w-full rounded-xl border border-[#E7D7B9] p-3 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#065F46] disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Submitting...' : 'Submit Written Proposal'}
                  </button>
                </form>
              )}
            </div>

            {/* Client Card */}
            <div className="bharat-card p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4A5A52]">About the Client</p>
              <div className="mt-2 flex items-center gap-2">
                <h3 className="text-base font-bold text-[#17211C]">{gig.client?.name}</h3>
                {gig.client?.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#047857]">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified
                  </span>
                )}
              </div>
              {gig.client?.bio && <p className="mt-2 text-xs text-[#4A5A52]">{gig.client.bio}</p>}
              <div className="mt-3 flex items-center gap-4 text-xs text-[#4A5A52]">
                <span className="inline-flex items-center gap-1 font-bold text-[#17211C]">
                  <Star className="h-3.5 w-3.5 fill-[#D4A72C] text-[#D4A72C]" />
                  {Number(gig.client?.avgRating || 0).toFixed(1)}
                </span>
                {gig.client?.district && <span>{gig.client.district}</span>}
              </div>
            </div>
          </div>
        </div>
      </main>

      {user && (
        <VoiceToBidModal
          gigId={gig.id}
          gigTitle={gig.title}
          defaultBudget={gig.budgetMinInr}
          isOpen={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          onBidSubmitted={() => queryClient.invalidateQueries({ queryKey: ['gig', id] })}
        />
      )}

      <Footer />
    </div>
  );
}
