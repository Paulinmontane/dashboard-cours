// « Moyennes » page: the simulator « note à viser » and the curve of a subject, read from the real grades.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyData } from '../../store/data';
import { useAppStore } from '../../store/useAppStore';
import { makeGrade, makeSubject } from '../../test/fixtures';
import { AppRoutes } from '../../app/AppRoutes';
import { GradesPage } from './GradesPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/moyennes']}>
      <GradesPage />
    </MemoryRouter>,
  );
}

describe('« Moyennes » page', () => {
  beforeEach(() => {
    localStorage.clear();
    useAppStore.setState({
      ...createEmptyData(),
      subjects: [makeSubject({ id: 'maths', name: 'Mathématiques', coef: 4 }), makeSubject({ id: 'anglais', name: 'Anglais', coef: 2 })],
      grades: [
        makeGrade({ id: 'n1', subjectId: 'maths', date: '2026-10-05', grade: { value: 14, outOf: 20 }, coef: 2 }),
        makeGrade({ id: 'n2', subjectId: 'maths', date: '2026-11-20', grade: { value: 12, outOf: 20 }, coef: 3 }),
      ],
      past: [],
    });
  });

  it('is open to everyone: reachable at its address with « Cycle et suivi » off, and listed in the menu', () => {
    expect(useAppStore.getState().settings.cycleTracking).toBeUndefined();
    render(
      <MemoryRouter initialEntries={['/moyennes']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Moyennes' })).toBeInTheDocument();
    expect(document.title).toBe('Moyennes · Dashboard Cours');
    expect(within(screen.getByRole('navigation', { name: 'Navigation principale' })).getByRole('link', { name: 'Moyennes' })).toHaveAttribute('href', '/moyennes');
  });

  it('shows the general average big, with the period it covers', () => {
    renderPage();
    // Maths: (14 × 2 + 12 × 3) / 5 = 12,8 (the only subject with grades).
    const card = screen.getByRole('region', { name: /Moyenne générale/ });
    expect(card).toHaveTextContent('12,8/20');
    expect(card).toHaveTextContent('Du 05/10 au 20/11 · 2 notes');
  });

  it('tells the mark to get at the next test (14 coef 2 and 12 coef 3, objective 14, coef 3 → 16)', () => {
    renderPage();
    const card = screen.getByRole('region', { name: 'Note à viser' });
    fireEvent.change(within(card).getByLabelText('Matière du simulateur'), { target: { value: 'maths' } });
    fireEvent.change(within(card).getByLabelText('Coef. du prochain contrôle'), { target: { value: '3' } });
    expect(within(card).getByTestId('target-result')).toHaveTextContent('16/20');
    expect(within(card).getByText(/Avec tes 2 notes/)).toBeInTheDocument();
  });

  it('says plainly when it is impossible, when it is already assured, and what to aim for without any mark', () => {
    renderPage();
    const card = screen.getByRole('region', { name: 'Note à viser' });
    const result = within(card).getByTestId('target-result');
    // Maths at 12,8 with an objective of 20 and a small test: (20 × 6 − 64) / 1 = 56.
    fireEvent.change(within(card).getByLabelText('Objectif (sur 20)'), { target: { value: '20' } });
    expect(result).toHaveTextContent('Impossible au prochain contrôle seul : il faudrait 56.');
    fireEvent.change(within(card).getByLabelText('Objectif (sur 20)'), { target: { value: '10' } });
    expect(result).toHaveTextContent('Objectif déjà assuré');
    // Anglais has no mark: the objective itself.
    fireEvent.change(within(card).getByLabelText('Matière du simulateur'), { target: { value: 'anglais' } });
    fireEvent.change(within(card).getByLabelText('Objectif (sur 20)'), { target: { value: '14,5' } });
    expect(result).toHaveTextContent('14,5/20');
    expect(within(card).getByText(/Pas encore de note dans cette matière/)).toBeInTheDocument();
    // A wrong objective is refused instead of calculated.
    fireEvent.change(within(card).getByLabelText('Objectif (sur 20)'), { target: { value: '25' } });
    expect(within(card).getByRole('alert')).toHaveTextContent('Un objectif de 0 à 20');
  });

  it('draws the curve of the average of a subject, with a text that sums it up', () => {
    renderPage();
    const chart = screen.getByRole('img', { name: /Moyenne de Mathématiques après chaque note : 2 notes, de 14 le 05\/10 à 12,8 le 20\/11/ });
    expect(chart.querySelectorAll('circle')).toHaveLength(2);
    expect(chart.querySelectorAll('polyline')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Matière de la courbe'), { target: { value: 'anglais' } });
    expect(screen.queryByRole('img', { name: /Moyenne de/ })).toBeNull();
    expect(screen.getByText('Pas encore de note dans cette matière.')).toBeInTheDocument();
  });

  it('asks for subjects first when there are none, without the simulator, the curve or the bac', () => {
    useAppStore.setState({ ...createEmptyData(), past: [] });
    renderPage();
    expect(screen.getByText('Ajoute d’abord tes matières')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Note à viser' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Réglages du bac/ })).toBeNull();
  });
});
