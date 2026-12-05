import type { ComponentType, SVGProps } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { cn } from '@/lib/utils';
import { GridIcon, HeartIcon, RadioIcon, SearchIcon } from '@/components/icons';
import { cameFromFavorites } from '@/lib/navState';

interface Tab {
  label: string;
  /** Path below the series, or an absolute path for series-independent tabs. */
  to: (seriesId: string) => string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  needsSeries: boolean;
  /** Other locations that also mark this tab active. */
  alsoActive?: (pathname: string, state: unknown) => boolean;
}

/** Episode pages belong to Suchen, unless they were opened from Favoriten. */
const episodePage = /^\/[^/]+\/(folge|special)\//;

const tabs: Tab[] = [
  { label: 'Suchlauf', to: (s) => `/${s}`, icon: RadioIcon, needsSeries: true },
  {
    label: 'Suchen',
    to: (s) => `/${s}/suchen`,
    icon: SearchIcon,
    needsSeries: true,
    alsoActive: (pathname, state) => episodePage.test(pathname) && !cameFromFavorites(state),
  },
  {
    label: 'Favoriten',
    to: (s) => `/${s}/favoriten`,
    icon: HeartIcon,
    needsSeries: true,
    alsoActive: (pathname, state) => episodePage.test(pathname) && cameFromFavorites(state),
  },
  { label: 'Serien', to: () => '/serien', icon: GridIcon, needsSeries: false },
];

const itemClass =
  'flex h-13 flex-col items-center justify-center gap-1 rounded-md font-display text-[10px] uppercase tracking-[0.12em] no-underline transition-colors';
const activeClass = 'bg-accent-tint font-semibold text-text';
const inactiveClass = 'font-medium text-muted hover:text-text';

/** Bottom navigation. Series tabs are disabled until a series is chosen. */
export function TabBar({ seriesId }: { seriesId: string | null }) {
  const { pathname, state } = useLocation();

  return (
    <nav
      aria-label="Hauptnavigation"
      className="sticky bottom-0 z-10 grid grid-cols-4 gap-1 border-t border-line bg-bg px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      {tabs.map(({ label, to, icon: TabIcon, needsSeries, alsoActive }) => {
        if (needsSeries && !seriesId) {
          return (
            <span
              key={label}
              aria-disabled="true"
              className={cn(itemClass, 'font-medium text-muted opacity-40')}
            >
              <TabIcon />
              {label}
            </span>
          );
        }
        const href = to(seriesId ?? '');
        const content = (
          <>
            <TabIcon />
            {label}
          </>
        );
        if (alsoActive?.(pathname, state)) {
          return (
            <Link key={label} to={href} aria-current="page" className={cn(itemClass, activeClass)}>
              {content}
            </Link>
          );
        }
        return (
          <NavLink
            key={label}
            to={href}
            end
            className={({ isActive }) => cn(itemClass, isActive ? activeClass : inactiveClass)}
          >
            {content}
          </NavLink>
        );
      })}
    </nav>
  );
}
