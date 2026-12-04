import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, todayLocal } from '../../lib/dates';
import { useAppStore } from '../../store/useAppStore';
import { makeChapter, makeDeadline, makeFiche, makeSubject } from '../../test/fixtures';
import { resetStore } from '../../test/store';
import { AppRoutes } from '../AppRoutes';

function renderHome() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('today screen', () => {
  const today = todayLocal();
  const withProgram = () =>
    resetStore({
      subjects: [makeSubject()],
      fiches: [
        makeFiche({ id: 'chine', title: 'La Chine', status: 'a_revoir' }),
        makeFiche({ id: 'japon', title: 'Le Japon', status: 'moyen' }),
        makeFiche({ id: 'hors', title: 'Hors programme' }),
      ],
      deadlines: [makeDeadline({ title: 'DS Asie', date: addDays(today, 2), ficheIds: ['chine', 'japon'] })],
    });

  beforeEach(() => resetStore());
  afterEach(() => vi.useRealTimers());

  it('greets Paulin in the header, with the date and the next DS', () => {
    resetStore({ subjects: [makeSubject()], deadlines: [makeDeadline({ title: 'DS Asie', date: addDays(today, 5) })] });
    renderHome();
    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveTextContent(/Paulin/);
    expect(title.querySelector('[data-greeting-target]')).not.toBeNull();
    expect(screen.getByText(/Prochain DS/)).toHaveTextContent('Prochain DS : DS Asie · J-5');
  });

  it('shows the four cards of the mock-up, in order', () => {
    resetStore({ subjects: [makeSubject()] });
    renderHome();
    const names = screen.getAllByRole('region').map((r) => r.getAttribute('aria-labelledby'));
    expect(names.slice(0, 4)).toEqual(['today-card-title', 'next-exams-title', 'week-dots-title', 'subjects-bars-title']);
  });

  it('guides a first launch, until a subject exists', () => {
    renderHome();
    const steps = screen.getByRole('region', { name: 'Premiers pas' });
    expect(within(steps).getAllByRole('listitem')).toHaveLength(4);
    expect(within(steps).getByRole('link', { name: /Importer/ })).toHaveAttribute('href', '/import');
    expect(screen.getByText('Aucun DS à venir.')).toBeInTheDocument();
  });

  it('hides the first steps once there is a subject', () => {
    resetStore({ subjects: [makeSubject()] });
    renderHome();
    expect(screen.queryByRole('region', { name: 'Premiers pas' })).not.toBeInTheDocument();
  });

  it('says calmly that nothing is planned when no DS is coming', () => {
    resetStore({ subjects: [makeSubject()] });
    renderHome();
    const card = screen.getByRole('region', { name: 'Aujourd’hui' });
    expect(within(card).getByText('Aucune séance prévue.')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: /Ajouter un DS/ })).toHaveAttribute('href', '/echeances');
  });

  it('reminds gently of a DS within 14 days whose theme is not defined', () => {
    resetStore({
      subjects: [makeSubject()],
      fiches: [makeFiche()],
      deadlines: [
        makeDeadline({ id: 'soon', title: 'DS Asie', date: addDays(today, 3) }),
        makeDeadline({ id: 'far', title: 'DS Afrique', date: addDays(today, 20) }),
      ],
    });
    renderHome();
    const card = screen.getByRole('region', { name: 'Aujourd’hui' });
    expect(within(card).getByText('Aucune séance prévue.')).toBeInTheDocument();
    const reminders = within(card).getByRole('list', { name: 'Thèmes à définir' });
    expect(reminders).toHaveTextContent('DS Asie · thème à définir');
    expect(reminders).not.toHaveTextContent('DS Afrique');
    const next = screen.getByRole('region', { name: 'Prochains DS' });
    expect(within(next).getByRole('link', { name: 'DS Afrique, J-20' })).toHaveTextContent('thème à définir');
  });

  it('lists the fiches of the program to check, least mastered first, without any time', () => {
    withProgram();
    renderHome();
    const card = screen.getByRole('region', { name: 'Aujourd’hui' });
    const rows = within(card).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('La Chine');
    expect(rows[0]).toHaveTextContent('À revoir');
    expect(rows[0]).toHaveTextContent('jamais révisée');
    expect(rows[0]).toHaveTextContent('pour « DS Asie » · J-2');
    expect(rows[1]).toHaveTextContent('Le Japon');
    expect(screen.queryByText('Hors programme')).not.toBeInTheDocument();
    expect(card.textContent).not.toMatch(/\d{1,2}:\d{2}|prévues|Surcharge|1re|2e passe|Générer/);
    expect(within(card).getByRole('link', { name: /Planning/ })).toHaveAttribute('href', '/planning');
    expect(screen.getByRole('progressbar', { name: 'Révisions cochées aujourd’hui' })).toHaveAttribute('aria-valuenow', '0');
  });

  it('checks a fiche as revised today, counts it, and unchecks it cleanly', () => {
    withProgram();
    renderHome();
    fireEvent.click(screen.getByRole('checkbox', { name: 'La Chine : révisée aujourd’hui' }));

    const fiche = useAppStore.getState().fiches.find((f) => f.id === 'chine');
    expect(fiche).toMatchObject({ lastReviewedAt: today, reviewedOn: [today] });
    expect(screen.getByRole('checkbox', { name: 'La Chine : révisée aujourd’hui' })).toBeChecked();
    expect(screen.getByText('révisée 1 fois')).toBeInTheDocument();
    expect(screen.getByText('1 sur 2 cochées aujourd’hui')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Révisions cochées aujourd’hui' })).toHaveAttribute('aria-valuenow', '50');
    // The line stays where it was.
    expect(within(screen.getByRole('region', { name: 'Aujourd’hui' })).getAllByRole('listitem')[0]).toHaveTextContent('La Chine');

    fireEvent.click(screen.getByRole('checkbox', { name: 'Le Japon : révisée aujourd’hui' }));
    expect(screen.getByText(/Tout est coché pour aujourd’hui/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox', { name: 'La Chine : révisée aujourd’hui' }));
    expect(useAppStore.getState().fiches.find((f) => f.id === 'chine')).toEqual(makeFiche({ id: 'chine', title: 'La Chine', status: 'a_revoir' }));
    expect(screen.queryByText(/Tout est coché/)).not.toBeInTheDocument();
  });

  it('counts the days already revised, and a chapter of the program too', () => {
    resetStore({
      subjects: [makeSubject()],
      chapters: [makeChapter({ id: 'ch-asie', title: 'Asie', lastReviewedAt: '2026-11-01', reviewedOn: ['2026-11-01', '2026-11-10'] })],
      deadlines: [makeDeadline({ title: 'DS Asie', date: addDays(today, 5), chapterIds: ['ch-asie'] })],
    });
    renderHome();
    expect(screen.getByText('révisé 2 fois')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ch1 – Asie : révisé aujourd’hui' }));
    expect(useAppStore.getState().chapters[0]).toMatchObject({ lastReviewedAt: today, reviewedOn: ['2026-11-01', '2026-11-10', today] });
    expect(screen.getByText('révisé 3 fois')).toBeInTheDocument();

    // How it felt, in one tap, right in the line.
    fireEvent.click(within(screen.getByRole('group', { name: 'Ressenti : Ch1 – Asie' })).getByRole('button', { name: 'Facile' }));
    expect(useAppStore.getState().chapters[0].reviewLog).toEqual([{ date: today, feel: 'facile' }]);
    expect(within(screen.getByRole('group', { name: 'Ressenti : Ch1 – Asie' })).getByRole('button', { name: 'Facile' })).toHaveAttribute('aria-pressed', 'true');
    // Unchecking forgets the day and its feeling.
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ch1 – Asie : révisé aujourd’hui' }));
    expect(useAppStore.getState().chapters[0]).not.toHaveProperty('reviewLog');
    expect(screen.getByText(/mémoire \d+ %/)).toBeInTheDocument();
  });

  it('shows 3 things to revise at most, and points to the Planning for the rest', () => {
    resetStore({
      subjects: [makeSubject()],
      fiches: ['a', 'b', 'c', 'd', 'e'].map((id) => makeFiche({ id, title: `Fiche ${id}` })),
      deadlines: [makeDeadline({ title: 'DS Asie', date: addDays(today, 2), ficheIds: ['a', 'b', 'c', 'd', 'e'] })],
    });
    renderHome();
    const card = screen.getByRole('region', { name: 'Aujourd’hui' });
    expect(within(card).getAllByRole('checkbox')).toHaveLength(3);
    expect(card).toHaveTextContent('+ 2 autres dans le Planning');
  });

  it('puts a dot on each day of the week where something was revised', () => {
    withProgram();
    renderHome();
    const week = screen.getByRole('region', { name: 'Cette semaine' });
    expect(within(week).getAllByRole('listitem')).toHaveLength(7);
    expect(week).toHaveTextContent('0 jour sur 7');
    fireEvent.click(screen.getByRole('checkbox', { name: 'La Chine : révisée aujourd’hui' }));
    expect(week).toHaveTextContent('1 jour sur 7');
    expect(within(week).getAllByRole('listitem').filter((li) => /1 révision/.test(li.getAttribute('aria-label') ?? ''))).toHaveLength(1);
  });

  it('draws a thin memory bar per subject studied, orange under 60 %', () => {
    resetStore({
      subjects: [makeSubject(), makeSubject({ id: 'philo', name: 'Philosophie' })],
      chapters: [
        makeChapter({ id: 'a', reviewedOn: [today] }),
        makeChapter({ id: 'b', subjectId: 'philo', reviewedOn: [addDays(today, -30)] }),
      ],
    });
    renderHome();
    const subjects = screen.getByRole('region', { name: 'Matières' });
    expect(within(subjects).getByRole('progressbar', { name: 'Mémoire en Histoire : 100 %' })).toHaveAttribute('aria-valuenow', '100');
    const philo = within(subjects).getByRole('progressbar', { name: /Mémoire en Philosophie/ });
    expect(philo.firstElementChild).toHaveClass('bg-warning');
  });

  it('shows no planner leftovers even when old sessions and plan data exist', () => {
    withProgram();
    useAppStore.setState({
      revisionTasks: [{ id: 's', deadlineId: 'ds-1', ficheId: 'chine', date: today, start: '18:00', end: '18:45', pass: 1, done: false }],
      planMeta: { generatedAt: new Date().toISOString(), alerts: [{ deadlineId: 'ds-1', missingMin: 90 }], fingerprint: 'old' },
    });
    renderHome();
    expect(screen.queryByText(/Surcharge/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Régénérer/)).not.toBeInTheDocument();
    expect(screen.queryByText(/prévues/)).not.toBeInTheDocument();
    expect(screen.queryByText(/18:00/)).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the 4 next deadlines with their countdown', () => {
    // A DS tomorrow turns the screen into the evening screen after 17:00: the clock is set to the morning.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(`${today}T10:00:00`));
    resetStore({
      subjects: [makeSubject()],
      deadlines: [1, 2, 3, 5, 8, 13, 21].map((days) =>
        makeDeadline({ id: `d${days}`, title: `Échéance ${days}`, date: addDays(today, days) }),
      ),
    });
    renderHome();

    const list = within(screen.getByRole('region', { name: 'Prochains DS' })).getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/echeances/'));
    expect(list.map((item) => item.getAttribute('aria-label'))).toEqual(['Échéance 1, Demain', 'Échéance 2, J-2', 'Échéance 3, J-3', 'Échéance 5, J-5']);
    expect(screen.getByText(/\+ 3 autres échéances à venir/)).toBeInTheDocument();
  });
});
