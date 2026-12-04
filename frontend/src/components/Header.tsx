import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Menu,
  X,
  Globe,
  Briefcase,
  LogOut,
  LayoutDashboard,
  Shield,
  ChevronDown,
  Home,
  Lightbulb,
  LayoutGrid,
  Users,
  Info,
  Rocket,
  UserCircle2,
  Check,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import type { SupportedLanguage } from '../types';

const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  short: string;
  native: string;
  sub: string;
}> = [
  { code: 'en', short: 'EN', native: 'English', sub: 'Default' },
  { code: 'bn', short: 'বাংলা', native: 'বাংলা', sub: 'Bengali' },
  { code: 'hi', short: 'हिन्दी', native: 'हिन्दी', sub: 'Hindi' },
];

export function Header() {
  const { t, i18n } = useTranslation();
  const { user, viewMode, logout, changeLanguage } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const currentLang = (i18n.language || 'en').slice(0, 2) as SupportedLanguage;
  const activeLangMeta =
    LANGUAGE_OPTIONS.find((l) => l.code === currentLang) || LANGUAGE_OPTIONS[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangOpen(false);
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'client' || (!user && viewMode === 'client')
        ? '/client/dashboard'
        : '/worker/dashboard';

  const handleLogout = async () => {
    await logout();
    setProfileOpen(false);
    navigate('/');
  };

  const navItems = [
    { to: '/', label: t('nav.home'), icon: Home },
    { to: '/gigs', label: t('nav.exploreGigs'), icon: Briefcase },
    { to: '/how-it-works', label: t('nav.howItWorks'), icon: Lightbulb },
    { to: '/categories', label: t('nav.categories'), icon: LayoutGrid },
    { to: '/workers', label: t('nav.workers'), icon: Users },
    { to: '/about', label: t('nav.about'), icon: Info },
  ];

  return (
    <header className="sticky top-0 z-40">
      {/* Scenic Warm Indian Horizon + Tricolor Flowing Ribbon Backdrop */}
      <div className="relative bg-gradient-to-b from-[#FFE6C7] via-[#FFF3E0] to-[#FFFDF7] pt-3 pb-3 sm:pt-4 sm:pb-4">
        {/* Decorative Architectural Skyline & Tricolor Ribbons */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
          <defs>
            <linearGradient id="skyWarm" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FCD9B6" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FFFDF7" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          <rect width="1440" height="120" fill="url(#skyWarm)" />

          {/* Subtle Heritage Silhouettes (India Gate left, Taj Mahal right) */}
          <g fill="#D99B66" fillOpacity="0.22">
            {/* India Gate silhouette */}
            <rect x="305" y="18" width="66" height="72" rx="2" />
            <rect x="298" y="14" width="80" height="8" rx="1" />
            <path d="M324 90 V52 a14 14 0 0 1 28 0 V90 Z" fill="#FFF3E0" />
            {/* Taj Mahal domes silhouette */}
            <path d="M975 90 V55 h80 V90 Z" />
            <path d="M995 55 c0-22 40-22 40 0 Z" />
            <rect x="960" y="34" width="5" height="56" />
            <rect x="1065" y="34" width="5" height="56" />
            <rect x="945" y="45" width="4" height="45" />
            <rect x="1081" y="45" width="4" height="45" />
            {/* Mid skyline */}
            <path d="M430 90 V68 h18 V58 h14 V90 M575 90 V72 h24 V60 h12 V90 M740 90 V70 h30 V90" />
          </g>

          {/* Left Flowing Tricolor Ribbon */}
          <path d="M-20 8 Q 160 60 360 72 L 360 88 Q 140 76 -20 28 Z" fill="#EA580C" fillOpacity="0.9" />
          <path d="M-20 26 Q 150 74 360 86 L 360 98 Q 135 86 -20 44 Z" fill="#FFFFFF" />
          <path d="M-20 42 Q 140 86 360 96 L 360 110 Q 130 98 -20 62 Z" fill="#047857" fillOpacity="0.92" />

          {/* Right Flowing Tricolor Ribbon */}
          <path d="M1460 8 Q 1280 60 1080 72 L 1080 88 Q 1300 76 1460 28 Z" fill="#EA580C" fillOpacity="0.9" />
          <path d="M1460 26 Q 1290 74 1080 86 L 1080 98 Q 1305 86 1460 44 Z" fill="#FFFFFF" />
          <path d="M1460 42 Q 1300 86 1080 96 L 1080 110 Q 1310 98 1460 62 Z" fill="#047857" fillOpacity="0.92" />
          </svg>
        </div>

        {/* Floating Capsule Navbar */}
        <div className="relative mx-auto max-w-[1380px] px-3 sm:px-6">
          <div className="relative flex items-center justify-between gap-2 rounded-2xl border border-[#EADCC4] bg-white/96 px-3.5 py-2 shadow-[0_10px_30px_-10px_rgba(23,33,28,0.16)] backdrop-blur-md xl:rounded-full xl:px-5">
            {/* Subtle bottom tricolor edge inside pill */}
            <div className="pointer-events-none absolute inset-x-8 bottom-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#EA580C] via-[#FDE68A] to-[#047857] opacity-85" />

            {/* Brand */}
            <BrandLogo />

            {/* Center Icon-above-Text Nav */}
            <nav className="hidden items-center gap-1 lg:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`group relative flex flex-col items-center justify-center rounded-xl px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-gradient-to-b from-[#FF7A2F] to-[#EA580C] text-white shadow-md shadow-[#EA580C]/30'
                        : 'text-[#17211C]/80 hover:bg-[#FFF5E8] hover:text-[#EA580C]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 mb-0.5 ${
                        active ? 'text-white' : 'text-[#4A5A52] group-hover:text-[#EA580C]'
                      }`}
                    />
                    <span>{item.label}</span>
                    {active && (
                      <span className="absolute -bottom-2 h-1 w-7 rounded-full bg-[#EA580C]" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls: Language + Auth */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Custom Responsive Language Popover */}
              <div className="relative" ref={langRef}>
                <button
                  type="button"
                  aria-label="Select Language"
                  aria-expanded={langOpen}
                  onClick={() => {
                    setLangOpen((o) => !o);
                    setProfileOpen(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    langOpen
                      ? 'border-[#EA580C] bg-[#FFF5E8] text-[#EA580C] ring-2 ring-[#EA580C]/20'
                      : 'border-[#E5D5B5] bg-[#FFFDF7] text-[#17211C] shadow-2xs hover:border-[#D4A72C] hover:bg-[#FAF4E8]'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5 text-[#EA580C] shrink-0" />
                  <span>{activeLangMeta.short}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[#4A5A52] transition-transform duration-200 ${
                      langOpen ? 'rotate-180 text-[#EA580C]' : ''
                    }`}
                  />
                </button>

                {langOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-48 origin-top-right rounded-2xl border border-[#EADCC4] bg-white p-1.5 shadow-[0_16px_40px_-12px_rgba(23,33,28,0.22)]"
                  >
                    <p className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#B45309]">
                      Choose Language
                    </p>
                    <div className="mt-0.5 space-y-1">
                      {LANGUAGE_OPTIONS.map((opt) => {
                        const selected = currentLang === opt.code;
                        return (
                          <button
                            key={opt.code}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              changeLanguage(opt.code);
                              setLangOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                              selected
                                ? 'bg-gradient-to-r from-[#FFF3E6] to-[#FFFDF7] text-[#EA580C] ring-1 ring-[#EA580C]/30'
                                : 'text-[#17211C] hover:bg-[#F9F5EB]'
                            }`}
                          >
                            <div className="flex flex-col leading-tight">
                              <span className="text-xs font-extrabold">{opt.native}</span>
                              <span className="text-[10px] font-medium text-[#4A5A52]">{opt.sub}</span>
                            </div>
                            {selected && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#047857] text-white">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Auth / Profile */}
              {user ? (
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((p) => !p);
                      setLangOpen(false);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E5D5B5] bg-[#FFFDF7] px-2.5 py-1 text-xs font-bold text-[#17211C] shadow-xs hover:border-[#EA580C] cursor-pointer whitespace-nowrap"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EA580C]/15 text-xs font-extrabold text-[#EA580C]">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline max-w-[100px] truncate">{user.name}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#4A5A52]" />
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-[#EFE7D6] bg-white p-2 shadow-2xl">
                      <div className="border-b border-[#F3ECE0] px-3 py-2">
                        <p className="text-xs font-bold text-[#17211C] truncate">{user.name}</p>
                        <p className="text-[11px] capitalize text-[#4A5A52]">{user.role} Account</p>
                      </div>
                      <Link
                        to={dashboardPath}
                        onClick={() => setProfileOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#17211C] hover:bg-[#FFFDF7]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#EA580C]" />
                        {t('nav.dashboard')}
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#17211C] hover:bg-[#FFFDF7]"
                        >
                          <Shield className="h-4 w-4 text-[#047857]" />
                          Admin Panel
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        {t('nav.logout')}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden items-center gap-1.5 sm:flex whitespace-nowrap">
                  <Link
                    to="/login"
                    className="inline-flex flex-col items-center justify-center rounded-xl px-2.5 py-1 text-[11px] font-bold text-[#17211C] hover:bg-[#F9F5EB] whitespace-nowrap"
                  >
                    <UserCircle2 className="h-4 w-4 text-[#4A5A52]" />
                    <span>{t('nav.login')}</span>
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF7A2F] via-[#EA580C] to-[#DC2626] px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-[#EA580C]/30 transition-transform hover:scale-[1.03] whitespace-nowrap"
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    <span>{t('nav.signUp')}</span>
                  </Link>
                </div>
              )}

              {/* Mobile toggle */}
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                className="rounded-xl border border-[#E7D7B9] bg-white p-2 text-[#17211C] lg:hidden"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="border-b border-[#EFE7D6] bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-[#FAF4E8] p-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B45309]">
              <Globe className="h-3.5 w-3.5" /> Language
            </span>
            <div className="flex gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => changeLanguage(opt.code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    currentLang === opt.code
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-white text-[#17211C] border border-[#EADCC4]'
                  }`}
                >
                  {opt.short}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold ${
                    active
                      ? 'bg-[#EA580C] text-white'
                      : 'text-[#17211C] hover:bg-[#FFFDF7]'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[#EA580C]'}`} />
                  {item.label}
                </Link>
              );
            })}
          </div>
          {user ? (
            <div className="mt-3 flex gap-2 border-t border-[#F3ECE0] pt-3">
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl border border-[#E7D7B9] py-2.5 text-center text-xs font-bold text-[#17211C]"
              >
                {t('nav.dashboard')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="flex-1 rounded-xl bg-red-50 py-2.5 text-center text-xs font-bold text-red-700"
              >
                {t('nav.logout')}
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl border border-[#E7D7B9] py-2.5 text-center text-xs font-bold"
              >
                {t('nav.login')}
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl bg-[#EA580C] py-2.5 text-center text-xs font-bold text-white"
              >
                {t('nav.signUp')}
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
