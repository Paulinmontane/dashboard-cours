// « Moyennes » : le simulateur « note à viser » et la courbe de la moyenne d'une matière.
// Fonctions pures, sans React ni horloge. Les règles de moyenne restent dans `../tracking/tracking.ts`.
import type { Subject } from '../../lib/schemas';

/** Une note déjà ramenée sur 20, avec son coefficient. */
export type ScoredItem = { grade: number; coef: number };

/**
 * Note à obtenir au prochain contrôle pour atteindre `objective` de moyenne :
 * (objectif × (somme des coef + coef du contrôle) − somme(note × coef)) ÷ coef du contrôle.
 * Sans note, c'est l'objectif lui-même. Null si le coefficient du contrôle n'est pas un nombre positif.
 * Le résultat peut dépasser 20 (impossible) ou être ≤ 0 (déjà assuré) : `targetVerdict` le dit.
 */
export function targetGrade(items: readonly ScoredItem[], objective: number, nextCoef: number): number | null {
  if (!Number.isFinite(objective) || !Number.isFinite(nextCoef) || nextCoef <= 0) return null;
  const coefs = items.reduce((sum, item) => sum + item.coef, 0);
  const points = items.reduce((sum, item) => sum + item.grade * item.coef, 0);
  return (objective * (coefs + nextCoef) - points) / nextCoef;
}

export type TargetVerdict = { kind: 'assured' } | { kind: 'impossible'; needed: number } | { kind: 'needed'; needed: number };

/** Ce que la note à viser veut dire : déjà assuré (≤ 0), impossible au prochain contrôle seul (> 20), ou à obtenir. */
export function targetVerdict(needed: number): TargetVerdict {
  if (needed <= 0) return { kind: 'assured' };
  if (needed > 20 + 1e-9) return { kind: 'impossible', needed };
  return { kind: 'needed', needed };
}

export type CurveInput = { date: string; grade: number; coef: number; title?: string };
export type CurvePoint = { date: string; title?: string; grade: number; average: number };

/** Moyenne cumulée de la matière après chaque note, de la plus ancienne à la plus récente (notes sur 20). */
export function averageCurve(items: readonly CurveInput[]): CurvePoint[] {
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
  let coefs = 0;
  let points = 0;
  return sorted.map((item) => {
    coefs += item.coef;
    points += item.grade * item.coef;
    return {
      date: item.date,
      ...(item.title ? { title: item.title } : {}),
      grade: item.grade,
      average: coefs > 0 ? points / coefs : 0,
    };
  });
}

export type PlotBox = { width: number; height: number; left: number; right: number; top: number; bottom: number };

/** Position (en unités du dessin) de chaque point de la courbe : réparti sur la largeur, l'axe va de 0 à 20. */
export function plotPoints(averages: readonly number[], box: PlotBox): { x: number; y: number }[] {
  const innerWidth = box.width - box.left - box.right;
  const innerHeight = box.height - box.top - box.bottom;
  return averages.map((average, index) => {
    const clamped = Math.min(20, Math.max(0, average));
    return {
      x: box.left + (averages.length === 1 ? innerWidth / 2 : (innerWidth * index) / (averages.length - 1)),
      y: box.top + innerHeight * (1 - clamped / 20),
    };
  });
}

/** Matière de départ d'une carte : celle choisie si elle existe encore, sinon la première qui a une note, sinon la première. */
export function startSubject(chosen: string | undefined, subjects: readonly Subject[], withGrades: ReadonlySet<string>): string {
  if (chosen && subjects.some((s) => s.id === chosen)) return chosen;
  return (subjects.find((s) => withGrades.has(s.id)) ?? subjects[0])?.id ?? '';
}
