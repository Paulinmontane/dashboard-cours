import { motion, type HTMLMotionProps } from 'framer-motion';
import { itemVariants } from './motion';
import { cardBaseClass, cardToneClasses, type CardTone } from './styles';

type Props = HTMLMotionProps<'section'> & {
  /** No inner padding, for cards made of full-width rows. */
  flush?: boolean;
  tone?: CardTone;
  /** Clickable card: its border darkens a little under the pointer (nothing moves, nothing glows). */
  interactive?: boolean;
};

/** Card of the design system: white paper on cream, or one warm step up on true black. */
export function Card({ className = '', flush = false, tone = 'default', interactive = false, ...rest }: Props) {
  return (
    <motion.section
      variants={itemVariants}
      className={`${cardBaseClass} ${cardToneClasses[tone]} ${interactive ? 'fx-press hover:border-border-strong/50' : ''} ${flush ? 'overflow-hidden' : 'p-5 sm:p-6'} ${className}`}
      {...rest}
    />
  );
}
