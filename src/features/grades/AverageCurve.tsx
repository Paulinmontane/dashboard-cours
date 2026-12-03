import { useState } from 'react';
import { Card } from '../../ui/Card';
import type { Subject } from '../../lib/schemas';
import { countedGrades, dayMonth, formatDecimal, on20, type GradeItem } from '../tracking/tracking';
import { SubjectSelect } from './SubjectSelect';
import { averageCurve, plotPoints, startSubject, type PlotBox } from './simulator';

/** Drawing units: the SVG scales to the width of the card, its text with it. */
const BOX: PlotBox = { width: 320, height: 170, left: 30, right: 14, top: 12, bottom: 26 };
const AXIS = [0, 10, 20] as const;

// Ink and hairline from the theme variables: no color of its own, light and dark follow the theme.
const INK = 'rgb(var(--c-primary))';
const HAIRLINE = 'rgb(var(--c-border))';
const MUTED = 'rgb(var(--c-muted))';

/**
 * Evolution of the average of one subject: the running average after each grade, as a thin ink line with discreet
 * points on a light 0 to 20 axis. Hand-made SVG, static (flat colors, no animation).
 */
export function AverageCurve({ subjects, items }: { subjects: readonly Subject[]; items: readonly GradeItem[] }) {
  const counted = countedGrades(items);
  const [chosen, setChosen] = useState<string>();
  const subjectId = startSubject(chosen, subjects, new Set(counted.map((item) => item.subjectId)));
  const subject = subjects.find((s) => s.id === subjectId);
  const curve = averageCurve(counted.filter((item) => item.subjectId === subjectId).map((item) => ({ date: item.date, grade: on20(item.grade), coef: item.coef, title: item.title })));
  const points = plotPoints(
    curve.map((p) => p.average),
    BOX,
  );
  const first = curve[0];
  const last = curve[curve.length - 1];
  const summary =
    first && last
      ? `Moyenne de ${subject?.name ?? 'la matière'} après chaque note : ${curve.length} note${curve.length > 1 ? 's' : ''}, de ${formatDecimal(first.average)} le ${dayMonth(first.date)} à ${formatDecimal(last.average)} le ${dayMonth(last.date)}, sur 20.`
      : '';
  const bottom = BOX.height - BOX.bottom;

  return (
    <Card aria-labelledby="curve-title">
      <h2 id="curve-title" className="text-heading text-brand">
        Évolution de la moyenne
      </h2>
      <p className="mt-0.5 text-caption text-muted">Ta moyenne dans la matière après chaque note, sur 20.</p>
      <SubjectSelect id="curve-subject" label="Matière de la courbe" subjects={subjects} value={subjectId} onChange={setChosen} className="mt-4 sm:max-w-xs" />

      {curve.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Pas encore de note dans cette matière.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${BOX.width} ${BOX.height}`} role="img" aria-label={summary} className="mt-4 h-auto w-full max-w-lg" fill="none">
            {AXIS.map((value) => {
              const y = BOX.top + (BOX.height - BOX.top - BOX.bottom) * (1 - value / 20);
              return (
                <g key={value} aria-hidden="true">
                  <line x1={BOX.left} x2={BOX.width - BOX.right} y1={y} y2={y} stroke={HAIRLINE} strokeWidth={1} />
                  <text x={BOX.left - 6} y={y + 3.5} textAnchor="end" fontSize={10} fill={MUTED} style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {value}
                  </text>
                </g>
              );
            })}
            <g aria-hidden="true">
              {points.length > 1 && (
                <polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
              )}
              {points.map((p, index) => (
                <circle key={`${curve[index]!.date}-${index}`} cx={p.x} cy={p.y} r={2.5} fill={INK} />
              ))}
              <text x={BOX.left} y={bottom + 16} textAnchor="start" fontSize={10} fill={MUTED} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {dayMonth(first!.date)}
              </text>
              {curve.length > 1 && (
                <text x={BOX.width - BOX.right} y={bottom + 16} textAnchor="end" fontSize={10} fill={MUTED} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {dayMonth(last!.date)}
                </text>
              )}
              <text
                x={Math.min(points[points.length - 1]!.x, BOX.width - BOX.right - 12)}
                y={points[points.length - 1]!.y - 8}
                textAnchor="middle"
                fontSize={11}
                fontWeight={500}
                fill={INK}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatDecimal(last!.average)}
              </text>
            </g>
          </svg>
          {/* Same sentence as the label of the drawing: shown for the eyes, hidden from screen readers so it is not read twice. */}
          <p className="mt-2 text-caption tabular-nums text-muted" aria-hidden="true">
            {summary}
          </p>
        </>
      )}
    </Card>
  );
}
