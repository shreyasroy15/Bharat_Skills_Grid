import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';
import { GigCard } from '../../components/GigCard';
import { LocationMapCard } from '../../components/LocationMapCard';
import { api } from '../../services/api';
import { INDIAN_DISTRICTS, type Category, type Gig } from '../../types';

export function ExploreGigsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [district, setDistrict] = useState(searchParams.get('district') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('categoryId') || '');
  const [projectType, setProjectType] = useState(searchParams.get('projectType') || '');
  const [minBudget, setMinBudget] = useState('');
  const [skillFilter, setSkillFilter] = useState('');

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: gigs = [], isLoading } = useQuery<Gig[]>({
    queryKey: ['explore-gigs', q, district, categoryId, projectType, minBudget, skillFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (district) params.set('district', district);
      if (categoryId) params.set('categoryId', categoryId);
      if (projectType) params.set('projectType', projectType);
      if (minBudget) params.set('minBudget', minBudget);
      if (skillFilter.trim()) params.set('skill', skillFilter.trim());
      params.set('limit', '30');
      const res = await api.get(`/gigs?${params.toString()}`);
      return res.data.data;
    },
  });

  const clearFilters = () => {
    setQ('');
    setDistrict('');
    setCategoryId('');
    setProjectType('');
    setMinBudget('');
    setSkillFilter('');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7]">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-[#17211C]">{t('nav.exploreGigs')}</h1>
          <p className="mt-1 text-sm text-[#4A5A52]">
            Filter live PostgreSQL opportunities by district, category, project mode, budget, and skills.
          </p>
        </div>

        {/* Search & Filters Bar */}
        <div className="bharat-card mb-6 p-4">
          <div className="grid gap-3 md:grid-cols-6">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#4A5A52]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('gigs.searchPlaceholder')}
                className="w-full rounded-xl border border-[#E7D7B9] bg-[#FFFDF7] py-2 pl-9 pr-3 text-sm focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              aria-label="Filter by district"
              className="rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('gigs.allDistricts')}</option>
              {INDIAN_DISTRICTS.map((d) => (
                <option key={d.district} value={d.district}>
                  {d.district} ({d.state})
                </option>
              ))}
            </select>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Filter by category"
              className="rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('gigs.allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameEn}
                </option>
              ))}
            </select>

            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              aria-label="Filter by project type"
              className="rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('gigs.allTypes')}</option>
              <option value="digital">{t('gigs.digital')}</option>
              <option value="physical">{t('gigs.physical')}</option>
              <option value="hybrid">{t('gigs.hybrid')}</option>
            </select>

            <input
              type="number"
              min={0}
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
              placeholder="Min Budget (₹)"
              className="rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3ECE0] pt-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#B45309]" />
              <input
                type="text"
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value)}
                placeholder="Filter by skill (e.g. Terracotta, Soil, Bengali)..."
                className="w-64 rounded-lg border border-[#E7D7B9] px-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Map / District Overview */}
        <div className="mb-6">
          <LocationMapCard
            district={district || 'All India Regional Grid'}
            markers={gigs.map((g) => ({
              id: g.id,
              title: g.title,
              district: g.district,
              state: g.state,
              lat: g.lat,
              lng: g.lng,
              budgetMinInr: g.budgetMinInr,
            }))}
          />
        </div>

        {/* Gigs Grid */}
        {isLoading ? (
          <div className="py-12 text-center text-sm text-[#4A5A52]">{t('common.loading')}</div>
        ) : gigs.length === 0 ? (
          <div className="bharat-card py-12 text-center text-sm text-[#4A5A52]">
            {t('gigs.noGigs')}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gigs.map((gig) => (
              <GigCard key={gig.id} gig={gig} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
