import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { motion } from 'framer-motion';
import { CornerDownLeft, Search } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { navItemsFor } from '../../app/navigation';
import { useAppStore } from '../../store/useAppStore';
import { calmTransition } from '../../ui/motion';
import { popClass } from '../../ui/styles';
import { useThemeStore } from '../../ui/useTheme';
import { buildCommands, groupCommands, KIND_LABELS, searchCommands, type Command } from './commands';

type Props = { open: boolean; onClose: () => void };

/** The palette: a search field, a list below, the keyboard for everything. Mounted once in the Layout. */
export function CommandPalette({ open, onClose }: Props) {
  if (!open) return null;
  return <PaletteDialog onClose={onClose} />;
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const cycleTracking = useAppStore((s) => s.settings.cycleTracking === true);
  const { subjects, chapters } = useAppStore(useShallow((s) => ({ subjects: s.subjects, chapters: s.chapters })));
  const setPreference = useThemeStore((s) => s.setPreference);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const commands = useMemo(
    () => buildCommands({ pages: navItemsFor({ cycleTracking }), subjects, chapters }),
    [cycleTracking, subjects, chapters],
  );
  const results = useMemo(() => searchCommands(commands, query), [commands, query]);
  const groups = useMemo(() => groupCommands(results), [results]);
  // The arrow keys follow the displayed order (grouped), which may differ from the ranking.
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const current = Math.min(active, Math.max(0, flat.length - 1));

  // Focus the field when it opens, give the focus back to the opener when it closes.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();
    return () => {
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  // Keep the chosen line visible when the arrows move it.
  useEffect(() => {
    const line = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    line?.scrollIntoView?.({ block: 'nearest' });
  }, [current, flat]);

  function run(command: Command) {
    onClose();
    if (command.theme) setPreference(command.theme);
    else if (command.to) navigate(command.to);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (flat.length > 0) setActive((current + 1) % flat.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (flat.length > 0) setActive((current - 1 + flat.length) % flat.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const command = flat[current];
      if (command) run(command);
    } else if (event.key === 'Tab') {
      // Focus trap: the field is the only stop, the list is driven by the arrows.
      event.preventDefault();
      inputRef.current?.focus();
    }
  }

  const optionId = (command: Command) => `${listId}-${command.id}`;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center bg-scrim/40 p-4 pt-[12vh]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      onPointerDown={(event) => {
        // A press outside the panel closes it.
        if (event.target === event.currentTarget) onClose();
      }}
      data-testid="command-backdrop"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Palette de commandes"
        className={`${popClass} flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={calmTransition}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-border/70 px-4">
          <Search size={18} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={flat[current] ? optionId(flat[current]) : undefined}
            aria-label="Rechercher une page, une action, une matière ou un chapitre"
            placeholder="Rechercher…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            className="min-h-[52px] w-full bg-transparent text-[0.9375rem] text-text placeholder:text-muted/80 focus:outline-none"
          />
          <kbd className="hidden shrink-0 rounded-control border border-border px-1.5 py-0.5 text-caption text-muted sm:inline">Échap</kbd>
        </div>
        <div ref={listRef} id={listId} role="listbox" aria-label="Résultats" className="overflow-y-auto p-2">
          {flat.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">Aucun résultat.</p>}
          {groups.map((group) => (
            <div key={group.kind} role="group" aria-label={KIND_LABELS[group.kind]} className="mb-1 last:mb-0">
              <p className="px-3 pb-1 pt-2 text-caption font-medium text-muted" aria-hidden="true">
                {KIND_LABELS[group.kind]}
              </p>
              {group.items.map((command) => {
                const selected = flat[current]?.id === command.id;
                return (
                  <div
                    key={command.id}
                    id={optionId(command)}
                    role="option"
                    aria-selected={selected}
                    onClick={() => run(command)}
                    onPointerMove={() => setActive(flat.indexOf(command))}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-control px-3 text-sm ${
                      selected ? 'bg-surface-sunken text-text' : 'text-text'
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {command.label}
                      {command.hint && <span className="text-muted"> · {command.hint}</span>}
                    </span>
                    {selected && <CornerDownLeft size={14} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden="true" />}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
