export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface DistrictGeoPoint {
  department: string;
  province: string;
  district: string;
  lat: number;
  lon: number;
}

export const PERU_DISTRICT_CENTROIDS: DistrictGeoPoint[] = [
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'TRUJILLO', lat: -8.1116, lon: -79.0287 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'VICTOR LARCO HERRERA', lat: -8.1319, lon: -79.0439 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'HUANCHACO', lat: -8.0794, lon: -79.1208 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'LA ESPERANZA', lat: -8.0772, lon: -79.0436 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'EL PORVENIR', lat: -8.0819, lon: -79.0086 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'FLORENCIA DE MORA', lat: -8.0858, lon: -79.0233 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'MOCHE', lat: -8.1711, lon: -79.0092 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'SALAVERRY', lat: -8.2217, lon: -78.9764 },
  { department: 'LA LIBERTAD', province: 'TRUJILLO', district: 'LAREDO', lat: -8.0897, lon: -78.9608 },
  { department: 'LA LIBERTAD', province: 'PACASMAYO', district: 'PACASMAYO', lat: -7.4006, lon: -79.5714 },
  { department: 'LA LIBERTAD', province: 'PACASMAYO', district: 'SAN PEDRO DE LLOC', lat: -7.4289, lon: -79.5042 },
  { department: 'LA LIBERTAD', province: 'CHEPEN', district: 'CHEPEN', lat: -7.2269, lon: -79.4292 },
  { department: 'LA LIBERTAD', province: 'ASCOPE', district: 'CHOCOPE', lat: -7.7914, lon: -79.2217 },
  { department: 'LIMA', province: 'LIMA', district: 'LIMA', lat: -12.0464, lon: -77.0428 },
  { department: 'LIMA', province: 'LIMA', district: 'MIRAFLORES', lat: -12.1111, lon: -77.0316 },
  { department: 'LIMA', province: 'LIMA', district: 'SAN ISIDRO', lat: -12.0977, lon: -77.0365 },
  { department: 'LIMA', province: 'LIMA', district: 'SURCO', lat: -12.1453, lon: -76.9911 },
  { department: 'LIMA', province: 'LIMA', district: 'SAN JUAN DE LURIGANCHO', lat: -11.9822, lon: -76.9997 },
  { department: 'LIMA', province: 'LIMA', district: 'COMAS', lat: -11.9333, lon: -77.0458 },
  { department: 'LIMA', province: 'LIMA', district: 'CHOSICA', lat: -11.9431, lon: -76.7094 },
  { department: 'CALLAO', province: 'CALLAO', district: 'CALLAO', lat: -12.0566, lon: -77.1181 },
  { department: 'PIURA', province: 'PIURA', district: 'PIURA', lat: -5.1945, lon: -80.6328 },
  { department: 'PIURA', province: 'PIURA', district: 'CASTILLA', lat: -5.1833, lon: -80.6167 },
  { department: 'PIURA', province: 'SULLANA', district: 'SULLANA', lat: -4.9039, lon: -80.6853 },
  { department: 'LAMBAYEQUE', province: 'CHICLAYO', district: 'CHICLAYO', lat: -6.7714, lon: -79.8409 },
  { department: 'LAMBAYEQUE', province: 'LAMBAYEQUE', district: 'LAMBAYEQUE', lat: -6.7011, lon: -79.9061 },
  { department: 'ANCASH', province: 'SANTA', district: 'CHIMBOTE', lat: -9.0745, lon: -78.5936 },
  { department: 'ANCASH', province: 'HUARAZ', district: 'HUARAZ', lat: -9.5278, lon: -77.5278 },
  { department: 'AREQUIPA', province: 'AREQUIPA', district: 'AREQUIPA', lat: -16.409, lon: -71.5375 },
  { department: 'CUSCO', province: 'CUSCO', district: 'CUSCO', lat: -13.5319, lon: -71.9675 },
  { department: 'JUNIN', province: 'HUANCAYO', district: 'HUANCAYO', lat: -12.0651, lon: -75.2049 },
  { department: 'ICA', province: 'ICA', district: 'ICA', lat: -14.0678, lon: -75.7286 },
  { department: 'LORETO', province: 'MAYNAS', district: 'IQUITOS', lat: -3.7437, lon: -73.2516 },
  { department: 'TACNA', province: 'TACNA', district: 'TACNA', lat: -18.0066, lon: -70.2463 },
];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return r * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistanceKm(km: number): string {
  if (!Number.isFinite(km) || km < 0) return '';
  if (km < 1) return `A ${Math.max(50, Math.round(km * 1000))} m`;
  return `A ${km.toFixed(1)} km`;
}

export const formatDistance = formatDistanceKm;

export function inferDistrictFromCoords(
  lat: number,
  lon: number,
): { department: string; province: string; district: string; distanceKm: number } | null {
  let best: DistrictGeoPoint | null = null;
  let bestDist = Infinity;
  for (const item of PERU_DISTRICT_CENTROIDS) {
    const d = haversineKm(lat, lon, item.lat, item.lon);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  if (!best || bestDist > 5) return null;
  return {
    department: best.department,
    province: best.province,
    district: best.district,
    distanceKm: bestDist,
  };
}

export function autoDetectTerritory(lat: number, lon: number, zoneStore?: unknown): string {
  const match = inferDistrictFromCoords(lat, lon);
  if (!match) return 'sin distrito confirmado';
  const z = zoneStore as {
    selectDepartment?: (d: string) => void;
    selectProvince?: (p: string) => void;
    selectDistrict?: (dist: string) => void;
    setZone?: (d: string, p: string, dist: string) => void;
  } | undefined;
  try {
    z?.selectDepartment?.(match.department);
    z?.selectProvince?.(match.province);
    z?.selectDistrict?.(match.district);
    z?.setZone?.(match.department, match.province, match.district);
  } catch {
    // Ignorar si el store usa otro método
  }
  return `${match.department} / ${match.province} / ${match.district}`;
}

export class SosWhistle {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private active = false;

  start(onPhase?: (phase: string) => void): void {
    if (this.active || typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.active = true;

    const pulse = () => {
      if (!this.ctx || !this.active) return;
      onPhase?.('Emitiendo señal 3000 Hz');
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3000, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.45, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
      setTimeout(() => {
        if (this.active) onPhase?.('Pausa breve');
      }, 580);
    };

    pulse();
    this.timer = setInterval(pulse, 950);
  }

  stop(): void {
    this.active = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

interface QrVersionSpec {
  ver: number;
  size: number;
  cap: number;
  data: number;
  ec: number;
  blocks: number[];
  align: number[];
}

const QR_VERSIONS: QrVersionSpec[] = [
  { ver: 1, size: 21, cap: 17, data: 19, ec: 7, blocks: [19], align: [] },
  { ver: 2, size: 25, cap: 32, data: 34, ec: 10, blocks: [34], align: [6, 18] },
  { ver: 3, size: 29, cap: 53, data: 55, ec: 15, blocks: [55], align: [6, 22] },
  { ver: 4, size: 33, cap: 78, data: 80, ec: 20, blocks: [80], align: [6, 26] },
  { ver: 5, size: 37, cap: 106, data: 108, ec: 26, blocks: [108], align: [6, 30] },
  { ver: 6, size: 41, cap: 134, data: 136, ec: 18, blocks: [68, 68], align: [6, 34] },
  { ver: 7, size: 45, cap: 154, data: 156, ec: 20, blocks: [78, 78], align: [6, 22, 38] },
  { ver: 8, size: 49, cap: 192, data: 194, ec: 24, blocks: [97, 97], align: [6, 24, 42] },
  { ver: 9, size: 53, cap: 230, data: 232, ec: 30, blocks: [116, 116], align: [6, 26, 46] },
  { ver: 10, size: 57, cap: 271, data: 274, ec: 18, blocks: [68, 68, 69, 69], align: [6, 28, 50] },
];

function gfMul(a: number, b: number): number {
  let r = 0;
  let x = a;
  let y = b;
  while (y > 0) {
    if (y & 1) r ^= x;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
    y >>= 1;
  }
  return r;
}

function rsGen(deg: number): number[] {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    let p2 = 1;
    for (let k = 0; k < i; k++) p2 = gfMul(p2, 2);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], p2);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], ecLen: number): number[] {
  const gen = rsGen(ecLen);
  const rem = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.shift();
    rem.push(0);
    for (let j = 0; j < ecLen; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

function computeVersionBits(ver: number): number {
  let rem = ver;
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
  }
  return (ver << 12) | rem;
}

export function buildQrMatrix(text: string): boolean[][] {
  const encoder = new TextEncoder();
  let raw = Array.from(encoder.encode(text));
  let spec = QR_VERSIONS.find((v) => raw.length <= v.cap);
  if (!spec) {
    spec = QR_VERSIONS[QR_VERSIONS.length - 1];
    raw = raw.slice(0, spec.cap);
  }

  const cciBits = spec.ver >= 10 ? 16 : 8;
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4);
  pushBits(raw.length, cciBits);
  for (const b of raw) pushBits(b, 8);

  const capBits = spec.data * 8;
  pushBits(0, Math.min(4, capBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const cw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bits[i + b];
    cw.push(val);
  }
  const pads = [0xec, 0x11];
  while (cw.length < spec.data) {
    cw.push(pads[cw.length % 2]);
  }

  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const blen of spec.blocks) {
    const blk = cw.slice(offset, offset + blen);
    offset += blen;
    dataBlocks.push(blk);
    ecBlocks.push(rsRemainder(blk, spec.ec));
  }

  const codewords: number[] = [];
  const maxD = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxD; i++) {
    for (const b of dataBlocks) {
      if (i < b.length) codewords.push(b[i]);
    }
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const b of ecBlocks) {
      codewords.push(b[i]);
    }
  }

  const size = spec.size;
  const mods: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const func: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      mods[r][c] = dark;
      func[r][c] = true;
    }
  };

  const drawFinder = (r: number, c: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) {
          const inCore = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark =
            inCore &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFn(rr, cc, dark);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  const centers = spec.align;
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === centers.length - 1) || (i === centers.length - 1 && j === 0)) {
        continue;
      }
      const r = centers[i];
      const c = centers[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFn(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  setFn(size - 8, 8, true);

  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      setFn(8, i, false);
      setFn(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
    setFn(size - 1 - i, 8, false);
  }

  if (spec.ver >= 7) {
    const vbits = computeVersionBits(spec.ver);
    for (let i = 0; i < 18; i++) {
      const bit = ((vbits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFn(a, b, bit);
      setFn(b, a, bit);
    }
  }

  const allBits: number[] = [];
  for (const byte of codewords) {
    for (let b = 7; b >= 0; b--) allBits.push((byte >> b) & 1);
  }

  let bitIdx = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = up ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!func[r][c]) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          const mask = (r + c) % 2 === 0 ? 1 : 0;
          mods[r][c] = (bit ^ mask) === 1;
        }
      }
    }
    up = !up;
  }

  const fmt = 0x77c4;
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >> (14 - i)) & 1) === 1;
    if (i < 6) setFn(8, i, bit);
    else if (i < 8) setFn(8, i + 1, bit);
    else setFn(8, size - 15 + i, bit);

    if (i < 8) setFn(size - 1 - i, 8, bit);
    else if (i < 9) setFn(15 - i, 8, bit);
    else setFn(14 - i, 8, bit);
  }

  return mods;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawQrOnCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  boxX: number,
  boxY: number,
  boxSize: number,
  dark = '#11212B',
  light = '#FFFFFF',
): void {
  const matrix = buildQrMatrix(text);
  const n = matrix.length;
  const quiet = 2;
  const total = n + quiet * 2;
  const cell = boxSize / total;

  ctx.fillStyle = light;
  ctx.fillRect(boxX, boxY, boxSize, boxSize);

  ctx.fillStyle = dark;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          Math.floor(boxX + (c + quiet) * cell),
          Math.floor(boxY + (r + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }
}

const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startPx: number,
  minPx: number,
  weight = '600',
  family = FONT_STACK,
): number {
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  ctx.font = `${weight} ${size}px ${family}`;
  return size;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        let clipped = word;
        while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        lines.push(`${clipped}…`);
        current = '';
      }
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export type SosQrMode = 'vcard' | 'gps';

export interface SosLockscreenOptions {
  zoneLabel: string;
  fullName?: string;
  dni?: string;
  bloodType?: string;
  iceName?: string;
  icePhone?: string;
  medicalNotes?: string;
  addressRef?: string;
  coordsText?: string;
  publicIp?: string;
  nearestHealth: string;
  nearestPolice: string;
  utilityHint?: string;
  qrUrl: string;
  qrMode?: SosQrMode;
}

export function buildEmergencyQrPayload(opts: {
  territoryLabel: string;
  fullName?: string;
  dni?: string;
  bloodType?: string;
  iceName?: string;
  icePhone?: string;
  medicalNotes?: string;
  addressRef?: string;
  coordsText?: string;
  publicIp?: string;
  mapsUrl: string;
  qrMode?: SosQrMode;
}): string {
  if (opts.qrMode === 'gps') {
    return opts.mapsUrl;
  }

  const clean = (val?: string) => (val ?? '').replace(/[\r\n;]/g, ' ').replace(/\s+/g, ' ').trim();
  const fullName = clean(opts.fullName);
  const dni = clean(opts.dni);
  const blood = clean(opts.bloodType);
  const iceName = clean(opts.iceName);
  const icePhone = clean(opts.icePhone).replace(/[^+\d]/g, '');
  const notes = clean(opts.medicalNotes);
  const addressRef = clean(opts.addressRef);
  const coordsText = clean(opts.coordsText);
  const publicIp = clean(opts.publicIp);
  const territory = clean(opts.territoryLabel);

  const fn = fullName ? `SOS ${fullName}` : `SOS AUXILIO ${territory || 'PERU'}`;
  const noteParts: string[] = [];
  if (dni) noteParts.push(`DNI ${dni}`);
  if (blood && blood !== 'No sé') noteParts.push(`Sangre ${blood}`);
  if (iceName) noteParts.push(`Familiar: ${iceName}`);
  if (addressRef) noteParts.push(`Dir/Ref: ${addressRef}`);
  if (coordsText) noteParts.push(`GPS: ${coordsText}`);
  if (publicIp) noteParts.push(`IP: ${publicIp}`);
  if (notes) noteParts.push(`Medico: ${notes}`);
  if (territory) noteParts.push(territory);

  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${fn.slice(0, 48)}`];
  if (icePhone) {
    lines.push(`TEL;TYPE=CELL,ICE:${icePhone}`);
  }
  if (noteParts.length > 0) {
    lines.push(`NOTE:${noteParts.join(' | ')}`);
  }
  lines.push(`URL:${opts.mapsUrl}`);
  lines.push('END:VCARD');

  const vcard = lines.join('\n');
  if (new TextEncoder().encode(vcard).length <= 280) {
    return vcard;
  }
  return opts.mapsUrl;
}

export function buildSosLockscreenDataUrl(opts: SosLockscreenOptions): string {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const outerX = 60;
  const cardW = 960;
  const innerX = 100;
  const innerMaxW = 880;

  ctx.fillStyle = '#0F1A22';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#B33A2E';
  drawRoundedRect(ctx, outerX, 55, cardW, 175, 24);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  fitText(ctx, 'TARJETA DE EMERGENCIA SOS', innerMaxW, 48, 32, '800');
  ctx.fillText('TARJETA DE EMERGENCIA SOS', innerX, 130);

  ctx.fillStyle = '#F7DFDC';
  const subtitle = 'Cari-Dad · PREVENCIÓN E INFORMACIÓN PERÚ';
  fitText(ctx, subtitle, innerMaxW, 24, 17, '600');
  ctx.fillText(subtitle, innerX, 182);

  const fullName = (opts.fullName ?? '').trim();
  const dni = (opts.dni ?? '').trim();
  const blood = (opts.bloodType ?? '').trim();
  const iceName = (opts.iceName ?? '').trim();
  const icePhone = (opts.icePhone ?? '').trim();
  const medicalNotes = (opts.medicalNotes ?? '').trim();
  const addressRef = (opts.addressRef ?? '').trim();
  const coordsText = (opts.coordsText ?? '').trim();
  const publicIp = (opts.publicIp ?? '').trim();

  const hasIdentity = Boolean(fullName || dni);
  const hasMedical = Boolean(medicalNotes);

  let card1H = 265;
  if (hasIdentity) card1H += 44;
  if (hasMedical) card1H += 56;

  const card1Y = 250;
  ctx.fillStyle = '#162632';
  drawRoundedRect(ctx, outerX, card1Y, cardW, card1H, 22);
  ctx.fill();

  let cursorY = card1Y + 44;
  ctx.fillStyle = '#77B5D9';
  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillText('UBICACIÓN, REFERENCIA Y DATOS DE EMERGENCIA', innerX, cursorY);

  cursorY += 42;
  ctx.fillStyle = '#FFFFFF';
  const territory = opts.zoneLabel.toUpperCase();
  fitText(ctx, territory, innerMaxW, 34, 21, '800');
  ctx.fillText(territory, innerX, cursorY);

  cursorY += 38;
  ctx.fillStyle = '#9ED0EC';
  const locParts: string[] = [];
  if (addressRef) locParts.push(`Ref: ${addressRef}`);
  if (coordsText) locParts.push(`GPS: ${coordsText}`);
  if (publicIp) locParts.push(`IP: ${publicIp}`);
  const locLine = locParts.length > 0 ? locParts.join(' · ') : `Enlace: ${opts.qrUrl}`;
  fitText(ctx, locLine, innerMaxW, 23, 16, '600');
  ctx.fillText(locLine, innerX, cursorY);

  if (hasIdentity) {
    cursorY += 42;
    const idParts: string[] = [];
    if (fullName) idParts.push(`TITULAR: ${fullName.toUpperCase()}`);
    if (dni) idParts.push(`DNI: ${dni}`);
    const idLine = idParts.join(' · ');
    ctx.fillStyle = '#E5F2FA';
    fitText(ctx, idLine, innerMaxW, 25, 18, '700');
    ctx.fillText(idLine, innerX, cursorY);
  }

  cursorY += 42;
  ctx.fillStyle = '#E5B53B';
  const bloodLine = `GRUPO SANGUÍNEO: ${blood || 'Por confirmar'}`;
  fitText(ctx, bloodLine, innerMaxW, 26, 19, '700');
  ctx.fillText(bloodLine, innerX, cursorY);

  cursorY += 40;
  ctx.fillStyle = '#D8E4EC';
  let iceLine = 'CONTACTO FAMILIAR (ICE): Configurar en Prevención Perú';
  if (iceName && icePhone) {
    iceLine = `CONTACTO FAMILIAR (ICE): ${iceName} (${icePhone})`;
  } else if (icePhone) {
    iceLine = `CONTACTO FAMILIAR (ICE): ${icePhone}`;
  } else if (iceName) {
    iceLine = `CONTACTO FAMILIAR (ICE): ${iceName}`;
  }
  fitText(ctx, iceLine, innerMaxW, 24, 18, '600');
  ctx.fillText(iceLine, innerX, cursorY);

  if (hasMedical) {
    cursorY += 18;
    ctx.fillStyle = '#2B1F21';
    drawRoundedRect(ctx, innerX, cursorY, innerMaxW, 46, 12);
    ctx.fill();

    ctx.fillStyle = '#F7C2B9';
    const medLine = `ALERTA MÉDICA / SEGURO: ${medicalNotes}`;
    fitText(ctx, medLine, innerMaxW - 24, 22, 16, '700');
    ctx.fillText(medLine, innerX + 12, cursorY + 30);
  }

  const card2Y = card1Y + card1H + 22;
  const card2H = 420;
  ctx.fillStyle = '#162632';
  drawRoundedRect(ctx, outerX, card2Y, cardW, card2H, 22);
  ctx.fill();

  let y2 = card2Y + 48;
  ctx.fillStyle = '#E5B53B';
  const auxHeader = 'LÍNEAS NACIONALES DE EMERGENCIA';
  fitText(ctx, auxHeader, innerMaxW, 26, 19, '800');
  ctx.fillText(auxHeader, innerX, y2);

  const utilityLine =
    opts.utilityHint && opts.utilityHint.trim().length > 0
      ? `• ${opts.utilityHint.trim()}`
      : '• 0800-1-0027 Hidrandina · (044) 480555 Sedalib';

  const emergencyLines = [
    `• Salud: ${opts.nearestHealth}`,
    `• Seguridad: ${opts.nearestPolice}`,
    '• 105 Policía Nacional (PNP) · 116 Bomberos',
    '• 106 Ambulancia SAMU · 115 Defensa Civil INDECI',
    utilityLine,
  ];

  ctx.fillStyle = '#FFFFFF';
  for (const line of emergencyLines) {
    y2 += 64;
    fitText(ctx, line, innerMaxW, 24, 16, '600');
    ctx.fillText(line, innerX, y2);
  }

  const card3Y = card2Y + card2H + 22;
  const card3H = 440;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, outerX, card3Y, cardW, card3H, 22);
  ctx.fill();

  const qrSize = 340;
  const qrX = 95;
  const qrY = card3Y + 50;
  drawQrOnCanvas(ctx, opts.qrUrl, qrX, qrY, qrSize, '#11212B', '#FFFFFF');

  const textX = qrX + qrSize + 36;
  const textMaxW = outerX + cardW - textX - 32;

  ctx.fillStyle = '#11212B';
  const qrHeading = 'ESCANEA EN CASO DE AUXILIO';
  fitText(ctx, qrHeading, textMaxW, 29, 18, '800');
  ctx.fillText(qrHeading, textX, card3Y + 92);

  const isVcard = (opts.qrMode ?? 'vcard') === 'vcard';
  ctx.fillStyle = '#1F5C8B';
  const modeTag = isVcard ? 'FICHA VCARD · GPS OPCIONAL' : 'QR RÁPIDO: RUTA GPS MAPS';
  fitText(ctx, modeTag, textMaxW, 20, 15, '800');
  ctx.fillText(modeTag, textX, card3Y + 130);

  ctx.fillStyle = '#334856';
  ctx.font = `500 21px ${FONT_STACK}`;
  const desc = isVcard
    ? 'La ficha puede contener datos personales y ubicación. Cuida quién accede a ella.'
    : 'Abre directamente en Google Maps la ubicación GPS o ruta de salud del titular de este teléfono.';
  const descLines = wrapLines(ctx, desc, textMaxW, 4);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, textX, card3Y + 178 + idx * 32);
  });

  ctx.fillStyle = '#B33A2E';
  const privacyText = 'Datos guardados solo en tu dispositivo.';
  fitText(ctx, privacyText, textMaxW, 21, 15, '700');
  ctx.fillText(privacyText, textX, card3Y + 365);

  return canvas.toDataURL('image/png');
}

export interface VerifiedDonationOptions {
  orgName: string;
  legalName?: string;
  ruc?: string;
  channelLabel?: string;
  accountValue?: string;
  yapePlin?: string;
  bankAccount?: string;
  cci?: string;
  officialUrl?: string;
  territoryLabel?: string;
  referenceNote?: string;
  qrPayload?: string;
  url?: string;
}

export function buildVerifiedDonationDataUrl(opts: VerifiedDonationOptions): string {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const outerX = 60;
  const cardW = 960;
  const innerX = 100;
  const innerMaxW = 880;
  const orgTitle = opts.orgName || opts.legalName || 'Organización Oficial Verificada';
  const subLabel = opts.ruc
    ? `RUC ${opts.ruc}${opts.territoryLabel ? ' · ' + opts.territoryLabel : ''}`
    : opts.legalName || opts.territoryLabel || 'Canal oficial verificado · Perú';

  const accountSummaryParts: string[] = [];
  if (opts.yapePlin) accountSummaryParts.push(`Yape/Plin: ${opts.yapePlin}`);
  if (opts.bankAccount) accountSummaryParts.push(`Cuenta: ${opts.bankAccount}`);
  if (opts.cci) accountSummaryParts.push(`CCI: ${opts.cci}`);
  const summaryText =
    accountSummaryParts.join(' · ') ||
    opts.accountValue ||
    opts.officialUrl ||
    opts.url ||
    'Canal verificado';

  const qrData =
    opts.qrPayload ||
    opts.officialUrl ||
    opts.url ||
    `${orgTitle} · ${summaryText}`;

  ctx.fillStyle = '#F6F4EF';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#1D3557';
  drawRoundedRect(ctx, outerX, 60, cardW, 210, 26);
  ctx.fill();

  ctx.fillStyle = '#9BE0B8';
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText('CARI-DAD · ENLACE INFORMATIVO', innerX, 118);

  ctx.fillStyle = '#FFFFFF';
  fitText(ctx, orgTitle, innerMaxW, 42, 24, '800');
  ctx.fillText(orgTitle, innerX, 178);

  ctx.fillStyle = '#D7E3F0';
  fitText(ctx, subLabel, innerMaxW, 26, 18, '600');
  ctx.fillText(subLabel, innerX, 228);

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, outerX, 300, cardW, 560, 26);
  ctx.fill();

  drawQrOnCanvas(ctx, qrData, 340, 345, 400, '#11212B', '#FFFFFF');

  ctx.fillStyle = '#1D3557';
  fitText(ctx, opts.channelLabel || 'PORTAL DE LA ENTIDAD', innerMaxW, 28, 20, '800');
  ctx.fillText(opts.channelLabel || 'PORTAL DE LA ENTIDAD', innerX, 810);

  ctx.fillStyle = '#11212B';
  fitText(ctx, summaryText, innerMaxW, 28, 17, '700');
  ctx.fillText(summaryText, innerX, 850);

  ctx.fillStyle = '#EBF3FA';
  drawRoundedRect(ctx, outerX, 890, cardW, 380, 26);
  ctx.fill();

  ctx.fillStyle = '#1D3557';
  ctx.font = `800 28px ${FONT_STACK}`;
  ctx.fillText('VERIFICACIÓN ANTI-ESTAFA ANTES DE TRANSFERIR', innerX, 955);

  const checks = [
    `1. Confirma los datos del destinatario en el portal de la entidad.` ,
    '2. Cari-Dad no recibe ni intermedia dinero; la transferencia es directa.',
    `3. Revisa la campaña y su vigencia antes de aportar.`,
    '4. Conserva tu constancia bancaria oficial emitida por tu entidad.',
  ];
  ctx.fillStyle = '#223645';
  checks.forEach((line, idx) => {
    fitText(ctx, line, innerMaxW, 25, 17, '500');
    ctx.fillText(line, innerX, 1020 + idx * 58);
  });

  return canvas.toDataURL('image/png');
}

