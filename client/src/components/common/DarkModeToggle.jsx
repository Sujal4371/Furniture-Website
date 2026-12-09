import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Moon, Sun } from 'lucide-react';
import { setColorScheme } from '../../redux/slices/uiSlice';

export default function DarkModeToggle() {
  const dispatch = useDispatch();
  const colorScheme = useSelector((s) => s.ui.colorScheme);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);

    const onStorage = (e) => {
      if (e.key === 'smf_color_scheme') {
        dispatch(setColorScheme(e.newValue || 'light dark'));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [dispatch]);

  const effectiveDark =
    colorScheme === 'dark' || (colorScheme === 'light dark' && systemDark);

  const handleToggle = () => {
    const target = effectiveDark ? 'light' : 'dark';
    const systemScheme = systemDark ? 'dark' : 'light';
    // Revert to system ('light dark') if target matches OS preference
    dispatch(setColorScheme(target === systemScheme ? 'light dark' : target));
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={effectiveDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={effectiveDark}
      className="p-2 rounded-full border border-[var(--border-subtle)] hover:bg-[var(--bg-cream)] text-[var(--text-primary)] transition-colors"
    >
      {effectiveDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
