import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../app/AppRoutes';
import { readFirstName } from '../../lib/firstName';
import { makeChapter, makeDeadline, makeSubject } from '../../test/fixtures';
import { resetStore } from '../../test/store';
import { greetingOfVisit } from '../welcome/welcome';
import { VEILLE_CHECKS_KEY_PREFIX, VEILLE_KEY } from './veille';

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

const withExam = () =>
  resetStore({
    subjects: [makeSubject({ id: 'maths', name: 'Maths' })],
    chapters: [makeChapter({ id: 'c1', subjectId: 'maths', number: 4, title: 'Dérivation', reviewedOn: ['2026-12-02'], lastReviewedAt: '2026-12-02' })],
    deadlines: [makeDeadline({ id: 'ds-maths', subjectId: 'maths', title: 'DS n°3', date: '2026-12-04', startTime: '08:00', chapterIds: ['c1'] })],
  });

describe('evening screen of a DS', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => vi.useRealTimers());

  it('replaces the cards at 17:00 the day before, with the program and its memory', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 17, 0));
    withExam();
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Demain, DS de maths' })).toBeInTheDocument();
    expect(screen.getByText('DS n°3 · 8 h 00')).toBeInTheDocument();
    expect(screen.getByText(/Rien de nouveau à apprendre ce soir/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ch4 – Dérivation/ })).toBeInTheDocument();
    expect(screen.getByText(/^\d+ %$/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Prochains DS' })).toBeNull();
  });

  it('does not repeat a DS named like its title, and keeps its time', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 18, 0));
    resetStore({
      subjects: [makeSubject({ id: 'philo', name: 'Philosophie' })],
      deadlines: [makeDeadline({ id: 'ds-philo', subjectId: 'philo', title: 'DS de philosophie', date: '2026-12-04', startTime: '13:45' })],
    });
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Demain, DS de philosophie' })).toBeInTheDocument();
    expect(screen.getByText('À 13 h 45')).toBeInTheDocument();
  });

  it('is not shown at 16:59', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 16, 59));
    withExam();
    renderAt('/');
    expect(screen.queryByTestId('eve-screen')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Prochains DS' })).toBeInTheDocument();
  });

  it('keeps the ticks in the browser, outside the data', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 20, 0));
    withExam();
    renderAt('/');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Calculatrice chargée' }));
    expect(localStorage.getItem(`${VEILLE_CHECKS_KEY_PREFIX}ds-maths`)).toBe('["calculatrice"]');
    expect(screen.getAllByRole('checkbox').filter((box) => (box as HTMLInputElement).checked)).toHaveLength(1);
  });

  it('gives the dashboard back for the evening with « Voir le tableau de bord »', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 20, 0));
    withExam();
    renderAt('/');
    fireEvent.click(screen.getByRole('button', { name: 'Voir le tableau de bord' }));
    expect(screen.queryByTestId('eve-screen')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Prochains DS' })).toBeInTheDocument();
  });

  it('stays off when the switch says off', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 20, 0));
    withExam();
    localStorage.setItem(VEILLE_KEY, 'off');
    renderAt('/');
    expect(screen.queryByTestId('eve-screen')).toBeNull();
  });

  it('lists every DS of tomorrow', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 20, 0));
    resetStore({
      subjects: [makeSubject({ id: 'maths', name: 'Maths' }), makeSubject({ id: 'hist', name: 'Histoire' })],
      deadlines: [
        makeDeadline({ id: 'a', subjectId: 'maths', date: '2026-12-04' }),
        makeDeadline({ id: 'b', subjectId: 'hist', date: '2026-12-04', type: 'composition' }),
      ],
    });
    renderAt('/');
    expect(screen.getByRole('heading', { name: 'Demain, DS de maths' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Demain, composition d’histoire' })).toBeInTheDocument();
  });

  it('can be switched off in the settings', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 20, 0));
    resetStore();
    renderAt('/parametres');
    const toggle = screen.getByRole('switch', { name: /Écran de veille de DS/ });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(localStorage.getItem(VEILLE_KEY)).toBe('off');
    fireEvent.click(toggle);
    expect(localStorage.getItem(VEILLE_KEY)).toBeNull();
  });
});

describe('Bac countdown in the header', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('shows one quiet line under the next DS', () => {
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));
    resetStore();
    renderAt('/');
    expect(screen.getByText('Bac dans 193 jours · Grand oral à partir du 21 juin')).toBeInTheDocument();
  });
});

describe('first name in the settings', () => {
  beforeEach(() => resetStore());

  it('saves the name and draws a new greeting', () => {
    renderAt('/parametres');
    const field = screen.getByLabelText('Ton prénom');
    expect(field).toHaveValue('Paulin');
    fireEvent.change(field, { target: { value: 'gabriel' } });
    fireEvent.click(within(field.closest('form')!).getByRole('button', { name: 'Enregistrer' }));
    expect(readFirstName()).toBe('Gabriel');
    expect(field).toHaveValue('Gabriel');
    expect(screen.getByText('Prénom enregistré.')).toBeInTheDocument();
    expect(greetingOfVisit([]).title).toContain('Gabriel');
  });

  it('goes back to Paulin when the field is emptied', () => {
    localStorage.setItem('dashboard-cours:prenom', 'Gabriel');
    renderAt('/parametres');
    const field = screen.getByLabelText('Ton prénom');
    expect(field).toHaveValue('Gabriel');
    fireEvent.change(field, { target: { value: '  ' } });
    fireEvent.click(within(field.closest('form')!).getByRole('button', { name: 'Enregistrer' }));
    expect(readFirstName()).toBe('Paulin');
    expect(field).toHaveValue('Paulin');
  });
});
