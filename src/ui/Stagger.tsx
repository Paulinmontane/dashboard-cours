import { motion, type HTMLMotionProps } from 'framer-motion';
import { indexedItemVariants, itemVariants, pageVariants } from './motion';

/** Page wrapper: the screen fades in once when it appears (no cascade, see `pageVariants`). */
export function Stagger(props: HTMLMotionProps<'div'>) {
  return <motion.div initial="hidden" animate="show" variants={pageVariants} {...props} />;
}

type ItemProps = HTMLMotionProps<'div'> & {
  /** Position in a long list (kept for compatibility: there is no delay any more). */
  index?: number;
};

/** One block of a page (static). */
export function StaggerItem({ index, ...rest }: ItemProps) {
  if (index === undefined) return <motion.div variants={itemVariants} {...rest} />;
  return <motion.div variants={indexedItemVariants} custom={index} initial="hidden" animate="show" {...rest} />;
}
