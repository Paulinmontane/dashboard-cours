import type { HTMLAttributes } from 'react';

type Props = HTMLAttributes<HTMLSpanElement> & {
  /** Kept for compatibility: the text no longer pops in when it changes. */
  popKey?: string | number;
};

/** Countdown text (J-4…). V3 design: it is simply written, in tabular figures. */
export function Pop(props: Props) {
  const rest: HTMLAttributes<HTMLSpanElement> = { ...props };
  delete (rest as Props).popKey;
  return <span {...rest} style={{ display: 'inline-block', ...props.style }} />;
}
