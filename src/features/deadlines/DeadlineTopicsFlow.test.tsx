import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../../app/AppRoutes';
import { addDays, todayLocal } from '../../lib/dates';
import { useAppStore } from '../../store/useAppStore';
import { makeDeadline, makeSubject } from '../../test/fixtures';
import { resetStore } from '../../test/store';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

const stored = () => useAppStore.getState().deadlines.find((d) => d.id === 'ds-hist');

describe('themes of a DS', () => {
  const today = todayLocal();

  beforeEach(() =>
    resetStore({
      subjects: [makeSubject()],
      deadlines: [makeDeadline({ id: 'ds-hist', title: 'DS histoire', date: addDays(today, 6), ficheIds: [] })],
    }),
  );

  it('types a pasted list with Enter, checks a theme and removes one', () => {
    renderAt('/echeances/ds-hist');
    expect(screen.getByRole('heading', { level: 1, name: 'DS histoire' })).toBeInTheDocument();
    const field = screen.getByRole('textbox', { name: 'Ajouter un thème' });

    fireEvent.change(field, { target: { value: '- La guerre froide\n- La décolonisation' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(field).toHaveValue('');
    expect(stored()?.topics).toEqual(['La guerre froide', 'La décolonisation']);
    expect(screen.getByText('2 thèmes à réviser')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox', { name: 'La guerre froide révisé' }));
    expect(stored()?.topicsDone).toEqual(['La guerre froide']);
    expect(screen.getByText('1/2 thèmes révisés')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retirer La guerre froide' }));
    expect(stored()?.topics).toEqual(['La décolonisation']);
    expect(stored()?.topicsDone).toBeUndefined();
  });

  it('saves the instructions when the field is left', () => {
    renderAt('/echeances/ds-hist');
    const field = screen.getByRole('textbox', { name: 'Consignes du DS' });
    fireEvent.change(field, { target: { value: 'Environ 3 pages' } });
    fireEvent.blur(field);
    expect(stored()?.notes).toBe('Environ 3 pages');
  });

  it('shows the progress on the home screen and on the deadlines list, with a link to the DS', () => {
    useAppStore.setState({
      deadlines: [{ ...stored()!, topics: ['Vichy', 'La Résistance'], topicsDone: ['Vichy'] }],
    });
    renderAt('/');
    const line = screen.getByRole('link', { name: /DS histoire, J-6, 1\/2 thèmes révisés/ });
    expect(line).toHaveAttribute('href', '/echeances/ds-hist');
    // « Aujourd’hui » lists the themes to check, and no longer asks to define the theme.
    fireEvent.click(screen.getByRole('checkbox', { name: 'La Résistance révisé' }));
    expect(stored()?.topicsDone).toEqual(['Vichy', 'La Résistance']);
    expect(screen.queryByText(/thème à définir/)).not.toBeInTheDocument();
  });

  it('says when the DS no longer exists', () => {
    renderAt('/echeances/inconnu');
    expect(screen.getByText('Cette échéance n’existe pas ou a été supprimée.')).toBeInTheDocument();
  });
});
