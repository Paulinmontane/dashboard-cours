import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_NAME_KEY } from '../../lib/firstName';
import { resetStore } from '../../test/store';
import { WelcomeScreen } from './WelcomeScreen';
import { greetingOfVisit, resetGreetingOfVisit, useWelcome, visitFirstName } from './welcome';

describe('welcome screen « Bonjour Paulin »', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetStore();
    resetGreetingOfVisit();
    localStorage.removeItem(FIRST_NAME_KEY);
    useWelcome.setState({ done: false });
  });

  afterEach(() => {
    vi.useRealTimers();
    useWelcome.setState({ done: true });
    window.history.replaceState(null, '', '/');
  });

  it('starts over in the tests, so that no screen is hidden behind it', () => {
    expect(useWelcome.getInitialState().done).toBe(true);
  });

  it('greets Paulin by default, then ends by itself after 3 seconds', () => {
    render(<WelcomeScreen />);
    const overlay = screen.getByTestId('welcome-screen');
    expect(overlay).toHaveTextContent(/Paulin/);
    expect(overlay).toHaveTextContent(greetingOfVisit([]).subtitle);
    act(() => vi.advanceTimersByTime(2900));
    expect(useWelcome.getState().done).toBe(false);
    act(() => vi.advanceTimersByTime(200));
    expect(useWelcome.getState().done).toBe(true);
  });

  it('is skipped by a key or a click', () => {
    render(<WelcomeScreen />);
    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => vi.advanceTimersByTime(250));
    expect(useWelcome.getState().done).toBe(true);

    useWelcome.setState({ done: false });
    render(<WelcomeScreen />);
    fireEvent.pointerDown(window);
    act(() => vi.advanceTimersByTime(250));
    expect(useWelcome.getState().done).toBe(true);
  });

  it('draws the greeting once per visit', () => {
    const first = greetingOfVisit([]);
    for (let i = 0; i < 10; i++) expect(greetingOfVisit([])).toBe(first);
  });

  it('takes the first name from the settings, or from a ?nom= link for this visit only', () => {
    localStorage.setItem(FIRST_NAME_KEY, 'Romain');
    expect(visitFirstName()).toBe('Romain');
    window.history.replaceState(null, '', '/?nom=gabriel#/');
    expect(visitFirstName()).toBe('Gabriel');
    expect(localStorage.getItem(FIRST_NAME_KEY)).toBe('Romain');
    expect(greetingOfVisit([]).title).toContain('Gabriel');
  });
});
