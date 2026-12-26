import { useEffect, useState } from 'react';
import { load, save } from '../services/storage.js';

export function usePersistentState(key, fallback) {
  const [value, setValue] = useState(() => load(key, fallback));
  useEffect(() => { save(key, value); }, [key, value]);
  return [value, setValue];
}
