import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Users, BadgeCheck, Star, Mic, ArrowRight } from 'lucide-react';
import type { Gig } from '../types';

export function GigCard({
  gig,
  matchScore,
  matchReasons,
}: {
  gig: Gig;
  matchScore?: number;
  matchReasons?: string[];
}) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);

  const displayTitle =
    lang === 'bn' && gig.titleBn ? gig.titleBn : lang === 'hi' && gig.titleHi ? gig.titleHi : gig.title;
  const displayCat =
    lang === 'bn'
      ? gig.category?.nameBn || gig.category?.nameEn
      : lang === 'hi'
        ? gig.category?.nameHi || gig.category?.nameEn
        : gig.category?.nameEn;

  const typeColors: Record<string, string> = {
    digital: 'bg-sky-50 text-sky-800 border-sky-200',
    physical: 'bg-amber-50 text-amber-900 border-amber-200',
    hybrid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };

  return (
    <article className="bharat-card flex flex-col justify-between p-5">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeColors[gig.projectType] || typeColors.hybrid}`}>
            {t(`gigs.${gig.projectType}`)}
          </span>
          {matchScore !== undefined && (
            <span className="rounded-full bg-[#047857] px-2.5 py-0.5 text-xs font-bold text-white">
              {matchScore}% Match
            </span>
          )}
          {displayCat && (
            <span className="text-xs font-semibold text-[#B45309]">{displayCat}</span>
          )}
        </div>

        <Link to={`/gigs/${gig.id}`} className="group">
          <h3 className="text-base font-bold text-[#17211C] group-hover:text-[#EA580C] line-clamp-2">
            {displayTitle}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-[#4A5A52] line-clamp-2">{gig.description}</p>

        {matchReasons && matchReasons.length > 0 && (
          <div className="mt-3 rounded-lg bg-[#F9F5EB] p-2.5 text-xs text-[#17211C]">
            <p className="font-semibold text-[#047857]">Why recommended (Heuristic):</p>
            <p className="mt-0.5 text-[#4A5A52]">{matchReasons[0]}</p>
          </div>
        )}

        {gig.skills && gig.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {gig.skills.slice(0, 3).map((s, idx) => (
              <span
                key={idx}
                className="rounded-md bg-[#F9F5EB] px-2 py-0.5 text-[11px] font-medium text-[#17211C]"
              >
                {lang === 'bn' && s.nameBn ? s.nameBn : lang === 'hi' && s.nameHi ? s.nameHi : s.nameEn}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-[#F3ECE0] pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-extrabold text-[#17211C]">
            ₹{gig.budgetMinInr.toLocaleString('en-IN')} – ₹{gig.budgetMaxInr.toLocaleString('en-IN')}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-[#4A5A52]">
            <MapPin className="h-3.5 w-3.5 text-[#EA580C]" />
            {gig.district}, {gig.state}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between text-xs text-[#4A5A52]">
          <span className="inline-flex items-center gap-1">
            {gig.client?.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-[#047857]" />}
            <span className="font-medium text-[#17211C]">{gig.client?.name || 'Client'}</span>
            {gig.client && gig.client.avgRating > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#D4A72C]">
                <Star className="h-3 w-3 fill-current" />
                {gig.client.avgRating.toFixed(1)}
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {gig.applicantsCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> {new Date(gig.deadline).toLocaleDateString('en-IN')}
            </span>
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          <Link
            to={`/gigs/${gig.id}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E7D7B9] bg-white px-3 py-2 text-xs font-bold text-[#17211C] hover:bg-[#F9F5EB]"
          >
            {t('gigs.viewDetails')} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to={`/gigs/${gig.id}?voice=1`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EA580C] px-3 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
          >
            <Mic className="h-3.5 w-3.5" /> {t('gigs.applyVoice')}
          </Link>
        </div>
      </div>
    </article>
  );
}
