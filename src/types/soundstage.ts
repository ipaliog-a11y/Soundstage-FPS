export type RoomId = 'central-perk' | 'seinfeld-5a';

export type QualityMode = 'auto' | 'high' | 'balanced';

export type PropSoundEffect =
  | 'espresso-steam'
  | 'guitar-strum'
  | 'mug-clink'
  | 'sofa-creak'
  | 'chalk-write'
  | 'street-bell'
  | 'intercom-buzz'
  | 'slap-bass'
  | 'bike-bell'
  | 'cereal-pour'
  | 'computer-boot'
  | 'fridge-hum';

export interface TimePreset {
  id: string;
  label: string;
  hour: number;
}

export interface PropDescriptor {
  id: string;
  roomId: RoomId;
  title: string;
  showRef: string;
  category: string;
  description: string;
  productionNote: string;
  actionLabel: string;
  soundEffect: PropSoundEffect;
  anchor: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface WaypointDescriptor {
  id: string;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomMetadata {
  id: RoomId;
  title: string;
  shortLabel: string;
  series: string;
  eraLocation: string;
  spawnPosition: [number, number, number];
  spawnLookAt: [number, number, number];
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  colliders: ColliderBox[];
  waypoints: WaypointDescriptor[];
  props: PropDescriptor[];
}

export interface HoverInfo {
  propId: string;
  title: string;
  category: string;
  x: number;
  y: number;
}

export interface EngineCallbacks {
  onHoverProp: (info: HoverInfo | null) => void;
  onSelectProp: (propId: string | null) => void;
  onUserNavigated: () => void;
  onAudioUnlocked: (unlocked: boolean) => void;
  onQualityResolved?: (tier: 'high' | 'balanced') => void;
}
