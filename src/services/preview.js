// Aktifkan audio bila perlu, tunggu instrumen terpasang, lalu bunyikan tanpa ikut terekam.
export async function previewChord(audio, engine, chordId) {
  await audio.enable();
  for (let i = 0; i < 40 && !engine.getState().instrument; i += 1) await new Promise((r) => setTimeout(r, 50));
  engine.play(chordId, { source: 'preview', duration: 1.6 });
}
