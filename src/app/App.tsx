import { HashRouter } from 'react-router';
import { MotionConfig } from 'framer-motion';
import { AppRoutes } from './AppRoutes';
import { AuthGate } from '../features/auth/AuthGate';

export function App() {
  return (
    // Animations are skipped when the system asks for reduced motion.
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <AuthGate>
          <AppRoutes />
        </AuthGate>
      </HashRouter>
    </MotionConfig>
  );
}
