import { BRAND } from '../content';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`logo${compact ? ' logo--compact' : ''}`}>
      <svg className="logo__mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M5 25 16 7l11 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M10.5 25h11" stroke="currentColor" strokeWidth="1.4" opacity="0.6" />
        <circle cx="16" cy="20" r="2.2" fill="#ffc27a" />
      </svg>
      {compact ? null : <span className="logo__word">{BRAND.name}</span>}
    </span>
  );
}
