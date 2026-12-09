import { SARITA_MOTIFS } from '../config/motifData.js';

export class MotifSystem {
  constructor() {
    this.motifs = SARITA_MOTIFS.map((m) => ({
      ...m,
      normalizedId: m.id.replace(/-/g, '_')
    }));
    this.selectedMotifId = this.motifs[1]?.id || this.motifs[0]?.id || 'pa-tedong';
    this.repeatCount = 4;
    this.patternScale = 1.0;
    this.patternApplied = false;
  }

  getAllMotifs() {
    return this.motifs;
  }

  selectMotif(motifId) {
    if (!motifId) return this.getSelectedMotif();
    const targetNorm = motifId.replace(/-/g, '_');
    const found = this.motifs.find(
      (m) => m.id === motifId || m.normalizedId === targetNorm
    );
    if (found) {
      this.selectedMotifId = found.id;
    }
    return this.getSelectedMotif();
  }

  getSelectedMotif() {
    return (
      this.motifs.find((m) => m.id === this.selectedMotifId) ||
      this.motifs[0] || {
        id: 'pa-tedong',
        normalizedId: 'pa_tedong',
        name: "Pa'tedong",
        category: 'Motif Fauna',
        culturalMeaning:
          'Kerbau (tedong) melambangkan kemakmuran dan penghormatan adat dalam budaya Toraja.'
      }
    );
  }

  setRepeatCount(count) {
    this.repeatCount = Math.max(2, Math.min(7, Number(count) || 4));
    return this.repeatCount;
  }

  setPatternScale(scale) {
    this.patternScale = Math.max(0.75, Math.min(1.3, Number(scale) || 1.0));
    return this.patternScale;
  }

  applyPattern() {
    this.patternApplied = true;
    return this.getSelectedMotif();
  }

  reset() {
    this.selectedMotifId = this.motifs[1]?.id || 'pa-tedong';
    this.repeatCount = 4;
    this.patternScale = 1.0;
    this.patternApplied = false;
  }
}

export default MotifSystem;
