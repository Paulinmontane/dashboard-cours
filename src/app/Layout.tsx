import { useCallback, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { motion } from 'framer-motion';
import { GraduationCap, MoreHorizontal, Search } from 'lucide-react';
import { BackupReminder } from '../features/settings/BackupReminder';
import { SyncIndicator } from '../features/account/SyncIndicator';
import { CommandPalette } from '../features/command/CommandPalette';
import { shortcutLabel, useCommandShortcut } from '../features/command/shortcut';
import { TimerBar } from '../features/study/TimerBar';
import { PracticeRatingHost } from '../features/mastery/PracticeRatingDialog';
import { calmTransition } from '../ui/motion';
import { Stagger } from '../ui/Stagger';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Toaster } from '../ui/Toaster';
import { useDismiss } from '../ui/useDismiss';
import { useAppStore } from '../store/useAppStore';
import { isNavActive, navItemsFor, type NavItem } from './navigation';
import { UpdateNotice } from './UpdateNotice';
import { WelcomeScreen } from '../features/welcome/WelcomeScreen';
import { useWelcome } from '../features/welcome/welcome';

const MAIN_ID = 'contenu';

/** Ink square with a thin cap: the mark of the site (no gradient, no glow). */
function LogoMark({ size = 'h-8 w-8' }: { size?: string }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-[0.6rem] bg-primary text-primary-foreground`}>
      <GraduationCap size={17} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

function Sidebar({ pathname, items, onSearch }: { pathname: string; items: NavItem[]; onSearch: () => void }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-border/70 px-3 py-6 md:flex">
      <Link to="/" className="mb-8 flex items-center gap-3 rounded-control px-2 py-1">
        <LogoMark />
        <span className="leading-tight">
          <span className="block text-[0.9375rem] font-semibold tracking-tight text-brand">Dashboard Cours</span>
          <span className="block text-caption text-muted">Terminale</span>
        </span>
      </Link>
      <nav className="flex flex-col gap-0.5" aria-label="Navigation principale">
        {items.map((item) => {
          const active = isNavActive(item, pathname);
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-current={active ? 'page' : undefined}
              className={`fx-press flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium ${
                active ? 'bg-surface text-text shadow-card' : 'text-muted hover:text-text'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2 : 1.75} aria-hidden="true" className="shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-1 pt-4">
        <button
          type="button"
          onClick={onSearch}
          aria-label="Rechercher"
          className="fx-press flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium text-muted hover:bg-surface-sunken hover:text-text"
        >
          <Search size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
          <span className="flex-1 text-left">Rechercher</span>
          <span className="text-caption font-normal text-muted" aria-hidden="true">
            {shortcutLabel()}
          </span>
        </button>
        <SyncIndicator className="self-start" />
        <ThemeToggle withLabel className="w-full px-3 py-2" />
      </div>
    </aside>
  );
}

function MoreSheet({ pathname, items, onClose }: { pathname: string; items: NavItem[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, onClose, 'a[href], button');
  return (
    <motion.div
      ref={ref}
      id="nav-plus"
      role="dialog"
      aria-label="Plus"
      className="fixed inset-x-3 z-40 rounded-card border border-border bg-surface-raised p-2 shadow-pop md:hidden"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 4.75rem)' }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={calmTransition}
    >
      {items
        .filter((item) => !item.inBottomBar)
        .map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item, pathname);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onClose}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[48px] items-center gap-3 rounded-control px-3 text-[0.9375rem] font-medium ${
                active ? 'bg-surface-sunken text-text' : 'text-text hover:bg-surface-sunken'
              }`}
            >
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      <ThemeToggle withLabel className="min-h-[48px] w-full px-3" />
    </motion.div>
  );
}

function BottomBar({ pathname, items }: { pathname: string; items: NavItem[] }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const closeMore = useCallback(() => setMoreOpen(false), []);
  const moreActive = items.some((item) => !item.inBottomBar && isNavActive(item, pathname));
  return (
    <>
      <nav
        aria-label="Navigation rapide"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/90 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 px-1">
          {items
            .filter((item) => item.inBottomBar)
            .map((item) => {
              const active = isNavActive(item, pathname);
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${
                      active ? 'text-text' : 'text-muted'
                    }`}
                  >
                    <span className="flex h-7 w-12 items-center justify-center">
                      <Icon size={21} strokeWidth={active ? 2 : 1.6} aria-hidden="true" />
                    </span>
                    <span className="max-w-full truncate px-0.5">{item.label}</span>
                  </NavLink>
                </li>
              );
            })}
          <li>
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="nav-plus"
              onClick={() => setMoreOpen((open) => !open)}
              className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium ${
                moreActive || moreOpen ? 'text-text' : 'text-muted'
              }`}
            >
              <span className="flex h-7 w-12 items-center justify-center">
                <MoreHorizontal size={21} strokeWidth={moreActive || moreOpen ? 2 : 1.6} aria-hidden="true" />
              </span>
              Plus
            </button>
          </li>
        </ul>
      </nav>
      {moreOpen && <MoreSheet pathname={pathname} items={items} onClose={closeMore} />}
    </>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  // « Cycle et suivi » (P2-M10) is listed only when the account turned it on.
  const cycleTracking = useAppStore((s) => s.settings.cycleTracking === true);
  const items = navItemsFor({ cycleTracking });
  const welcomeDone = useWelcome((s) => s.done);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const togglePalette = useCallback(() => setPaletteOpen((open) => !open), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);
  useCommandShortcut(togglePalette);
  return (
    <div className="flex min-h-screen">
      {/* « Bonjour Paulin »: once per opening of the site, never on a change of page. */}
      {!welcomeDone && <WelcomeScreen />}
      {/* A button rather than a "#contenu" link: with HashRouter, a hash link would change the route. */}
      <button
        type="button"
        onClick={() => document.getElementById(MAIN_ID)?.focus()}
        className="sr-only rounded-control bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50"
      >
        Aller au contenu
      </button>
      <Sidebar pathname={pathname} items={items} onSearch={() => setPaletteOpen(true)} />
      <CommandPalette open={paletteOpen} onClose={closePalette} />
      <main id={MAIN_ID} tabIndex={-1} className="pb-bottom-nav px-safe min-w-0 flex-1 pt-[max(1rem,env(safe-area-inset-top))] focus:outline-none md:pb-14 md:pt-12">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between md:hidden">
            <Link to="/" className="flex items-center gap-2.5 rounded-control">
              <LogoMark size="h-7 w-7" />
              <span className="text-[0.9375rem] font-semibold tracking-tight text-brand">Dashboard Cours</span>
            </Link>
            <div className="flex items-center gap-1">
              <SyncIndicator />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Rechercher"
                className="fx-press inline-flex h-11 w-11 items-center justify-center rounded-control text-muted hover:bg-surface-sunken hover:text-text"
              >
                <Search size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <ThemeToggle className="h-11 w-11 justify-center" />
            </div>
          </div>
          <UpdateNotice />
          <BackupReminder />
          {/* Remounted on each screen: a short fade, nothing else. */}
          <Stagger key={pathname}>
            <Outlet />
          </Stagger>
          <TimerBar hidden={pathname === '/'} />
          <PracticeRatingHost />
        </div>
      </main>
      <BottomBar pathname={pathname} items={items} />
      <Toaster />
    </div>
  );
}
