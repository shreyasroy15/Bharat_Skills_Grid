import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Mic,
  ArrowRight,
  ShieldCheck,
  Globe2,
  MapPin,
  Sparkles,
  CheckCircle2,
  ChevronDown,
  Layers,
  Users,
  Briefcase,
  IndianRupee,
  Star,
  BadgeCheck,
} from 'lucide-react';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { GigCard } from '../../components/GigCard';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import type { Category, Gig } from '../../types';

export function HomePage() {
  const { t, i18n } = useTranslation();
  const { user, loading, viewMode } = useAuth();
  const lang = (i18n.language || 'en').slice(0, 2);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [voiceDemoLang, setVoiceDemoLang] = useState<'bn' | 'hi' | 'en'>('bn');

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: async () => (await api.get('/stats')).data.data,
  });

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['public-categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: gigs = [] } = useQuery<Gig[]>({
    queryKey: ['home-gigs'],
    queryFn: async () => (await api.get('/gigs?limit=6')).data.data,
  });

  const { data: workers = [] } = useQuery<any[]>({
    queryKey: ['home-workers'],
    queryFn: async () => (await api.get('/workers?limit=4')).data.data,
  });

  const voicePreviewCopy = {
    bn: {
      spoken: '“নমস্কার, আমি বাঁকুড়ার অর্জুন বলছি। আমি ৫ বছরের অভিজ্ঞ টেরাকোটা কারিগর। আপনার ২৫টি পণ্যের ছবি ও নমুনা ৭ দিনে দিতে পারব।”',
      output: 'Proposal Draft: “Hello, I am Arjun from Bankura with 5 years of terracotta craft experience. I can prepare and photograph all 25 pieces within 7 days.”',
    },
    hi: {
      spoken: '“नमस्ते, मैं वाराणसी से रमेश हूँ। मैंने पहले भी ४० खेतों से मिट्टी के नमूने इकट्ठा किए हैं और समय पर रिपोर्ट दे सकता हूँ।”',
      output: 'Proposal Draft: “Hello, I am Ramesh from Varanasi. I have prior experience collecting farm soil samples and can submit GPS-tagged reports on schedule.”',
    },
    en: {
      spoken: '“Hi, I am Priya from Bolpur. I can record all 15 Bengali voice-over lessons cleanly within 7 days.”',
      output: 'Proposal Draft: “Hello, I am Priya from Bolpur. I can record and deliver all 15 Bengali audio lessons cleanly within 7 days.”',
    },
  };

  const faqs = [
    {
      q: 'Do I need fluent English to apply for gigs on BharatSkill-Grid?',
      a: 'No. Our Voice-to-Bid AI engine lets you speak in বাংলা, हिन्दी, or English and converts your exact statement into an editable proposal without inventing false claims.',
    },
    {
      q: 'What is a Phygital (Hybrid) project?',
      a: 'Phygital projects combine on-ground regional work (such as sourcing handicrafts, soil sampling, or retail audits) with digital reporting, photography, or spreadsheets.',
    },
    {
      q: 'How are payments handled?',
      a: 'Projects use milestone tracking and a payment gateway adapter (Razorpay in production, or clearly labelled Demo Mode during local development testing).',
    },
    {
      q: 'How are worker credibility badges awarded?',
      a: 'Badges are awarded from real activity metrics—on-time completion, verified reviews, response speed, and admin-reviewed identity or skill evidence.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#17211C]">
      <Header />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[#EFE7D6] bg-gradient-to-b from-[#FFFDF7] via-[#FDF7EA] to-[#FFFDF7] py-14 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D4A72C]/50 bg-white px-3.5 py-1 text-xs font-bold text-[#B45309] shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-[#EA580C]" />
              {t('hero.badge')}
            </span>

            <p className="mt-5 text-lg font-bold text-[#047857] sm:text-xl">
              {t('hero.bnLine')}
            </p>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#17211C] sm:text-5xl sm:leading-[1.12]">
              {t('hero.headline')}
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4A5A52] sm:text-lg">
              {t('hero.subtitle')}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/gigs"
                className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#C2410C]"
              >
                {t('hero.ctaWorker')} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to={user ? '/client/post-gig' : '/register?role=client'}
                className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#065F46]"
              >
                {t('hero.ctaClient')}
              </Link>
              <a
                href="#voice-demo"
                className="inline-flex items-center gap-2 rounded-xl border border-[#D4A72C] bg-white px-5 py-3.5 text-sm font-bold text-[#17211C] hover:bg-[#F9F5EB]"
              >
                <Mic className="h-4 w-4 text-[#EA580C]" />
                {t('hero.ctaVoice')}
              </a>
            </div>

            <p className="mt-4 text-xs font-medium text-[#4A5A52]">
              Currently viewing as:{' '}
              <span className="font-bold text-[#EA580C]">
                {viewMode === 'client' ? t('roleSwitch.client') : t('roleSwitch.worker')}
              </span>
            </p>
          </motion.div>

          {/* Hero Visual Collage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-5"
          >
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#EFE7D6] bg-white p-3 shadow-xl">
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl">
                  <img
                    src="https://images.unsplash.com/photo-1590422749897-47036da0b0ff?auto=format&fit=crop&w=600&q=80"
                    alt="Indian terracotta artisan"
                    className="h-40 w-full object-cover"
                  />
                </div>
                <div className="rounded-xl bg-[#F9F5EB] p-3">
                  <p className="text-xs font-bold text-[#B45309]">Bankura · Handicrafts</p>
                  <p className="mt-0.5 text-sm font-extrabold text-[#17211C]">₹6,500 Verified Payout</p>
                </div>
              </div>
              <div className="space-y-3 pt-4">
                <div className="rounded-xl bg-[#047857] p-3 text-white">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">
                    <Mic className="h-3.5 w-3.5" /> Voice-to-Bid
                  </p>
                  <p className="mt-1 text-xs leading-snug">
                    “আমি ৭ দিনে কাজ জমা দেব” → Structured Proposal
                  </p>
                </div>
                <div className="overflow-hidden rounded-xl">
                  <img
                    src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80"
                    alt="Students collaborating digitally"
                    className="h-40 w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. LIVE DATABASE STATISTICS */}
      <section className="border-b border-[#EFE7D6] bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              {t('stats.liveLabel')}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { label: t('stats.workers'), value: stats?.registeredWorkers ?? 0, icon: <Users className="h-5 w-5 text-[#EA580C]" /> },
              { label: t('stats.activeGigs'), value: stats?.activeGigs ?? 0, icon: <Briefcase className="h-5 w-5 text-[#047857]" /> },
              { label: t('stats.completedProjects'), value: stats?.completedProjects ?? 0, icon: <CheckCircle2 className="h-5 w-5 text-[#B45309]" /> },
              { label: t('stats.totalPayouts'), value: `₹${(stats?.totalPayoutsInr ?? 0).toLocaleString('en-IN')}`, icon: <IndianRupee className="h-5 w-5 text-[#D4A72C]" /> },
            ].map((item, idx) => (
              <div key={idx} className="rounded-xl border border-[#EFE7D6] bg-[#FFFDF7] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#4A5A52]">{item.label}</span>
                  {item.icon}
                </div>
                <p className="mt-2 text-2xl font-extrabold text-[#17211C]">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('sections.howItWorksTitle')}</h2>
            <p className="mt-2 text-sm text-[#4A5A52]">{t('sections.howItWorksSub')}</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              { step: '01', title: 'Choose Your Language', desc: 'Use English, বাংলা, or हिन्दी across every profile, gig, and dashboard.' },
              { step: '02', title: 'Apply by Voice or Text', desc: 'Speak into your phone with Voice-to-Bid AI or submit a written proposal.' },
              { step: '03', title: 'Track Phygital Milestones', desc: 'Submit proof-of-work photos, field logs, or digital files milestone by milestone.' },
              { step: '04', title: 'Earn Badges & Payouts', desc: 'Build verifiable credibility tiers (Silver, Gold, Diamond) and receive payouts.' },
            ].map((s) => (
              <div key={s.step} className="bharat-card p-5">
                <span className="inline-block rounded-lg bg-[#EA580C]/10 px-2.5 py-1 text-xs font-extrabold text-[#EA580C]">
                  Step {s.step}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#17211C]">{s.title}</h3>
                <p className="mt-1.5 text-sm text-[#4A5A52]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. POPULAR CATEGORIES */}
      <section className="border-y border-[#EFE7D6] bg-[#F9F5EB]/60 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">{t('sections.categoriesTitle')}</h2>
              <p className="mt-1 text-sm text-[#4A5A52]">{t('sections.categoriesSub')}</p>
            </div>
            <Link to="/categories" className="text-sm font-bold text-[#EA580C] hover:underline">
              View All 12 Categories →
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat.id}
                to={`/gigs?categoryId=${cat.id}`}
                className="bharat-card flex flex-col justify-between p-4"
              >
                <div>
                  <span className="inline-block rounded-md bg-[#047857]/10 px-2 py-0.5 text-[11px] font-bold uppercase text-[#047857]">
                    {cat.projectMode || 'hybrid'}
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#17211C]">
                    {lang === 'bn' ? cat.nameBn : lang === 'hi' ? cat.nameHi : cat.nameEn}
                  </h3>
                  <p className="mt-1 text-xs text-[#4A5A52] line-clamp-2">{cat.description}</p>
                </div>
                <span className="mt-3 text-xs font-bold text-[#EA580C]">Browse gigs →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. RECOMMENDED / FEATURED GIGS */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('sections.recommendedTitle')}</h2>
            <Link to="/gigs" className="text-sm font-bold text-[#EA580C] hover:underline">
              Explore Full Marketplace →
            </Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gigs.map((gig) => (
              <GigCard key={gig.id} gig={gig} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. FEATURED WORKERS */}
      <section className="border-y border-[#EFE7D6] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('sections.workersTitle')}</h2>
            <Link to="/workers" className="text-sm font-bold text-[#047857] hover:underline">
              Open Worker Directory →
            </Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {workers.map((w) => (
              <div key={w.id} className="bharat-card p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EA580C]/15 text-base font-extrabold text-[#EA580C]">
                    {w.name.slice(0, 1)}
                  </div>
                  <span className="rounded-full bg-[#D4A72C]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#B45309]">
                    {w.trustTier} Tier
                  </span>
                </div>
                <h3 className="mt-3 flex items-center gap-1.5 text-base font-bold text-[#17211C]">
                  {w.name}
                  {w.identityVerified && <BadgeCheck className="h-4 w-4 text-[#047857]" />}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#4A5A52] line-clamp-2">{w.headline}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-[#4A5A52]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#EA580C]" /> {w.district}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#17211C]">
                    <Star className="h-3.5 w-3.5 fill-[#D4A72C] text-[#D4A72C]" /> {Number(w.avgRating || 0).toFixed(1)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. VOICE-TO-BID DEMONSTRATION */}
      <section id="voice-demo" className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl border border-[#E7D7B9] bg-[#17211C] p-6 text-white sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EA580C] px-3 py-1 text-xs font-bold">
                  <Mic className="h-3.5 w-3.5" /> Interactive Preview
                </span>
                <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">{t('sections.voiceDemoTitle')}</h2>
                <p className="mt-2 text-sm text-white/80">{t('sections.voiceDemoSub')}</p>

                <div className="mt-5 flex gap-2">
                  {(['bn', 'hi', 'en'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setVoiceDemoLang(code)}
                      className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        voiceDemoLang === code
                          ? 'bg-[#D4A72C] text-[#17211C]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {code === 'bn' ? 'বাংলা' : code === 'hi' ? 'हिन्दी' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 lg:col-span-6">
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#D4A72C]">
                    1. Spoken Audio Transcript
                  </p>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed">
                    {voicePreviewCopy[voiceDemoLang].spoken}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#047857] bg-[#047857]/20 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    2. Honest AI-Formatted Proposal (Editable)
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/95">
                    {voicePreviewCopy[voiceDemoLang].output}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. DIGITAL & PHYGITAL MARKETPLACE */}
      <section className="border-y border-[#EFE7D6] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-extrabold sm:text-3xl">{t('sections.phygitalTitle')}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                title: 'Digital Remote Work',
                tag: 'Digital',
                desc: 'Bengali & Hindi voice-overs, spreadsheet digitization, website builds, and translation done from home or college hostels.',
              },
              {
                title: 'On-Ground District Fieldwork',
                tag: 'Physical',
                desc: 'Soil sample collection, kirana surveys, local market audits, and verification photography in your own district.',
              },
              {
                title: 'Phygital Artisan Sourcing',
                tag: 'Hybrid / Phygital',
                desc: 'Visit local handicraft clusters, take catalog photographs, upload inventory sheets, and coordinate sample dispatches.',
              },
            ].map((item) => (
              <div key={item.tag} className="bharat-card p-6">
                <Layers className="h-6 w-6 text-[#EA580C]" />
                <span className="mt-3 inline-block rounded-full bg-[#F9F5EB] px-2.5 py-0.5 text-xs font-bold text-[#B45309]">
                  {item.tag}
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#17211C]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#4A5A52]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. TRUST & SAFETY + 10. REGIONAL LANGUAGE SUPPORT */}
      <section className="py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2">
          <div className="bharat-card p-7">
            <ShieldCheck className="h-7 w-7 text-[#047857]" />
            <h2 className="mt-3 text-2xl font-extrabold">{t('sections.trustTitle')}</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#4A5A52]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                Separate Identity Verification and Skill Verification reviewed by platform admins.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                Activity-backed Credibility Badges showing exact criteria & reason awarded.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                Server-side RBAC, private conversations, and idempotent payment tracking with clear Demo Mode labels.
              </li>
            </ul>
          </div>

          <div className="bharat-card p-7">
            <Globe2 className="h-7 w-7 text-[#EA580C]" />
            <h2 className="mt-3 text-2xl font-extrabold">{t('sections.languageTitle')}</h2>
            <p className="mt-2 text-sm text-[#4A5A52]">
              Switch seamlessly between English, বাংলা, and हिन्दी across navigation, gig search, Voice-to-Bid, and the BharatSkill AI Assistant.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#F9F5EB] p-3">
                <p className="text-base font-extrabold text-[#17211C]">English</p>
                <p className="text-[11px] text-[#4A5A52]">Default UI</p>
              </div>
              <div className="rounded-xl bg-[#F9F5EB] p-3">
                <p className="text-base font-extrabold text-[#047857]">বাংলা</p>
                <p className="text-[11px] text-[#4A5A52]">Full Support</p>
              </div>
              <div className="rounded-xl bg-[#F9F5EB] p-3">
                <p className="text-base font-extrabold text-[#EA580C]">हिन्दी</p>
                <p className="text-[11px] text-[#4A5A52]">Full Support</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. TESTIMONIALS (Illustrative Community Stories) */}
      <section className="border-y border-[#EFE7D6] bg-[#F9F5EB]/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('sections.testimonialsTitle')}</h2>
            <p className="mt-1 text-xs text-[#4A5A52]">Sample community workflows from our seeded pilot profiles</p>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                quote: '“Speaking in Bengali to submit my terracotta sourcing bid saved me from struggling with long English forms.”',
                author: 'Arjun Mondal · Bishnupur, Bankura',
              },
              {
                quote: '“As a college student in Bolpur, milestone-based voice-over projects let me earn safely alongside my B.Sc. classes.”',
                author: 'Priya Das · Bolpur, Birbhum',
              },
              {
                quote: '“We found verified district surveyors in Varanasi and Jaipur without flying out a field team.”',
                author: 'KrishiPulse & Bengal Roots · Pilot Hirers',
              },
            ].map((item, i) => (
              <div key={i} className="bharat-card p-6">
                <p className="text-sm italic leading-relaxed text-[#17211C]">{item.quote}</p>
                <p className="mt-4 text-xs font-bold text-[#047857]">{item.author}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 12. FAQ */}
      <section className="py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-extrabold sm:text-3xl">{t('sections.faqTitle')}</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((f, idx) => (
              <div key={idx} className="bharat-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-[#17211C] cursor-pointer"
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`}
                  />
                </button>
                {openFaq === idx && (
                  <div className="border-t border-[#F3ECE0] px-5 py-3.5 text-sm text-[#4A5A52]">
                    {f.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. FINAL CTA (visible only to guests) */}
      {!loading && !user && (
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[#EA580C] px-8 py-10 text-white sm:flex-row">
              <div>
                <h2 className="text-2xl font-extrabold">Ready to turn local skills into opportunity?</h2>
                <p className="mt-1 text-sm text-white/90">
                  Join BharatSkill-Grid as a Worker/Student or Client/Hirer in under 60 seconds.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-[#EA580C] hover:bg-[#FFFDF7]"
                >
                  Create Free Account
                </Link>
                <Link
                  to="/gigs"
                  className="rounded-xl border border-white/40 px-5 py-3 text-sm font-bold text-white hover:bg-white/10"
                >
                  Browse Gigs
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 14. FOOTER */}
      <Footer />
    </div>
  );
}
