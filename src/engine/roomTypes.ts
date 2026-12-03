import * as THREE from 'three';

export interface PracticalLightRig {
  light: THREE.PointLight | THREE.SpotLight;
  baseIntensity: number;
  dayIntensity: number;
  emissiveMeshes?: THREE.Mesh[];
  emissiveMax?: number;
  emissiveDay?: number;
}

export interface BuiltRoom {
  root: THREE.Group;
  interactiveProxies: THREE.Mesh[];
  highlightMap: Map<string, THREE.Mesh[]>;
  practicalLights: PracticalLightRig[];
  skyBackdropMaterial: THREE.MeshBasicMaterial;
  streetBackdropMaterial?: THREE.MeshBasicMaterial;
  streetLampGlowMaterial?: THREE.MeshStandardMaterial;
  sunbeamMaterials?: THREE.ShaderMaterial[];
  dustMotesMaterial?: THREE.PointsMaterial;
  windowPortals?: THREE.RectAreaLight[];
  sunDirectionBias: THREE.Vector3;
  triggerEffect: (propId: string) => void;
  update: (dt: number, elapsed: number, nightFactor: number) => void;
  dispose: () => void;
}

export function createContactShadow(
  width: number,
  depth: number,
  shadowMap: THREE.Texture,
  opacity = 0.52
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowMap,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.006;
  return mesh;
}

export function createInteractiveProxy(
  propId: string,
  size: [number, number, number],
  position: [number, number, number]
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(size[0], size[1], size[2]);
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const proxy = new THREE.Mesh(geo, mat);
  proxy.position.set(position[0], position[1], position[2]);
  proxy.userData.propId = propId;
  proxy.layers.set(1);
  return proxy;
}

export function collectMeshes(group: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.layers.isEnabled(0)) {
        meshes.push(m);
      }
    }
  });
  return meshes;
}
