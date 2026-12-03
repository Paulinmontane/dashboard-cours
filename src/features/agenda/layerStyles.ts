import type { AgendaLayer } from './agenda';

/**
 * Look of each agenda layer (V3 design): the same quiet block for all, with a thin ink line on the left.
 * A layer is told apart by its label (« Devoir », « Rendez-vous »…), never by a color.
 */
export const LAYER_CLASSES: Record<AgendaLayer, string> = {
  echeance: 'border-l-2 border-primary bg-surface-sunken text-text',
  devoir: 'border-l-2 border-primary bg-surface-sunken text-text',
  perso: 'border-l-2 border-primary bg-surface-sunken text-text',
  rdv: 'border-l-2 border-primary bg-surface-sunken text-text',
  sortie: 'border-l-2 border-primary bg-surface-sunken text-text',
  anniversaire: 'border-l-2 border-primary bg-surface-sunken text-text',
  autre: 'border-l-2 border-primary bg-surface-sunken text-text',
};

/** Marker of each layer (small dots of the month, bar of a phone row): the ink for all. */
export const LAYER_DOT_CLASSES: Record<AgendaLayer, string> = {
  echeance: 'bg-primary',
  devoir: 'bg-primary',
  perso: 'bg-primary',
  rdv: 'bg-primary',
  sortie: 'bg-primary',
  anniversaire: 'bg-primary',
  autre: 'bg-primary',
};
