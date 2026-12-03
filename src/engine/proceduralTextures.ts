import * as THREE from 'three';

const PHOTO_URLS = {
  brick: '/src/assets/images/tex_nyc_exposed_brick_1796259912969.jpg',
  hardwood: '/src/assets/images/tex_aged_hardwood_floor_1796259914904.jpg',
  persianRug: '/src/assets/images/tex_persian_cafe_rug_1796259914814.jpg',
  nycStreet: '/src/assets/images/tex_nyc_brownstone_street_1796259916473.jpg',
  velvet: '/src/assets/images/tex_vintage_velvet_fabric_1796259918971.jpg',
  artCollage: '/src/assets/images/tex_gallery_art_collage_1796259919754.jpg',
} as const;

export interface ProceduralTextureSet {
  // Photorealistic albedo + derived 512px normal & roughness maps
  brickMap: THREE.Texture;
  brickNormal: THREE.CanvasTexture;
  brickRoughness: THREE.CanvasTexture;
  hardwoodMap: THREE.Texture;
  hardwoodNormal: THREE.CanvasTexture;
  hardwoodRoughness: THREE.CanvasTexture;
  velvetMap: THREE.Texture;
  velvetNormal: THREE.CanvasTexture;
  velvetRoughness: THREE.CanvasTexture;
  persianRugMap: THREE.CanvasTexture;
  nycStreetMap: THREE.Texture;
  // Sliced photorealistic & curated gallery framed artworks
  artCafeOil: THREE.CanvasTexture;
  artJazzPoster: THREE.CanvasTexture;
  artBauhausNyc: THREE.CanvasTexture;
  artBrownstoneSketch: THREE.CanvasTexture;
  artRizziBaseball: THREE.CanvasTexture;
  artParisCafe: THREE.CanvasTexture;
  artComedyClub: THREE.CanvasTexture;
  // High-detail procedural graphics, stained glass & signage
  tiffanyShadeMap: THREE.CanvasTexture;
  serviceSignMap: THREE.CanvasTexture;
  specialsBoardMap: THREE.CanvasTexture;
  magazineSpreadMap: THREE.CanvasTexture;
  wallAoMap: THREE.CanvasTexture;
  tinCeilingMap: THREE.CanvasTexture;
  tinCeilingBump: THREE.CanvasTexture;
  wovenRugMap: THREE.CanvasTexture;
  subwayTileMap: THREE.CanvasTexture;
  subwayTileBump: THREE.CanvasTexture;
  centralPerkSignMap: THREE.CanvasTexture;
  chalkboardMenuMap: THREE.CanvasTexture;
  reservedSignMap: THREE.CanvasTexture;
  cerealBoxMaps: THREE.CanvasTexture[];
  crtScreenMap: THREE.CanvasTexture;
  tvBroadcastMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dustMoteMap: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  options: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
  } = {}
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (options.srgb !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = anisotropy;
  if (options.repeatX || options.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return tex;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes a high-resolution 512x512 Sobel tangent-space normal map AND matching PBR roughness map
 * from a photorealistic image so brick mortar, hardwood seams, and velvet pile react physically to light.
 */
function generatePbrMapsFromImage(
  img: HTMLImageElement,
  normalTex: THREE.CanvasTexture,
  roughnessTex: THREE.CanvasTexture,
  strength: number,
  roughMin: number,
  roughMax: number,
  invertRoughness = false
) {
  const size = 512;
  const [srcC, sctx] = makeCanvas(size, size);
  sctx.drawImage(img, 0, 0, size, size);
  const srcData = sctx.getImageData(0, 0, size, size).data;

  const height = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    height[i] = (srcData[o] * 0.299 + srcData[o + 1] * 0.587 + srcData[o + 2] * 0.114) / 255;
  }

  const dstN = normalTex.image as HTMLCanvasElement;
  dstN.width = size;
  dstN.height = size;
  const nctx = dstN.getContext('2d')!;
  const outN = nctx.createImageData(size, size);

  const dstR = roughnessTex.image as HTMLCanvasElement;
  dstR.width = size;
  dstR.height = size;
  const rctx = dstR.getContext('2d')!;
  const outR = rctx.createImageData(size, size);

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const c = sample(x, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      outN.data[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      outN.data[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      outN.data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      outN.data[idx + 3] = 255;

      // Derive micro-roughness from luminance + local edge gradient (grooves/mortar are rougher!)
      const edge = Math.min(1, (Math.abs(dx) + Math.abs(dy)) * 0.45);
      const baseLum = invertRoughness ? 1 - c : c;
      const rNorm = Math.min(1, Math.max(0, roughMin + (roughMax - roughMin) * (baseLum * 0.65 + edge * 0.35)));
      const rv = Math.round(rNorm * 255);
      outR.data[idx] = rv;
      outR.data[idx + 1] = rv;
      outR.data[idx + 2] = rv;
      outR.data[idx + 3] = 255;
    }
  }
  nctx.putImageData(outN, 0, 0);
  rctx.putImageData(outR, 0, 0);
  normalTex.needsUpdate = true;
  roughnessTex.needsUpdate = true;
}

function createFlatNormalTexture(
  anisotropy: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(c, anisotropy, { srgb: false, repeatX, repeatY });
}

function createFlatRoughnessTexture(
  anisotropy: number,
  repeatX: number,
  repeatY: number,
  initialGray = 180
): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = `rgb(${initialGray}, ${initialGray}, ${initialGray})`;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(c, anisotropy, { srgb: false, repeatX, repeatY });
}

function createTiffanyShadeTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 256);
  // Warm glowing leaded stained-glass Tiffany mosaic
  ctx.fillStyle = '#201812';
  ctx.fillRect(0, 0, 512, 256);
  const cols = 16;
  const rows = 7;
  const cw = 512 / cols;
  const rh = 256 / rows;
  const amberTones = ['#e5a43e', '#f0bf5d', '#d1872e', '#ecc06b', '#cf7d2b'];
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      let fill = amberTones[(r * 3 + col * 5) % amberTones.length];
      if (r === rows - 1) {
        fill = col % 2 === 0 ? '#276b4b' : '#b83227'; // Emerald & ruby lower border
      } else if (r === rows - 2 && col % 2 === 0) {
        fill = '#c9412e';
      } else if (r === 0) {
        fill = '#a86524';
      }
      ctx.fillStyle = fill;
      ctx.fillRect(col * cw + 3, r * rh + 3, cw - 6, rh - 6);
      // Subtle translucent glass highlight
      ctx.fillStyle = 'rgba(255,244,210,0.22)';
      ctx.fillRect(col * cw + 5, r * rh + 5, cw - 12, (rh - 8) * 0.4);
    }
  }
  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createServiceSignTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = '#5c1918';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#e5be73';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.strokeStyle = '#1e4a38';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 120);
  ctx.fillStyle = '#f8ecd0';
  ctx.font = 'bold 74px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SERVICE', 256, 84);
  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createSpecialsBoardTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 512);
  ctx.fillStyle = '#1d2220';
  ctx.fillRect(0, 0, 384, 512);
  ctx.strokeStyle = '#c89b52';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 348, 476);
  ctx.fillStyle = '#f2d38a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CENTRAL PERK', 192, 72);
  ctx.fillStyle = '#e85f3e';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('LIVE MUSIC TONIGHT!', 192, 118);
  ctx.strokeStyle = 'rgba(242,232,210,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 142);
  ctx.lineTo(338, 142);
  ctx.stroke();

  const lines = [
    ['HOUSE BLEND', '$1.75'],
    ['CAPPUCCINO', '$2.50'],
    ['CINNAMON SCONE', '$1.95'],
    ['BLUEBERRY MUFFIN', '$2.25'],
    ['CHAI SPICE TEA', '$2.00'],
    ['BISCOTTI', '$1.25'],
  ];
  ctx.font = '22px "Courier New", monospace';
  lines.forEach(([item, price], idx) => {
    const y = 192 + idx * 46;
    ctx.fillStyle = '#f1eadc';
    ctx.textAlign = 'left';
    ctx.fillText(item, 42, y);
    ctx.fillStyle = '#e8c47a';
    ctx.textAlign = 'right';
    ctx.fillText(price, 342, y);
  });
  ctx.fillStyle = '#8cc29e';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Open Mic 8 PM · Phoebe B.', 192, 466);
  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createRizziBaseballArt(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  // Vivid 90s NYC pop-art baseball stadium collage inspired by James Rizzi in Apartment 5A
  const sky = ctx.createLinearGradient(0, 0, 0, 220);
  sky.addColorStop(0, '#3a8ad8');
  sky.addColorStop(1, '#9cd4f5');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 384);

  // Cartoon Manhattan skyline buildings with smiling windows
  const bCols = ['#f25c47', '#f4c542', '#47b37d', '#f28b3c', '#7a63c4', '#4ba8d8'];
  for (let i = 0; i < 9; i++) {
    const bx = 14 + i * 54;
    const bh = 110 + ((i * 47) % 95);
    ctx.fillStyle = bCols[i % bCols.length];
    ctx.fillRect(bx, 220 - bh, 48, bh);
    ctx.strokeStyle = '#1b1c1f';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, 220 - bh, 48, bh);
    ctx.fillStyle = '#fff5d4';
    for (let wy = 220 - bh + 12; wy < 208; wy += 22) {
      ctx.fillRect(bx + 8, wy, 12, 12);
      ctx.fillRect(bx + 28, wy, 12, 12);
    }
  }
  // Green baseball diamond foreground
  ctx.fillStyle = '#2d9950';
  ctx.beginPath();
  ctx.moveTo(0, 218);
  ctx.lineTo(512, 218);
  ctx.lineTo(512, 384);
  ctx.lineTo(0, 384);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e0a96d';
  ctx.beginPath();
  ctx.moveTo(256, 232);
  ctx.lineTo(395, 304);
  ctx.lineTo(256, 368);
  ctx.lineTo(117, 304);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Giant pop-art baseball in upper sky
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(430, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1b1c1f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = '#d4332a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(406, 62, 26, -0.8, 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(454, 62, 26, Math.PI - 0.8, Math.PI + 0.8);
  ctx.stroke();

  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createParisCafeArt(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 512);
  ctx.fillStyle = '#e8d7b2';
  ctx.fillRect(0, 0, 384, 512);
  ctx.fillStyle = '#8f251e';
  ctx.fillRect(20, 20, 344, 472);
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(34, 34, 316, 444);

  // Vintage steaming espresso cup illustration
  ctx.fillStyle = '#1f4537';
  ctx.fillRect(50, 50, 284, 96);
  ctx.fillStyle = '#f5dfb2';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAFÉ NOIR', 192, 112);

  ctx.fillStyle = '#b93f28';
  ctx.beginPath();
  ctx.arc(192, 280, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5ebd4';
  ctx.beginPath();
  ctx.arc(192, 295, 58, 0, Math.PI);
  ctx.fill();
  ctx.fillRect(134, 250, 116, 48);
  ctx.strokeStyle = '#f5ebd4';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(254, 280, 22, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  ctx.fillStyle = '#2d231c';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('GREENWICH VILLAGE', 192, 424);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Fresh Roasted Daily', 192, 456);
  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createComedyClubArt(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(384, 512);
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 384, 512);
  ctx.strokeStyle = '#d9483b';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 348, 476);

  // Retro spotlight beam
  const beam = ctx.createRadialGradient(192, 220, 16, 192, 220, 155);
  beam.addColorStop(0, 'rgba(255, 224, 130, 0.85)');
  beam.addColorStop(1, 'rgba(20, 23, 31, 0)');
  ctx.fillStyle = beam;
  ctx.fillRect(30, 60, 324, 340);

  // Microphone silhouette
  ctx.fillStyle = '#e5ebf2';
  ctx.beginPath();
  ctx.ellipse(192, 198, 26, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(186, 234, 12, 130);
  ctx.fillRect(142, 360, 100, 12);

  ctx.fillStyle = '#f5e8cc';
  ctx.font = 'bold 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEW YORK', 192, 96);
  ctx.fillStyle = '#f0be52';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('STAND-UP LIVE', 192, 428);
  ctx.fillStyle = '#b4c2d4';
  ctx.font = '18px monospace';
  ctx.fillText('WEST 81ST · 9:00 PM', 192, 462);
  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createMagazineSpreadTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f4efe2';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#c8342b';
  ctx.fillRect(0, 0, 256, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('NEW YORKER', 128, 36);
  ctx.fillStyle = '#2d4e6b';
  ctx.fillRect(20, 68, 216, 118);
  ctx.fillStyle = '#e8b35a';
  ctx.beginPath();
  ctx.arc(128, 126, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#262320';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(20, 200 + i * 11, 216 - (i % 2) * 35, 5);
  }
  return finalizeTexture(c, anisotropy, { srgb: true });
}

function createWallAoTexture(anisotropy: number): THREE.CanvasTexture {
  // Subtle vertical architectural AO darkening near ceiling cornice and floor baseboard
  const [c, ctx] = makeCanvas(64, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#b8b8b8');
  grad.addColorStop(0.14, '#f2f2f2');
  grad.addColorStop(0.55, '#ffffff');
  grad.addColorStop(0.86, '#ececec');
  grad.addColorStop(1.0, '#b2b2b2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
  return finalizeTexture(c, anisotropy, { srgb: false });
}

function createTinCeilingTextures(anisotropy: number) {
  const [albedoC, ctx] = makeCanvas(256, 256);
  const [bumpC, bctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#4c3e33';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#6c5a49';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeStyle = '#2d231c';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 208, 208);

  bctx.strokeStyle = '#ececec';
  bctx.lineWidth = 10;
  bctx.strokeRect(10, 10, 236, 236);
  bctx.strokeStyle = '#333333';
  bctx.lineWidth = 4;
  bctx.strokeRect(26, 26, 204, 204);

  ctx.save();
  ctx.translate(128, 128);
  bctx.save();
  bctx.translate(128, 128);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#5f4e3f';
    ctx.beginPath();
    ctx.ellipse(42, 0, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    bctx.rotate(Math.PI / 4);
    bctx.fillStyle = '#d8d8d8';
    bctx.beginPath();
    bctx.ellipse(42, 0, 24, 10, 0, 0, Math.PI * 2);
    bctx.fill();
  }
  ctx.restore();
  bctx.restore();

  return {
    tinCeilingMap: finalizeTexture(albedoC, anisotropy, { srgb: true, repeatX: 8, repeatY: 7 }),
    tinCeilingBump: finalizeTexture(bumpC, anisotropy, { srgb: false, repeatX: 8, repeatY: 7 }),
  };
}

function createSubwayTileTextures(anisotropy: number) {
  const [c, ctx] = makeCanvas(256, 256);
  const [bc, bctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#c9c6be';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + off;
      const y = r * rh;
      ctx.fillStyle = r % 2 === 0 ? '#f4f2ec' : '#f1efe8';
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      bctx.fillStyle = '#ebebeb';
      bctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
    }
  }

  return {
    subwayTileMap: finalizeTexture(c, anisotropy, { srgb: true, repeatX: 3.5, repeatY: 1.5 }),
    subwayTileBump: finalizeTexture(bc, anisotropy, { srgb: false, repeatX: 3.5, repeatY: 1.5 }),
  };
}

function createWovenRugTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = '#cfc6b6';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = '#9b9182';
  ctx.lineWidth = 18;
  ctx.strokeRect(24, 24, 464, 464);

  ctx.strokeStyle = '#4c626d';
  ctx.lineWidth = 5;
  ctx.strokeRect(46, 46, 420, 420);

  for (let y = 0; y < 512; y += 5) {
    for (let x = 0; x < 512; x += 10) {
      ctx.fillStyle = (x + y) % 10 === 0 ? 'rgba(85,78,68,0.09)' : 'rgba(255,252,246,0.08)';
      ctx.fillRect(x, y, 5, 2.5);
    }
  }
  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createCentralPerkSignTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(1024, 420);
  ctx.clearRect(0, 0, 1024, 420);

  ctx.save();
  ctx.translate(512, 210);

  // Authentic arched vintage ribbon emblem (gold outer trim + deep emerald banner + red coffee accents)
  ctx.fillStyle = 'rgba(18, 66, 46, 0.92)';
  ctx.strokeStyle = '#e8bf68';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(-430, -96, 860, 192, 30);
  ctx.fill();
  ctx.stroke();

  // Inner cream decorative pinstripe
  ctx.strokeStyle = 'rgba(248, 236, 206, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-412, -78, 824, 156, 20);
  ctx.stroke();

  // Twin steaming white coffee cups with emerald/gold swirls
  [-338, 338].forEach((cx) => {
    ctx.fillStyle = '#faf0db';
    ctx.beginPath();
    ctx.roundRect(cx - 28, -10, 56, 44, [4, 4, 20, 20]);
    ctx.fill();
    ctx.strokeStyle = '#faf0db';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(cx + 28, 9, 13, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    // Saucer line
    ctx.fillStyle = '#e8bf68';
    ctx.fillRect(cx - 36, 36, 72, 5);
    // Warm steam curves
    ctx.strokeStyle = '#e8bf68';
    ctx.lineWidth = 3.2;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 12, -18);
      ctx.quadraticCurveTo(cx + s * 12 - 7, -34, cx + s * 12 + 5, -50);
      ctx.stroke();
    }
  });

  // Crimson diamond dots
  ctx.fillStyle = '#b93b2d';
  [-250, 250].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(dx, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Classic serif lettering
  ctx.fillStyle = '#faf0db';
  ctx.font = '700 74px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CENTRAL PERK', 0, -8);

  ctx.fillStyle = '#e8bf68';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('FRESH ROASTED COFFEE  ·  NEW YORK', 0, 48);
  ctx.restore();

  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createChalkboardMenuTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#1c2320';
  ctx.fillRect(0, 0, 512, 384);

  const grad = ctx.createRadialGradient(256, 192, 24, 256, 192, 270);
  grad.addColorStop(0, 'rgba(235,240,235,0.11)');
  grad.addColorStop(1, 'rgba(12,16,14,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = 'rgba(236, 224, 195, 0.52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 476, 348);

  ctx.fillStyle = '#f2e2be';
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('CENTRAL PERK MENU', 256, 62);

  ctx.fillStyle = '#d99b43';
  ctx.fillRect(92, 76, 328, 2.5);

  const items = [
    ['Espresso / Double', '$1.75 / $2.25'],
    ['Cappuccino', '$2.50'],
    ['Café Latte', '$2.75'],
    ['Mocha Velvet', '$3.00'],
    ['Fresh Blueberry Scone', '$1.95'],
    ['Biscotti & Muffins', '$2.10'],
    ['Herbal & Earl Grey Tea', '$1.65'],
  ];

  ctx.font = '500 20px sans-serif';
  items.forEach(([name, price], idx) => {
    const y = 122 + idx * 34;
    ctx.fillStyle = '#eae6dc';
    ctx.textAlign = 'left';
    ctx.fillText(name, 42, y);
    ctx.fillStyle = '#e7c37c';
    ctx.textAlign = 'right';
    ctx.fillText(price, 470, y);
  });

  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createReservedSignTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#f4ecda';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#7c2b26';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 236, 108);

  ctx.fillStyle = '#29201a';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESERVED', 128, 64);

  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createCerealBoxTextures(anisotropy: number): THREE.CanvasTexture[] {
  const configs = [
    { bg: '#e6ba28', accent: '#c72822', title: 'HONEY', sub: 'COMB CRISP' },
    { bg: '#266db0', accent: '#f3d44c', title: 'KRISP', sub: 'TOASTED RICE' },
    { bg: '#c93228', accent: '#faf0d6', title: 'KIX', sub: 'PUFFED CORN' },
    { bg: '#2c8452', accent: '#f2ca52', title: 'BRAN', sub: 'RAISIN CRUNCH' },
    { bg: '#de6b22', accent: '#1e2736', title: 'LOOPS', sub: 'FRUIT RINGS' },
    { bg: '#f2d94e', accent: '#235e9c', title: 'OATS', sub: 'TOASTED RINGS' },
    { bg: '#5a367d', accent: '#f4cd56', title: 'CHOCO', sub: 'CRISP PUFFS' },
  ];

  return configs.map((cfg) => {
    const [canvas, ctx] = makeCanvas(256, 384);
    ctx.fillStyle = cfg.bg;
    ctx.fillRect(0, 0, 256, 384);

    ctx.fillStyle = cfg.accent;
    ctx.fillRect(0, 0, 256, 48);

    // Classic burst badge behind title
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(128, 118, 108, 44, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffaf0';
    ctx.font = '800 50px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.title, 128, 128);

    ctx.fillStyle = cfg.accent;
    ctx.font = '700 19px sans-serif';
    ctx.fillText(cfg.sub, 128, 162);

    // Ceramic bowl illustration
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 258, 66, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();

    // Cereal pieces
    ctx.fillStyle = '#e8b34a';
    for (let i = 0; i < 14; i++) {
      const rx = 82 + (i % 7) * 15;
      const ry = 248 - Math.floor(i / 7) * 12;
      ctx.beginPath();
      ctx.arc(rx, ry, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(20, 18, 16, 0.28)';
    ctx.fillRect(28, 344, 200, 10);

    return finalizeTexture(canvas, anisotropy, { srgb: true });
  });
}

function createCrtScreenTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = '#8b99a8';
  ctx.fillRect(0, 0, 512, 384);

  ctx.fillStyle = '#eceff2';
  ctx.fillRect(0, 0, 512, 28);
  ctx.fillStyle = '#1d2228';
  ctx.font = '600 15px monospace';
  ctx.fillText('File   Edit   View   Special', 20, 19);

  ctx.fillStyle = '#f8f9fa';
  ctx.fillRect(40, 52, 432, 288);
  ctx.strokeStyle = '#1e242b';
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 52, 432, 288);

  ctx.fillStyle = '#d3dae2';
  ctx.fillRect(40, 52, 432, 28);
  ctx.fillStyle = '#1a1e24';
  ctx.textAlign = 'center';
  ctx.fillText('SHOW_ABOUT_NOTHING.TXT', 256, 71);

  ctx.textAlign = 'left';
  ctx.font = '500 16px monospace';
  const lines = [
    'INT. MONK’S CAFE - DAY',
    '',
    'GEORGE:',
    '  "It’s a show about nothing!"',
    '',
    'JERRY:',
    '  "Everybody’s doing something,',
    '   we’ll do nothing."',
    '',
    '  _',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 64, 114 + i * 22);
  });

  ctx.fillStyle = 'rgba(0, 10, 20, 0.08)';
  for (let y = 0; y < 384; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }

  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createTvBroadcastTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(256, 192);
  const grad = ctx.createLinearGradient(0, 0, 256, 192);
  grad.addColorStop(0, '#1d3247');
  grad.addColorStop(0.6, '#284a6b');
  grad.addColorStop(1, '#142230');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 192);

  // Subtle retro baseball diamond / evening news graphic glow
  ctx.fillStyle = '#3b7346';
  ctx.beginPath();
  ctx.ellipse(128, 145, 96, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('NY METS  ·  CH 9', 22, 34);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < 192; y += 3) {
    ctx.fillRect(0, y, 256, 1);
  }
  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createContactShadowTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.3)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(canvas, anisotropy, { srgb: false });
}

function createDustMoteTexture(anisotropy: number) {
  const [canvas, ctx] = makeCanvas(64, 64);
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 245, 220, 0.95)');
  grad.addColorStop(0.4, 'rgba(255, 232, 185, 0.35)');
  grad.addColorStop(1, 'rgba(255, 230, 180, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(canvas, anisotropy, { srgb: true });
}

function createSubtleNoiseBump(anisotropy: number, seed: number, repeat: number) {
  const [canvas, ctx] = makeCanvas(256, 256);
  const rand = mulberry32(seed);
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(114 + rand() * 34);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTexture(canvas, anisotropy, { srgb: false, repeatX: repeat, repeatY: repeat });
}

function createCroppedCanvasTexture(anisotropy: number, fallbackBg: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 384);
  ctx.fillStyle = fallbackBg;
  ctx.fillRect(0, 0, 512, 384);
  return finalizeTexture(c, anisotropy, { srgb: true });
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  const aniso = Math.min(maxAnisotropy || 1, 8);
  const loader = new THREE.TextureLoader();

  // Normal & roughness maps initialized flat and populated at 512x512 automatically once photo textures load
  const brickNormal = createFlatNormalTexture(aniso, 3.2, 1.7);
  const brickRoughness = createFlatRoughnessTexture(aniso, 3.2, 1.7, 224);
  const hardwoodNormal = createFlatNormalTexture(aniso, 3.6, 3.6);
  const hardwoodRoughness = createFlatRoughnessTexture(aniso, 3.6, 3.6, 128);
  const velvetNormal = createFlatNormalTexture(aniso, 3.0, 3.0);
  const velvetRoughness = createFlatRoughnessTexture(aniso, 3.0, 3.0, 218);

  // 1. Photorealistic Brick
  const brickMap = loader.load(PHOTO_URLS.brick, (tex) => {
    if (tex.image instanceof HTMLImageElement) {
      generatePbrMapsFromImage(tex.image, brickNormal, brickRoughness, 2.9, 0.72, 0.98, true);
    }
  });
  brickMap.colorSpace = THREE.SRGBColorSpace;
  brickMap.wrapS = THREE.RepeatWrapping;
  brickMap.wrapT = THREE.RepeatWrapping;
  brickMap.repeat.set(3.2, 1.7);
  brickMap.anisotropy = aniso;

  // 2. Photorealistic Aged Hardwood Floor
  const hardwoodMap = loader.load(PHOTO_URLS.hardwood, (tex) => {
    if (tex.image instanceof HTMLImageElement) {
      generatePbrMapsFromImage(tex.image, hardwoodNormal, hardwoodRoughness, 2.0, 0.26, 0.72, true);
    }
  });
  hardwoodMap.colorSpace = THREE.SRGBColorSpace;
  hardwoodMap.wrapS = THREE.RepeatWrapping;
  hardwoodMap.wrapT = THREE.RepeatWrapping;
  hardwoodMap.repeat.set(3.6, 3.6);
  hardwoodMap.anisotropy = aniso;

  // 3. Photorealistic Vintage Velvet Fabric
  const velvetMap = loader.load(PHOTO_URLS.velvet, (tex) => {
    if (tex.image instanceof HTMLImageElement) {
      generatePbrMapsFromImage(tex.image, velvetNormal, velvetRoughness, 1.6, 0.74, 0.96, false);
    }
  });
  velvetMap.colorSpace = THREE.SRGBColorSpace;
  velvetMap.wrapS = THREE.RepeatWrapping;
  velvetMap.wrapT = THREE.RepeatWrapping;
  velvetMap.repeat.set(3.0, 3.0);
  velvetMap.anisotropy = aniso;

  // 4. Photorealistic NYC Brownstone Streetscape Backdrop
  const nycStreetMap = loader.load(PHOTO_URLS.nycStreet);
  nycStreetMap.colorSpace = THREE.SRGBColorSpace;
  nycStreetMap.anisotropy = aniso;

  // 5. Photorealistic Persian Rug (cleanly cropped inside floor margin)
  const persianRugMap = createCroppedCanvasTexture(aniso, '#6b1e22');
  const rugImg = new Image();
  rugImg.crossOrigin = 'anonymous';
  rugImg.onload = () => {
    const c = persianRugMap.image as HTMLCanvasElement;
    c.width = 768;
    c.height = 576;
    const ctx = c.getContext('2d')!;
    const sx = rugImg.width * 0.068;
    const sy = rugImg.height * 0.072;
    const sw = rugImg.width * 0.864;
    const sh = rugImg.height * 0.856;
    ctx.drawImage(rugImg, sx, sy, sw, sh, 0, 0, c.width, c.height);
    persianRugMap.needsUpdate = true;
  };
  rugImg.src = PHOTO_URLS.persianRug;

  // 6. Photorealistic 4-Artwork Collage sliced cleanly into 4 separate gallery textures
  const artCafeOil = createCroppedCanvasTexture(aniso, '#362317');
  const artJazzPoster = createCroppedCanvasTexture(aniso, '#284a3d');
  const artBauhausNyc = createCroppedCanvasTexture(aniso, '#e8e0cf');
  const artBrownstoneSketch = createCroppedCanvasTexture(aniso, '#ded4be');

  const artImg = new Image();
  artImg.crossOrigin = 'anonymous';
  artImg.onload = () => {
    const slices: Array<{
      tex: THREE.CanvasTexture;
      x0: number;
      y0: number;
      x1: number;
      y1: number;
    }> = [
      { tex: artCafeOil, x0: 0.045, y0: 0.03, x1: 0.452, y1: 0.465 },
      { tex: artJazzPoster, x0: 0.548, y0: 0.03, x1: 0.955, y1: 0.465 },
      { tex: artBauhausNyc, x0: 0.045, y0: 0.535, x1: 0.452, y1: 0.97 },
      { tex: artBrownstoneSketch, x0: 0.548, y0: 0.535, x1: 0.955, y1: 0.97 },
    ];
    slices.forEach(({ tex, x0, y0, x1, y1 }) => {
      const c = tex.image as HTMLCanvasElement;
      c.width = 512;
      c.height = 360;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(
        artImg,
        artImg.width * x0,
        artImg.height * y0,
        artImg.width * (x1 - x0),
        artImg.height * (y1 - y0),
        0,
        0,
        c.width,
        c.height
      );
      tex.needsUpdate = true;
    });
  };
  artImg.src = PHOTO_URLS.artCollage;

  const artRizziBaseball = createRizziBaseballArt(aniso);
  const artParisCafe = createParisCafeArt(aniso);
  const artComedyClub = createComedyClubArt(aniso);
  const tiffanyShadeMap = createTiffanyShadeTexture(aniso);
  const serviceSignMap = createServiceSignTexture(aniso);
  const specialsBoardMap = createSpecialsBoardTexture(aniso);
  const magazineSpreadMap = createMagazineSpreadTexture(aniso);
  const wallAoMap = createWallAoTexture(aniso);
  const { tinCeilingMap, tinCeilingBump } = createTinCeilingTextures(aniso);
  const { subwayTileMap, subwayTileBump } = createSubwayTileTextures(aniso);
  const wovenRugMap = createWovenRugTexture(aniso);
  const centralPerkSignMap = createCentralPerkSignTexture(aniso);
  const chalkboardMenuMap = createChalkboardMenuTexture(aniso);
  const reservedSignMap = createReservedSignTexture(aniso);
  const cerealBoxMaps = createCerealBoxTextures(aniso);
  const crtScreenMap = createCrtScreenTexture(aniso);
  const tvBroadcastMap = createTvBroadcastTexture(aniso);
  const contactShadowMap = createContactShadowTexture(aniso);
  const dustMoteMap = createDustMoteTexture(aniso);
  const plasterBump = createSubtleNoiseBump(aniso, 711, 5);

  const allTextures: THREE.Texture[] = [
    brickMap,
    brickNormal,
    brickRoughness,
    hardwoodMap,
    hardwoodNormal,
    hardwoodRoughness,
    velvetMap,
    velvetNormal,
    velvetRoughness,
    persianRugMap,
    nycStreetMap,
    artCafeOil,
    artJazzPoster,
    artBauhausNyc,
    artBrownstoneSketch,
    artRizziBaseball,
    artParisCafe,
    artComedyClub,
    tiffanyShadeMap,
    serviceSignMap,
    specialsBoardMap,
    magazineSpreadMap,
    wallAoMap,
    tinCeilingMap,
    tinCeilingBump,
    wovenRugMap,
    subwayTileMap,
    subwayTileBump,
    centralPerkSignMap,
    chalkboardMenuMap,
    reservedSignMap,
    ...cerealBoxMaps,
    crtScreenMap,
    tvBroadcastMap,
    contactShadowMap,
    dustMoteMap,
    plasterBump,
  ];

  return {
    brickMap,
    brickNormal,
    brickRoughness,
    hardwoodMap,
    hardwoodNormal,
    hardwoodRoughness,
    velvetMap,
    velvetNormal,
    velvetRoughness,
    persianRugMap,
    nycStreetMap,
    artCafeOil,
    artJazzPoster,
    artBauhausNyc,
    artBrownstoneSketch,
    artRizziBaseball,
    artParisCafe,
    artComedyClub,
    tiffanyShadeMap,
    serviceSignMap,
    specialsBoardMap,
    magazineSpreadMap,
    wallAoMap,
    tinCeilingMap,
    tinCeilingBump,
    wovenRugMap,
    subwayTileMap,
    subwayTileBump,
    centralPerkSignMap,
    chalkboardMenuMap,
    reservedSignMap,
    cerealBoxMaps,
    crtScreenMap,
    tvBroadcastMap,
    contactShadowMap,
    dustMoteMap,
    plasterBump,
    dispose: () => {
      allTextures.forEach((t) => t.dispose());
    },
  };
}
