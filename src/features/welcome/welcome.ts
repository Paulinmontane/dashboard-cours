// The welcome of each opening of the site (V3, Paulin's document): one greeting drawn per visit, shared by the
// welcome screen and the header of the main view, and a flag telling when the welcome screen is over.
import { create } from 'zustand';
import { todayLocal } from '../../lib/dates';
import { firstNameFromUrl, readFirstName } from '../../lib/firstName';
import type { Deadline } from '../../lib/schemas';
import { contextLine, pickGreeting, type Greeting } from './greetings';

let visitGreeting: Greeting | null = null;

/** The first name of this visit: a `?nom=` link first (this visit only), else the settings, else Paulin. */
export function visitFirstName(): string {
  if (typeof window !== 'undefined') {
    const fromUrl = firstNameFromUrl(window.location);
    if (fromUrl) return fromUrl;
  }
  return readFirstName();
}

/** The greeting of this opening of the site: drawn once, then the same everywhere until the page is reloaded. */
export function greetingOfVisit(deadlines: readonly Deadline[], now: Date = new Date()): Greeting {
  if (!visitGreeting) {
    const hour = now.getHours();
    visitGreeting = pickGreeting(hour, visitFirstName(), Math.random(), contextLine(deadlines, todayLocal(now), hour));
  }
  return visitGreeting;
}

/** Draws a new greeting next time (the first name changed, or a test). */
export function resetGreetingOfVisit(): void {
  visitGreeting = null;
}

type WelcomeState = {
  /** The welcome screen is over (or was never shown): the header shows the greeting. */
  done: boolean;
  finish: () => void;
};

/** The welcome screen plays once per page load, never in the tests (they start with it over). */
export const useWelcome = create<WelcomeState>((set) => ({
  done: import.meta.env.MODE === 'test',
  finish: () => set({ done: true }),
}));
