/** Bips produits par l'appli (aucun fichier son) */
export function beep(times = 2): void {
  try {
    const ctx = new AudioContext()
    for (let i = 0; i < times; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const at = ctx.currentTime + i * 0.35
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.2, at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.25)
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 0.25)
    }
    setTimeout(() => void ctx.close(), times * 350 + 200)
  } catch {
    // Pas de sortie audio : le minuteur reste affiché
  }
}
