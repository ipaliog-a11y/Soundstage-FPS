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

export function buildSeinfeldApartment(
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
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: textures.hardwoodRoughness,
      color: 0xd6ba98, // Warm honey-oak Upper West Side hardwood
      roughness: 0.65,
      metalness: 0.05,
    })
  );
  const plasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe5e0d4, // Thomas Azzari's signature Seinfeld putty-white plaster
      bumpMap: textures.plasterBump,
      bumpScale: 0.008,
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const doveGrayTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8a9298, // Signature muted dove-gray architectural trim & door casings
      roughness: 0.44,
      metalness: 0.04,
    })
  );
  const offWhiteDoorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xedeae2,
      roughness: 0.48,
      metalness: 0.02,
    })
  );
  const oakWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.hardwoodMap,
      normalMap: textures.hardwoodNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      color: 0xc19462,
      roughness: 0.45,
      metalness: 0.04,
    })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4b3322,
      roughness: 0.46,
      metalness: 0.05,
    })
  );
  const kitchenCabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x618a91, // Authentic muted steel-turquoise/blue-gray Seinfeld kitchen cabinets
      roughness: 0.42,
      metalness: 0.06,
    })
  );
  const subwayTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.subwayTileMap,
      bumpMap: textures.subwayTileBump,
      bumpScale: 0.015,
      roughness: 0.22,
      metalness: 0.05,
    })
  );
  const counterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe5e0d5,
      roughness: 0.26,
      metalness: 0.04,
    })
  );
  const slateSofaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: textures.velvetRoughness,
      color: 0x436273, // Iconic structured slate-teal couch
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const tanChairMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      normalMap: textures.velvetNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: textures.velvetRoughness,
      color: 0xb9a88e, // Classic Jerry living-room oatmeal/tan armchair
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const curtainLinenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.velvetMap,
      color: 0xdad4c6,
      roughness: 0.9,
      side: THREE.DoubleSide,
    })
  );
  const beigePlasticMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9d0bd,
      roughness: 0.45,
      metalness: 0.04,
    })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe8ecf1,
      roughness: 0.13,
      metalness: 0.95,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a64c,
      roughness: 0.24,
      metalness: 0.89,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222427,
      roughness: 0.48,
      metalness: 0.82,
    })
  );
  const bikeGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x208d6d,
      roughness: 0.22,
      metalness: 0.78,
    })
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1d1f,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xdcebf0,
      roughness: 0.07,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.25 : 0.19,
      depthWrite: false,
      clearcoat: 1.0,
    })
  );

  // --- 1. AUTHENTIC NYC 1-BEDROOM SHELL (8.8m x 7.8m x 3.05m + Recessed Hallway) ---
  const roomW = 8.8;
  const roomD = 7.8;
  const roomH = 3.05;

  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomW, roomD + 2.0)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -0.8;
  floor.receiveShadow = true;
  root.add(floor);

  const ceiling = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(roomW, roomD + 2.0)),
    offWhiteDoorMat
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, roomH, -0.8);
  root.add(ceiling);

  // Kitchen ceiling soffit beam separating galley kitchen on the left
  const kitchenSoffit = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.0, 0.36, 0.24)),
    plasterMat
  );
  kitchenSoffit.position.set(-2.9, roomH - 0.18, -0.35);
  root.add(kitchenSoffit);

  // West wall (kitchen left side)
  const westWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomD, roomH)), plasterMat);
  westWall.rotation.y = Math.PI / 2;
  westWall.position.set(-roomW / 2, roomH / 2, 0);
  westWall.receiveShadow = true;
  root.add(westWall);

  // South wall behind camera
  const southWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(roomW, roomH)), plasterMat);
  southWall.rotation.y = Math.PI;
  southWall.position.set(0, roomH / 2, roomD / 2);
  southWall.receiveShadow = true;
  root.add(southWall);

  // North back wall split cleanly to form the REAL RECESSED PRIVATE HALLWAY (x = -0.2 to +1.35)
  const northKitchenWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.25, roomH, 0.22)),
    plasterMat
  );
  northKitchenWall.position.set(-2.78, roomH / 2, -3.9);
  northKitchenWall.receiveShadow = true;
  root.add(northKitchenWall);

  // White subway tile backsplash behind kitchen counters & stove
  const backsplash = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.95, 0.96)),
    subwayTileMat
  );
  backsplash.position.set(-2.9, 1.38, -3.78);
  root.add(backsplash);

  const westBacksplash = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.5, 0.96)),
    subwayTileMat
  );
  westBacksplash.rotation.y = Math.PI / 2;
  westBacksplash.position.set(-4.38, 1.38, -3.05);
  root.add(westBacksplash);

  // North right wall (from bike hallway edge to east window corner)
  const northRightWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.15, roomH, 0.22)),
    plasterMat
  );
  northRightWall.position.set(2.85, roomH / 2, -3.9);
  northRightWall.receiveShadow = true;
  root.add(northRightWall);

  // Real recessed inner hallway corridor leading to bathroom & Jerry's bedroom
  const hallBackWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.0, roomH, 0.2)),
    plasterMat
  );
  hallBackWall.position.set(0.55, roomH / 2, -5.45);
  root.add(hallBackWall);

  const hallLeftWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, roomH, 1.65)),
    plasterMat
  );
  hallLeftWall.position.set(-0.32, roomH / 2, -4.68);
  root.add(hallLeftWall);

  const hallRightWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, roomH, 1.65)),
    plasterMat
  );
  hallRightWall.position.set(1.38, roomH / 2, -4.68);
  root.add(hallRightWall);

  const hallHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.85, 0.72, 0.24)),
    plasterMat
  );
  hallHeader.position.set(0.53, roomH - 0.36, -3.9);
  root.add(hallHeader);

  // Dove-gray framed bathroom door at far end of recessed corridor + bedroom door trim on right
  const bathFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.98, 2.18, 0.08)),
    doveGrayTrimMat
  );
  bathFrame.position.set(0.52, 1.09, -5.32);
  root.add(bathFrame);
  const bathDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 2.08, 0.05)),
    offWhiteDoorMat
  );
  bathDoor.position.set(0.52, 1.04, -5.28);
  root.add(bathDoor);
  const bathKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.03, 10, 8)), brassMat);
  bathKnob.position.set(0.84, 1.02, -5.24);
  root.add(bathKnob);

  // Hallway mirror inside corridor
  const hallMirror = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.92, 0.56)),
    doveGrayTrimMat
  );
  hallMirror.position.set(-0.2, 1.56, -4.68);
  root.add(hallMirror);

  // Dove-gray architectural baseboards & crown molding around room
  const baseH = 0.13;
  const westBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, baseH, roomD)),
    doveGrayTrimMat
  );
  westBase.position.set(-roomW / 2 + 0.02, baseH / 2, 0);
  root.add(westBase);
  const northRightBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.15, baseH, 0.04)),
    doveGrayTrimMat
  );
  northRightBase.position.set(2.85, baseH / 2, -3.77);
  root.add(northRightBase);
  const southBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roomW, baseH, 0.04)),
    doveGrayTrimMat
  );
  southBase.position.set(0, baseH / 2, roomD / 2 - 0.02);
  root.add(southBase);

  // --- EAST WALL WITH UPPER WEST SIDE WINDOW, BLINDS, CURTAINS, RADIATOR & MANHATTAN VIEW ---
  const eastNorthSeg = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, roomH, 2.1)),
    plasterMat
  );
  eastNorthSeg.position.set(roomW / 2, roomH / 2, -2.85);
  root.add(eastNorthSeg);

  const eastSouthSeg = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, roomH, 2.9)),
    plasterMat
  );
  eastSouthSeg.position.set(roomW / 2, roomH / 2, 2.45);
  root.add(eastSouthSeg);

  const eastWinHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 0.52, 2.95)),
    plasterMat
  );
  eastWinHeader.position.set(roomW / 2, roomH - 0.26, -0.38);
  root.add(eastWinHeader);

  const eastWinKnee = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.3, 0.78, 2.95)),
    plasterMat
  );
  eastWinKnee.position.set(roomW / 2, 0.39, -0.38);
  root.add(eastWinKnee);

  const winSill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.4, 0.06, 2.92)),
    doveGrayTrimMat
  );
  winSill.position.set(roomW / 2 - 0.06, 0.8, -0.38);
  root.add(winSill);

  [-1.78, -0.38, 1.02].forEach((wz) => {
    const m = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 1.78, 0.085)),
      doveGrayTrimMat
    );
    m.position.set(roomW / 2 - 0.05, 1.68, wz);
    root.add(m);
  });

  const eastGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.8, 1.76)), glassMat);
  eastGlass.rotation.y = -Math.PI / 2;
  eastGlass.position.set(roomW / 2 - 0.02, 1.68, -0.38);
  eastGlass.renderOrder = 2;
  root.add(eastGlass);

  // White Venetian blinds (InstancedMesh) + soft linen side curtains
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.012, 2.72));
  const slatInst = new THREE.InstancedMesh(slatGeo, offWhiteDoorMat, 14);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 14; i++) {
    dummy.position.set(roomW / 2 - 0.14, 2.48 - i * 0.044, -0.38);
    dummy.rotation.set(0, 0, 0.25);
    dummy.updateMatrix();
    slatInst.setMatrixAt(i, dummy.matrix);
  }
  slatInst.instanceMatrix.needsUpdate = true;
  slatInst.computeBoundingSphere();
  root.add(slatInst);

  [-1.76, 1.0].forEach((cz) => {
    for (let f = 0; f < 3; f++) {
      const drp = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.085, 2.02, 10)),
        curtainLinenMat
      );
      drp.position.set(roomW / 2 - 0.18 + (f % 2) * 0.02, 1.56, cz + (f - 1) * 0.08);
      root.add(drp);
    }
  });

  // Classic NYC Ribbed Cast-Iron Radiator beneath window
  const radGroup = new THREE.Group();
  radGroup.position.set(roomW / 2 - 0.3, 0, -0.38);
  const radFinGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.58, 0.042));
  for (let i = 0; i < 12; i++) {
    const fin = new THREE.Mesh(radFinGeo, offWhiteDoorMat);
    fin.position.set(0, 0.34, -0.78 + i * 0.142);
    fin.castShadow = true;
    radGroup.add(fin);
  }
  root.add(radGroup);

  // GPU-only Physically-Based Daylight Window Portal (RectAreaLight)
  if (!isSoftwareGl) {
    const portal = new THREE.RectAreaLight(0xfff4e0, 3.6, 2.7, 1.7);
    portal.position.set(roomW / 2 - 0.2, 1.68, -0.38);
    portal.lookAt(0, 1.0, -0.38);
    root.add(portal);
    windowPortals.push(portal);
  }

  // Photorealistic Upper West Side Manhattan Brownstone Backdrop outside East Window
  const skyBackdropMaterial = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x8cb8e4, side: THREE.BackSide })
  );
  root.add(new THREE.Mesh(trackGeo(new THREE.SphereGeometry(28, 20, 14)), skyBackdropMaterial));

  const streetBackdropMaterial = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.nycStreetMap,
      color: 0xffffff,
      side: THREE.DoubleSide,
    })
  );
  const acrossStreet = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(18.5, 10.2)),
    streetBackdropMaterial
  );
  acrossStreet.rotation.y = -Math.PI / 2;
  acrossStreet.position.set(12.2, 2.6, -0.38);
  root.add(acrossStreet);

  // Volumetric Sunlight Shafts + Dust Motes streaming through East Window
  [-1.02, 0.28].forEach((bz) => {
    const { mesh, material } = createVolumetricSunbeam(trackGeo, trackMat, 1.38, 4.4);
    mesh.position.set(2.68, 1.48, bz);
    mesh.rotation.set(0, -Math.PI / 2, 0.58);
    root.add(mesh);
    sunbeamMaterials.push(material);
  });

  const dustMotes = createDustMotes(
    trackGeo,
    trackMat,
    textures.dustMoteMap,
    65,
    [2.1, 1.42, -0.35],
    [3.6, 1.85, 3.4]
  );
  root.add(dustMotes.points);

  // --- 2. FULLY OUTFITTED LEFT GALLEY KITCHEN (STOVE, FRIDGE, SINK, 18 CEREAL BOXES, POT RACK) ---
  const kitchenGroup = new THREE.Group();

  // Back counter cabinets + 4-burner gas range/oven + stainless exhaust hood!
  const backCabLeft = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.42, 0.88, 0.72)),
    kitchenCabMat
  );
  backCabLeft.position.set(-3.62, 0.44, -3.42);
  backCabLeft.castShadow = true;
  backCabLeft.receiveShadow = true;
  kitchenGroup.add(backCabLeft);

  const backTopLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.46, 0.048, 0.76)), counterMat);
  backTopLeft.position.set(-3.62, 0.904, -3.41);
  kitchenGroup.add(backTopLeft);

  // Authentic 4-burner apartment gas stove & oven range + kettle + exhaust hood
  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(-2.48, 0, -3.42);
  const stoveBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.78, 0.89, 0.72)),
    offWhiteDoorMat
  );
  stoveBody.position.y = 0.445;
  stoveBody.castShadow = true;
  stoveGroup.add(stoveBody);
  const ovenWindow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.34, 0.03)), darkMetalMat);
  ovenWindow.position.set(0, 0.46, 0.36);
  stoveGroup.add(ovenWindow);
  const ovenHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.56, 8)),
    chromeMat
  );
  ovenHandle.rotation.z = Math.PI / 2;
  ovenHandle.position.set(0, 0.7, 0.4);
  stoveGroup.add(ovenHandle);
  // 4 black burner grates + chrome stovetop kettle
  [
    [-0.19, -0.14],
    [0.19, -0.14],
    [-0.19, 0.14],
    [0.19, 0.14],
  ].forEach(([bx, bz]) => {
    const grate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.095, 0.105, 0.02, 12)),
      darkMetalMat
    );
    grate.position.set(bx, 0.905, bz);
    stoveGroup.add(grate);
  });
  const kettle = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.095, 14, 10)),
    chromeMat
  );
  kettle.scale.set(1, 0.8, 1);
  kettle.position.set(0.19, 0.98, 0.14);
  stoveGroup.add(kettle);
  // Range hood overhead
  const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.16, 0.54)), chromeMat);
  hood.position.set(0, 1.72, -0.08);
  stoveGroup.add(hood);
  kitchenGroup.add(stoveGroup);

  // Upper turquoise kitchen wall cabinet above stove
  const upperCab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.65, 0.38)),
    kitchenCabMat
  );
  upperCab.position.set(-2.48, 2.18, -3.58);
  kitchenGroup.add(upperCab);

  // Retro White Refrigerator on West Wall covered in magnets, menus & cereal boxes on top!
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(-3.95, 0, -2.05);
  fridgeGroup.rotation.y = Math.PI / 2;
  const fridgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.22, metalness: 0.14 })
  );
  const fridgeBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 1.84, 0.74)), fridgeMat);
  fridgeBody.position.y = 0.92;
  fridgeBody.castShadow = true;
  fridgeGroup.add(fridgeBody);

  const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.02, 0.02)), darkMetalMat);
  seam.position.set(0, 1.36, 0.37);
  fridgeGroup.add(seam);

  [1.54, 1.06].forEach((hy) => {
    const h = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.26, 10)),
      chromeMat
    );
    h.position.set(0.3, hy, 0.41);
    fridgeGroup.add(h);
  });

  // Colorful magnets, photos, takeout menus & red potholder on fridge front
  [0xd9483b, 0xe8b938, 0x3478b5, 0x3b965d, 0xf2ede0, 0xc24938, 0x26547c, 0xf2d15b].forEach(
    (col, i) => {
      const mag = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.085, 0.095, 0.012)),
        trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }))
      );
      mag.position.set(-0.26 + (i % 4) * 0.16, 1.66 - Math.floor(i / 4) * 0.16, 0.38);
      mag.rotation.z = ((i % 3) - 1) * 0.08;
      fridgeGroup.add(mag);
    }
  );
  // Breadbox & extra cereal boxes perched on top of the refrigerator!
  const breadbox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.18, 0.24)), chromeMat);
  breadbox.position.set(-0.18, 1.93, 0.06);
  fridgeGroup.add(breadbox);
  kitchenGroup.add(fridgeGroup);

  // Half-Wall Pass-Through Oak Breakfast Peninsula (z = -0.35) with SINK, FAUCET & APPLIANCES!
  const islandBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.75, 0.94, 0.68)),
    kitchenCabMat
  );
  islandBase.position.set(-2.98, 0.47, -0.35);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  kitchenGroup.add(islandBase);

  const islandTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.88, 0.06, 0.88)), oakWoodMat);
  islandTop.position.set(-2.98, 0.97, -0.28);
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  kitchenGroup.add(islandTop);

  // Stainless steel sink basin & gooseneck chrome faucet on peninsula
  const sinkBasin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.02, 0.42)), chromeMat);
  sinkBasin.position.set(-3.45, 1.005, -0.32);
  kitchenGroup.add(sinkBasin);
  const faucetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-3.45, 1.01, -0.5),
    new THREE.Vector3(-3.45, 1.24, -0.49),
    new THREE.Vector3(-3.45, 1.28, -0.38),
    new THREE.Vector3(-3.45, 1.21, -0.34),
  ]);
  kitchenGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(faucetCurve, 12, 0.012, 8, false)), chromeMat)
  );
  // Dish soap bottle, paper towel roll, wooden knife block, coffee maker & blender!
  const soapBottle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.18, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x389c62, roughness: 0.3 }))
  );
  soapBottle.position.set(-3.06, 1.09, -0.46);
  kitchenGroup.add(soapBottle);
  const paperTowel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 14)),
    offWhiteDoorMat
  );
  paperTowel.position.set(-3.92, 1.14, -0.42);
  kitchenGroup.add(paperTowel);
  const knifeBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.22, 0.16)), oakWoodMat);
  knifeBlock.position.set(-2.62, 1.11, -0.44);
  knifeBlock.rotation.z = 0.2;
  kitchenGroup.add(knifeBlock);
  // Retro microwave & chrome toaster on back counter
  const microwave = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.48, 0.28, 0.34)),
    offWhiteDoorMat
  );
  microwave.position.set(-3.92, 1.07, -3.4);
  microwave.castShadow = true;
  kitchenGroup.add(microwave);
  const microWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.2, 0.02)), darkMetalMat);
  microWin.position.set(-3.96, 1.07, -3.225);
  kitchenGroup.add(microWin);
  const toaster = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.18, 0.15)), chromeMat);
  toaster.position.set(-3.24, 1.02, -3.38);
  kitchenGroup.add(toaster);
  // Coffee maker + fruit bowl on breakfast bar
  const coffeeMaker = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 0.3, 0.22)),
    darkMetalMat
  );
  coffeeMaker.position.set(-2.12, 1.15, -0.35);
  kitchenGroup.add(coffeeMaker);
  const fruitBowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 0.08, 14)),
    oakWoodMat
  );
  fruitBowl.position.set(-2.45, 1.04, -0.1);
  kitchenGroup.add(fruitBowl);
  [0xd94235, 0xf0be32, 0x5c9e42].forEach((c, i) => {
    const f = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.042, 10, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }))
    );
    f.position.set(-2.45 + (i - 1) * 0.045, 1.09, -0.1 + (i % 2) * 0.03);
    kitchenGroup.add(f);
  });

  // Two retro swivel counter stools facing the kitchen pass-through bar
  [-3.48, -2.36].forEach((sx) => {
    const stool = new THREE.Group();
    stool.position.set(sx, 0, 0.34);
    stool.add(createContactShadow(0.52, 0.52, textures.contactShadowMap, 0.35));
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.17, 0.21, 0.04, 16)),
      chromeMat
    );
    base.position.y = 0.02;
    stool.add(base);
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.64, 12)),
      chromeMat
    );
    pole.position.y = 0.34;
    stool.add(pole);
    const cushion = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.185, 0.175, 0.075, 18)),
      slateSofaMat
    );
    cushion.position.y = 0.68;
    cushion.castShadow = true;
    stool.add(cushion);
    kitchenGroup.add(stool);
  });

  // HERO PROP: Open Wooden Cereal Wall Packed with 16 Iconic 1990s Cereal Boxes!
  const cerealGroup = new THREE.Group();
  cerealGroup.position.set(-3.45, 0, -3.76);

  [1.56, 1.98, 2.38].forEach((sy, idx) => {
    const shelfW = idx === 2 ? 1.55 : 1.72;
    const shelfBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shelfW, 0.04, 0.32)),
      oakWoodMat
    );
    shelfBoard.position.set(-0.08, sy, 0.15);
    shelfBoard.castShadow = true;
    cerealGroup.add(shelfBoard);
  });

  const boxGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.31, 0.078));
  const sideBoxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4ecd9, roughness: 0.65 }));
  const boxMaterials = textures.cerealBoxMaps.map((tex) => {
    const frontMat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 }));
    return [sideBoxMat, sideBoxMat, sideBoxMat, sideBoxMat, frontMat, sideBoxMat];
  });

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const idx = (row * 6 + col) % boxMaterials.length;
      const box = new THREE.Mesh(boxGeo, boxMaterials[idx]);
      box.position.set(-0.78 + col * 0.275, 1.74 + row * 0.42, 0.17);
      box.rotation.y = (col % 2 === 0 ? 1 : -1) * 0.06;
      box.castShadow = true;
      cerealGroup.add(box);
    }
  }
  // Extra 4 cereal boxes on top shelf + 2 on top of the refrigerator!
  for (let col = 0; col < 4; col++) {
    const box = new THREE.Mesh(boxGeo, boxMaterials[(col + 2) % boxMaterials.length]);
    box.position.set(-0.55 + col * 0.3, 2.56, 0.17);
    box.rotation.y = (col % 2 === 0 ? -1 : 1) * 0.05;
    cerealGroup.add(box);
  }

  kitchenGroup.add(cerealGroup);
  root.add(kitchenGroup);
  highlightMap.set('sf-cereal-shelf', collectMeshes(cerealGroup));
  interactiveProxies.push(
    createInteractiveProxy('sf-cereal-shelf', [1.95, 1.25, 0.55], [-3.45, 2.02, -3.5])
  );

  // --- 3. HERO PROP: KRAMER'S AUTHENTIC ANGLED FRONT DOOR, DEADBOLTS, INTERCOM & COAT RACK ---
  const angledEntryGroup = new THREE.Group();
  angledEntryGroup.position.set(-1.12, 0, -3.38);
  angledEntryGroup.rotation.y = 0.44; // Iconic ~25° Seinfeld angled entry wall!

  const angledWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.88, roomH, 0.2)),
    plasterMat
  );
  angledWall.position.set(0, roomH / 2, -0.06);
  angledWall.receiveShadow = true;
  angledEntryGroup.add(angledWall);

  const doorCasing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.12, 2.26, 0.14)),
    doveGrayTrimMat
  );
  doorCasing.position.set(-0.08, 1.13, 0.04);
  angledEntryGroup.add(doorCasing);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.54, 0, 0.07);

  const doorSlab = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.94, 2.18, 0.058)),
    offWhiteDoorMat
  );
  doorSlab.position.set(0.47, 1.09, 0.03);
  doorSlab.castShadow = true;
  doorPivot.add(doorSlab);

  [0.6, 1.56].forEach((py) => {
    const inset = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 0.7, 0.02)),
      doveGrayTrimMat
    );
    inset.position.set(0.47, py, 0.06);
    doorPivot.add(inset);
  });

  const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 12, 10)), brassMat);
  knob.position.set(0.83, 1.0, 0.09);
  doorPivot.add(knob);
  // Double NYC brass deadbolts + brass chain lock + peephole
  [1.14, 1.28].forEach((dy) => {
    const db = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.028, 12)),
      brassMat
    );
    db.rotation.x = Math.PI / 2;
    db.position.set(0.83, dy, 0.072);
    doorPivot.add(db);
  });
  const peephole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.02, 10)),
    brassMat
  );
  peephole.rotation.x = Math.PI / 2;
  peephole.position.set(0.47, 1.54, 0.068);
  doorPivot.add(peephole);
  angledEntryGroup.add(doorPivot);

  // Iconic white NYC Lobby Intercom Panel + wall coat hooks + entry mat
  const intercomPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.17, 0.27, 0.045)),
    offWhiteDoorMat
  );
  intercomPlate.position.set(0.66, 1.36, 0.06);
  angledEntryGroup.add(intercomPlate);

  const intercomLedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9483b,
      emissive: new THREE.Color(0xff4230),
      emissiveIntensity: 0.25,
      roughness: 0.2,
    })
  );
  const intercomLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.016, 8, 8)),
    intercomLedMat
  );
  intercomLed.position.set(0.66, 1.44, 0.088);
  angledEntryGroup.add(intercomLed);

  const entryMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.86, 0.016, 0.52)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x5c5045, roughness: 0.95 }))
  );
  entryMat.position.set(-0.08, 0.008, 0.48);
  angledEntryGroup.add(entryMat);

  root.add(angledEntryGroup);
  highlightMap.set('sf-front-door', collectMeshes(angledEntryGroup));
  interactiveProxies.push(
    createInteractiveProxy('sf-front-door', [1.7, 2.3, 0.92], [-1.12, 1.15, -3.28])
  );

  // --- 4. HERO PROP: WALL-MOUNTED GREEN KLEIN MOUNTAIN BIKE & HELMET ---
  const bikeGroup = new THREE.Group();
  bikeGroup.position.set(0.68, 1.7, -3.7);

  [-0.35, 0.35].forEach((hx) => {
    const hook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.22)), darkMetalMat);
    hook.position.set(hx, 0.22, -0.11);
    bikeGroup.add(hook);
  });

  const addTube = (p1: THREE.Vector3, p2: THREE.Vector3, radius: number, mat: THREE.Material) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, len, 10)), mat);
    tube.position.copy(p1).add(p2).multiplyScalar(0.5);
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    tube.castShadow = true;
    bikeGroup.add(tube);
  };

  const bb = new THREE.Vector3(-0.08, -0.22, 0);
  const seatCluster = new THREE.Vector3(-0.23, 0.22, 0);
  const headTop = new THREE.Vector3(0.32, 0.24, 0);
  const headBot = new THREE.Vector3(0.36, 0.09, 0);
  const rearAxle = new THREE.Vector3(-0.54, -0.2, 0);
  const frontAxle = new THREE.Vector3(0.54, -0.2, 0);

  addTube(bb, seatCluster, 0.021, bikeGreenMat);
  addTube(seatCluster, headTop, 0.023, bikeGreenMat);
  addTube(bb, headBot, 0.027, bikeGreenMat);
  addTube(headTop, headBot, 0.024, bikeGreenMat);
  addTube(seatCluster, rearAxle, 0.014, bikeGreenMat);
  addTube(bb, rearAxle, 0.015, bikeGreenMat);
  addTube(headBot, frontAxle, 0.016, bikeGreenMat);

  addTube(seatCluster, new THREE.Vector3(-0.27, 0.34, 0), 0.013, chromeMat);
  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.042, 0.095)), tireMat);
  saddle.position.set(-0.27, 0.36, 0);
  bikeGroup.add(saddle);

  addTube(headTop, new THREE.Vector3(0.37, 0.34, 0), 0.014, chromeMat);
  const handlebar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.54, 10)),
    chromeMat
  );
  handlebar.rotation.x = Math.PI / 2;
  handlebar.position.set(0.38, 0.34, 0);
  bikeGroup.add(handlebar);

  const bikeWheels: THREE.Group[] = [];
  [rearAxle, frontAxle].forEach((axlePos) => {
    const wheel = new THREE.Group();
    wheel.position.copy(axlePos);
    const tire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.295, 0.027, 10, 24)), tireMat);
    tire.castShadow = true;
    wheel.add(tire);
    wheel.add(new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.272, 0.01, 8, 24)), chromeMat));
    const hub = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.068, 10)),
      chromeMat
    );
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.003, 0.003, 0.54, 6));
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(spokeGeo, chromeMat);
      sp.rotation.z = (s * Math.PI) / 4;
      wheel.add(sp);
    }
    bikeGroup.add(wheel);
    bikeWheels.push(wheel);
  });

  root.add(bikeGroup);
  highlightMap.set('sf-klein-bike', collectMeshes(bikeGroup));
  interactiveProxies.push(
    createInteractiveProxy('sf-klein-bike', [1.8, 1.0, 0.52], [0.68, 1.7, -3.58])
  );

  // --- 5. SMALL ROUND OAK DINING TABLE & WINDSOR CHAIRS BEHIND THE COUCH ---
  const diningGroup = new THREE.Group();
  diningGroup.position.set(-1.58, 0, 1.55);
  diningGroup.add(createContactShadow(1.22, 1.22, textures.contactShadowMap, 0.38));

  const dTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.042, 24)),
    oakWoodMat
  );
  dTop.position.y = 0.73;
  dTop.castShadow = true;
  dTop.receiveShadow = true;
  diningGroup.add(dTop);

  const dPed = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.052, 0.14, 0.71, 14)),
    oakWoodMat
  );
  dPed.position.y = 0.355;
  diningGroup.add(dPed);

  // Tabletop breakfast props: coffee mug, napkin holder & folded newspaper
  const dMug = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f0e4, roughness: 0.2 }))
  );
  dMug.position.set(0.14, 0.795, -0.08);
  diningGroup.add(dMug);
  const dPaper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.25, 0.016, 0.3)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.magazineSpreadMap, roughness: 0.65 }))
  );
  dPaper.position.set(-0.14, 0.76, 0.08);
  dPaper.rotation.y = 0.3;
  diningGroup.add(dPaper);

  [-0.7, 0.7].forEach((cx) => {
    const dc = new THREE.Group();
    dc.position.set(cx, 0, 0);
    dc.rotation.y = cx < 0 ? Math.PI / 2 : -Math.PI / 2;
    const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.41, 0.04, 0.41)), oakWoodMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    dc.add(seat);
    const backBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.41, 0.075, 0.035)), oakWoodMat);
    backBar.position.set(0, 0.84, -0.185);
    dc.add(backBar);
    [-0.15, 0, 0.15].forEach((sx) => {
      const sp = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.38, 8)),
        oakWoodMat
      );
      sp.position.set(sx, 0.64, -0.185);
      dc.add(sp);
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.015, 0.012, 0.45, 8)),
        oakWoodMat
      );
      leg.position.set(Math.cos(a) * 0.155, 0.225, Math.sin(a) * 0.155);
      dc.add(leg);
    }
    diningGroup.add(dc);
  });
  root.add(diningGroup);

  // --- 6. LIVING ROOM RUG, SLATE-TEAL SOFA, TAN ARMCHAIR, END TABLE LAMP & GLASS COFFEE TABLE ---
  const rug = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.25, 0.016, 2.95)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.wovenRugMap,
        normalMap: textures.velvetNormal,
        normalScale: new THREE.Vector2(0.38, 0.38),
        roughness: 0.94,
      })
    )
  );
  rug.position.set(0.95, 0.01, 0.85);
  rug.receiveShadow = true;
  root.add(rug);

  const sofaTableGroup = new THREE.Group();

  // Structured Slate-Teal 3-Seat Sofa facing East (+X) toward TV
  const sofa = new THREE.Group();
  sofa.position.set(0.08, 0, 0.88);
  sofa.rotation.y = Math.PI / 2;
  sofa.add(createContactShadow(2.45, 1.14, textures.contactShadowMap, 0.48));

  const sBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.24, 0.16, 0.9)), darkWoodMat);
  sBase.position.y = 0.16;
  sBase.castShadow = true;
  sofa.add(sBase);

  const sCushShape = new THREE.Shape();
  sCushShape.moveTo(-0.3, -0.33);
  sCushShape.lineTo(0.3, -0.33);
  sCushShape.lineTo(0.3, 0.33);
  sCushShape.lineTo(-0.3, 0.33);
  sCushShape.closePath();
  const sCushGeo = trackGeo(
    new THREE.ExtrudeGeometry(sCushShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.048,
      bevelThickness: 0.045,
    })
  );
  sCushGeo.rotateX(Math.PI / 2);

  [-0.7, 0, 0.7].forEach((cx) => {
    const seatCush = new THREE.Mesh(sCushGeo, slateSofaMat);
    seatCush.position.set(cx, 0.41, 0.06);
    seatCush.castShadow = true;
    seatCush.receiveShadow = true;
    sofa.add(seatCush);

    const backCush = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.68, 0.48, 0.19)),
      slateSofaMat
    );
    backCush.position.set(cx, 0.65, -0.31);
    backCush.rotation.x = -0.1;
    backCush.castShadow = true;
    sofa.add(backCush);
  });

  [-1.08, 1.08].forEach((ax) => {
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.49, 0.9)), slateSofaMat);
    arm.position.set(ax, 0.44, 0);
    arm.castShadow = true;
    sofa.add(arm);

    const roll = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.92, 14)),
      slateSofaMat
    );
    roll.rotation.x = Math.PI / 2;
    roll.position.set(ax, 0.67, 0);
    sofa.add(roll);
  });

  // Draped throw blanket & accent throw pillow
  const throwBlanket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.36, 0.42)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.velvetMap,
        color: 0xb95a3d,
        roughness: 0.9,
      })
    )
  );
  throwBlanket.position.set(1.09, 0.63, 0.08);
  sofa.add(throwBlanket);

  const sofaPillow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.3, 0.12)),
    tanChairMat
  );
  sofaPillow.position.set(-0.78, 0.58, -0.12);
  sofaPillow.rotation.set(-0.2, 0.35, 0.12);
  sofa.add(sofaPillow);
  sofaTableGroup.add(sofa);

  // Jerry's Classic Tan/Oatmeal Armchair angled diagonally near the sofa & window!
  const armchair = new THREE.Group();
  armchair.position.set(1.38, 0, -0.82);
  armchair.rotation.y = -0.52;
  armchair.add(createContactShadow(1.05, 1.02, textures.contactShadowMap, 0.42));
  const acSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.24, 0.7)), tanChairMat);
  acSeat.position.y = 0.34;
  acSeat.castShadow = true;
  armchair.add(acSeat);
  const acBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.64, 0.18)), tanChairMat);
  acBack.position.set(0, 0.7, -0.29);
  acBack.rotation.x = -0.1;
  acBack.castShadow = true;
  armchair.add(acBack);
  [-0.38, 0.38].forEach((ax) => {
    const a = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.44, 0.7)), tanChairMat);
    a.position.set(ax, 0.44, 0);
    a.castShadow = true;
    armchair.add(a);
  });
  root.add(armchair);

  // Oak End Table with Classic Ceramic Table Lamp right beside the couch!
  const endTable = new THREE.Group();
  endTable.position.set(0.08, 0, 2.38);
  endTable.add(createContactShadow(0.68, 0.68, textures.contactShadowMap, 0.34));
  const etTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.045, 0.56)), oakWoodMat);
  etTop.position.y = 0.6;
  etTop.castShadow = true;
  endTable.add(etTop);
  const etShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.03, 0.48)), oakWoodMat);
  etShelf.position.y = 0.18;
  endTable.add(etShelf);
  [
    [-0.24, -0.24],
    [0.24, -0.24],
    [-0.24, 0.24],
    [0.24, 0.24],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.6, 0.045)), oakWoodMat);
    leg.position.set(lx, 0.3, lz);
    endTable.add(leg);
  });
  // Ceramic lamp base + pleated linen shade
  const etLampBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.105, 0.28, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x3b5868, roughness: 0.26 }))
  );
  etLampBase.position.y = 0.76;
  endTable.add(etLampBase);
  const etShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4ead4,
      emissive: new THREE.Color(0xffc773),
      emissiveIntensity: 0.55,
      roughness: 0.74,
      side: THREE.DoubleSide,
    })
  );
  const etShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.13, 0.22, 0.24, 16, 1, true)),
    etShadeMat
  );
  etShade.position.y = 1.01;
  endTable.add(etShade);
  root.add(endTable);

  // Oak & Glass Coffee Table with cereal bowl, spoon, TV remote, cordless phone & magazine
  const ct = new THREE.Group();
  ct.position.set(1.42, 0, 0.88);
  ct.add(createContactShadow(1.02, 1.5, textures.contactShadowMap, 0.38));

  const frameLongGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.055, 1.38));
  const frameShortGeo = trackGeo(new THREE.BoxGeometry(0.8, 0.055, 0.055));
  [-0.37, 0.37].forEach((fx) => {
    const b = new THREE.Mesh(frameLongGeo, oakWoodMat);
    b.position.set(fx, 0.42, 0);
    ct.add(b);
  });
  [-0.66, 0.66].forEach((fz) => {
    const b = new THREE.Mesh(frameShortGeo, oakWoodMat);
    b.position.set(0, 0.42, fz);
    ct.add(b);
  });
  [
    [-0.36, -0.64],
    [0.36, -0.64],
    [-0.36, 0.64],
    [0.36, 0.64],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.42, 0.055)), oakWoodMat);
    leg.position.set(lx, 0.21, lz);
    leg.castShadow = true;
    ct.add(leg);
  });
  const glassTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.018, 1.3)), glassMat);
  glassTop.position.y = 0.44;
  glassTop.renderOrder = 2;
  ct.add(glassTop);

  const bowl = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.092, 0.06, 0.072, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f3eb, roughness: 0.2 }))
  );
  bowl.position.set(-0.08, 0.486, -0.25);
  ct.add(bowl);
  const spoon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8)), chromeMat);
  spoon.position.set(-0.04, 0.52, -0.24);
  spoon.rotation.z = -0.55;
  ct.add(spoon);
  const ctMag = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.014, 0.3)),
    trackMat(new THREE.MeshStandardMaterial({ map: textures.magazineSpreadMap, roughness: 0.45 }))
  );
  ctMag.position.set(0.08, 0.456, -0.02);
  ctMag.rotation.y = -0.22;
  ct.add(ctMag);
  const remote = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.02, 0.18)), darkMetalMat);
  remote.position.set(0.16, 0.46, 0.34);
  remote.rotation.y = 0.32;
  ct.add(remote);

  sofaTableGroup.add(ct);
  root.add(sofaTableGroup);
  highlightMap.set('sf-blue-sofa', collectMeshes(sofaTableGroup));
  interactiveProxies.push(
    createInteractiveProxy('sf-blue-sofa', [2.35, 0.95, 2.45], [0.75, 0.5, 0.88])
  );

  // --- 7. HERO PROP: WINDOW COMPUTER NOOK (MACINTOSH, ANSWERING MACHINE, BANKER'S LAMP) ---
  const deskGroup = new THREE.Group();
  deskGroup.position.set(3.15, 0, -2.75);
  deskGroup.add(createContactShadow(1.6, 1.0, textures.contactShadowMap, 0.42));

  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.058, 0.76)), oakWoodMat);
  deskTop.position.y = 0.74;
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  const drawerPed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.71, 0.66)), oakWoodMat);
  drawerPed.position.set(0.46, 0.355, 0);
  drawerPed.castShadow = true;
  deskGroup.add(drawerPed);
  // Brass drawer pulls
  [0.2, 0.42, 0.6].forEach((dy) => {
    const pull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.018, 0.024)), brassMat);
    pull.position.set(0.46, dy, 0.34);
    deskGroup.add(pull);
  });

  [-0.66].forEach((lx) => {
    [-0.3, 0.3].forEach((lz) => {
      const dLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.72, 0.052)), oakWoodMat);
      dLeg.position.set(lx, 0.36, lz);
      deskGroup.add(dLeg);
    });
  });

  // Beige 1990s Apple Macintosh Desktop + CRT Screen + Keyboard + Mouse
  const pcBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.105, 0.38)),
    beigePlasticMat
  );
  pcBase.position.set(-0.08, 0.822, -0.06);
  pcBase.castShadow = true;
  deskGroup.add(pcBase);

  const crtShell = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.4, 0.35, 0.36)),
    beigePlasticMat
  );
  crtShell.position.set(-0.08, 1.05, -0.08);
  crtShell.castShadow = true;
  deskGroup.add(crtShell);

  const crtScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.crtScreenMap,
      emissiveMap: textures.crtScreenMap,
      emissive: new THREE.Color(0xcce2ff),
      emissiveIntensity: 0.45,
      roughness: 0.18,
    })
  );
  const crtScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.32, 0.25)), crtScreenMat);
  crtScreen.position.set(-0.08, 1.055, 0.104);
  deskGroup.add(crtScreen);

  const keyboard = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.15)),
    beigePlasticMat
  );
  keyboard.position.set(-0.08, 0.785, 0.23);
  keyboard.rotation.x = 0.09;
  deskGroup.add(keyboard);
  const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.025, 0.09)), beigePlasticMat);
  mouse.position.set(0.22, 0.78, 0.23);
  deskGroup.add(mouse);

  // Classic Corded Phone + Blinking Answering Machine + Yellow Stand-Up Legal Pad!
  const phoneBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.17, 0.065, 0.19)),
    beigePlasticMat
  );
  phoneBase.position.set(0.45, 0.802, 0.06);
  deskGroup.add(phoneBase);
  const ansMachine = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.048, 0.14)),
    darkMetalMat
  );
  ansMachine.position.set(0.46, 0.794, -0.18);
  deskGroup.add(ansMachine);
  const legalPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 0.015, 0.26)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf2e38c, roughness: 0.84 }))
  );
  legalPad.position.set(-0.5, 0.776, 0.14);
  legalPad.rotation.y = 0.15;
  deskGroup.add(legalPad);

  // Iconic Green-Shaded Brass Banker's Desk Lamp!
  const blBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 0.03, 14)), brassMat);
  blBase.position.set(-0.52, 0.785, -0.2);
  deskGroup.add(blBase);
  const blStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 10)), brassMat);
  blStem.position.set(-0.52, 0.96, -0.2);
  deskGroup.add(blStem);
  const blShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e6b44,
      emissive: new THREE.Color(0x47b575),
      emissiveIntensity: 0.45,
      roughness: 0.22,
    })
  );
  const blShade = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 12, 1, false, 0, Math.PI)),
    blShadeMat
  );
  blShade.rotation.z = Math.PI / 2;
  blShade.position.set(-0.52, 1.12, -0.16);
  deskGroup.add(blShade);

  // Black swivel office chair
  const chair = new THREE.Group();
  chair.position.set(-0.1, 0, 0.76);
  chair.rotation.y = 0.35;
  const cStem = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 10)),
    darkMetalMat
  );
  cStem.position.y = 0.22;
  chair.add(cStem);
  const cSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.08, 0.43)), darkMetalMat);
  cSeat.position.y = 0.46;
  chair.add(cSeat);
  const cBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.43, 0.4, 0.068)), darkMetalMat);
  cBack.position.set(0, 0.71, 0.19);
  chair.add(cBack);
  deskGroup.add(chair);

  // Potted apartment ficus beside window & desk
  const windowPlant = createPottedPlant(trackGeo, trackMat, 1.18, 0x8f5638);
  windowPlant.position.set(0.86, 0, 0.88);
  deskGroup.add(windowPlant);

  const crtLight = new THREE.PointLight(0xa7d0ff, 0.65, 3.6, 2.0);
  crtLight.position.set(-0.08, 1.08, 0.35);
  deskGroup.add(crtLight);
  practicalLights.push({
    light: crtLight,
    baseIntensity: 1.05,
    dayIntensity: 0.22,
    emissiveMeshes: [crtScreen, blShade],
    emissiveMax: 0.92,
    emissiveDay: 0.35,
  });

  root.add(deskGroup);
  highlightMap.set('sf-computer-desk', collectMeshes(deskGroup));
  interactiveProxies.push(
    createInteractiveProxy('sf-computer-desk', [1.62, 1.32, 1.15], [3.15, 0.72, -2.75])
  );

  // --- 8. HERO PROP: MASSIVE OAK ENTERTAINMENT WALL, VCR, STEREO, 72 VHS/BOOKS & SUPERMAN ---
  const mediaGroup = new THREE.Group();
  mediaGroup.position.set(3.96, 0, 1.15);
  mediaGroup.add(createContactShadow(0.76, 2.65, textures.contactShadowMap, 0.42));

  const shelfBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 2.24, 2.48)), oakWoodMat);
  shelfBack.position.set(0.24, 1.12, 0);
  mediaGroup.add(shelfBack);

  [-1.22, -0.44, 0.44, 1.22].forEach((sz, idx) => {
    const isOuter = idx === 0 || idx === 3;
    const h = isOuter ? 2.24 : 2.2;
    const side = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, h, 0.045)), oakWoodMat);
    side.position.set(0, h / 2, sz);
    side.castShadow = true;
    mediaGroup.add(side);
  });

  [0.06, 0.58, 1.34, 1.76, 2.2].forEach((sy) => {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.042, 2.44)), oakWoodMat);
    plank.position.set(0, sy, 0);
    plank.receiveShadow = true;
    mediaGroup.add(plank);
  });

  // Bulky 1990s CRT TV with Mets broadcast + VCR Deck right beneath it
  const tvBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.52, 0.66)), darkMetalMat);
  tvBody.position.set(-0.02, 0.96, 0);
  tvBody.castShadow = true;
  mediaGroup.add(tvBody);

  const vcrDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.09, 0.44)), darkMetalMat);
  vcrDeck.position.set(-0.02, 0.65, 0);
  mediaGroup.add(vcrDeck);

  const tvScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.tvBroadcastMap,
      emissiveMap: textures.tvBroadcastMap,
      emissive: new THREE.Color(0x9bc4ec),
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.2,
    })
  );
  const tvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.52, 0.4)), tvScreenMat);
  tvScreen.rotation.y = -Math.PI / 2;
  tvScreen.position.set(-0.245, 0.97, 0);
  mediaGroup.add(tvScreen);

  // Stacked 90s black stereo receiver + dual bookshelf speakers flanking the TV!
  const stereo = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.22, 0.48)), darkMetalMat);
  stereo.position.set(-0.02, 0.2, 0);
  mediaGroup.add(stereo);
  [-0.84, 0.84].forEach((sz) => {
    const spk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.44, 0.28)), darkMetalMat);
    spk.position.set(-0.02, 0.32, sz);
    mediaGroup.add(spk);
  });

  // Subtle red-and-blue Superman collector figurine
  const heroBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 10)),
    darkMetalMat
  );
  heroBase.position.set(-0.04, 1.38, -0.82);
  mediaGroup.add(heroBase);
  const heroBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.17, 10)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1d54a6, roughness: 0.4 }))
  );
  heroBody.position.set(-0.04, 1.48, -0.82);
  mediaGroup.add(heroBody);
  const heroCape = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.02, 0.16, 0.085)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xc92c25, roughness: 0.5 }))
  );
  heroCape.position.set(0.005, 1.48, -0.82);
  mediaGroup.add(heroCape);

  // 72 InstancedMesh color-coded 90s VHS cassettes & hardcover books cramming the shelves!
  const vhsGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.21, 0.035));
  const vhsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58 }));
  const vhsInst = new THREE.InstancedMesh(vhsGeo, vhsMat, 72);
  const vhsColors = [0x1c1e22, 0x264b78, 0x9e322a, 0xd4a438, 0x2f6b53, 0xe8e2d2, 0x5c3728];
  const colorScratch = new THREE.Color();
  for (let i = 0; i < 72; i++) {
    const shelfIdx = Math.floor(i / 24);
    const slot = i % 24;
    const zPos = -1.14 + slot * 0.098;
    let yPos = 1.89;
    if (shelfIdx === 1) yPos = 1.47;
    if (shelfIdx === 2) yPos = 0.73;
    // Skip TV center cavity on shelfIdx 2
    if (shelfIdx === 2 && Math.abs(zPos) < 0.48) {
      dummy.position.set(0.04, 1.89, -1.1 + (slot % 8) * 0.04);
      dummy.scale.set(0.001, 0.001, 0.001);
    } else if (shelfIdx === 1 && Math.abs(zPos + 0.82) < 0.14) {
      // Keep space around Superman figurine clear
      dummy.scale.set(0.001, 0.001, 0.001);
    } else {
      dummy.position.set(0.02, yPos, zPos);
      dummy.scale.set(1, 0.88 + (i % 4) * 0.06, 1);
    }
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    vhsInst.setMatrixAt(i, dummy.matrix);
    colorScratch.setHex(vhsColors[i % vhsColors.length]);
    vhsInst.setColorAt(i, colorScratch);
  }
  vhsInst.instanceMatrix.needsUpdate = true;
  if (vhsInst.instanceColor) vhsInst.instanceColor.needsUpdate = true;
  vhsInst.computeBoundingSphere();
  mediaGroup.add(vhsInst);

  root.add(mediaGroup);
  highlightMap.set('sf-media-shelf', collectMeshes(mediaGroup));
  interactiveProxies.push(
    createInteractiveProxy('sf-media-shelf', [0.78, 2.25, 2.52], [3.92, 1.12, 1.15])
  );

  // --- 9. AUTHENTIC 1990s APARTMENT WALL ART (RIZZI BASEBALL, COMEDY CLUB, BAUHAUS, NYC) ---
  const rizziArt = createFramedArtwork(
    trackGeo,
    trackMat,
    textures.artRizziBaseball,
    1.08,
    0.82,
    darkWoodMat
  );
  rizziArt.position.set(2.85, 1.86, -3.76);
  root.add(rizziArt);

  const comedyArt = createFramedArtwork(
    trackGeo,
    trackMat,
    textures.artComedyClub,
    0.7,
    0.92,
    darkWoodMat
  );
  comedyArt.rotation.y = Math.PI / 2;
  comedyArt.position.set(-4.36, 1.82, 1.75);
  root.add(comedyArt);

  const bauhausArt = createFramedArtwork(
    trackGeo,
    trackMat,
    textures.artBauhausNyc,
    0.96,
    0.72,
    darkWoodMat
  );
  bauhausArt.rotation.y = Math.PI;
  bauhausArt.position.set(-1.35, 1.82, 3.84);
  root.add(bauhausArt);

  const brownstoneArt = createFramedArtwork(
    trackGeo,
    trackMat,
    textures.artBrownstoneSketch,
    1.04,
    0.78,
    darkWoodMat
  );
  brownstoneArt.rotation.y = Math.PI;
  brownstoneArt.position.set(1.45, 1.82, 3.84);
  root.add(brownstoneArt);

  // Tall foreground potted ficus beside dining & south wall
  const cornerFicus = createPottedPlant(trackGeo, trackMat, 1.16, 0x805136);
  cornerFicus.position.set(-3.65, 0, 3.15);
  root.add(cornerFicus);

  // --- 10. PRACTICAL INTERIOR LAMPS (Living Floor/End Lamp, Kitchen Ceiling & Hallway Sconce) ---
  const flLight = new THREE.PointLight(0xffcc84, 3.0, 9.2, 1.75);
  flLight.position.set(0.08, 1.15, 2.38);
  root.add(flLight);
  practicalLights.push({
    light: flLight,
    baseIntensity: 3.8,
    dayIntensity: 0.72,
    emissiveMeshes: [etShade],
    emissiveMax: 1.5,
    emissiveDay: 0.28,
  });

  // Kitchen flush ceiling fixture
  const kitchenDomeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbf5e6,
      emissive: new THREE.Color(0xffe1a8),
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  const kitchenDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.22, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
    kitchenDomeMat
  );
  kitchenDome.position.set(-2.95, roomH - 0.02, -1.95);
  root.add(kitchenDome);

  const kitchenLight = new THREE.PointLight(0xffe2b0, 3.0, 8.8, 1.8);
  kitchenLight.position.set(-2.95, roomH - 0.28, -1.95);
  root.add(kitchenLight);
  practicalLights.push({
    light: kitchenLight,
    baseIntensity: 3.6,
    dayIntensity: 0.85,
    emissiveMeshes: [kitchenDome],
    emissiveMax: 1.35,
    emissiveDay: 0.3,
  });

  // Recessed hallway warm light
  const hallLight = new THREE.PointLight(0xffd599, 1.4, 5.2, 1.9);
  hallLight.position.set(0.52, 2.58, -4.65);
  root.add(hallLight);
  practicalLights.push({
    light: hallLight,
    baseIntensity: 1.85,
    dayIntensity: 0.65,
  });

  // --- Micro-animation state ---
  let bikeSpinVel = 0;
  let intercomBlinkTimer = 0;
  let doorSwingTimer = 0;
  let crtFlickerTimer = 0;

  const triggerEffect = (propId: string) => {
    if (propId === 'sf-klein-bike') {
      bikeSpinVel = 9.2;
    } else if (propId === 'sf-front-door') {
      intercomBlinkTimer = 1.4;
      doorSwingTimer = 1.6;
    } else if (propId === 'sf-computer-desk') {
      crtFlickerTimer = 1.2;
    } else if (propId === 'sf-media-shelf') {
      tvScreenMat.emissiveIntensity = 1.15;
    }
  };

  const update = (dt: number, elapsed: number, nightFactor: number) => {
    if (bikeSpinVel > 0.02) {
      bikeWheels.forEach((w) => {
        w.rotation.z -= bikeSpinVel * dt;
      });
      bikeSpinVel *= Math.exp(-2.1 * dt);
    }

    if (doorSwingTimer > 0) {
      doorSwingTimer = Math.max(0, doorSwingTimer - dt);
      const t = doorSwingTimer / 1.6;
      doorPivot.rotation.y = Math.sin(t * Math.PI) * 0.42;
    } else {
      doorPivot.rotation.y = 0;
    }

    if (intercomBlinkTimer > 0) {
      intercomBlinkTimer = Math.max(0, intercomBlinkTimer - dt);
      intercomLedMat.emissiveIntensity = Math.sin(elapsed * 26) > 0 ? 2.4 : 0.2;
    } else {
      intercomLedMat.emissiveIntensity = 0.2 + nightFactor * 0.45;
    }

    if (crtFlickerTimer > 0) {
      crtFlickerTimer = Math.max(0, crtFlickerTimer - dt);
      crtScreenMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 45) * 0.35;
    }

    const tvTarget = 0.24 + nightFactor * 0.45;
    tvScreenMat.emissiveIntensity = THREE.MathUtils.damp(
      tvScreenMat.emissiveIntensity,
      tvTarget,
      3.5,
      dt
    );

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
    sunbeamMaterials,
    dustMotesMaterial: dustMotes.material,
    windowPortals,
    sunDirectionBias: new THREE.Vector3(1.0, 0.84, -0.15),
    triggerEffect,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
