import { FlagIcon, GithubIcon, HelpCircleIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import type { IconSvgElement } from '@hugeicons/react';
import { Link, NavLink } from 'react-router';

import { cn } from '@/lib/utils';

const LINK_CLASS =
  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 outline-none';

/**
 * Renders one navigation link with a leading icon.
 *
 * @param props.icon The icon shown before the label.
 * @param props.label The visible link text, which collapses to the icon alone on narrow screens.
 * @param props.to The hash route the link opens.
 */
function HeaderNavLink({ icon, label, to }: { icon: IconSvgElement; label: string; to: string }) {
  return (
    <NavLink
      aria-label={label}
      className={({ isActive }) => cn(LINK_CLASS, isActive && 'bg-muted text-foreground')}
      to={to}
    >
      <HugeiconsIcon aria-hidden className="size-4" icon={icon} />
      <span className="max-sm:hidden">{label}</span>
    </NavLink>
  );
}

/**
 * Renders the site header with the Melbourne brand and the links that sit outside the wizard.
 */
export function AppHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
        <Link className="text-lg font-bold tracking-tight text-primary transition-colors hover:text-primary/80" to="/">
          Melbourne<span className="max-sm:hidden"> Scoreboard Generator</span>
        </Link>
        <nav aria-label="Site" className="flex items-center gap-1">
          <HeaderNavLink icon={HelpCircleIcon} label="Help" to="/help" />
          <HeaderNavLink icon={FlagIcon} label="Flags" to="/flags" />
          <a
            aria-label="GitHub"
            className={LINK_CLASS}
            href="https://github.com/Iune/melbourne"
            rel="noreferrer"
            target="_blank"
          >
            <HugeiconsIcon aria-hidden className="size-4" icon={GithubIcon} />
            <span className="max-sm:hidden">GitHub</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
