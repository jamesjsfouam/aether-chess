import React from 'react';

export interface IconProps {
  className?: string;
}

export const ACEmblemIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 208 208" fill="currentColor" className={className} aria-hidden="true">
    <path
      d="M0 16H160L0 176V16ZM16 208H192V96H208V16L192 0H160V48H128V16H96V80H144L16 208Z"
      fillRule="evenodd"
      clipRule="evenodd"
    />
  </svg>
);

export const FutureEmblemIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id="ic-fut" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#22d3ee" />
      </linearGradient>
    </defs>
    <polygon points="12,2 20.5,7 20.5,17 12,22 3.5,17 3.5,7" stroke="url(#ic-fut)" />
    <polygon points="12,6.5 16.5,9.2 16.5,14.8 12,17.5 7.5,14.8 7.5,9.2" stroke="url(#ic-fut)" />
    <circle cx="12" cy="12" r="1.6" fill="#38bdf8" stroke="none" />
  </svg>
);

export const MedievalEmblemIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id="ic-med" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#f97316" />
      </linearGradient>
    </defs>
    <path d="M5 4h14v7.5c0 4.5-3 7.8-7 9.5-4-1.7-7-5-7-9.5V4z" stroke="url(#ic-med)" />
    <path d="M12 7.5v8M8.5 11.5h7" stroke="url(#ic-med)" />
  </svg>
);

export const AlienEmblemIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id="ic-ali" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="100%" stopColor="#10b981" />
      </linearGradient>
    </defs>
    <path d="M12 2.5C7 5.5 4.5 9.8 5.5 15c.7 3.5 3.3 5.8 6.5 6.5 3.2-.7 5.8-3 6.5-6.5 1-5.2-1.5-9.5-6.5-12.5z" stroke="url(#ic-ali)" />
    <circle cx="12" cy="12.5" r="2.6" stroke="url(#ic-ali)" />
    <path d="M12 6.5v3.2M8.2 15.8l2-1.8M15.8 15.8l-2-1.8" stroke="url(#ic-ali)" />
  </svg>
);

export const BulletClockIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 3L5 14h6l-1 7 9-11h-6l0-7z" />
  </svg>
);

export const BlitzClockIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2.5M9.5 3h5" />
  </svg>
);

export const RapidClockIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" />
    <path d="M12 8v4.5l3 1.8" />
  </svg>
);

export const BrilliantStarIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <linearGradient id="ic-bril" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67e8f9" />
        <stop offset="100%" stopColor="#1baca6" />
      </linearGradient>
    </defs>
    <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" stroke="url(#ic-bril)" />
  </svg>
);

export const CheckReticleIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="7" />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </svg>
);

export const CheckmateCrownIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 18h16M5 15l-1.5-8 5 4L12 5l3.5 6 5-4-1.5 8H5z" />
    <path d="M9.5 3.5l5 5" />
  </svg>
);

export const ActiveShieldIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12,3 20,6.5 18.5,15.5 12,21 5.5,15.5 4,6.5" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);

export const CooldownDialIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3a9 9 0 1 1-7.5 4" />
    <path d="M4.5 3.5v4h4M12 8v4l2.5 1.5" />
  </svg>
);

export const OverpoweredSurgeIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 17l6-5 6 5M6 11l6-5 6 5" />
  </svg>
);

export const BiohazardCoreIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="2.2" />
    <path d="M12 4a4.5 4.5 0 0 1 4.2 3M5.2 16a4.5 4.5 0 0 1 2.2-5M18.8 16a4.5 4.5 0 0 0-2.2-5" />
  </svg>
);

export const TacticalCrossIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="2.2" strokeLinecap="square">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const MindLinkIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="7" r="2.5" />
    <circle cx="18" cy="17" r="2.5" />
    <path d="M8.5 11l7-3M8.5 13l7 3" />
  </svg>
);

export const HuntTargetIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12,3 21,12 12,21 3,12" />
    <circle cx="12" cy="12" r="2.2" />
  </svg>
);

export const FilmReelIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <polygon points="10,9 16,12 10,15" />
  </svg>
);

export const EnergyCellIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13,2 6,13 11.5,13 10.5,22 18,11 12.5,11" />
  </svg>
);

export const PresetDiskIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 3h11l4 4v14H4V4a1 1 0 0 1 1-1z" />
    <rect x="7" y="13" width="10" height="8" />
    <rect x="8" y="3" width="7" height="5" />
  </svg>
);

export const AutoFillIcon: React.FC<IconProps> = ({ className = 'h-3.5 w-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12,3 14.5,9.5 21,12 14.5,14.5 12,21 9.5,14.5 3,12 9.5,9.5" />
  </svg>
);

export const TowerSpireIcon: React.FC<IconProps> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2L16 7v4l2 2v8H6v-8l2-2V7l4-5z" />
    <path d="M9 21v-4a3 3 0 0 1 6 0v4" />
    <line x1="12" y1="7" x2="12" y2="11" />
    <line x1="6" y1="21" x2="18" y2="21" />
  </svg>
);

export const ChronometerRelicIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l3 2" />
    <path d="M9 2h6" />
    <path d="M12 2v3" />
    <path d="M18.5 6.5l1.5-1.5" />
  </svg>
);

export const AegisRelicIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z" />
    <path d="M12 7v10" />
    <path d="M8.5 11h7" />
  </svg>
);

export const SiphonRelicIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12,3 19,12 12,21 5,12" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M12 3v4M12 17v4" />
  </svg>
);

export const CrossRecruitRelicIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12,2 15,8 22,9 17,14 18,21 12,18 6,21 7,14 2,9 9,8" />
    <circle cx="12" cy="12" r="2" />
  </svg>
);

export const EnergyReserveRelicIcon: React.FC<IconProps> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="6" width="16" height="12" rx="2" />
    <polygon points="13,8 9.5,12.5 12,12.5 11,16 14.5,11.5 12,11.5" />
    <line x1="22" y1="10" x2="22" y2="14" />
  </svg>
);

export const RelicIcon: React.FC<{ relicId: string; className?: string }> = ({ relicId, className }) => {
  switch (relicId) {
    case 'fractured_chronometer':
      return <ChronometerRelicIcon className={className} />;
    case 'vanguard_aegis':
      return <AegisRelicIcon className={className} />;
    case 'tactical_siphon':
      return <SiphonRelicIcon className={className} />;
    case 'cross_recruitment':
      return <CrossRecruitRelicIcon className={className} />;
    case 'energy_reserve':
      return <EnergyReserveRelicIcon className={className} />;
    default:
      return <TowerSpireIcon className={className} />;
  }
};
