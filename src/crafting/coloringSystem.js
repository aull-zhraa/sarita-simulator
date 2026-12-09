export const SARITA_PALETTE = [
  {
    id: 'toraja_red',
    name: 'Merah Bata Alami (Litak / Kesumba)',
    hex: '#9e2a22',
    meaning: 'Melambangkan keberanian, darah kehidupan, dan semangat persaudaraan.'
  },
  {
    id: 'toraja_black',
    name: 'Hitam Arang Kayu (Lotong)',
    hex: '#1e1815',
    meaning: 'Melambangkan keteguhan hati, kebijaksanaan, dan kedalaman spiritual.'
  },
  {
    id: 'toraja_yellow',
    name: 'Kuning Kunyit & Tanah Oker (Mariri)',
    hex: '#d49a35',
    meaning: 'Melambangkan keluhuran budi, kemuliaan, dan anugerah kehidupan.'
  },
  {
    id: 'toraja_white',
    name: 'Putih Kapur & Kapas Alami (Busa)',
    hex: '#f3ead8',
    meaning: 'Melambangkan kesucian niat, ketulusan, dan kejujuran.'
  }
];

export const TRADITIONAL_SARITA_COLORS = SARITA_PALETTE;

export const COLOR_ZONES = [
  {
    id: 'base',
    name: 'Bidang Dasar Kain',
    defaultHex: '#f3ead8'
  },
  {
    id: 'primary_motif',
    name: 'Garis Utama Motif Sarita',
    defaultHex: '#9e2a22'
  },
  {
    id: 'accent_motif',
    name: 'Isian & Aksen Motif',
    defaultHex: '#d49a35'
  },
  {
    id: 'border',
    name: 'Bingkai Tepi Kain',
    defaultHex: '#1e1815'
  }
];

export class ColoringSystem {
  constructor() {
    this.palette = SARITA_PALETTE;
    this.zones = COLOR_ZONES;
    this.selectedColorId = this.palette[0].id;
    this.zoneColors = {
      base: '#f3ead8',
      primary_motif: '#9e2a22',
      accent_motif: '#d49a35',
      border: '#1e1815'
    };
    this.dyeApplied = false;
  }

  getPalette() {
    return this.palette;
  }

  getZones() {
    return this.zones;
  }

  selectColor(colorId) {
    const found = this.palette.find((c) => c.id === colorId);
    if (found) {
      this.selectedColorId = found.id;
    }
    return this.getSelectedColor();
  }

  setZoneColor(zoneId, hexColor) {
    if (zoneId in this.zoneColors) {
      this.zoneColors[zoneId] = hexColor;
    }
    return this.zoneColors;
  }

  getZoneColors() {
    return { ...this.zoneColors };
  }

  getSelectedColor() {
    return this.palette.find((c) => c.id === this.selectedColorId) || this.palette[0];
  }

  applyDye() {
    this.dyeApplied = true;
    return this.getSelectedColor();
  }

  reset() {
    this.dyeApplied = false;
    this.zoneColors = {
      base: '#f3ead8',
      primary_motif: '#9e2a22',
      accent_motif: '#d49a35',
      border: '#1e1815'
    };
  }
}

export default ColoringSystem;