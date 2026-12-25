import React from 'react';

const ICON_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': 'true',
};

const RedesignThemeIcon = ({ theme = 'light', size = 18, className = '' }) => {
  switch (theme) {
    case 'dark':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      );

    case 'midnight':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
          <path d="M19 3v4" />
          <path d="M21 5h-4" />
        </svg>
      );

    case 'vintage':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
          <line x1="16" y1="8" x2="2" y2="22" />
          <line x1="17.5" y1="15" x2="9" y2="15" />
        </svg>
      );

    case 'ocean':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
          <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1" />
        </svg>
      );

    case 'nord':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="m20 16-4-4 4-4" />
          <path d="m4 8 4 4-4 4" />
          <path d="m16 4-4 4-4-4" />
          <path d="m8 20 4-4 4 4" />
        </svg>
      );

    case 'sunset':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <path d="M12 10V2" />
          <path d="m4.93 10.93 1.41 1.41" />
          <path d="M2 18h2" />
          <path d="M20 18h2" />
          <path d="m19.07 10.93-1.41 1.41" />
          <path d="M22 22H2" />
          <path d="M16 18a4 4 0 0 0-8 0" />
        </svg>
      );

    case 'espresso':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <line x1="6" y1="2" x2="6" y2="4" />
          <line x1="10" y1="2" x2="10" y2="4" />
          <line x1="14" y1="2" x2="14" y2="4" />
        </svg>
      );

    case 'light':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...ICON_PROPS}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      );
  }
};

export default RedesignThemeIcon;
