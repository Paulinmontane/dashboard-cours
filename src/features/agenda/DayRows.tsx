import { Check } from 'lucide-react';
import type { Point } from '../../ui/FloatingPanel';
import { useLongPress } from '../../ui/useTouchGestures';
import { LAYER_DOT_CLASSES } from './layerStyles';
import type { DayRow } from './phoneAgenda';

type RowProps = {
  row: DayRow;
  onOpen: (row: DayRow, element: HTMLElement) => void;
  onMenu: (row: DayRow, point: Point) => void;
};

/** One line of a day: tap to open, long press (or right click) for the menu. */
function DayRowButton({ row, onOpen, onMenu }: RowProps) {
  const press = useLongPress((point) => onMenu(row, point));
  const time = row.allDay ? 'Journée' : `${row.start}–${row.end}`;
  return (
    <button
      type="button"
      {...press}
      onClick={(event) => onOpen(row, event.currentTarget)}
      aria-label={`${row.allDay ? '' : `${time} `}${row.label}${row.detail && !row.allDay ? `, ${row.detail}` : ''}${row.done ? ', fait' : ''}`}
      style={{ WebkitTouchCallout: 'none' }}
      className="fx-press flex min-h-12 w-full select-none items-stretch gap-3 rounded-control px-2 py-1.5 text-left hover:bg-surface-sunken"
    >
      <span
        aria-hidden="true"
        className={`w-0.5 shrink-0 rounded-full ${row.layer ? LAYER_DOT_CLASSES[row.layer] : 'bg-border-strong'}`}
      />
      <span aria-hidden="true" className="w-[4.6rem] shrink-0 text-xs font-medium tabular-nums text-muted">
        {row.allDay ? <span className="uppercase">Journée</span> : (
          <>
            {row.start}
            <br />
            <span className="font-normal">{row.end}</span>
          </>
        )}
      </span>
      <span className={`min-w-0 flex-1 ${row.done ? 'text-muted line-through' : ''}`}>
        <span className="block break-words text-sm font-medium">{row.label}</span>
        {row.detail && !row.allDay && <span className="block truncate text-xs text-muted">{row.detail}</span>}
      </span>
      {row.done && <Check size={16} aria-hidden="true" className="mt-1 shrink-0 text-success" />}
    </button>
  );
}

type ListProps = Omit<RowProps, 'row'> & { rows: DayRow[]; empty?: string };

/** The rows of one day, or a short « Rien de prévu ». */
export function DayRowList({ rows, onOpen, onMenu, empty = 'Rien de prévu.' }: ListProps) {
  if (rows.length === 0) return <p className="px-2 py-2 text-sm text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col">
      {rows.map((row) => (
        <li key={row.key}>
          <DayRowButton row={row} onOpen={onOpen} onMenu={onMenu} />
        </li>
      ))}
    </ul>
  );
}
