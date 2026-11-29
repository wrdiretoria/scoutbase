import type { ReactNode } from 'react'
export type CommunityIconName = 'home' | 'user' | 'trend' | 'search' | 'bell' | 'message' | 'target' | 'trophy' | 'club' | 'scout' | 'plus' | 'heart' | 'share' | 'video' | 'arrow' | 'link'
export default function CommunityIcon({ name, size = 22 }: { name: CommunityIconName; size?: number }) {
  const paths: Record<CommunityIconName, ReactNode> = {
    home:<><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    user:<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    trend:<><path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 6-7"/><path d="M16 6h4v4"/></>,
    search:<><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></>,
    bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    message:<path d="M21 11a9 9 0 0 1-9 9 10 10 0 0 1-4-.8L3 21l1.8-5A9 9 0 1 1 21 11Z"/>,
    target:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 9-9m-4 0h4v4"/></>,
    trophy:<><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/></>,
    club:<><path d="M12 2 3 5v7c0 5 4 8 9 10 5-2 9-5 9-10V5z"/><path d="M9 9h6v5H9zM12 14v3"/></>,
    scout:<><path d="m4 7 3-4h3v6M20 7l-3-4h-3v6M8 12h8"/><circle cx="6" cy="16" r="5"/><circle cx="18" cy="16" r="5"/></>,
    plus:<path d="M12 5v14M5 12h14"/>,
    heart:<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>,
    share:<><path d="m22 2-7 20-4-9L2 9Z"/><path d="m22 2-11 11"/></>,
    video:<><rect x="3" y="5" width="14" height="14" rx="3"/><path d="m17 10 5-3v10l-5-3"/></>,
    arrow:<path d="M4 12h16m-6-6 6 6-6 6"/>,
    link:<><path d="m10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(0 0) scale(.95)"/></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
