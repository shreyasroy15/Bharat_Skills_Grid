import { Link } from 'react-router-dom';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className="inline-flex shrink-0 items-center group focus:outline-none whitespace-nowrap"
    >
      <img
        src="/bharatskill-logo.png"
        alt="BharatSkill-Grid — Your Skills. Your Language. Your Opportunity."
        className={`${
          compact ? 'h-9' : 'h-11 sm:h-12'
        } w-auto object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-[1.03]`}
      />
      <span className="sr-only">BharatSkill-Grid</span>
    </Link>
  );
}
