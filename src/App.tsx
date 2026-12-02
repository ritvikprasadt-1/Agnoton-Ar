import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Shell } from './components/Shell';
import { Orb } from './components/Orb';
import { Activity } from './pages/Activity';
import { Canvas } from './pages/Canvas';
import { Chat } from './pages/Chat';
import { Doctor } from './pages/Doctor';
import { Home } from './pages/Home';
import { Memory } from './pages/Memory';
import { Onboarding } from './pages/Onboarding';
import { Settings } from './pages/Settings';
import { Tasks } from './pages/Tasks';

/** Branded launch: the core ignites, then the app resolves out of black. */
function Launch({ onDone }: { onDone: () => void }) {
  const reduced =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.dataset.motion === 'reduced');

  useEffect(() => {
    const t = window.setTimeout(onDone, reduced ? 220 : 1250);
    return () => window.clearTimeout(t);
  }, [onDone, reduced]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        display: 'grid',
        placeItems: 'center',
        background: 'var(--bg)',
      }}
      aria-label="Agnoton is starting"
      role="status"
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}
      >
        <Orb size={112} state="acting" />
        <div
          style={{
            fontFamily: 'var(--font-display)',
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
            fontSize: '0.7rem',
            color: 'var(--accent)',
          }}
        >
          Agnoton
        </div>
      </motion.div>
    </motion.div>
  );
}

export function App() {
  const [launching, setLaunching] = useState(true);
  const location = useLocation();

  return (
    <>
      <AnimatePresence>{launching && <Launch onDone={() => setLaunching(false)} />}</AnimatePresence>
      <Routes location={location}>
        <Route path="/welcome" element={<Onboarding />} />
        <Route element={<Shell />}>
          <Route path="/" element={<Home />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/canvas" element={<Canvas />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/memory" element={<Memory />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/doctor" element={<Doctor />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}
