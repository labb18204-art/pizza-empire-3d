import * as THREE from 'three';
import { BRANCH_THEMES, BranchTheme } from '../types/game';

export type MoodEmojiKey =
  | 'pizza'
  | 'wait'
  | 'impatient'
  | 'happy'
  | 'star'
  | 'angry'
  | 'disgust'
  | 'dirty'
  | 'vipCrown'
  | 'vipHappy'
  | 'thiefSneak'
  | 'thiefCaught';

export interface ProceduralTextures {
  floorTiles: THREE.CanvasTexture;
  wingFloorTiles: THREE.CanvasTexture;
  cobblestone: THREE.CanvasTexture;
  brickOven: THREE.CanvasTexture;
  gingham: THREE.CanvasTexture;
  woodGrain: THREE.CanvasTexture;
  awningStripe: THREE.CanvasTexture;
  pizzeriaSign: THREE.CanvasTexture;
  pizzaBoxTop: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  emojiSprites: Record<MoodEmojiKey, THREE.CanvasTexture>;
  disposeAll: () => void;
}

function configureTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createEmojiSpriteTexture(emoji: string, bgColor: string, borderColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(64, 58, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = borderColor;
  ctx.beginPath();
  ctx.moveTo(52, 100);
  ctx.lineTo(76, 100);
  ctx.lineTo(64, 118);
  ctx.closePath();
  ctx.fill();

  ctx.font = '56px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 60);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function redrawFloorPadCanvas(
  canvas: HTMLCanvasElement,
  label: string,
  remainingCost: number,
  progress01: number,
  canAfford: boolean
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = canAfford ? 'rgba(22, 163, 74, 0.26)' : 'rgba(30, 41, 59, 0.5)';
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 28);
  ctx.fill();

  if (progress01 > 0.005) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 28, 24);
    ctx.clip();
    ctx.fillStyle = 'rgba(34, 197, 94, 0.6)';
    ctx.fillRect(14, h - 14 - (h - 28) * progress01, w - 28, (h - 28) * progress01);
    ctx.restore();
  }

  ctx.strokeStyle = canAfford ? '#4ADE80' : '#FBBF24';
  ctx.lineWidth = 10;
  ctx.setLineDash([22, 12]);
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, 24);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#FFFBEB';
  ctx.font = 'bold 32px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h * 0.36, w - 36);

  ctx.fillStyle = canAfford ? '#86EFAC' : '#FDE047';
  ctx.font = 'bold 46px "JetBrains Mono", monospace';
  ctx.fillText(`$${Math.ceil(remainingCost)}`, w / 2, h * 0.68);
}

export function redrawOvenRingCanvas(
  canvas: HTMLCanvasElement,
  progress01: number,
  phase: 'idle' | 'baking' | 'ready' | 'warning' | 'burned'
): void {
  const ctx = canvas.getContext('2d')!;
  const size = canvas.width;
  const half = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(20, 15, 12, 0.85)';
  ctx.beginPath();
  ctx.arc(half, half, half - 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(half, half, half - 18, 0, Math.PI * 2);
  ctx.stroke();

  if (phase !== 'idle') {
    const ringColor =
      phase === 'baking'
        ? '#FB923C'
        : phase === 'ready'
          ? '#22C55E'
          : phase === 'warning'
            ? '#EF4444'
            : '#52525B';

    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const start = -Math.PI / 2;
    ctx.arc(half, half, half - 18, start, start + Math.PI * 2 * Math.max(0.04, progress01));
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '46px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  const icon =
    phase === 'idle'
      ? '🔥'
      : phase === 'baking'
        ? '🍕'
        : phase === 'ready'
          ? '✨'
          : phase === 'warning'
            ? '⚠️'
            : '💀';
  ctx.fillText(icon, half, half + 2);
}

function drawCeramicFloorCanvas(theme: BranchTheme): HTMLCanvasElement {
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 256;
  floorCanvas.height = 256;
  const fCtx = floorCanvas.getContext('2d')!;
  const tile = 128;

  // Grout background
  fCtx.fillStyle = '#B8AA98';
  fCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      const isCream = (x + y) % 2 === 0;
      const px = x * tile + 4;
      const py = y * tile + 4;
      const sz = tile - 8;

      fCtx.fillStyle = isCream ? theme.floorLight : theme.floorAccent;
      fCtx.beginPath();
      fCtx.roundRect(px, py, sz, sz, 6);
      fCtx.fill();

      // Inner bevel highlight for crisp tile read
      fCtx.strokeStyle = isCream ? 'rgba(255,255,255,0.45)' : 'rgba(255,240,220,0.22)';
      fCtx.lineWidth = 3;
      fCtx.strokeRect(px + 5, py + 5, sz - 10, sz - 10);

      // Subtle corner shadow
      fCtx.fillStyle = 'rgba(0,0,0,0.05)';
      fCtx.fillRect(px + 4, py + sz - 10, sz - 8, 6);
    }
  }
  return floorCanvas;
}

export function createProceduralTextures(
  maxAnisotropy: number,
  theme: BranchTheme = BRANCH_THEMES[0]
): ProceduralTextures {
  const created: THREE.Texture[] = [];

  // 1. Clean Grouted Ceramic Floor (Main Hall & Wing)
  const floorCanvas = drawCeramicFloorCanvas(theme);
  const floorTiles = configureTexture(new THREE.CanvasTexture(floorCanvas), maxAnisotropy, 10, 8, true);
  created.push(floorTiles);

  const wingFloorTiles = configureTexture(new THREE.CanvasTexture(floorCanvas), maxAnisotropy, 5, 8, true);
  created.push(wingFloorTiles);

  // 2. Outdoor Cobblestone / Sidewalk Tile (per-branch palette)
  const cobCanvas = document.createElement('canvas');
  cobCanvas.width = 256;
  cobCanvas.height = 256;
  const cCtx = cobCanvas.getContext('2d')!;
  cCtx.fillStyle = theme.cobbleBase;
  cCtx.fillRect(0, 0, 256, 256);
  const stoneColors = theme.cobbleStones;
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      cCtx.fillStyle = stoneColors[(row * 3 + col + 4) % stoneColors.length];
      const sx = col * 64 + offset + 4;
      const sy = row * 64 + 4;
      cCtx.beginPath();
      cCtx.roundRect(sx, sy, 56, 56, 11);
      cCtx.fill();
      cCtx.strokeStyle = 'rgba(255,255,255,0.22)';
      cCtx.lineWidth = 2;
      cCtx.stroke();
    }
  }
  const cobblestone = configureTexture(new THREE.CanvasTexture(cobCanvas), maxAnisotropy, 12, 10, true);
  created.push(cobblestone);

  // 3. Detailed Brick Oven Masonry
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 256;
  brickCanvas.height = 256;
  const bCtx = brickCanvas.getContext('2d')!;
  bCtx.fillStyle = '#D6CCC0';
  bCtx.fillRect(0, 0, 256, 256);
  const brickPalette = ['#B84A32', '#C6573D', '#A63E28', '#CE6245', '#9C3723'];
  for (let r = 0; r < 8; r++) {
    const shift = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      const bx = c * 64 + shift + 3;
      const by = r * 32 + 3;
      bCtx.fillStyle = brickPalette[(r * 5 + c + 8) % brickPalette.length];
      bCtx.beginPath();
      bCtx.roundRect(bx, by, 58, 26, 3);
      bCtx.fill();
      bCtx.fillStyle = 'rgba(255,235,210,0.14)';
      bCtx.fillRect(bx + 2, by + 2, 54, 5);
    }
  }
  const brickOven = configureTexture(new THREE.CanvasTexture(brickCanvas), maxAnisotropy, 2, 2, true);
  created.push(brickOven);

  // 4. Woven Linen Gingham Tablecloth (theme tinted)
  const gingCanvas = document.createElement('canvas');
  gingCanvas.width = 128;
  gingCanvas.height = 128;
  const gCtx = gingCanvas.getContext('2d')!;
  gCtx.fillStyle = '#FFFDF9';
  gCtx.fillRect(0, 0, 128, 128);
  gCtx.fillStyle = theme.ginghamTint;
  gCtx.globalAlpha = 0.55;
  gCtx.fillRect(0, 0, 64, 128);
  gCtx.fillRect(0, 0, 128, 64);
  gCtx.globalAlpha = 0.92;
  gCtx.fillRect(0, 0, 64, 64);
  gCtx.globalAlpha = 0.14;
  gCtx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 128; i += 8) {
    gCtx.fillRect(i, 0, 2, 128);
    gCtx.fillRect(0, i, 128, 2);
  }
  gCtx.globalAlpha = 1.0;
  const gingham = configureTexture(new THREE.CanvasTexture(gingCanvas), maxAnisotropy, 3, 3, true);
  created.push(gingham);

  // 5. Warm Oak Wood Grain
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#9C663B';
  wCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 32; i++) {
    wCtx.fillStyle = i % 2 === 0 ? 'rgba(110, 65, 30, 0.28)' : 'rgba(194, 142, 92, 0.22)';
    wCtx.fillRect(0, i * 8, 256, 4);
  }
  // Subtle wood plank seams
  wCtx.strokeStyle = 'rgba(72, 42, 18, 0.38)';
  wCtx.lineWidth = 2;
  for (let p = 64; p < 256; p += 64) {
    wCtx.beginPath();
    wCtx.moveTo(0, p);
    wCtx.lineTo(256, p);
    wCtx.stroke();
  }
  const woodGrain = configureTexture(new THREE.CanvasTexture(woodCanvas), maxAnisotropy, 2, 1, true);
  created.push(woodGrain);

  // 6. Awning Stripe (themed)
  const awnCanvas = document.createElement('canvas');
  awnCanvas.width = 256;
  awnCanvas.height = 64;
  const aCtx = awnCanvas.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    aCtx.fillStyle = i % 2 === 0 ? theme.awningColor : '#FFF9EF';
    aCtx.fillRect(i * 32, 0, 32, 64);
  }
  const awningStripe = configureTexture(new THREE.CanvasTexture(awnCanvas), maxAnisotropy, 2, 1, true);
  created.push(awningStripe);

  // 7. Overhead Sign (themed)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#16A34A';
  sCtx.fillRect(8, 8, 165, 112);
  sCtx.fillStyle = '#FAF5EB';
  sCtx.fillRect(173, 8, 166, 112);
  sCtx.fillStyle = '#DC2626';
  sCtx.fillRect(339, 8, 165, 112);
  sCtx.fillStyle = '#2A1810';
  sCtx.beginPath();
  sCtx.roundRect(18, 18, 476, 92, 12);
  sCtx.fill();
  sCtx.strokeStyle = theme.signAccent;
  sCtx.lineWidth = 4;
  sCtx.stroke();
  sCtx.fillStyle = '#FFF7ED';
  sCtx.font = 'bold 46px Outfit, sans-serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText('PIZZA EMPIRE', 256, 66);
  const pizzeriaSign = configureTexture(new THREE.CanvasTexture(signCanvas), maxAnisotropy, 1, 1, true);
  pizzeriaSign.wrapS = THREE.ClampToEdgeWrapping;
  pizzeriaSign.wrapT = THREE.ClampToEdgeWrapping;
  created.push(pizzeriaSign);

  // 8. Pizza Box Top
  const boxCanvas = document.createElement('canvas');
  boxCanvas.width = 128;
  boxCanvas.height = 128;
  const bxCtx = boxCanvas.getContext('2d')!;
  bxCtx.fillStyle = '#F3E5CE';
  bxCtx.fillRect(0, 0, 128, 128);
  bxCtx.strokeStyle = '#DC2626';
  bxCtx.lineWidth = 6;
  bxCtx.strokeRect(10, 10, 108, 108);
  bxCtx.fillStyle = '#DC2626';
  bxCtx.beginPath();
  bxCtx.arc(64, 64, 28, 0, Math.PI * 2);
  bxCtx.fill();
  bxCtx.fillStyle = '#FACC15';
  bxCtx.beginPath();
  bxCtx.arc(64, 64, 18, 0, Math.PI * 2);
  bxCtx.fill();
  const pizzaBoxTop = configureTexture(new THREE.CanvasTexture(boxCanvas), maxAnisotropy, 1, 1, true);
  pizzaBoxTop.wrapS = THREE.ClampToEdgeWrapping;
  pizzaBoxTop.wrapT = THREE.ClampToEdgeWrapping;
  created.push(pizzaBoxTop);

  // 9. Contact Shadow
  const shadCanvas = document.createElement('canvas');
  shadCanvas.width = 128;
  shadCanvas.height = 128;
  const shCtx = shadCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(25, 15, 10, 0.55)');
  grad.addColorStop(0.55, 'rgba(25, 15, 10, 0.22)');
  grad.addColorStop(1, 'rgba(25, 15, 10, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;
  created.push(contactShadow);

  // 10. Customer Mood & Table Emoji Sprites
  const emojiSprites: Record<MoodEmojiKey, THREE.CanvasTexture> = {
    pizza: createEmojiSpriteTexture('🍕', '#FFFBEB', '#F59E0B'),
    wait: createEmojiSpriteTexture('⏳', '#FEF3C7', '#D97706'),
    impatient: createEmojiSpriteTexture('😒', '#FEE2E2', '#EF4444'),
    happy: createEmojiSpriteTexture('😍', '#DCFCE7', '#22C55E'),
    star: createEmojiSpriteTexture('⭐', '#FEF9C3', '#EAB308'),
    angry: createEmojiSpriteTexture('😡', '#FCA5A5', '#DC2626'),
    disgust: createEmojiSpriteTexture('🤢', '#D9F99D', '#65A30D'),
    dirty: createEmojiSpriteTexture('🍽️', '#F1F5F9', '#64748B'),
    vipCrown: createEmojiSpriteTexture('👑', '#FEF9C3', '#EAB308'),
    vipHappy: createEmojiSpriteTexture('🤩', '#FEF08A', '#CA8A04'),
    thiefSneak: createEmojiSpriteTexture('🦹', '#1E1B4B', '#EF4444'),
    thiefCaught: createEmojiSpriteTexture('🚨', '#450A0A', '#F87171'),
  };
  Object.values(emojiSprites).forEach((t) => created.push(t));

  return {
    floorTiles,
    wingFloorTiles,
    cobblestone,
    brickOven,
    gingham,
    woodGrain,
    awningStripe,
    pizzeriaSign,
    pizzaBoxTop,
    contactShadow,
    emojiSprites,
    disposeAll: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
