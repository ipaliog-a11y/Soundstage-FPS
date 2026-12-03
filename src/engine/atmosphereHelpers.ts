import * as THREE from 'three';

type TrackGeo = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMat = <T extends THREE.Material>(m: T) => T;

/**
 * Creates a soft volumetric window sunbeam shaft using an additive gradient GLSL shader
 * with smooth longitudinal and edge feathering so light pours cinematically into the room.
 */
export function createVolumetricSunbeam(
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  width: number,
  length: number
): { mesh: THREE.Mesh; material: THREE.ShaderMaterial } {
  const geo = trackGeo(new THREE.PlaneGeometry(width, length));
  const material = trackMat(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xffdfa8) },
        uOpacity: { value: 0.14 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          // Soft horizontal feathering across beam width
          float edgeX = smoothstep(0.0, 0.34, vUv.x) * smoothstep(1.0, 0.66, vUv.x);
          // Fade brightly near window (vUv.y = 1.0) down to zero toward floor (vUv.y = 0.0)
          float fadeY = pow(vUv.y, 1.55) * smoothstep(1.0, 0.88, vUv.y);
          // Subtle dappled ray streaks
          float streak = 0.78 + 0.22 * sin(vUv.x * 16.0 + uTime * 0.22);
          float alpha = edgeX * fadeY * streak * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    })
  );
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 4;
  return { mesh, material };
}

/**
 * Drifting sunlit dust motes suspended in window light shafts.
 */
export function createDustMotes(
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  spriteMap: THREE.Texture,
  count: number,
  center: [number, number, number],
  spread: [number, number, number]
): {
  points: THREE.Points;
  material: THREE.PointsMaterial;
  update: (elapsed: number) => void;
} {
  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = center[0] + (Math.random() - 0.5) * spread[0];
    const y = center[1] + (Math.random() - 0.5) * spread[1];
    const z = center[2] + (Math.random() - 0.5) * spread[2];
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = trackMat(
    new THREE.PointsMaterial({
      map: spriteMap,
      color: 0xffe6ba,
      size: 0.055,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  const points = new THREE.Points(geo, material);
  points.renderOrder = 4;

  const update = (elapsed: number) => {
    const attr = geo.attributes.position as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const p = phases[i];
      arr[i * 3] = basePositions[i * 3] + Math.sin(elapsed * 0.25 + p) * 0.16;
      arr[i * 3 + 1] = basePositions[i * 3 + 1] + Math.cos(elapsed * 0.18 + p * 1.3) * 0.12;
      arr[i * 3 + 2] = basePositions[i * 3 + 2] + Math.sin(elapsed * 0.21 + p * 0.7) * 0.14;
    }
    attr.needsUpdate = true;
  };

  return { points, material, update };
}

/**
 * Multi-part potted indoor café/apartment fern or ficus plant.
 */
export function createPottedPlant(
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  scale = 1.0,
  potColor = 0x9b4f33
): THREE.Group {
  const group = new THREE.Group();

  const potMat = trackMat(
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.78, metalness: 0.04 })
  );
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c2017, roughness: 0.95 })
  );
  const leafDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x264d2b, roughness: 0.65, side: THREE.DoubleSide })
  );
  const leafLight = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b6c39, roughness: 0.58, side: THREE.DoubleSide })
  );

  const pot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.12, 0.28, 16)),
    potMat
  );
  pot.position.y = 0.14;
  pot.castShadow = true;
  group.add(pot);

  const rim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.18, 0.02, 8, 18)),
    potMat
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.28;
  group.add(rim);

  const soil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.165, 14)), soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.27;
  group.add(soil);

  // Arching layered botanical fronds
  const leafGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.42, 5));
  for (let i = 0; i < 11; i++) {
    const ang = (i / 11) * Math.PI * 2 + (i % 2) * 0.25;
    const tilt = 0.35 + (i % 3) * 0.28;
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafDark : leafLight);
    leaf.scale.set(1.1, 0.8 + (i % 3) * 0.25, 0.22);
    leaf.position.set(Math.cos(ang) * 0.08, 0.44 + (i % 2) * 0.08, Math.sin(ang) * 0.08);
    leaf.rotation.set(Math.sin(ang) * tilt, -ang, -Math.cos(ang) * tilt);
    leaf.castShadow = true;
    group.add(leaf);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * Recessed gilded or wood-framed museum artwork with linen mat border.
 */
export function createFramedArtwork(
  trackGeo: TrackGeo,
  trackMat: TrackMat,
  artMap: THREE.Texture,
  width: number,
  height: number,
  frameMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const frameDepth = 0.045;
  const border = 0.05;

  const backing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(width + border * 2, height + border * 2, frameDepth)),
    frameMat
  );
  backing.castShadow = true;
  group.add(backing);

  const matBoard = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width + 0.04, height + 0.04)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xefe9db, roughness: 0.85 }))
  );
  matBoard.position.z = frameDepth / 2 + 0.002;
  group.add(matBoard);

  const canvasMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(width - 0.04, height - 0.04)),
    trackMat(new THREE.MeshStandardMaterial({ map: artMap, roughness: 0.58, metalness: 0.02 }))
  );
  canvasMesh.position.z = frameDepth / 2 + 0.005;
  group.add(canvasMesh);

  return group;
}
