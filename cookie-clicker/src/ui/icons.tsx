import type { ReactNode } from 'react';

const icon = (body: ReactNode) => () => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {body}
  </svg>
);

/** Small set drawn on the same petals-and-leading geometry as the Window. */
export const WindowIcon = icon(<><path d="M5 21V10a7 7 0 0 1 14 0v11z" /><path d="M12 3v18M5 13h14" /><circle cx="12" cy="9" r="2.4" /></>);
export const TrophyIcon = icon(<><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 5H5c0 3 1 5 3.4 5M16 5h3c0 3-1 5-3.4 5M12 13v4M8.5 20h7M10 17h4v3h-4z" /></>);
export const MenuIcon = icon(<path d="M5 7h14M5 12h14M5 17h14" />);
export const LockIcon = icon(<><path d="M6 11h12v9H6z" /><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></>);
export const ShieldIcon = icon(<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />);
export const RecycleIcon = icon(<><path d="M12 4l3.5 6h-7z" /><path d="M7 12l-3 6h6M17 12l3 6h-6M11 15.5l-1.5 2.5 1.5 2.5" /></>);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const LinkIcon = icon(<><circle cx="8.5" cy="12" r="4.5" /><circle cx="15.5" cy="12" r="4.5" /></>);
export const LeftIcon = icon(<path d="M14 6l-6 6 6 6" />);
export const RightIcon = icon(<path d="M10 6l6 6-6 6" />);
