// Scheduler lookahead: menjadwalkan event pada jam audio, tahan terhadap jitter UI.
export function createScheduler({ now, stepSeconds, onStep, lookahead = 0.12, interval = 25 }) {
  let timer = null;
  let next = 0;
  let step = 0;
  const tick = () => {
    while (next < now() + lookahead) {
      if (onStep(step, next) === false) return stop();
      next += stepSeconds();
      step += 1;
    }
    return undefined;
  };
  function stop() { clearInterval(timer); timer = null; }
  return {
    start() { stop(); step = 0; next = now() + 0.06; timer = setInterval(tick, interval); tick(); },
    stop,
    get running() { return timer !== null; },
  };
}
