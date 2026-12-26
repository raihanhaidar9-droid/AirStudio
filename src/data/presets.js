export const SYNTH_PRESETS = {
  classic: { label: 'Classic Synth', waveform: 'sawtooth', attack: 0.01, decay: 0.2, sustain: 0.6, release: 0.5, filter: 2400 },
  pad: { label: 'Soft Pad', waveform: 'triangle', attack: 0.6, decay: 0.5, sustain: 0.85, release: 1.8, filter: 1400 },
  lead: { label: 'Lead Synth', waveform: 'square', attack: 0.005, decay: 0.1, sustain: 0.5, release: 0.2, filter: 5200 },
};

export const DEFAULT_SOUND = {
  acoustic: { reverb: 0.25, delay: 0, attack: 0.005, release: 1, sustain: 0.6, character: 0.6 },
  electric: { reverb: 0.2, delay: 0.15, attack: 0.005, release: 0.6, sustain: 0.6, mode: 'clean', gain: 0.5, distortion: 0.5 },
  piano: { reverb: 0.2, delay: 0, attack: 0.001, release: 1.2, sustain: 0.7, brightness: 0.7 },
  synth: { reverb: 0.3, delay: 0.2, preset: 'classic', ...SYNTH_PRESETS.classic },
};

export const DEFAULT_TRACKING = {
  sensitivity: 0.5, smoothing: 0.4, area: 1, mirror: true, hands: 1,
  debounce: 70, pinchRetrigger: true, calibration: null,
};

export const DEFAULT_SETTINGS = {
  instrument: 'acoustic', presetId: 'default', volume: 0.8, sound: DEFAULT_SOUND, tracking: DEFAULT_TRACKING,
};
