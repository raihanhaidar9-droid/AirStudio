import { CHORDS, getChord } from './chords.js';

export const MAX_CHORDS = 16;
export const DEFAULT_PRESET = { id: 'default', name: '12 Chord Dasar', chords: CHORDS.map((c) => c.id), builtIn: true };

// Data localStorage bisa rusak atau dari versi lain: ambil hanya yang valid.
export const cleanPresets = (list) => list
  .filter((p) => p && typeof p.id === 'string' && Array.isArray(p.chords))
  .map((p) => ({ id: p.id, name: String(p.name || 'Preset'), chords: [...new Set(p.chords.filter(getChord))].slice(0, MAX_CHORDS) }));

// Preset kosong tidak bisa dipakai di roda: jatuh ke preset default.
export const resolvePreset = (presets, id) => presets.find((p) => p.id === id && p.chords.length) || DEFAULT_PRESET;
