import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayLocal } from '../../lib/dates';
import { useAppStore } from '../../store/useAppStore';
import { makeChapter, makeDeadline, makeSubject } from '../../test/fixtures';
import { resetStore } from '../../test/store';
import { RevisionsPage } from './RevisionsPage';

function renderPage() {
  render(
    <MemoryRouter>
      <RevisionsPage />
    </MemoryRouter>,
  );
}

const maths = makeSubject({ id: 'maths', name: 'Mathématiques' });
const philo = makeSubject({ id: 'philo', name: 'Philosophie' });

describe('« Révisions »: the space where fiches and revisions are noted by hand', () => {
  const today = todayLocal();
  beforeEach(() => resetStore({ subjects: [maths, philo], chapters: [makeChapter({ id: 'suites', subjectId: 'maths', number: 10, title: 'Suites' })] }));

  it('notes a revision of an existing chapter with its feeling, and says what the memory becomes', () => {
    renderPage();
    const form = screen.getByRole('region', { name: 'Noter' });
    expect(within(form).getByRole('button', { name: /Mathématiques/ })).toHaveAttribute('aria-pressed', 'true');
    expect(within(form).getByLabelText('Chapitre')).toHaveValue('suites');
    fireEvent.click(within(form).getByRole('button', { name: 'Moyen' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Exercices' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }));

    expect(useAppStore.getState().chapters[0]).toMatchObject({
      reviewedOn: [today],
      lastReviewedAt: today,
      reviewLog: [{ date: today, feel: 'moyen', kind: 'exercices' }],
    });
    expect(within(form).getByRole('status')).toHaveTextContent('Ch10 – Suites : révision moyen aujourd’hui. Mémoire estimée : 100 %');
  });

  it('asks how the revision felt before saving it', () => {
    renderPage();
    const form = screen.getByRole('region', { name: 'Noter' });
    fireEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }));
    expect(within(form).getByRole('alert')).toHaveTextContent('facile, moyen ou dur');
    expect(useAppStore.getState().chapters[0].reviewedOn).toBeUndefined();
  });

  it('notes a past revision (« j’ai révisé le chapitre 10 le 25 novembre »)', () => {
    renderPage();
    const form = screen.getByRole('region', { name: 'Noter' });
    fireEvent.change(within(form).getByLabelText('Jour'), { target: { value: addDays(today, -8) } });
    fireEvent.click(within(form).getByRole('button', { name: 'Dur' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }));
    expect(useAppStore.getState().chapters[0].reviewLog).toEqual([{ date: addDays(today, -8), feel: 'dur' }]);
  });

  it('creates the chapter of a fiche made today, from its number and title', () => {
    renderPage();
    const form = screen.getByRole('region', { name: 'Noter' });
    fireEvent.click(within(form).getByRole('button', { name: 'Fiche faite' }));
    fireEvent.click(within(form).getByRole('button', { name: /Philosophie/ }));
    expect(within(form).getByLabelText('Chapitre')).toHaveValue('__nouveau__');
    fireEvent.change(within(form).getByLabelText('N°'), { target: { value: '3' } });
    fireEvent.change(within(form).getByLabelText('Titre du chapitre'), { target: { value: 'La conscience' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }));

    const created = useAppStore.getState().chapters.find((c) => c.subjectId === 'philo');
    expect(created).toMatchObject({ number: 3, title: 'La conscience', ficheDate: today, status: 'a_revoir' });
    expect(created).not.toHaveProperty('reviewedOn');
    expect(within(form).getByRole('status')).toHaveTextContent('Ch3 – La conscience : fiche faite aujourd’hui.');
  });

  it('never duplicates a chapter typed again with its number', () => {
    renderPage();
    const form = screen.getByRole('region', { name: 'Noter' });
    fireEvent.change(within(form).getByLabelText('Chapitre'), { target: { value: '__nouveau__' } });
    fireEvent.change(within(form).getByLabelText('N°'), { target: { value: '10' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Facile' }));
    fireEvent.click(within(form).getByRole('button', { name: 'Enregistrer' }));
    expect(useAppStore.getState().chapters).toHaveLength(1);
    expect(useAppStore.getState().chapters[0].reviewLog).toEqual([{ date: today, feel: 'facile' }]);
  });

  it('notes a revision from a chapter row in two taps, and removes it from its journal', () => {
    renderPage();
    const section = screen.getByRole('region', { name: 'Mathématiques' });
    fireEvent.click(within(section).getByRole('button', { name: 'J’ai révisé : Ch10 – Suites' }));
    fireEvent.click(within(within(section).getByRole('group', { name: /Ressenti de la révision/ })).getByRole('button', { name: 'Facile' }));
    expect(useAppStore.getState().chapters[0].reviewLog).toEqual([{ date: today, feel: 'facile' }]);
    expect(within(section).getByText(/En révision · révisé 1 fois/)).toBeInTheDocument();
    expect(within(section).getByRole('progressbar', { name: 'Mémoire de Ch10 – Suites' })).toHaveAttribute('aria-valuenow', '100');

    fireEvent.click(within(section).getByRole('button', { name: /Ch10 – Suites/, expanded: false }));
    fireEvent.click(within(section).getByRole('button', { name: /Supprimer la révision/ }));
    expect(useAppStore.getState().chapters[0]).toEqual(makeChapter({ id: 'suites', subjectId: 'maths', number: 10, title: 'Suites' }));
  });

  it('lists what to revise: memory down to 80 % and chapters of a coming DS never studied', () => {
    resetStore({
      subjects: [maths],
      chapters: [
        makeChapter({ id: 'old', subjectId: 'maths', number: 1, title: 'Récurrence', reviewedOn: [addDays(today, -30)] }),
        makeChapter({ id: 'fresh', subjectId: 'maths', number: 2, title: 'Limites', reviewedOn: [today] }),
        makeChapter({ id: 'new', subjectId: 'maths', number: 3, title: 'Continuité' }),
      ],
      deadlines: [makeDeadline({ subjectId: 'maths', title: 'DS de maths', date: addDays(today, 5), chapterIds: ['new', 'fresh'] })],
    });
    renderPage();
    const due = screen.getByRole('region', { name: 'À revoir' });
    const rows = within(due).getAllByRole('listitem');
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(['Ch1 – Récurrence', 'Ch3 – Continuité']);
    expect(rows[0]).toHaveTextContent('(en retard)');
    expect(rows[1]).toHaveTextContent('À apprendre pour « DS de maths » · J-5');
    expect(within(rows[1]).queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
