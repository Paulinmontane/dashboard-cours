import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cardClass } from './styles';

type Props = {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: ReactNode;
  /** Kept for compatibility: the V3 design shows the thin icon only, never an illustration. */
  art?: ReactNode;
};

/** Calm empty state: a thin icon, one sentence, and the action that fills it. */
export function EmptyState({ icon: Icon, title, text, action }: Props) {
  return (
    <div className={`${cardClass} flex flex-col items-center gap-2 py-12 text-center`}>
      <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-surface-sunken">
        <Icon size={22} strokeWidth={1.75} className="text-muted" aria-hidden="true" />
      </span>
      <p className="text-heading text-brand">{title}</p>
      {text && <p className="max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
