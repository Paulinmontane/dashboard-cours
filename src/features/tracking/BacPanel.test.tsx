// Bac of the « Moyennes » page (P2-M27, was a tab of « Cycle et suivi »): projection from the grades, a known mark typed with a French comma,
// the settings (maths expertes brings the total to 102, trimesters).
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyData } from '../../store/data';
import { useAppStore } from '../../store/useAppStore';
import { makeGrade, makeSubject } from '../../test/fixtures';
import { DEFAULT_SETTINGS } from '../../lib/schemas';
import { todayLocal } from '../../lib/dates';
import { GradesPage } from '../grades/GradesPage';

function renderBac() {
  return render(
    <MemoryRouter initialEntries={['/moyennes']}>
      <GradesPage />
    </MemoryRouter>,
  );
}

describe('bac on the Moyennes page', () => {
  beforeEach(() => {
    localStorage.clear();
    const today = todayLocal();
    useAppStore.setState({
      ...createEmptyData(),
      subjects: [makeSubject({ id: 'pc', name: 'Physique-Chimie' }), makeSubject({ id: 'maths', name: 'Mathématiques' })],
      grades: [
        makeGrade({ id: 'n1', subjectId: 'pc', date: today, grade: { value: 14, outOf: 20 } }),
        makeGrade({ id: 'n2', subjectId: 'maths', date: today, grade: { value: 16, outOf: 20 } }),
      ],
      settings: { ...DEFAULT_SETTINGS, cycleTracking: true },
      past: [],
    });
  });

  it('projects the bac from the averages of the specialties, then from a known mark', () => {
    renderBac();
    // (14 × 16 + 16 × 16) / 32 = 15: mention bien.
    expect(screen.getByText('Mention bien')).toBeInTheDocument();
    expect(screen.getByText(/Calculée sur 32 coefficients sur 100/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Spécialité 1, coef\. 16 : 14 sur 20, moyenne actuelle/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Français écrit, coef\. 5 : pas de note/ }));
    fireEvent.change(screen.getByLabelText('Note connue (sur 20)'), { target: { value: '12,5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(useAppStore.getState().settings.bac).toEqual({ results: { 'fr-ecrit': 12.5 } });
    expect(screen.getByRole('button', { name: /Français écrit, coef\. 5 : 12,5 sur 20, note connue/ })).toBeInTheDocument();
    expect(screen.getByText(/Calculée sur 37 coefficients sur 100/)).toBeInTheDocument();
  });

  it('refuses a mark over 20', () => {
    renderBac();
    fireEvent.click(screen.getByRole('button', { name: /Philosophie, coef\. 8/ }));
    fireEvent.change(screen.getByLabelText('Note connue (sur 20)'), { target: { value: '21' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Une note de 0 à 20');
    expect(useAppStore.getState().settings.bac).toBeUndefined();
  });

  it('adds maths expertes (total 102) and keeps « Aucune » for a subject', () => {
    renderBac();
    fireEvent.click(screen.getByRole('button', { name: 'Réglages du bac' }));
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Maths expertes' }));
    fireEvent.change(within(dialog).getByLabelText('Spécialité 2'), { target: { value: '' } });
    fireEvent.change(within(dialog).getByLabelText('Découpage de l’année'), { target: { value: 'year' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    const bac = useAppStore.getState().settings.bac!;
    expect(bac.options).toEqual([expect.objectContaining({ name: 'Maths expertes', firstYear: false, finalYear: true })]);
    expect(bac.links).toEqual({ spe2: 'none' });
    expect(screen.getByText(/Calculée sur 16 coefficients sur 102/)).toBeInTheDocument();
  });
});
