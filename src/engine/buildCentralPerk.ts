import * as THREE from 'three';
import {
  createDustMotes,
  createFramedArtwork,
  createPottedPlant,
  createVolumetricSunbeam,
} from './atmosphereHelpers';
import { ProceduralTextureSet } from './proceduralTextures';
import {
  BuiltRoom,
  PracticalLightRig,
  collectMeshes,
  createContactShadow,
  createInteractiveProxy,
} from './roomTypes';

interface SteamPuff {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  speed: number;
  driftX: number;
  activeBoost: number;
}

export function buildCentralPerk(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): BuiltRoom {
  const root = new THREE.Group();
  const interactiveProxies: THREE.Mesh[] = [];
  const highlightMap = new Map<string, THREE.Mesh[]>();
  const practicalLights: PracticalLightRig[] = [];
  const sunbeamMaterials: THREE.ShaderMaterial[] = [];
  const windowPortals: THREE.RectAreaLight[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // --- Photorealistic PBR Materials with 512px Normal & Roughness Maps ---
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hardwoodMap,
      normalMap: textures.hardwoodNormal,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap: textures.hardwoodRoughness,
      color: 0x977050, // Warm aged espresso-oak café floor
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.brickMap,
      normalMap: textures.brickNormal,
      normalScale: new THREE.Vector2(1.25, 1.25),
      roughnessMap: textures.brickRoughness,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  const burgundyWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x67201e,
      bumpMap: textures.plasterBump,
      bumpScale: 0.014,
      roughness: 0.78,
      metalness: 0.02,
    })
  );
  const mahoganyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hardwoodMap,
      normalMap: textures.hardwoodNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: 0x3b2115,
      roughness: 0.38,
      metalness: 0.06,
    })
  );
  const warmWalnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hardwoodMap,
      normalMap: textures.hardwoodNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      color: 0x643a23,
      roughness: 0.44,
      metalness: 0.05,
    })
  );
  const forestPillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x224a39, // Authentic Central Perk forest-green columns & trim
      bumpMap: textures.plasterBump,
      bumpScale: 0.008,
      roughness: 0.5,
      metalness: 0.06,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8a84e,
      roughness: 0.2,
      metalness: 0.93,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xebeff5,
      roughness: 0.13,
      metalness: 0.96,
    })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e1c1b,
      roughness: 0.54,
      metalness: 0.82,
    })
  );
  const marbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeee6d8,
      roughness: 0.18,
      metalness: 0.04,
    })
  );
  const mirrorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd7dde2,
      roughness: 0.06,
      metalness: 0.94,
    })
  );
  const orangeVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: textures.velvetRoughness,
      color: 0xcf5b22, // Iconic distressed burnt-orange velvet sofa
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const oliveGreenVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: textures.velvetRoughness,
      color: 0x3a6142, // Moss-green velvet armchair to right of couch
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const drapeVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      color: 0x732722, // Deep bohemian crimson drapes & stage curtain
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const mustardFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.8, 0.8),
      color: 0xc2872f,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const tealPillowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      color: 0x206268,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcf0f5,
      roughness: 0.07,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.24 : 0.17,
      depthWrite: false,
      clearcoat: 1.0,
    })
  );
  const tinCeilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tinCeilingMap,
      bumpMap: textures.tinCeilingBump,
      bumpScale: 0.032,
      roughness: 0.48,
      metalness: 0.36,
    })
  );
  const tiffanyGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tiffanyShadeMap,
      emissiveMap: textures.tiffanyShadeMap,
      emissive: new THREE.Color(0xffb85c),
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.12,
      side: THREE.DoubleSide,
    })
  );

  // --- 1. TIGHTENED AUTHENTIC STAGE 24 SHELL (9.8m x 8.4m x 3.7m) ---
  const roomW = 9.8;
  const roomD = 8.4;
  const roomH = 3.7;

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomW, roomD)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomW, roomD)), tinCeilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = roomH;
  root.add(ceiling);

  // Heavy dark timber ceiling rafters + crown molding
  const beamGeo = trackGeo(new THREE.BoxGeometry(roomW, 0.2, 0.2));
  [-2.8, -0.9, 1.0, 2.9].forEach((z) => {
    const beam = new THREE.Mesh(beamGeo, mahoganyMat);
    beam.position.set(0, roomH - 0.1, z);
    root.add(beam);
  });

  // Left wall (exposed brick + rich burgundy painted panel behind bar)
  const leftWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomD, roomH)), brickMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-roomW / 2, roomH / 2, 0);
  leftWall.receiveShadow = true;
  root.add(leftWall);

  const leftBurgundyWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 2.55, 4.4)),
    burgundyWallMat
  );
  leftBurgundyWall.position.set(-roomW / 2 + 0.04, 1.82, -0.95);
  root.add(leftBurgundyWall);

  // Right brick wall
  const rightWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomD, roomH)), brickMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(roomW / 2, roomH / 2, 0);
  rightWall.receiveShadow = true;
  root.add(rightWall);

  // South back wall (behind camera)
  const southWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomW, roomH)), brickMat);
  southWall.rotation.y = Math.PI;
  southWall.position.set(0, roomH / 2, roomD / 2);
  southWall.receiveShadow = true;
  root.add(southWall);

  // Mahogany wainscoting + molded chair rail on walls
  const wainscotH = 1.04;
  const addWainscot = (w: number, d: number, x: number, z: number) => {
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, wainscotH, d)), mahoganyMat);
    base.position.set(x, wainscotH / 2, z);
    base.receiveShadow = true;
    root.add(base);
    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.03, 0.055, d + 0.03)),
      warmWalnutMat
    );
    rail.position.set(x, wainscotH + 0.025, z);
    root.add(rail);
  };
  addWainscot(0.08, roomD, -roomW / 2 + 0.04, 0);
  addWainscot(0.08, roomD, roomW / 2 - 0.04, 0);
  addWainscot(roomW, 0.08, 0, roomD / 2 - 0.04);

  // Iconic Forest-Green Architectural Columns framing the Lounge & Bar
  const buildGreenPillar = (x: number, z: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.96, 0.44)), mahoganyMat);
    base.position.y = 0.48;
    base.castShadow = true;
    base.receiveShadow = true;
    p.add(base);
    const collar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.07, 0.48)), warmWalnutMat);
    collar.position.y = 0.99;
    p.add(collar);
    const shaft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.34, roomH - 1.2, 0.34)),
      forestPillarMat
    );
    shaft.position.y = 1.02 + (roomH - 1.2) / 2;
    shaft.castShadow = true;
    p.add(shaft);
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.22, 0.48)), forestPillarMat);
    cap.position.y = roomH - 0.11;
    p.add(cap);
    root.add(p);
  };
  buildGreenPillar(-2.45, -2.85);
  buildGreenPillar(2.55, -2.85);

  // --- 2. NORTH STOREFRONT: BAY WINDOW + DOUBLE-GLASS ENTRANCE DOOR + STREETSCAPE ---
  // Far-left brick corner pier
  const northLeftPier = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.15, roomH, 0.34)),
    brickMat
  );
  northLeftPier.position.set(-4.35, roomH / 2, -4.18);
  root.add(northLeftPier);

  // Authentic Central Perk Double-Glass Storefront Entrance Door (x = -3.15, z = -4.18)
  const entryGroup = new THREE.Group();
  entryGroup.position.set(-3.12, 0, -4.16);
  const doorHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.92, 0.34)),
    forestPillarMat
  );
  doorHeader.position.set(0, roomH - 0.46, 0);
  entryGroup.add(doorHeader);
  // Transom glass above entry door
  const transomGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.18, 0.42)), glassMat);
  transomGlass.position.set(0, 2.58, 0.05);
  entryGroup.add(transomGlass);

  // Hinged emerald wood & glass entrance door
  const doorFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.26, 2.34, 0.12)),
    forestPillarMat
  );
  doorFrame.position.set(0, 1.17, 0);
  entryGroup.add(doorFrame);
  const doorLowerPanel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.82, 0.14)),
    mahoganyMat
  );
  doorLowerPanel.position.set(0, 0.45, 0.01);
  entryGroup.add(doorLowerPanel);
  const doorGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.98, 1.32)), glassMat);
  doorGlass.position.set(0, 1.56, 0.07);
  doorGlass.renderOrder = 2;
  entryGroup.add(doorGlass);
  // Brass kickplate & push bar
  const kickPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.16, 0.02)), brassMat);
  kickPlate.position.set(0, 0.1, 0.085);
  entryGroup.add(kickPlate);
  const pushBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.86, 10)), brassMat);
  pushBar.rotation.z = Math.PI / 2;
  pushBar.position.set(0, 1.05, 0.11);
  entryGroup.add(pushBar);
  // Brass shop bell above door
  const doorBell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.05, 0.08, 12)), brassMat);
  doorBell.position.set(0.38, 2.24, 0.14);
  entryGroup.add(doorBell);
  // Entry welcome mat
  const welcomeMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 0.018, 0.65)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x5c432b, roughness: 0.96 }))
  );
  welcomeMat.position.set(0, 0.009, 0.56);
  welcomeMat.receiveShadow = true;
  entryGroup.add(welcomeMat);
  root.add(entryGroup);

  // Tall vintage brass coat & hat stand + umbrella crock right beside entrance door!
  const coatRack = new THREE.Group();
  coatRack.position.set(-2.32, 0, -3.65);
  const crPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.032, 1.82, 12)), mahoganyMat);
  crPole.position.y = 0.91;
  crPole.castShadow = true;
  coatRack.add(crPole);
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.045)), mahoganyMat);
    foot.position.set(Math.cos(ang) * 0.14, 0.04, Math.sin(ang) * 0.14);
    foot.rotation.y = -ang;
    coatRack.add(foot);
    const hook = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.07, 0.012, 8, 12, Math.PI)), brassMat);
    hook.position.set(Math.cos(ang) * 0.08, 1.72, Math.sin(ang) * 0.08);
    hook.rotation.y = -ang;
    coatRack.add(hook);
  }
  // Draped vintage burgundy scarf on coat hook
  const scarf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.42, 0.04)), drapeVelvetMat);
  scarf.position.set(0.11, 1.54, 0.04);
  scarf.rotation.z = -0.14;
  coatRack.add(scarf);
  root.add(coatRack);

  // Standing "TODAY'S SPECIALS" wooden A-frame chalkboard easel near entrance!
  const easelGroup = new THREE.Group();
  easelGroup.position.set(-2.05, 0, -2.55);
  easelGroup.rotation.y = 0.45;
  const easelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.98, 0.05)), warmWalnutMat);
  easelFrame.position.y = 0.52;
  easelFrame.rotation.x = -0.14;
  easelFrame.castShadow = true;
  easelGroup.add(easelFrame);
  const easelBoard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.48, 0.84)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.specialsBoardMap, roughness: 0.85 }))
  );
  easelBoard.position.set(0, 0.53, 0.032);
  easelBoard.rotation.x = -0.14;
  easelGroup.add(easelBoard);
  const easelLegBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.95, 0.04)), warmWalnutMat);
  easelLegBack.position.set(0, 0.49, -0.22);
  easelLegBack.rotation.x = 0.24;
  easelGroup.add(easelLegBack);
  root.add(easelGroup);

  // North right brick wall behind acoustic stage
  const northRightWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.55, roomH, 0.34)),
    brickMat
  );
  northRightWall.position.set(3.65, roomH / 2, -4.18);
  northRightWall.receiveShadow = true;
  root.add(northRightWall);

  // Central Bay Window Assembly (x = -2.35 to +2.45, z = -4.18)
  const winHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.95, 0.58, 0.36)),
    forestPillarMat
  );
  winHeader.position.set(0.05, roomH - 0.29, -4.18);
  root.add(winHeader);

  const winKnee = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.95, 0.84, 0.36)),
    mahoganyMat
  );
  winKnee.position.set(0.05, 0.42, -4.18);
  root.add(winKnee);

  const storefrontGroup = new THREE.Group();
  const winSill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.92, 0.08, 0.54)),
    warmWalnutMat
  );
  winSill.position.set(0.05, 0.86, -4.08);
  storefrontGroup.add(winSill);

  [-2.35, -1.15, 0.05, 1.25, 2.45].forEach((mx) => {
    const mullion = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 2.32, 0.13)),
      forestPillarMat
    );
    mullion.position.set(mx, 2.02, -4.12);
    storefrontGroup.add(mullion);
  });
  [2.64, 1.78].forEach((ty) => {
    const bar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.86, 0.07, 0.11)),
      forestPillarMat
    );
    bar.position.set(0.05, ty, -4.12);
    storefrontGroup.add(bar);
  });

  const storefrontGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.84, 2.3)),
    glassMat
  );
  storefrontGlass.position.set(0.05, 2.02, -4.12);
  storefrontGlass.renderOrder = 2;
  storefrontGroup.add(storefrontGlass);

  // Iconic reversed "CENTRAL PERK" window logo
  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.centralPerkSignMap,
      transparent: true,
      roughness: 0.3,
      metalness: 0.22,
      emissive: new THREE.Color(0x523914),
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    })
  );
  const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.95, 1.22)), signMat);
  signMesh.position.set(0.05, 2.04, -3.98);
  signMesh.renderOrder = 3;
  storefrontGroup.add(signMesh);

  // Heavy Bohemian Gathered Velvet Curtains flanking the bay window
  const curtainRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 5.2, 10)),
    ironMat
  );
  curtainRod.rotation.z = Math.PI / 2;
  curtainRod.position.set(0.05, 3.06, -3.86);
  storefrontGroup.add(curtainRod);

  [-2.14, 2.24].forEach((cx, sideIdx) => {
    for (let f = 0; f < 4; f++) {
      const pleat = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 2.28, 12)),
        drapeVelvetMat
      );
      pleat.position.set(cx + (f - 1.5) * 0.1, 1.92, -3.84 + (f % 2) * 0.03);
      pleat.rotation.z = (sideIdx === 0 ? 1 : -1) * 0.03;
      pleat.castShadow = true;
      storefrontGroup.add(pleat);
    }
    const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.02, 8, 16)), brassMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(cx, 1.48, -3.82);
    storefrontGroup.add(tie);
  });

  // Potted botanicals & vintage lanterns lining the deep bay window sill
  [-1.62, 0.05, 1.72].forEach((px, i) => {
    const plant = createPottedPlant(trackGeo, trackMat, i === 1 ? 0.54 : 0.68, i === 1 ? 0x2f5e4b : 0x9b4f33);
    plant.position.set(px, 0.9, -4.02);
    storefrontGroup.add(plant);
  });

  root.add(storefrontGroup);
  highlightMap.set('cp-storefront-window', [signMesh, winSill]);
  interactiveProxies.push(
    createInteractiveProxy('cp-storefront-window', [4.0, 2.0, 0.65], [0.05, 1.95, -4.0])
  );

  // GPU-only Physically-Based Daylight Window Portal (RectAreaLight)
  if (!isSoftwareGl) {
    const portal = new THREE.RectAreaLight(0xfff1dc, 3.6, 4.7, 2.15);
    portal.position.set(0.05, 2.02, -3.95);
    portal.lookAt(0.05, 1.0, 0.5);
    root.add(portal);
    windowPortals.push(portal);
  }

  // --- EXTERIOR GREENWICH VILLAGE STREETSCAPE ---
  const skyBackdropMaterial = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x89b7e2, side: THREE.BackSide })
  );
  root.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(28, 20, 14)), skyBackdropMaterial));

  const extSidewalk = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(24, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x47433f, roughness: 0.92 }))
  );
  extSidewalk.rotation.x = -Math.PI / 2;
  extSidewalk.position.set(0, -0.05, -9.8);
  root.add(extSidewalk);

  const streetBackdropMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.nycStreetMap,
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const streetCyclorama = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.0, 11.0, 8.8, 28, 1, true, Math.PI * 0.66, Math.PI * 0.68)),
    streetBackdropMaterial
  );
  streetCyclorama.position.set(0.05, 3.4, -2.0);
  root.add(streetCyclorama);

  const fenceRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.04, 0.04)), ironMat);
  fenceRail.position.set(0.05, 1.02, -5.25);
  root.add(fenceRail);
  for (let fx = -3.3; fx <= 3.4; fx += 0.34) {
    const picket = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 6)),
      ironMat
    );
    picket.position.set(fx, 0.52, -5.25);
    root.add(picket);
  }

  const streetLampGlowMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: new THREE.Color(0xffbe5c),
      emissiveIntensity: 0.4,
      roughness: 0.25,
    })
  );
  const lampPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.085, 3.15, 12)),
    ironMat
  );
  lampPost.position.set(-1.65, 1.58, -5.65);
  root.add(lampPost);
  const lampGlobe = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.2, 16, 12)),
    streetLampGlowMaterial
  );
  lampGlobe.position.set(-1.65, 3.25, -5.65);
  root.add(lampGlobe);

  // Volumetric Window Sunbeams + Dust Motes
  [-1.05, 0.05, 1.15].forEach((bx) => {
    const { mesh, material } = createVolumetricSunbeam(trackGeo, trackMat, 1.55, 4.8);
    mesh.position.set(bx, 1.58, -2.25);
    mesh.rotation.set(-0.62, 0, 0);
    root.add(mesh);
    sunbeamMaterials.push(material);
  });

  const dustMotes = createDustMotes(
    trackGeo,
    trackMat,
    textures.dustMoteMap,
    80,
    [0.05, 1.55, -1.6],
    [4.6, 2.1, 4.0]
  );
  root.add(dustMotes.points);

  // --- HELPER: REUSABLE MARBLE/WOOD BISTRO TABLE + THONET BENTWOOD CHAIRS ---
  const buildBistroSet = (
    x: number,
    z: number,
    topRadius: number,
    useWoodTop: boolean,
    chairAngles: number[],
    addMug = true
  ) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.add(createContactShadow(topRadius * 2.8, topRadius * 2.8, textures.contactShadowMap, 0.36));

    const top = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(topRadius, topRadius, 0.038, 22)),
      useWoodTop ? warmWalnutMat : marbleMat
    );
    top.position.y = 0.73;
    top.castShadow = true;
    top.receiveShadow = true;
    bg.add(top);

    const brassRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(topRadius, 0.011, 8, 24)),
      brassMat
    );
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.73;
    bg.add(brassRim);

    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.055, 0.7, 12)), ironMat);
    stem.position.y = 0.36;
    bg.add(stem);
    const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 0.045, 14)), ironMat);
    foot.position.y = 0.022;
    bg.add(foot);

    // Tabletop café dressing: coffee cup, napkin holder & brass votive candle
    if (addMug) {
      const cup = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.034, 0.085, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.22 }))
      );
      cup.position.set(0.11, 0.79, 0.06);
      bg.add(cup);
      const sugar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.026, 0.028, 0.09, 10)),
        chromeMat
      );
      sugar.position.set(-0.1, 0.795, -0.05);
      bg.add(sugar);
      const candle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.028, 0.025, 0.06, 10)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xc2382b,
            emissive: new THREE.Color(0xff9638),
            emissiveIntensity: 0.55,
            roughness: 0.35,
          })
        )
      );
      candle.position.set(-0.02, 0.78, 0.12);
      bg.add(candle);
    }

    chairAngles.forEach((ang) => {
      const bc = new THREE.Group();
      const dist = topRadius + 0.32;
      bc.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      bc.rotation.y = -ang - Math.PI / 2;

      const seat = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.195, 0.195, 0.032, 16)),
        mahoganyMat
      );
      seat.position.y = 0.45;
      seat.castShadow = true;
      bc.add(seat);
      const backLoop = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.18, 0.017, 8, 16, Math.PI)),
        mahoganyMat
      );
      backLoop.position.set(0, 0.65, -0.17);
      bc.add(backLoop);
      [-0.18, 0.18].forEach((sx) => {
        const strut = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.22, 8)),
          mahoganyMat
        );
        strut.position.set(sx, 0.55, -0.17);
        bc.add(strut);
      });
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const leg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.014, 0.011, 0.45, 8)),
          mahoganyMat
        );
        leg.position.set(Math.cos(a) * 0.145, 0.225, Math.sin(a) * 0.145);
        bc.add(leg);
      }
      bg.add(bc);
    });

    root.add(bg);
  };

  // Authentic Bay-Window Alcove Bistro Tables BEHIND the Orange Couch (just like every episode!)
  buildBistroSet(-1.28, -3.28, 0.38, true, [0.15, Math.PI - 0.15]);
  buildBistroSet(1.38, -3.28, 0.38, true, [0.15, Math.PI - 0.15]);

  // Low vintage mahogany console shelf behind the orange sofa separating the bay window alcove
  const backConsole = new THREE.Group();
  backConsole.position.set(-0.05, 0, -2.25);
  const bcBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 0.72, 0.28)), mahoganyMat);
  bcBody.position.y = 0.36;
  bcBody.castShadow = true;
  bcBody.receiveShadow = true;
  backConsole.add(bcBody);
  const bcTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.44, 0.045, 0.34)), warmWalnutMat);
  bcTop.position.y = 0.74;
  backConsole.add(bcTop);
  // Books & ceramic pitcher on sofa console
  [0x8c2c23, 0x26543f, 0xc79238].forEach((c, i) => {
    const bk = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.17)),
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }))
    );
    bk.position.set(-0.65, 0.78 + i * 0.042, 0);
    bk.rotation.y = (i - 1) * 0.12;
    backConsole.add(bk);
  });
  const vase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.085, 0.26, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x2b625a, roughness: 0.25 }))
  );
  vase.position.set(0.55, 0.89, 0);
  backConsole.add(vase);
  root.add(backConsole);

  // --- 3. PHOTOREALISTIC PERSIAN RUG & HERO ORANGE VELVET SOFA ---
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.persianRugMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.018, 3.45)), rugMat);
  rug.position.set(-0.02, 0.01, -0.82);
  rug.receiveShadow = true;
  root.add(rug);

  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(-0.05, 0, -1.6);
  sofaGroup.add(createContactShadow(3.05, 1.32, textures.contactShadowMap, 0.56));

  const sofaPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.68, 0.14, 0.94)),
    mahoganyMat
  );
  sofaPlinth.position.set(0, 0.18, 0);
  sofaPlinth.castShadow = true;
  sofaPlinth.receiveShadow = true;
  sofaGroup.add(sofaPlinth);

  const footGeo = trackGeo(new THREE.SphereGeometry(0.062, 12, 10));
  [
    [-1.2, -0.36],
    [1.2, -0.36],
    [-1.2, 0.36],
    [1.2, 0.36],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, mahoganyMat);
    foot.scale.set(1, 0.85, 1);
    foot.position.set(fx, 0.06, fz);
    sofaGroup.add(foot);
  });

  const seatShape = new THREE.Shape();
  seatShape.moveTo(-0.36, -0.32);
  seatShape.lineTo(0.36, -0.32);
  seatShape.lineTo(0.36, 0.32);
  seatShape.lineTo(-0.36, 0.32);
  seatShape.closePath();
  const seatCushGeo = trackGeo(
    new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.058,
      bevelThickness: 0.055,
    })
  );
  seatCushGeo.rotateX(Math.PI / 2);

  [-0.84, 0, 0.84].forEach((cx) => {
    const seat = new THREE.Mesh(seatCushGeo, orangeVelvetMat);
    seat.position.set(cx, 0.42, 0.06);
    seat.castShadow = true;
    seat.receiveShadow = true;
    sofaGroup.add(seat);
  });

  const backShape = new THREE.Shape();
  backShape.moveTo(-1.28, 0);
  backShape.lineTo(1.28, 0);
  backShape.lineTo(1.24, 0.56);
  backShape.quadraticCurveTo(0.62, 0.72, 0, 0.78);
  backShape.quadraticCurveTo(-0.62, 0.72, -1.24, 0.56);
  backShape.closePath();

  const backGeo = trackGeo(
    new THREE.ExtrudeGeometry(backShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.048,
      bevelThickness: 0.058,
    })
  );
  const backMesh = new THREE.Mesh(backGeo, orangeVelvetMat);
  backMesh.position.set(0, 0.32, -0.45);
  backMesh.castShadow = true;
  backMesh.receiveShadow = true;
  sofaGroup.add(backMesh);

  const studGeo = trackGeo(new THREE.SphereGeometry(0.016, 8, 8));
  [-0.9, -0.45, 0, 0.45, 0.9].forEach((bx, idx) => {
    const stud = new THREE.Mesh(studGeo, brassMat);
    stud.position.set(bx, idx % 2 === 0 ? 0.72 : 0.62, -0.24);
    sofaGroup.add(stud);
  });

  const armBaseGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.44, 0.92));
  const armRollGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.96, 18));
  [-1.33, 1.33].forEach((ax) => {
    const armBase = new THREE.Mesh(armBaseGeo, orangeVelvetMat);
    armBase.position.set(ax, 0.43, 0);
    armBase.castShadow = true;
    sofaGroup.add(armBase);

    const armRoll = new THREE.Mesh(armRollGeo, orangeVelvetMat);
    armRoll.rotation.x = Math.PI / 2;
    armRoll.position.set(ax, 0.68, 0);
    armRoll.castShadow = true;
    sofaGroup.add(armRoll);

    const woodCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.03, 14)),
      mahoganyMat
    );
    woodCap.rotation.x = Math.PI / 2;
    woodCap.position.set(ax, 0.68, 0.48);
    sofaGroup.add(woodCap);
  });

  // Eclectic bohemian velvet throw pillows
  const pillowGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.33, 0.13));
  const pLeft = new THREE.Mesh(pillowGeo, tealPillowMat);
  pLeft.position.set(-0.98, 0.61, -0.13);
  pLeft.rotation.set(-0.24, 0.4, 0.14);
  pLeft.castShadow = true;
  sofaGroup.add(pLeft);

  const pMid = new THREE.Mesh(pillowGeo, drapeVelvetMat);
  pMid.scale.set(0.82, 0.82, 0.9);
  pMid.position.set(-0.56, 0.58, -0.17);
  pMid.rotation.set(-0.18, 0.18, -0.08);
  sofaGroup.add(pMid);

  const pRight = new THREE.Mesh(pillowGeo, mustardFabricMat);
  pRight.position.set(0.98, 0.6, -0.13);
  pRight.rotation.set(-0.2, -0.44, -0.12);
  pRight.castShadow = true;
  sofaGroup.add(pRight);

  root.add(sofaGroup);
  highlightMap.set('cp-orange-sofa', collectMeshes(sofaGroup));
  interactiveProxies.push(
    createInteractiveProxy('cp-orange-sofa', [2.95, 1.12, 1.15], [-0.05, 0.58, -1.6])
  );

  // --- 4. OLIVE-GREEN WINGBACK ARMCHAIR (RIGHT), MUSTARD CLUB CHAIR (LEFT) & SIDE TIFFANY LAMPS ---
  const buildWingbackChair = (x: number, z: number, rotY: number, fabricMat: THREE.Material) => {
    const chair = new THREE.Group();
    chair.position.set(x, 0, z);
    chair.rotation.y = rotY;
    chair.add(createContactShadow(1.12, 1.08, textures.contactShadowMap, 0.46));

    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.24, 0.72)), fabricMat);
    seat.position.y = 0.34;
    seat.castShadow = true;
    seat.receiveShadow = true;
    chair.add(seat);

    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.8, 0.17)), fabricMat);
    back.position.set(0, 0.76, -0.31);
    back.rotation.x = -0.1;
    back.castShadow = true;
    chair.add(back);

    [-0.4, 0.4].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.44, 0.74)), fabricMat);
      arm.position.set(ax, 0.45, 0);
      arm.castShadow = true;
      chair.add(arm);

      const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.44, 0.27)), fabricMat);
      wing.position.set(ax, 0.9, -0.19);
      chair.add(wing);
    });

    [
      [-0.34, -0.28],
      [0.34, -0.28],
      [-0.34, 0.28],
      [0.34, 0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.032, 0.022, 0.22, 10)),
        mahoganyMat
      );
      leg.position.set(lx, 0.11, lz);
      chair.add(leg);
    });

    root.add(chair);
  };

  buildWingbackChair(1.82, -0.88, -0.92, oliveGreenVelvetMat);
  buildWingbackChair(-1.92, -0.9, 0.98, mustardFabricMat);

  // Eclectic tufted velvet pouf ottoman near front-right of rug
  const pouf = new THREE.Group();
  pouf.position.set(1.18, 0, 0.36);
  pouf.add(createContactShadow(0.74, 0.74, textures.contactShadowMap, 0.38));
  const poufBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.29, 0.31, 0.34, 20)),
    drapeVelvetMat
  );
  poufBody.position.y = 0.2;
  poufBody.castShadow = true;
  pouf.add(poufBody);
  const poufCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.29, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.38)),
    drapeVelvetMat
  );
  poufCap.scale.set(1, 0.42, 1);
  poufCap.position.y = 0.34;
  pouf.add(poufCap);
  root.add(pouf);

  // Two vintage side tables with glowing leaded-glass Tiffany lamps flanking the orange sofa
  const buildSideTableWithTiffanyLamp = (x: number, z: number) => {
    const st = new THREE.Group();
    st.position.set(x, 0, z);
    st.add(createContactShadow(0.7, 0.7, textures.contactShadowMap, 0.36));
    const top = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 18)),
      warmWalnutMat
    );
    top.position.y = 0.62;
    top.castShadow = true;
    st.add(top);
    const leg = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.15, 0.6, 12)),
      mahoganyMat
    );
    leg.position.y = 0.3;
    st.add(leg);

    // Tiffany table lamp with mosaic stained glass
    const lBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.085, 0.28, 14)),
      brassMat
    );
    lBase.position.y = 0.78;
    st.add(lBase);
    const shade = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.22, 0.19, 16, 1, true)),
      tiffanyGlassMat
    );
    shade.position.y = 0.99;
    st.add(shade);
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 10, 8)), brassMat);
    finial.position.y = 1.1;
    st.add(finial);
    root.add(st);
  };
  buildSideTableWithTiffanyLamp(-1.62, -1.68);
  buildSideTableWithTiffanyLamp(1.56, -1.68);

  // --- 5. HERO PROP: DENSELY DRESSED COFFEE TABLE, MUGS, MAGAZINES & RESERVED SIGN ---
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-0.04, 0, -0.28);
  tableGroup.add(createContactShadow(1.98, 0.98, textures.contactShadowMap, 0.48));

  const tableTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.68, 0.068, 0.78)),
    warmWalnutMat
  );
  tableTop.position.y = 0.44;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  const lowerShelf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.032, 0.54)),
    mahoganyMat
  );
  lowerShelf.position.y = 0.16;
  tableGroup.add(lowerShelf);

  // Stack of vintage art magazines on lower coffee table shelf
  [0, 0.022, 0.044].forEach((my, idx) => {
    const mag = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.018, 0.22)),
      trackMat(new THREE.MeshStandardMaterial({ map: textures.magazineSpreadMap, roughness: 0.42 }))
    );
    mag.position.set(-0.32 + idx * 0.04, 0.185 + my, 0.02);
    mag.rotation.y = (idx - 1) * 0.18;
    tableGroup.add(mag);
  });

  const legPoints = [
    new THREE.Vector2(0.022, 0),
    new THREE.Vector2(0.035, 0.09),
    new THREE.Vector2(0.025, 0.21),
    new THREE.Vector2(0.044, 0.34),
    new THREE.Vector2(0.038, 0.42),
  ];
  const tableLegGeo = trackGeo(new THREE.LatheGeometry(legPoints, 12));
  [
    [-0.72, -0.28],
    [0.72, -0.28],
    [-0.72, 0.28],
    [0.72, 0.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(tableLegGeo, mahoganyMat);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  // Oversized Central Perk ceramic mugs + saucers + sugar bowl + creamer
  const mugProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.056, 0),
    new THREE.Vector2(0.07, 0.115),
    new THREE.Vector2(0.065, 0.125),
    new THREE.Vector2(0.055, 0.12),
  ];
  const mugBodyGeo = trackGeo(new THREE.LatheGeometry(mugProfile, 16));
  const mugHandleGeo = trackGeo(new THREE.TorusGeometry(0.038, 0.0095, 8, 14, Math.PI));
  const saucerGeo = trackGeo(new THREE.CylinderGeometry(0.098, 0.07, 0.016, 16));
  const coffeeDiscGeo = trackGeo(new THREE.CircleGeometry(0.06, 14));
  const coffeeDiscMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x261409, roughness: 0.14, metalness: 0.06 })
  );

  const mugSpecs: Array<{ pos: [number, number]; color: number; rot: number }> = [
    { pos: [-0.48, 0.11], color: 0xf4eee2, rot: 0.55 },
    { pos: [0.34, -0.1], color: 0xd99b43, rot: 2.1 },
    { pos: [-0.14, -0.18], color: 0x2a614e, rot: -0.85 },
    { pos: [0.58, 0.14], color: 0xb63f31, rot: 1.4 },
  ];

  const steamPuffs: SteamPuff[] = [];
  const steamGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
  const steamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf8f1e6,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );

  mugSpecs.forEach((spec, idx) => {
    const mugGroup = new THREE.Group();
    mugGroup.position.set(spec.pos[0], 0.474, spec.pos[1]);
    mugGroup.rotation.y = spec.rot;

    const ceramicMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.18, metalness: 0.04 })
    );
    const saucer = new THREE.Mesh(saucerGeo, ceramicMat);
    saucer.position.y = 0.008;
    mugGroup.add(saucer);

    const cup = new THREE.Mesh(mugBodyGeo, ceramicMat);
    cup.position.y = 0.015;
    cup.castShadow = true;
    mugGroup.add(cup);

    const handle = new THREE.Mesh(mugHandleGeo, ceramicMat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.066, 0.076, 0);
    mugGroup.add(handle);

    const coffee = new THREE.Mesh(coffeeDiscGeo, coffeeDiscMat);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.122;
    mugGroup.add(coffee);

    tableGroup.add(mugGroup);

    if (idx < 2) {
      const puff = new THREE.Mesh(steamGeo, steamMat.clone());
      disposables.push(puff.material as THREE.Material);
      const basePos = new THREE.Vector3(-0.04 + spec.pos[0], 0.65, -0.28 + spec.pos[1]);
      puff.position.copy(basePos);
      root.add(puff);
      steamPuffs.push({
        mesh: puff,
        basePos,
        phase: idx * 2.1,
        speed: 0.55,
        driftX: 0.03,
        activeBoost: 0,
      });
    }
  });

  // Magazine, ceramic sugar bowl & chrome napkin caddy on coffee table
  const topMag = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.015, 0.3)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.magazineSpreadMap, roughness: 0.45 }))
  );
  topMag.position.set(-0.5, 0.482, -0.17);
  topMag.rotation.y = 0.25;
  tableGroup.add(topMag);

  const napkinHolder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.12, 0.06)), chromeMat);
  napkinHolder.position.set(0.56, 0.53, -0.2);
  napkinHolder.rotation.y = -0.3;
  tableGroup.add(napkinHolder);

  // Iconic "RESERVED" folded card
  const reservedMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.reservedSignMap,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  const tentFaceGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.12));
  const tentFront = new THREE.Mesh(tentFaceGeo, reservedMat);
  tentFront.position.set(0.06, 0.53, 0.14);
  tentFront.rotation.set(-0.34, 0.14, 0);
  tableGroup.add(tentFront);

  const tentBack = new THREE.Mesh(tentFaceGeo, reservedMat);
  tentBack.position.set(0.06, 0.53, 0.075);
  tentBack.rotation.set(0.34, Math.PI + 0.14, 0);
  tableGroup.add(tentBack);

  root.add(tableGroup);
  highlightMap.set('cp-coffee-table', collectMeshes(tableGroup));
  interactiveProxies.push(
    createInteractiveProxy('cp-coffee-table', [1.85, 0.72, 0.92], [-0.04, 0.42, -0.28])
  );

  // --- 6. FULL L-SHAPED SERVICE COUNTER, OVERHEAD "SERVICE" SOFFIT, BARSTOOLS & BACK BAR ---
  const barGroup = new THREE.Group();
  barGroup.position.set(-3.65, 0, -0.25);

  const counterBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 1.04, 4.9)),
    mahoganyMat
  );
  counterBase.position.y = 0.52;
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  barGroup.add(counterBase);

  // Forest-green recessed counter front panels
  const panelGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.72, 0.98));
  [-1.78, -0.59, 0.59, 1.78].forEach((pz) => {
    const panel = new THREE.Mesh(panelGeo, forestPillarMat);
    panel.position.set(0.53, 0.52, pz);
    barGroup.add(panel);
  });

  const footRail = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 4.82, 12)),
    brassMat
  );
  footRail.rotation.x = Math.PI / 2;
  footRail.position.set(0.65, 0.18, 0);
  barGroup.add(footRail);

  const counterTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.22, 0.058, 5.02)),
    marbleMat
  );
  counterTop.position.y = 1.07;
  counterTop.receiveShadow = true;
  barGroup.add(counterTop);

  // 3 Vintage Mahogany & Velvet Barstools lined up along the service bar!
  [-1.35, 0.1, 1.55].forEach((sz) => {
    const bs = new THREE.Group();
    bs.position.set(0.95, 0, sz);
    bs.add(createContactShadow(0.52, 0.52, textures.contactShadowMap, 0.34));
    const seat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.185, 0.175, 0.075, 16)),
      drapeVelvetMat
    );
    seat.position.y = 0.74;
    seat.castShadow = true;
    bs.add(seat);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.15, 0.012, 8, 16)), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.26;
    bs.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.016, 0.013, 0.72, 8)),
        mahoganyMat
      );
      leg.position.set(Math.cos(a) * 0.14, 0.36, Math.sin(a) * 0.14);
      leg.rotation.z = -Math.cos(a) * 0.08;
      leg.rotation.x = Math.sin(a) * 0.08;
      bs.add(leg);
    }
    barGroup.add(bs);
  });

  // Overhead Hanging Mahogany Glass/Mug Rack Soffit + Iconic "SERVICE" Sign!
  const soffitBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.74, 0.24, 4.75)),
    mahoganyMat
  );
  soffitBeam.position.set(0.1, 2.72, 0);
  soffitBeam.castShadow = true;
  barGroup.add(soffitBeam);

  [-2.1, 0, 2.1].forEach((rz) => {
    const hanger = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.92, 8)),
      brassMat
    );
    hanger.position.set(0.1, 3.24, rz);
    barGroup.add(hanger);
  });

  const serviceSignBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.34, 1.08)),
    mahoganyMat
  );
  serviceSignBox.position.set(0.49, 2.72, 0.2);
  barGroup.add(serviceSignBox);
  const serviceFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.02, 0.3)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.serviceSignMap,
        emissiveMap: textures.serviceSignMap,
        emissive: new THREE.Color(0xffca80),
        emissiveIntensity: 0.32,
        roughness: 0.4,
      })
    )
  );
  serviceFace.rotation.y = Math.PI / 2;
  serviceFace.position.set(0.535, 2.72, 0.2);
  barGroup.add(serviceFace);

  // Glass pastry case + 2-tier muffins/croissants + 3-tier cake stand + cookie jars + tip jar
  const pastryGroup = new THREE.Group();
  pastryGroup.position.set(0.08, 1.1, 1.18);
  const pastryBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.64, 0.075, 1.12)),
    brassMat
  );
  pastryBase.position.y = 0.038;
  pastryGroup.add(pastryBase);

  const pastryGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.6, 0.48, 1.08)),
    glassMat
  );
  pastryGlass.position.y = 0.32;
  pastryGlass.renderOrder = 2;
  pastryGroup.add(pastryGlass);

  const pastryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc98a3f, roughness: 0.74 }));
  const muffinGeo = trackGeo(new THREE.SphereGeometry(0.064, 10, 8));
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const m = new THREE.Mesh(muffinGeo, pastryMat);
      m.scale.set(1, 0.72, 1);
      m.position.set(-0.11 + row * 0.22, 0.13 + (row === 0 ? 0.18 : 0), -0.36 + col * 0.24);
      pastryGroup.add(m);
    }
  }
  barGroup.add(pastryGroup);

  // Glass dome cake stand + biscotti cookie jars + tip jar
  const cakePed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.08, 0.14, 16)), marbleMat);
  cakePed.position.set(0.18, 1.17, 2.04);
  barGroup.add(cakePed);
  const cake = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x5c301c, roughness: 0.65 }))
  );
  cake.position.set(0.18, 1.29, 2.04);
  barGroup.add(cake);
  const cakeDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    glassMat
  );
  cakeDome.position.set(0.18, 1.24, 2.04);
  cakeDome.renderOrder = 2;
  barGroup.add(cakeDome);

  [0.44, -1.18].forEach((jz) => {
    const jar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.24, 14)),
      glassMat
    );
    jar.position.set(0.24, 1.22, jz);
    jar.renderOrder = 2;
    barGroup.add(jar);
    const lid = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.028, 14)),
      brassMat
    );
    lid.position.set(0.24, 1.35, jz);
    barGroup.add(lid);
  });

  // Brass antique cash register
  const regBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.34, 0.42)), brassMat);
  regBody.position.set(0.04, 1.27, -1.78);
  regBody.castShadow = true;
  barGroup.add(regBody);
  const regDisplay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.14, 0.26)), chromeMat);
  regDisplay.position.set(0.04, 1.5, -1.78);
  barGroup.add(regDisplay);

  // HERO PROP: 12+ Part Brass-Domed Commercial Espresso Tower
  const espressoGroup = new THREE.Group();
  espressoGroup.position.set(0.02, 1.1, -0.25);

  const espBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.46, 0.92)), chromeMat);
  espBody.position.set(-0.06, 0.26, 0);
  espBody.castShadow = true;
  espressoGroup.add(espBody);

  const boilerDome = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.25, 18)),
    brassMat
  );
  boilerDome.position.set(-0.06, 0.61, 0);
  boilerDome.castShadow = true;
  espressoGroup.add(boilerDome);

  const domeCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    brassMat
  );
  domeCap.position.set(-0.06, 0.74, 0);
  espressoGroup.add(domeCap);

  const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 10, 8)), brassMat);
  finial.position.set(-0.06, 0.91, 0);
  espressoGroup.add(finial);

  [-0.46, 0.46].forEach((sz) => {
    const side = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.38, 0.04)),
      forestPillarMat
    );
    side.position.set(-0.06, 0.26, sz);
    espressoGroup.add(side);
  });

  const dripTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.06, 0.88)), ironMat);
  dripTray.position.set(0.24, 0.03, 0);
  espressoGroup.add(dripTray);

  const groupHeadGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.058, 0.12, 14));
  const handleStickGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.22, 10));
  [-0.21, 0.21].forEach((gz) => {
    const gh = new THREE.Mesh(groupHeadGeo, brassMat);
    gh.position.set(0.22, 0.32, gz);
    espressoGroup.add(gh);

    const handle = new THREE.Mesh(handleStickGeo, mahoganyMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0.34, 0.26, gz);
    espressoGroup.add(handle);
  });

  const wandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, 0.34, 0.36),
    new THREE.Vector3(0.3, 0.26, 0.39),
    new THREE.Vector3(0.32, 0.15, 0.41),
  ]);
  espressoGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wandCurve, 12, 0.011, 8, false)), chromeMat)
  );

  // Espresso steam burst puffs
  const espressoSteamPuffs: SteamPuff[] = [];
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    disposables.push(puff.material as THREE.Material);
    const basePos = new THREE.Vector3(-3.3, 1.32, -0.1);
    puff.position.copy(basePos);
    root.add(puff);
    espressoSteamPuffs.push({
      mesh: puff,
      basePos,
      phase: i * 1.55,
      speed: 1.05,
      driftX: 0.08,
      activeBoost: 0,
    });
  }

  barGroup.add(espressoGroup);
  root.add(barGroup);
  highlightMap.set('cp-espresso-machine', collectMeshes(espressoGroup));
  interactiveProxies.push(
    createInteractiveProxy('cp-espresso-machine', [0.88, 1.05, 1.15], [-3.6, 1.54, -0.5])
  );

  // --- 7. BACK-BAR MIRROR CABINETRY, SYRUP BOTTLES, CHALKBOARD MENU & 36 MUGS ---
  // Back-bar lower credenza & framed antique mirror along left wall behind barista
  const backBarCredenza = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 1.02, 4.8)),
    mahoganyMat
  );
  backBarCredenza.position.set(-4.62, 0.51, -0.25);
  root.add(backBarCredenza);

  const mirrorFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.07, 1.35, 1.7)),
    mahoganyMat
  );
  mirrorFrame.position.set(-4.82, 2.02, 1.32);
  root.add(mirrorFrame);
  const mirrorPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.52, 1.18)), mirrorMat);
  mirrorPane.rotation.y = Math.PI / 2;
  mirrorPane.position.set(-4.78, 2.02, 1.32);
  root.add(mirrorPane);

  // Colored Italian syrup bottles & coffee bean jars lined up on back-bar credenza
  const bottleColors = [0xa82a20, 0x2c6e49, 0xd49428, 0x5c2c6d, 0xc25b24, 0x1e5c6b];
  for (let i = 0; i < 12; i++) {
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bottleColors[i % bottleColors.length],
        roughness: 0.16,
        metalness: 0.12,
      })
    );
    const bottle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.26, 10)),
      bMat
    );
    bottle.position.set(-4.52, 1.15, -1.75 + i * 0.28);
    root.add(bottle);
    const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.025, 0.09, 8)), bMat);
    neck.position.set(-4.52, 1.32, -1.75 + i * 0.28);
    root.add(neck);
  }

  // Hanging Chalkboard Menu (Interactive Prop: cp-chalkboard)
  const chalkboardGroup = new THREE.Group();
  chalkboardGroup.position.set(-4.78, 2.18, -0.78);
  const chalkFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 1.22, 1.66)),
    mahoganyMat
  );
  chalkboardGroup.add(chalkFrame);
  const chalkFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.52, 1.08)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.chalkboardMenuMap, roughness: 0.82 }))
  );
  chalkFace.rotation.y = Math.PI / 2;
  chalkFace.position.x = 0.045;
  chalkboardGroup.add(chalkFace);
  root.add(chalkboardGroup);

  highlightMap.set('cp-chalkboard', [chalkFrame, chalkFace]);
  interactiveProxies.push(
    createInteractiveProxy('cp-chalkboard', [0.4, 1.3, 1.75], [-4.65, 2.18, -0.78])
  );

  // Back wall wooden shelves + InstancedMesh 28 café mugs
  [1.36, 1.72].forEach((sy) => {
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.04, 2.2)), warmWalnutMat);
    shelf.position.set(-4.72, sy, 1.32);
    root.add(shelf);
  });

  const instMugGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.044, 0.11, 10));
  const instMugMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.24 }));
  const mugInst = new THREE.InstancedMesh(instMugGeo, instMugMat, 28);
  const dummy = new THREE.Object3D();
  const mugPalette = [0xf2eadc, 0xc95f27, 0x2c5a46, 0xd99b43, 0x9b3a30];
  const colorScratch = new THREE.Color();
  for (let i = 0; i < 28; i++) {
    const row = Math.floor(i / 14);
    const col = i % 14;
    dummy.position.set(-4.68, 1.435 + row * 0.36, 0.32 + col * 0.155);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.92 + (i % 3) * 0.05);
    dummy.updateMatrix();
    mugInst.setMatrixAt(i, dummy.matrix);
    colorScratch.setHex(mugPalette[i % mugPalette.length]);
    mugInst.setColorAt(i, colorScratch);
  }
  mugInst.instanceMatrix.needsUpdate = true;
  if (mugInst.instanceColor) mugInst.instanceColor.needsUpdate = true;
  mugInst.computeBoundingSphere();
  root.add(mugInst);

  // --- 8. HERO PROP: ACOUSTIC STAGE + STAGE CURTAIN + OPEN GUITAR CASE + MUSIC STAND ---
  const stageGroup = new THREE.Group();
  stageGroup.position.set(3.55, 0, -2.85);

  const riser = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.35, 0.16, 2.25)),
    warmWalnutMat
  );
  riser.position.y = 0.08;
  riser.receiveShadow = true;
  stageGroup.add(riser);

  const stageRug = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.75, 0.015, 1.52)),
    rugMat
  );
  stageRug.position.y = 0.168;
  stageRug.receiveShadow = true;
  stageGroup.add(stageRug);

  // Deep burgundy stage backdrop curtain pleats behind acoustic corner
  for (let p = 0; p < 6; p++) {
    const drape = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.85, 12)),
      drapeVelvetMat
    );
    drape.position.set(-0.78 + p * 0.3, 1.58, -1.04 + (p % 2) * 0.03);
    stageGroup.add(drape);
  }

  // Wooden performer stool
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(-0.26, 0.17, 0.08);
  const stoolSeat = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.19, 0.05, 18)),
    mahoganyMat
  );
  stoolSeat.position.y = 0.68;
  stoolSeat.castShadow = true;
  stoolGroup.add(stoolSeat);
  const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.015, 0.7, 8));
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const sLeg = new THREE.Mesh(stoolLegGeo, mahoganyMat);
    sLeg.position.set(Math.cos(ang) * 0.14, 0.34, Math.sin(ang) * 0.14);
    sLeg.rotation.z = -Math.cos(ang) * 0.09;
    sLeg.rotation.x = Math.sin(ang) * 0.09;
    stoolGroup.add(sLeg);
  }
  stageGroup.add(stoolGroup);

  // Sculpted Hourglass Dreadnought Acoustic Guitar
  const guitarGroup = new THREE.Group();
  guitarGroup.position.set(0.32, 0.17, -0.1);
  guitarGroup.rotation.set(-0.18, -0.68, 0.06);

  const gShape = new THREE.Shape();
  gShape.moveTo(0, 0);
  gShape.bezierCurveTo(0.24, 0, 0.25, 0.22, 0.13, 0.28);
  gShape.bezierCurveTo(0.19, 0.36, 0.17, 0.5, 0, 0.52);
  gShape.bezierCurveTo(-0.17, 0.5, -0.19, 0.36, -0.13, 0.28);
  gShape.bezierCurveTo(-0.25, 0.22, -0.24, 0, 0, 0);

  const spruceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd09248, roughness: 0.32, metalness: 0.06 })
  );
  const gBody = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(gShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.012,
        bevelThickness: 0.012,
      })
    ),
    spruceMat
  );
  gBody.position.set(0, 0.08, -0.05);
  gBody.castShadow = true;
  guitarGroup.add(gBody);

  const soundHole = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.056, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x160f0a, roughness: 0.95 }))
  );
  soundHole.position.set(0, 0.37, 0.066);
  guitarGroup.add(soundHole);
  const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.028, 0.02)), mahoganyMat);
  bridge.position.set(0, 0.2, 0.068);
  guitarGroup.add(bridge);
  const guitarNeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.054, 0.56, 0.028)),
    mahoganyMat
  );
  guitarNeck.position.set(0, 0.84, 0.015);
  guitarGroup.add(guitarNeck);
  const headstock = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.14, 0.024)),
    mahoganyMat
  );
  headstock.position.set(0, 1.16, 0.01);
  guitarGroup.add(headstock);
  stageGroup.add(guitarGroup);

  // Open Velvet-Lined Guitar Case on Stage Floor with Dollar Bills for Tips!
  const caseGroup = new THREE.Group();
  caseGroup.position.set(0.32, 0.17, 0.65);
  caseGroup.rotation.y = -0.55;
  const caseBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.09, 0.36)), ironMat);
  caseBottom.position.y = 0.045;
  caseGroup.add(caseBottom);
  const caseLining = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.78, 0.02, 0.3)),
    drapeVelvetMat
  );
  caseLining.position.y = 0.088;
  caseGroup.add(caseLining);
  const caseLid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.05, 0.36)), ironMat);
  caseLid.position.set(0, 0.24, -0.26);
  caseLid.rotation.x = 1.18;
  caseGroup.add(caseLid);
  // Scattered green tip bills inside open case
  const billMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5d8c57, roughness: 0.82 }));
  [-0.16, 0.05, 0.2].forEach((bx, i) => {
    const bill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.006, 0.055)), billMat);
    bill.position.set(bx, 0.104, (i - 1) * 0.04);
    bill.rotation.y = (i - 1) * 0.4;
    caseGroup.add(bill);
  });
  stageGroup.add(caseGroup);

  // Vintage Chrome Vocal Microphone + Black Music Stand with Lyric Sheet
  const micGroup = new THREE.Group();
  micGroup.position.set(-0.5, 0.17, 0.42);
  const micBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 16)), ironMat);
  micBase.position.y = 0.015;
  micGroup.add(micBase);
  const micPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 1.36, 10)), chromeMat);
  micPole.position.y = 0.69;
  micGroup.add(micPole);
  const micHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 12, 10)), chromeMat);
  micHead.scale.set(0.85, 1.15, 0.85);
  micHead.position.set(0.04, 1.38, 0);
  micGroup.add(micHead);
  stageGroup.add(micGroup);

  const standPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.012, 1.08, 8)), ironMat);
  standPole.position.set(-0.78, 0.71, -0.05);
  stageGroup.add(standPole);
  const standDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.26, 0.02)), ironMat);
  standDesk.position.set(-0.78, 1.24, -0.05);
  standDesk.rotation.set(-0.45, 0.6, 0);
  stageGroup.add(standDesk);
  const lyricSheet = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.28, 0.2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.85 }))
  );
  lyricSheet.position.set(-0.77, 1.255, -0.035);
  lyricSheet.rotation.set(-0.45, 0.6, 0);
  stageGroup.add(lyricSheet);

  const cornerPlant = createPottedPlant(trackGeo, trackMat, 1.25, 0x8d4b31);
  cornerPlant.position.set(0.76, 0.16, -0.68);
  stageGroup.add(cornerPlant);

  root.add(stageGroup);
  highlightMap.set('cp-stage-guitar', collectMeshes(stageGroup));
  interactiveProxies.push(
    createInteractiveProxy('cp-stage-guitar', [1.85, 1.65, 1.85], [3.55, 0.9, -2.85])
  );

  // --- 9. RIGHT WALL BUILT-IN BOOKCASE (64 BOOKS), SALON ART GALLERY & PERIMETER BISTRO TABLES ---
  // Tall dark mahogany café bookcase packed with vintage hardcover books!
  const cafeBookcase = new THREE.Group();
  cafeBookcase.position.set(4.62, 0, 0.25);
  const bcFrameBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 2.38, 1.92)), mahoganyMat);
  bcFrameBack.position.set(0.22, 1.19, 0);
  cafeBookcase.add(bcFrameBack);
  [-0.94, 0.94].forEach((sz) => {
    const side = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 2.38, 0.05)), mahoganyMat);
    side.position.set(0.04, 1.19, sz);
    side.castShadow = true;
    cafeBookcase.add(side);
  });
  [0.12, 0.66, 1.16, 1.66, 2.16, 2.36].forEach((sy) => {
    const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.04, 1.86)), warmWalnutMat);
    shelf.position.set(0.04, sy, 0);
    cafeBookcase.add(shelf);
  });

  // 64 InstancedMesh vintage hardcover books across the bookcase shelves
  const bookGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.26, 0.042));
  const bookMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const bookInst = new THREE.InstancedMesh(bookGeo, bookMat, 64);
  const bookColors = [0x7a2420, 0x244a38, 0xb88635, 0x283e5c, 0x5c3728, 0xd8cdb6, 0x4b2a47];
  for (let i = 0; i < 64; i++) {
    const shelfRow = Math.floor(i / 16);
    const slot = i % 16;
    const yBase = [0.66, 1.16, 1.66, 2.16][shelfRow];
    const hScale = 0.78 + ((i * 19) % 35) / 100;
    dummy.position.set(0.02, yBase - 0.5 + 0.14 * hScale + 0.04, -0.82 + slot * 0.105);
    dummy.rotation.set(0, 0, slot === 15 ? 0.14 : 0);
    dummy.scale.set(0.9 + (i % 3) * 0.08, hScale, 0.85 + (i % 4) * 0.1);
    dummy.updateMatrix();
    bookInst.setMatrixAt(i, dummy.matrix);
    colorScratch.setHex(bookColors[i % bookColors.length]);
    bookInst.setColorAt(i, colorScratch);
  }
  bookInst.instanceMatrix.needsUpdate = true;
  if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
  bookInst.computeBoundingSphere();
  cafeBookcase.add(bookInst);
  root.add(cafeBookcase);

  // Additional Perimeter Bistro Tables & Bentwood Chairs (Filling the Café authentically!)
  buildBistroSet(3.15, 2.05, 0.44, false, [0, Math.PI]);
  buildBistroSet(2.85, -0.35, 0.4, true, [0.4, Math.PI + 0.4]);
  buildBistroSet(-2.65, 2.65, 0.42, false, [-0.3, Math.PI - 0.3]);

  // Foreground potted parlor palms & brass torchiere floor lamp
  const rightFrontPlant = createPottedPlant(trackGeo, trackMat, 1.32, 0x7c4128);
  rightFrontPlant.position.set(4.15, 0, 3.35);
  root.add(rightFrontPlant);

  const leftFrontPlant = createPottedPlant(trackGeo, trackMat, 1.15, 0x2c5947);
  leftFrontPlant.position.set(-4.15, 0, 3.45);
  root.add(leftFrontPlant);

  const floorLamp = new THREE.Group();
  floorLamp.position.set(4.15, 0, -1.15);
  const flBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.04, 16)), brassMat);
  flBase.position.y = 0.02;
  floorLamp.add(flBase);
  const flPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 1.65, 10)), brassMat);
  flPole.position.y = 0.84;
  floorLamp.add(flPole);
  const flShade = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.28, 0.24, 16, 1, true)),
    tiffanyGlassMat
  );
  flShade.position.y = 1.72;
  floorLamp.add(flShade);
  root.add(floorLamp);

  // Salon-Style Curated Framed Art Gallery across Brick Walls (9 paintings & vintage posters!)
  const gildedFrameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xba8b3d, roughness: 0.32, metalness: 0.76 })
  );
  const gallerySpecs: Array<{
    tex: THREE.Texture;
    w: number;
    h: number;
    pos: [number, number, number];
    rotY: number;
    gilded: boolean;
  }> = [
    { tex: textures.artCafeOil, w: 0.92, h: 0.68, pos: [-4.32, 2.15, -3.96], rotY: 0, gilded: true },
    { tex: textures.artParisCafe, w: 0.68, h: 0.92, pos: [4.84, 2.18, -1.15], rotY: -Math.PI / 2, gilded: false },
    { tex: textures.artJazzPoster, w: 0.92, h: 0.68, pos: [4.84, 2.15, 2.15], rotY: -Math.PI / 2, gilded: true },
    { tex: textures.artBrownstoneSketch, w: 0.82, h: 0.62, pos: [4.84, 2.68, 0.25], rotY: -Math.PI / 2, gilded: true },
    { tex: textures.artCafeOil, w: 1.05, h: 0.78, pos: [-2.1, 2.15, 4.14], rotY: Math.PI, gilded: true },
    { tex: textures.artParisCafe, w: 0.72, h: 0.96, pos: [0.05, 2.12, 4.14], rotY: Math.PI, gilded: false },
    { tex: textures.artBauhausNyc, w: 0.92, h: 0.68, pos: [2.2, 2.15, 4.14], rotY: Math.PI, gilded: true },
    { tex: textures.artBrownstoneSketch, w: 0.74, h: 0.56, pos: [-4.84, 2.12, 2.95], rotY: Math.PI / 2, gilded: true },
  ];

  gallerySpecs.forEach((g) => {
    const art = createFramedArtwork(
      trackGeo,
      trackMat,
      g.tex,
      g.w,
      g.h,
      g.gilded ? gildedFrameMat : mahoganyMat
    );
    art.position.set(g.pos[0], g.pos[1], g.pos[2]);
    art.rotation.y = g.rotY;
    root.add(art);
  });

  // Brass Wall Sconces dotted along the brick walls
  const sconceGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: new THREE.Color(0xffb552),
      emissiveIntensity: 0.85,
      roughness: 0.3,
    })
  );
  const sconceCoords: Array<[number, number, number, number]> = [
    [4.8, 2.1, -1.9, -Math.PI / 2],
    [4.8, 2.1, 1.35, -Math.PI / 2],
    [-4.8, 2.1, 2.35, Math.PI / 2],
    [3.4, 2.1, 4.1, Math.PI],
  ];
  sconceCoords.forEach(([sx, sy, sz, rotY]) => {
    const sc = new THREE.Group();
    sc.position.set(sx, sy, sz);
    sc.rotation.y = rotY;
    sc.add(new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 12)), brassMat));
    const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), sconceGlowMat);
    globe.position.set(0, 0.06, 0.11);
    sc.add(globe);
    root.add(sc);
  });

  // --- 10. CEILING FANS & STAINED-GLASS TIFFANY PENDANT LAMPS ---
  const ceilingFans: THREE.Group[] = [];
  const buildCeilingFan = (x: number, z: number) => {
    const fan = new THREE.Group();
    fan.position.set(x, roomH, z);
    const rod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 10)),
      brassMat
    );
    rod.position.y = -0.24;
    fan.add(rod);
    const motor = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.11, 16)),
      brassMat
    );
    motor.position.y = -0.5;
    fan.add(motor);
    const spinner = new THREE.Group();
    spinner.position.y = -0.5;
    const bladeGeo = trackGeo(new THREE.BoxGeometry(0.6, 0.014, 0.13));
    for (let i = 0; i < 4; i++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.y = (i * Math.PI) / 2;
      const blade = new THREE.Mesh(bladeGeo, mahoganyMat);
      blade.position.x = 0.4;
      blade.rotation.x = 0.14;
      bladeWrap.add(blade);
      spinner.add(bladeWrap);
    }
    fan.add(spinner);
    root.add(fan);
    ceilingFans.push(spinner);
  };
  buildCeilingFan(-0.05, -0.85);
  buildCeilingFan(2.35, 1.35);

  const lampLocations: Array<[number, number, number, number]> = [
    [-0.04, 2.66, -0.88, 4.4], // Over orange sofa & coffee table
    [-3.45, 2.62, -0.25, 3.8], // Over espresso counter
    [3.5, 2.75, -2.75, 3.4], // Over acoustic stage
  ];

  lampLocations.forEach(([lx, ly, lz, nightIntensity]) => {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(lx, ly, lz);

    const cord = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.009, 0.009, roomH - ly, 8)),
      ironMat
    );
    cord.position.y = (roomH - ly) / 2;
    lampGroup.add(cord);

    const shade = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.32, 0.25, 16, 1, true)),
      tiffanyGlassMat
    );
    lampGroup.add(shade);

    const shadeRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.016, 8, 18)),
      forestPillarMat
    );
    shadeRim.rotation.x = Math.PI / 2;
    shadeRim.position.y = -0.125;
    lampGroup.add(shadeRim);

    const bulbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff5dc,
        emissive: new THREE.Color(0xffc873),
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 10, 8)), bulbMat);
    bulb.position.y = -0.05;
    lampGroup.add(bulb);

    const light = new THREE.PointLight(0xffb45e, nightIntensity * 0.45, 9.5, 1.75);
    light.position.set(0, -0.18, 0);
    lampGroup.add(light);

    root.add(lampGroup);
    practicalLights.push({
      light,
      baseIntensity: nightIntensity,
      dayIntensity: nightIntensity * 0.28,
      emissiveMeshes: [shade, bulb],
      emissiveMax: 1.55,
      emissiveDay: 0.35,
    });
  });

  // --- Micro-animation state ---
  let guitarStrumTimer = 0;

  const triggerEffect = (propId: string) => {
    if (propId === 'cp-espresso-machine') {
      espressoSteamPuffs.forEach((p) => {
        p.activeBoost = 2.4;
      });
    } else if (propId === 'cp-stage-guitar') {
      guitarStrumTimer = 1.4;
    } else if (propId === 'cp-coffee-table') {
      steamPuffs.forEach((p) => {
        p.activeBoost = 1.8;
      });
    }
  };

  const update = (dt: number, elapsed: number, nightFactor: number) => {
    ceilingFans.forEach((spinner, idx) => {
      spinner.rotation.y += dt * (idx === 0 ? 1.15 : 0.92);
    });

    const animatePuffs = (list: SteamPuff[], baseOpacity: number) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.activeBoost = Math.max(0, p.activeBoost - dt * 1.1);
        const cycle = (elapsed * p.speed + p.phase) % 1;
        const lift = cycle * (0.42 + p.activeBoost * 0.24);
        p.mesh.position.set(
          p.basePos.x + Math.sin(elapsed * 2.2 + p.phase) * p.driftX,
          p.basePos.y + lift,
          p.basePos.z + Math.cos(elapsed * 1.9 + p.phase) * 0.025
        );
        const scale = 0.65 + cycle * (1.2 + p.activeBoost * 0.7);
        p.mesh.scale.setScalar(scale);
        const mat = p.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(cycle * Math.PI) * (baseOpacity + p.activeBoost * 0.2);
      }
    };

    animatePuffs(steamPuffs, 0.16);
    animatePuffs(espressoSteamPuffs, 0.12);

    if (guitarStrumTimer > 0) {
      guitarStrumTimer = Math.max(0, guitarStrumTimer - dt);
      guitarGroup.rotation.z = 0.06 + Math.sin(elapsed * 32) * 0.03 * guitarStrumTimer;
    } else {
      guitarGroup.rotation.z = 0.06;
    }

    signMat.emissiveIntensity = 0.26 + nightFactor * 0.78;
    sconceGlowMat.emissiveIntensity = 0.35 + nightFactor * 1.35;

    sunbeamMaterials.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
    });
    dustMotes.update(elapsed);
  };

  return {
    root,
    interactiveProxies,
    highlightMap,
    practicalLights,
    skyBackdropMaterial,
    streetBackdropMaterial,
    streetLampGlowMaterial,
    sunbeamMaterials,
    dustMotesMaterial: dustMotes.material,
    windowPortals,
    sunDirectionBias: new THREE.Vector3(0.16, 0.85, -1.0),
    triggerEffect,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
