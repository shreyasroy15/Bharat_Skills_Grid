import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, HelpCircle, Mail, Send, ShieldCheck } from 'lucide-react';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { api, getErrorMessage } from '../../services/api';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold text-[#17211C]">About BharatSkill-Grid</h1>
        <p className="mt-3 text-base leading-relaxed text-[#4A5A52]">
          BharatSkill-Grid (भारत स्किल ग्रिड · ভারতস্কিল-গ্রিড) connects rural students, local artisans, agricultural technicians, and regional specialists directly with businesses and startups across India—in English, বাংলা, and हिन्दी.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="bharat-card p-6">
            <h2 className="text-lg font-bold text-[#EA580C]">Our Mission</h2>
            <p className="mt-2 text-sm text-[#4A5A52]">
              Remove the English-fluency and technical barrier to freelance income through Voice-to-Bid regional language tools and verifiable district-level project workflows.
            </p>
          </div>
          <div className="bharat-card p-6">
            <h2 className="text-lg font-bold text-[#047857]">Honest Trust Design</h2>
            <p className="mt-2 text-sm text-[#4A5A52]">
              Every badge, recommendation score, and payment record is backed by real database activity—with transparent Demo Mode notices whenever third-party keys are inactive.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function HowItWorksPage() {
  const steps = [
    { title: '1. Choose Your Role & Language', text: 'Join as a Worker/Student or Client/Hirer and switch freely between English, বাংলা, and हिन्दी.' },
    { title: '2. Post Phygital Projects or Browse District Gigs', text: 'Clients post digital, physical, or hybrid phygital gigs with milestone deliverables and INR budgets.' },
    { title: '3. Bid by Voice or Text', text: 'Workers record a 90-second audio proposal in their own language or submit a written bid with timeline & budget.' },
    { title: '4. Milestone Approval & Credibility Badges', text: 'Workers submit proof of work per milestone; clients approve & trigger gateway or Demo Mode payouts.' },
  ];
  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold text-[#17211C]">How BharatSkill-Grid Works</h1>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {steps.map((s) => (
            <div key={s.title} className="bharat-card p-6">
              <h2 className="text-lg font-bold text-[#17211C]">{s.title}</h2>
              <p className="mt-2 text-sm text-[#4A5A52]">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex gap-3">
          <Link to="/gigs" className="rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-bold text-white">Explore Gigs</Link>
          <Link to="/register" className="rounded-xl border border-[#E7D7B9] bg-white px-5 py-3 text-sm font-bold">Get Started</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function PricingPage() {
  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-extrabold text-[#17211C]">Transparent Pricing</h1>
        <p className="mt-2 text-sm text-[#4A5A52]">
          No monthly fees for rural workers or students. Simple milestone-based service fee on completed payouts.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="bharat-card p-6">
            <span className="rounded-full bg-[#EA580C]/10 px-3 py-1 text-xs font-bold text-[#EA580C]">For Workers & Artisans</span>
            <p className="mt-3 text-3xl font-extrabold">5% Platform Fee</p>
            <p className="mt-1 text-xs text-[#4A5A52]">Deducted only when a milestone payment is released.</p>
            <ul className="mt-4 space-y-2 text-sm text-[#4A5A52]">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#047857]" /> Free Voice-to-Bid AI proposals</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#047857]" /> Free multilingual BharatSkill AI Assistant</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-[#047857]" /> Verifiable credibility badges</li>
            </ul>
          </div>
          <div className="bharat-card p-6">
            <span className="rounded-full bg-[#047857]/10 px-3 py-1 text-xs font-bold text-[#047857]">For Clients & Businesses</span>
            <p className="mt-3 text-3xl font-extrabold">₹0 Posting Fee</p>
            <p className="mt-1 text-xs text-[#4A5A52]">Pay only for approved milestones through our payment adapter.</p>
            <ul className="mt-4 space-y-2 text-sm text-[#4A5A52]">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#047857]" /> Unlimited digital & phygital gig posts</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#047857]" /> Listen to Voice-to-Bid proposals + transcripts</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#047857]" /> Razorpay adapter & labelled Demo Mode testing</li>
            </ul>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await api.post('/contact', { name, email, message });
      setStatus(res.data.message);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="bharat-card p-7">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#EA580C]" />
            <h1 className="text-2xl font-extrabold text-[#17211C]">Contact Support</h1>
          </div>
          <p className="mt-1 text-xs text-[#4A5A52]">Reach our regional support team for onboarding or dispute assistance.</p>

          {status && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-[#047857]">{status}</p>}
          {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{error}</p>}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your Email"
              className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm"
            />
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              className="w-full rounded-xl border border-[#E7D7B9] p-3 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              <Send className="h-4 w-4" /> Send Inquiry
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function HelpCenterPage() {
  const topics = [
    { q: 'Using Voice-to-Bid on Mobile & Desktop', a: 'Grant microphone access, choose Bengali, Hindi, or English, speak clearly for up to 90 seconds, review the transcript, and submit.' },
    { q: 'Submitting Proof of Work', a: 'Open Active Projects in your Worker Dashboard, attach a photo/report URL or note, and submit your milestone for client review.' },
    { q: 'Understanding Demo Mode vs Live Gateways', a: 'When RAZORPAY_KEY_ID or GEMINI_API_KEY are unset, the UI displays an explicit Demo Mode banner so you never mistake test entries for real transactions.' },
    { q: 'Raising a Project Dispute', a: 'Participants can raise a dispute from any active project milestone; platform admins review audit logs and resolve fairly.' },
  ];

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-6 w-6 text-[#EA580C]" />
          <h1 className="text-3xl font-extrabold text-[#17211C]">Help Center</h1>
        </div>
        <div className="mt-8 space-y-4">
          {topics.map((t) => (
            <div key={t.q} className="bharat-card p-5">
              <h2 className="text-base font-bold text-[#17211C]">{t.q}</h2>
              <p className="mt-1.5 text-sm text-[#4A5A52]">{t.a}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
