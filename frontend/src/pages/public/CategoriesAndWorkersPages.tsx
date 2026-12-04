import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Star, BadgeCheck, Search, ArrowRight, Award } from 'lucide-react';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { api } from '../../services/api';
import { INDIAN_DISTRICTS, type Category } from '../../types';

export function CategoriesPage() {
  const { i18n } = useTranslation();
  const lang = (i18n.language || 'en').slice(0, 2);

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['all-categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-[#17211C]">Marketplace Categories</h1>
          <p className="mt-1 text-sm text-[#4A5A52]">
            Explore all 12 digital, physical, and hybrid phygital skill tracks across India.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-[#4A5A52]">Loading categories...</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/gigs?categoryId=${cat.id}`}
                className="bharat-card flex flex-col justify-between p-6"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#047857]/10 px-3 py-0.5 text-[11px] font-bold uppercase text-[#047857]">
                    {cat.projectMode || 'hybrid'}
                  </span>
                  <h2 className="mt-3 text-lg font-extrabold text-[#17211C]">
                    {lang === 'bn' ? cat.nameBn : lang === 'hi' ? cat.nameHi : cat.nameEn}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[#B45309]">
                    {cat.nameEn} · {cat.nameBn} · {cat.nameHi}
                  </p>
                  <p className="mt-2 text-sm text-[#4A5A52]">{cat.description}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#EA580C]">
                  Explore open gigs <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export function WorkersDirectoryPage() {
  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('');

  const { data: workers = [], isLoading } = useQuery<any[]>({
    queryKey: ['worker-directory', search, district],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (district) params.set('district', district);
      params.set('limit', '30');
      return (await api.get(`/workers?${params.toString()}`)).data.data;
    },
  });

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-[#17211C]">Regional Worker Directory</h1>
          <p className="mt-1 text-sm text-[#4A5A52]">
            Connect directly with verified artisans, college students, surveyors, and language specialists.
          </p>
        </div>

        <div className="bharat-card mb-6 grid gap-3 p-4 sm:grid-cols-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#4A5A52]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workers by name, skill, or craft..."
              className="w-full rounded-xl border border-[#E7D7B9] py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
          >
            <option value="">All Districts</option>
            {INDIAN_DISTRICTS.map((d) => (
              <option key={d.district} value={d.district}>
                {d.district}, {d.state}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <p className="text-sm text-[#4A5A52]">Loading workers...</p>
        ) : workers.length === 0 ? (
          <div className="bharat-card p-8 text-center text-sm text-[#4A5A52]">No workers matched your filter.</div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {workers.map((w) => (
              <div key={w.id} className="bharat-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EA580C]/15 text-lg font-extrabold text-[#EA580C]">
                        {w.name.slice(0, 1)}
                      </div>
                      <div>
                        <h2 className="flex items-center gap-1.5 text-base font-bold text-[#17211C]">
                          {w.name}
                          {w.identityVerified && <BadgeCheck className="h-4 w-4 text-[#047857]" />}
                        </h2>
                        <p className="text-xs text-[#4A5A52] inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#EA580C]" />
                          {w.city ? `${w.city}, ` : ''}{w.district}, {w.state}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#D4A72C]/15 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#B45309]">
                      {w.trustTier}
                    </span>
                  </div>

                  <p className="mt-3 text-sm font-semibold text-[#17211C]">{w.headline}</p>
                  <p className="mt-1 text-xs text-[#4A5A52] line-clamp-3">{w.bio}</p>

                  {w.skills?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {w.skills.map((s: any, idx: number) => (
                        <span
                          key={idx}
                          className="rounded-md bg-[#F9F5EB] px-2 py-0.5 text-[11px] font-semibold text-[#17211C]"
                        >
                          {s.nameEn}
                        </span>
                      ))}
                    </div>
                  )}

                  {w.badges?.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {w.badges.map((b: any, idx: number) => (
                        <span
                          key={idx}
                          title={b.awardedReason}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#047857]"
                        >
                          <Award className="h-3 w-3" /> {b.nameEn}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#F3ECE0] pt-3 text-xs">
                  <span className="font-bold text-[#17211C]">₹{w.hourlyRateInr}/hr</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#17211C]">
                    <Star className="h-3.5 w-3.5 fill-[#D4A72C] text-[#D4A72C]" />
                    {Number(w.avgRating || 0).toFixed(1)} ({w.totalReviews})
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
