import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { Layout } from '../../app/Layout';
import { useThemeStore } from '../../ui/useTheme';
import { makeChapter, makeSubject } from '../../test/fixtures';
import { resetStore } from '../../test/store';

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function renderApp() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="*" element={<Where />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const open = () => fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
const field = () => screen.getByRole('combobox');

describe('command palette', () => {
  beforeEach(() => {
    resetStore({
      subjects: [makeSubject({ id: 'maths', name: 'Mathématiques' })],
      chapters: [makeChapter({ id: 'c1', subjectId: 'maths', number: 4, title: 'Dérivation' })],
    });
    useThemeStore.getState().setPreference('light');
  });

  it('opens with Ctrl+K, focuses the field and closes with Escape', () => {
    renderApp();
    expect(screen.queryByRole('dialog', { name: 'Palette de commandes' })).toBeNull();
    open();
    expect(screen.getByRole('dialog', { name: 'Palette de commandes' })).toBeInTheDocument();
    expect(field()).toHaveFocus();
    fireEvent.keyDown(field(), { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Palette de commandes' })).toBeNull();
  });

  it('also opens with Cmd+K and toggles', () => {
    renderApp();
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    open();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens from the search buttons', () => {
    renderApp();
    fireEvent.click(screen.getAllByRole('button', { name: 'Rechercher' })[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('finds a chapter without accents, and goes there with Enter', () => {
    renderApp();
    open();
    fireEvent.change(field(), { target: { value: 'derivation' } });
    expect(screen.getByRole('option', { name: /Ch4 – Dérivation/ })).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(screen.getByTestId('where')).toHaveTextContent('/chapitres/c1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('moves with the arrows and wraps around', () => {
    renderApp();
    open();
    const options = () => screen.getAllByRole('option');
    expect(options()[0]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(options()[1]).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(field(), { key: 'ArrowUp' });
    fireEvent.keyDown(field(), { key: 'ArrowUp' });
    expect(options()[options().length - 1]).toHaveAttribute('aria-selected', 'true');
  });

  it('goes to a page with the mouse', () => {
    renderApp();
    open();
    fireEvent.click(screen.getByRole('option', { name: 'Moyennes' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/moyennes');
  });

  it('runs an action that changes the theme', () => {
    renderApp();
    open();
    fireEvent.change(field(), { target: { value: 'sombre' } });
    fireEvent.click(screen.getByRole('option', { name: 'Thème sombre' }));
    expect(useThemeStore.getState().preference).toBe('dark');
  });

  it('keeps the focus in the field on Tab, and closes on a press outside', () => {
    renderApp();
    open();
    fireEvent.keyDown(field(), { key: 'Tab' });
    expect(field()).toHaveFocus();
    fireEvent.pointerDown(screen.getByTestId('command-backdrop'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says when nothing matches', () => {
    renderApp();
    open();
    fireEvent.change(field(), { target: { value: 'zzzzqq' } });
    expect(screen.getByText('Aucun résultat.')).toBeInTheDocument();
  });
});
