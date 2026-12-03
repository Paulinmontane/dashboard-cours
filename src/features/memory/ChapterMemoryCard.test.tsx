import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { addDays, todayLocal } from '../../lib/dates';
import { useAppStore } from '../../store/useAppStore';
import { makeChapter, makeDeadline } from '../../test/fixtures';
import { resetStore } from '../../test/store';
import { ChapterMemoryCard } from './ChapterMemoryParts';

function renderCard() {
  const chapter = useAppStore.getState().chapters[0];
  render(
    <MemoryRouter>
      <ChapterMemoryCard chapter={chapter} />
    </MemoryRouter>,
  );
}

describe('memory card of a chapter page', () => {
  const today = todayLocal();
  beforeEach(() =>
    resetStore({
      chapters: [makeChapter({ id: 'ch10', number: 10, title: 'Suites', ficheDate: addDays(today, -7) })],
      deadlines: [makeDeadline({ date: addDays(today, 5), chapterIds: ['ch10'] })],
    }),
  );

  it('shows the estimate from the fiche, the memory at the DS and the next revision', () => {
    renderCard();
    const card = screen.getByRole('region', { name: 'Mémoire estimée' });
    expect(card).toHaveTextContent('Fiche faite');
    expect(card).toHaveTextContent('78 %');
    expect(card).toHaveTextContent('estimation');
    expect(card).toHaveTextContent('au DS (J-5)');
    expect(within(card).getByText(/Aucune révision notée/)).toBeInTheDocument();
  });

  it('notes a revision in two taps', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'J’ai révisé : Ch10 – Suites' }));
    fireEvent.click(screen.getByRole('button', { name: 'Moyen' }));
    expect(useAppStore.getState().chapters[0].reviewLog).toEqual([{ date: today, feel: 'moyen' }]);
  });
});
