// Strings shared by every animated widget (the step controls and footer).
// Each widget spreads these into its own ES/EN dictionaries:
//   readonly t = injectText({ ...COMMON_ES, ... }, { ...COMMON_EN, ... });

export const COMMON_ES = {
  play: 'Reproducir',
  pause: 'Pausa',
  replay: 'Repetir',
  reset: 'Reiniciar',
  autoPlay: 'Auto',
  autoPause: 'Pausa',
  speed: 'Velocidad',
  mode: 'Modo',
  prevStep: 'Paso anterior',
  nextStep: 'Paso siguiente',
  goToStep: (i: number) => `Ir al paso ${i}`,
  end: 'fin',
  /** decimal separator of the speeds (0,5×) */
  decimal: ',',
};

export const COMMON_EN: typeof COMMON_ES = {
  play: 'Play',
  pause: 'Pause',
  replay: 'Replay',
  reset: 'Reset',
  autoPlay: 'Auto',
  autoPause: 'Pause',
  speed: 'Speed',
  mode: 'Mode',
  prevStep: 'Previous step',
  nextStep: 'Next step',
  goToStep: (i) => `Go to step ${i}`,
  end: 'end',
  decimal: '.',
};

/** the play/pause/replay label for a stepped widget */
export function playLabel(c: typeof COMMON_ES, playing: boolean, finished: boolean): string {
  return playing ? c.pause : finished ? c.replay : c.play;
}
