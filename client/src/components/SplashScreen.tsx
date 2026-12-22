import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass } from 'lucide-react';

export default function SplashScreen() {
  const isTestEnv = import.meta.env.MODE === 'test';
  const [visible, setVisible] = useState(!isTestEnv && !sessionStorage.getItem('ww_splash_shown'));

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => {
      sessionStorage.setItem('ww_splash_shown', '1');
      setVisible(false);
    }, 650);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#123B5D] text-white"
          aria-label="Loading WanderWise AI"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="flex flex-col items-center"
          >
            <div className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-white/15 shadow-xl backdrop-blur-md">
              <Compass className="h-11 w-11 text-[#20B8A9]" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight">
              WanderWise <span className="text-[#20B8A9]">AI</span>
            </h1>
            <p className="mt-1 text-xs font-medium tracking-wider text-teal-200 uppercase">
              Smart Travel Companion
            </p>
            <div className="mt-6 h-1 w-32 overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
                className="h-full w-1/2 rounded-full bg-[#20B8A9]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
