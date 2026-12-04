import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-[#EFE7D6] bg-[#17211C] text-[#FFFDF7]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="inline-block rounded-xl bg-white px-3 py-2">
              <BrandLogo />
            </div>
            <p className="text-sm text-[#FFFDF7]/80">{t('tagline')}</p>
            <p className="text-xs text-[#D4A72C]">
              ग्राम হোক বা শহর—আপনার দক্ষতাকে আয়ে রূপান্তর করুন, মাতৃ ভাষায়।
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#D4A72C]">Marketplace</h3>
            <ul className="space-y-2 text-sm text-[#FFFDF7]/80">
              <li><Link to="/gigs" className="hover:text-white">{t('nav.exploreGigs')}</Link></li>
              <li><Link to="/categories" className="hover:text-white">{t('nav.categories')}</Link></li>
              <li><Link to="/workers" className="hover:text-white">{t('nav.workers')}</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">{t('nav.howItWorks')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#D4A72C]">Platform</h3>
            <ul className="space-y-2 text-sm text-[#FFFDF7]/80">
              <li><Link to="/about" className="hover:text-white">{t('nav.about')}</Link></li>
              <li><Link to="/pricing" className="hover:text-white">{t('nav.pricing')}</Link></li>
              <li><Link to="/help" className="hover:text-white">{t('nav.help')}</Link></li>
              <li><Link to="/contact" className="hover:text-white">{t('nav.contact')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#D4A72C]">Transparency Notice</h3>
            <p className="text-xs leading-relaxed text-[#FFFDF7]/75">
              BharatSkill-Grid operates transparent milestone tracking. Payment gateway integrations run via authorized providers or clearly labelled Demo Mode during development testing.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#FFFDF7]/60 sm:flex-row">
          <p>© {new Date().getFullYear()} BharatSkill-Grid (भारत स्किल ग्रिड). Built for India’s regional talent.</p>
          <p>Supports English · বাংলা · हिन्दी</p>
        </div>
      </div>
    </footer>
  );
}
