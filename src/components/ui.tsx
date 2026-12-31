import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

export function useEscapeKey(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, onClose]);
}

export function useSort<K extends string>(
  initialKey: K,
  initialDir: 'asc' | 'desc',
  defaultDirForKey: (key: K) => 'asc' | 'desc' = () => 'desc'
) {
  const [sortKey, setSortKey] = useState<K>(initialKey);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(initialDir);

  const toggleSort = (key: K) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(defaultDirForKey(key));
    }
  };

  return { sortKey, sortDir, toggleSort };
}

export function SortIcon({ active, dir }: { active: boolean; dir: 'asc' | 'desc' }) {
  if (!active) return null;
  const Icon = dir === 'desc' ? ArrowDown : ArrowUp;
  return <Icon className="ml-1 inline h-3 w-3 text-sky-400" />;
}
