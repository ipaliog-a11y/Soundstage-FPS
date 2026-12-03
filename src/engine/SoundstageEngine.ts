import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ROOMS } from '../data/roomsData';
import { EngineCallbacks, QualityMode, RoomId } from '../types/soundstage';
import { buildCentralPerk } from './buildCentralPerk';
import { buildSeinfeldApartment } from './buildSeinfeldApartment';
import { ProceduralTextureSet, createProceduralTextureSet } from './proceduralTextures';
import { BuiltRoom } from './roomTypes';
import { SpatialAudioEngine } from './spatialAudio';

// Pre-allocated scratch math objects (Zero GC inside render loop)
const _vForward = new THREE.Vector3();
const _vRight = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _vMove = new THREE.Vector3();
const _vLook = new THREE.Vector3();
const _vCamUp = new THREE.Vector3();
const _vDefaultBias = new THREE.Vector3(0.2, 0.85, -1);
const _mLook = new THREE.Matrix4();
const _qTarget = new THREE.Quaternion();
const _eLook = new THREE.Euler(0, 0, 0, 'YXZ');
const _cSky = new THREE.Color();
const _cSun = new THREE.Color();
const _cStreet = new THREE.Color();
const _cHemiSky = new THREE.Color();
const _cHemiGround = new THREE.Color();
const _cFog = new THREE.Color();
const _cEmissiveHover = new THREE.Color(0x6b4717);
const _cWarmWhite = new THREE.Color(0xfff4df);

// Palette anchors for smooth 24h lighting curve
const SKY_NIGHT = new THREE.Color(0x0f1626);
const SKY_DAWN = new THREE.Color(0xd99268);
const SKY_DAY = new THREE.Color(0x8bbbe6);
const SKY_GOLDEN = new THREE.Color(0xe38a4b);

const STREET_NIGHT = new THREE.Color(0x283454);
const STREET_DAWN = new THREE.Color(0xffcca0);
const STREET_DAY = new THREE.Color(0xffffff);
const STREET_GOLDEN = new THREE.Color(0xffb472);

const SUN_NIGHT = new THREE.Color(0x6c87bd);
const SUN_DAWN = new THREE.Color(0xffb778);
const SUN_DAY = new THREE.Color(0xfff4e0);
const SUN_GOLDEN = new THREE.Color(0xff9642);

const HEMI_SKY_NIGHT = new THREE.Color(0x283552);
const HEMI_SKY_DAY = new THREE.Color(0xc2dcf2);
const HEMI_SKY_GOLDEN = new THREE.Color(0xf2b179);

const HEMI_GROUND_NIGHT = new THREE.Color(0x2b2018);
const HEMI_GROUND_DAY = new THREE.Color(0x6e543e);

const FOG_NIGHT = new THREE.Color(0x131110);
const FOG_DAY = new THREE.Color(0x26211d);
const FOG_GOLDEN = new THREE.Color(0x2d2017);

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SoundstageEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private envTexture: THREE.Texture;
  private textures: ProceduralTextureSet;
  private audio: SpatialAudioEngine;
  private composer: EffectComposer | null = null;
  private gtaoPass: GTAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  // Lighting rig
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  // Rooms
  private currentRoomId: RoomId = 'central-perk';
  private builtRooms = new Map<RoomId, BuiltRoom>();
  private activeRoom: BuiltRoom | null = null;

  // Waypoint markers
  private waypointGroup = new THREE.Group();
  private waypointMeshes: THREE.Mesh[] = [];
  private waypointsVisible = true;

  // Camera & navigation state
  private eyeHeight = 1.62;
  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;

  // Smooth camera transition (for prop focus OR waypoint teleport)
  private transitionActive = false;
  private transitionPos = new THREE.Vector3();
  private transitionYaw = 0;
  private transitionPitch = 0;
  private focusedPropId: string | null = null;

  // Input state
  private keys = new Set<string>();
  private isPointerDown = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDragDist = 0;
  private pointerNdc = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  private lastHoverCheck = 0;
  private hoveredPropId: string | null = null;
  private hoveredWaypointId: string | null = null;
  private savedEmissive = new Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>();

  // Time of day state
  private currentHour = 13.75;
  private targetHour = 13.75;

  // Performance & Loop state
  private qualityMode: QualityMode = 'auto';
  private resolvedTier: 'high' | 'balanced' = 'high';
  private frameTimeAvg = 16.6;
  private slowFramesCount = 0;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private hasNotifiedNavigation = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks, initialHour = 13.75) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentHour = initialHour;
    this.targetHour = initialHour;
    this.isSoftwareGl = detectSoftwareGl();

    // Renderer setup (modern PBR + ACES Filmic + Software-WebGL Guard)
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x1f1b18, 0.016);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x141311);

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.1, 60);
    this.camera.rotation.order = 'YXZ';

    // Mandatory studio reflection environment via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.envTexture;
    roomEnv.dispose();
    pmrem.dispose();

    // Core dynamic lighting rig (1 shadow-casting directional sun + cool/warm hemisphere fill)
    this.hemiLight = new THREE.HemisphereLight(0xc2dcf2, 0x6e543e, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4e0, 2.2);
    this.sunLight.position.set(2, 6, -8);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(this.isSoftwareGl ? 512 : 2048, this.isSoftwareGl ? 512 : 2048);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 28;
    const d = 7.6;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle GPU-only photorealistic post-processing: Ground-Truth AO (GTAOPass) + Cinema Bloom + ACES Filmic OutputPass
    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.gtaoPass = new GTAOPass(this.scene, this.camera, w, h);
      this.gtaoPass.output = GTAOPass.OUTPUT.Default;
      this.gtaoPass.blendIntensity = 0.68;
      this.gtaoPass.updateGtaoMaterial({
        radius: 0.45,
        distanceExponent: 1.65,
        thickness: 0.85,
        scale: 1.0,
        samples: 12,
        distanceFallOff: 1.0,
      });
      this.gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 4,
        radiusExponent: 1,
        rings: 2,
        samples: 12,
      });
      this.composer.addPass(this.gtaoPass);

      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.16, 0.42, 0.88);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // Procedural PBR textures & Spatial Audio
    this.textures = createProceduralTextureSet(this.renderer.capabilities.getMaxAnisotropy());
    this.audio = new SpatialAudioEngine();

    this.scene.add(this.waypointGroup);

    // Build initial room (Central Perk)
    this.switchRoom('central-perk', true);
    this.applyLightingForHour(this.currentHour);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private getOrBuildRoom(roomId: RoomId): BuiltRoom {
    const existing = this.builtRooms.get(roomId);
    if (existing) return existing;
    const built =
      roomId === 'central-perk'
        ? buildCentralPerk(this.textures, this.isSoftwareGl)
        : buildSeinfeldApartment(this.textures, this.isSoftwareGl);
    this.builtRooms.set(roomId, built);
    return built;
  }

  public switchRoom(roomId: RoomId, initial = false) {
    if (!initial && this.currentRoomId === roomId && this.activeRoom) return;

    // Clear hover highlight before swapping
    this.clearHighlights();
    this.hoveredPropId = null;
    this.focusedPropId = null;
    this.callbacks.onHoverProp(null);
    this.callbacks.onSelectProp(null);

    if (this.activeRoom) {
      this.scene.remove(this.activeRoom.root);
    }

    this.currentRoomId = roomId;
    this.activeRoom = this.getOrBuildRoom(roomId);
    this.scene.add(this.activeRoom.root);

    // Position camera at curated spawn pose
    const meta = ROOMS[roomId];
    this.pos.set(meta.spawnPosition[0], meta.spawnPosition[1], meta.spawnPosition[2]);
    this.vel.set(0, 0, 0);
    const { yaw, pitch } = this.computeLookAngles(
      this.pos,
      _vLook.set(meta.spawnLookAt[0], meta.spawnLookAt[1], meta.spawnLookAt[2])
    );
    this.yaw = yaw;
    this.pitch = pitch;
    this.targetYaw = yaw;
    this.targetPitch = pitch;
    this.transitionActive = false;

    this.camera.position.copy(this.pos);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // Rebuild floor waypoint markers for this room
    this.rebuildWaypoints(roomId);
    this.applyLightingForHour(this.currentHour);

    // Swap spatial ambience if audio already unlocked
    this.audio.switchRoom(roomId);
  }

  private rebuildWaypoints(roomId: RoomId) {
    // Dispose old waypoint meshes
    this.waypointMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.waypointGroup.clear();
    this.waypointMeshes = [];

    const meta = ROOMS[roomId];
    meta.waypoints.forEach((wp) => {
      const outerGeo = new THREE.RingGeometry(0.18, 0.25, 28);
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xd99b43,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const ring = new THREE.Mesh(outerGeo, outerMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(wp.position[0], 0.024, wp.position[2]);
      ring.userData.waypointId = wp.id;
      ring.userData.waypointLabel = wp.label;
      ring.layers.enable(2);

      // Subtle inner disk for easier clicking
      const hitGeo = new THREE.CircleGeometry(0.27, 20);
      const hitMat = new THREE.MeshBasicMaterial({
        color: 0xf5f2eb,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const disc = new THREE.Mesh(hitGeo, hitMat);
      disc.position.z = -0.002;
      disc.userData.waypointId = wp.id;
      disc.userData.waypointLabel = wp.label;
      disc.layers.enable(2);
      ring.add(disc);

      this.waypointGroup.add(ring);
      this.waypointMeshes.push(ring, disc);
    });

    this.waypointGroup.visible = this.waypointsVisible;
  }

  private computeLookAngles(from: THREE.Vector3, target: THREE.Vector3): { yaw: number; pitch: number } {
    _mLook.lookAt(from, target, _vUp);
    _qTarget.setFromRotationMatrix(_mLook);
    _eLook.setFromQuaternion(_qTarget, 'YXZ');
    return {
      yaw: _eLook.y,
      pitch: THREE.MathUtils.clamp(_eLook.x, -1.05, 1.05),
    };
  }

  private normalizeAngleDelta(from: number, to: number): number {
    let diff = (to - from) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return from + diff;
  }

  public focusProp(propId: string) {
    const meta = ROOMS[this.currentRoomId];
    const prop = meta.props.find((p) => p.id === propId);
    if (!prop) return;

    this.unlockAudioIfNeeded();
    this.focusedPropId = propId;
    this.transitionPos.set(prop.cameraPos[0], prop.cameraPos[1], prop.cameraPos[2]);
    const angles = this.computeLookAngles(
      this.transitionPos,
      _vLook.set(prop.cameraTarget[0], prop.cameraTarget[1], prop.cameraTarget[2])
    );
    this.transitionYaw = this.normalizeAngleDelta(this.yaw, angles.yaw);
    this.transitionPitch = angles.pitch;
    this.transitionActive = true;

    this.applyHighlight(propId);
    this.activeRoom?.triggerEffect(propId);
    this.audio.playPropEffect(prop.soundEffect, prop.anchor);
    this.callbacks.onSelectProp(propId);
  }

  public triggerPropAction(propId: string) {
    const meta = ROOMS[this.currentRoomId];
    const prop = meta.props.find((p) => p.id === propId);
    if (!prop) return;
    this.unlockAudioIfNeeded();
    this.activeRoom?.triggerEffect(propId);
    this.audio.playPropEffect(prop.soundEffect, prop.anchor);
  }

  public exitFocus() {
    if (!this.focusedPropId) return;
    this.focusedPropId = null;
    this.transitionActive = false;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;
    this.clearHighlights();
    this.callbacks.onSelectProp(null);
  }

  public teleportToWaypoint(waypointId: string) {
    const meta = ROOMS[this.currentRoomId];
    const wp = meta.waypoints.find((w) => w.id === waypointId);
    if (!wp) return;

    this.unlockAudioIfNeeded();
    this.exitFocus();
    this.transitionPos.set(wp.position[0], wp.position[1], wp.position[2]);
    const angles = this.computeLookAngles(
      this.transitionPos,
      _vLook.set(wp.lookAt[0], wp.lookAt[1], wp.lookAt[2])
    );
    this.transitionYaw = this.normalizeAngleDelta(this.yaw, angles.yaw);
    this.transitionPitch = angles.pitch;
    this.transitionActive = true;
    this.notifyUserNavigated();
  }

  public setTargetHour(hour: number) {
    this.targetHour = ((hour % 24) + 24) % 24;
  }

  public setWaypointsVisible(visible: boolean) {
    this.waypointsVisible = visible;
    this.waypointGroup.visible = visible;
  }

  public setAudioMuted(muted: boolean) {
    if (!muted) {
      this.unlockAudioIfNeeded();
    }
    this.audio.setMuted(muted);
  }

  public setQualityMode(mode: QualityMode) {
    this.qualityMode = mode;
    if (mode === 'high') {
      this.applyQualityTier('high');
    } else if (mode === 'balanced') {
      this.applyQualityTier('balanced');
    }
  }

  private applyQualityTier(tier: 'high' | 'balanced') {
    if (this.resolvedTier === tier && !this.isSoftwareGl) return;
    this.resolvedTier = tier;
    if (!this.isSoftwareGl) {
      const maxDpr = tier === 'high' ? Math.min(window.devicePixelRatio, 2) : 1.15;
      this.renderer.setPixelRatio(maxDpr);
      this.composer?.setPixelRatio(maxDpr);
      this.renderer.shadowMap.enabled = tier === 'high';
    }
    this.callbacks.onQualityResolved?.(tier);
  }

  private unlockAudioIfNeeded() {
    if (!this.audio.isInitialized()) {
      const ok = this.audio.unlockAndStart(this.currentRoomId);
      if (ok) this.callbacks.onAudioUnlocked(true);
    }
  }

  private notifyUserNavigated() {
    if (!this.hasNotifiedNavigation) {
      this.hasNotifiedNavigation = true;
      this.callbacks.onUserNavigated();
    }
  }

  private clearHighlights() {
    this.savedEmissive.forEach((saved, mat) => {
      mat.emissive.copy(saved.color);
      mat.emissiveIntensity = saved.intensity;
    });
    this.savedEmissive.clear();
  }

  private applyHighlight(propId: string | null) {
    this.clearHighlights();
    if (!propId || !this.activeRoom) return;
    const meshes = this.activeRoom.highlightMap.get(propId);
    if (!meshes) return;

    meshes.forEach((mesh) => {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if ((m as THREE.MeshStandardMaterial).emissive) {
          const std = m as THREE.MeshStandardMaterial;
          if (!this.savedEmissive.has(std)) {
            this.savedEmissive.set(std, {
              color: std.emissive.clone(),
              intensity: std.emissiveIntensity,
            });
            std.emissive.copy(_cEmissiveHover);
            std.emissiveIntensity = Math.max(std.emissiveIntensity, 0.34);
          }
        }
      });
    });
  }

  // --- Dynamic 24-Hour Time-of-Day Lighting Engine ---
  private applyLightingForHour(hour: number): number {
    // Daylight curve: 0 at night, peaks 1.0 around 13:00
    const sunElevRad = ((hour - 6) / 12) * Math.PI;
    const rawDay = Math.sin(sunElevRad);
    const dayFactor = THREE.MathUtils.clamp(rawDay, 0, 1);
    const nightFactor = 1 - THREE.MathUtils.smoothstep(dayFactor, 0.0, 0.42);
    const goldenFactor =
      Math.exp(-Math.pow((hour - 17.6) / 1.45, 2)) +
      Math.exp(-Math.pow((hour - 6.6) / 1.35, 2));

    // Sky & fog color blend
    if (hour >= 5 && hour < 10) {
      const t = THREE.MathUtils.clamp((hour - 5) / 5, 0, 1);
      _cSky.copy(SKY_NIGHT).lerp(SKY_DAWN, Math.sin(t * Math.PI * 0.5));
      if (hour > 7.2) {
        _cSky.lerp(SKY_DAY, THREE.MathUtils.clamp((hour - 7.2) / 2.8, 0, 1));
      }
    } else if (hour >= 10 && hour < 16) {
      _cSky.copy(SKY_DAY);
    } else if (hour >= 16 && hour < 20.5) {
      const t = THREE.MathUtils.clamp((hour - 16) / 4.5, 0, 1);
      _cSky.copy(SKY_DAY).lerp(SKY_GOLDEN, Math.sin(t * Math.PI));
      if (hour > 17.8) {
        _cSky.lerp(SKY_NIGHT, THREE.MathUtils.clamp((hour - 17.8) / 2.4, 0, 1));
      }
    } else {
      _cSky.copy(SKY_NIGHT);
    }

    // Sun light color & intensity
    _cSun.copy(SUN_NIGHT).lerp(SUN_DAY, dayFactor);
    if (goldenFactor > 0.05) {
      _cSun.lerp(SUN_GOLDEN, THREE.MathUtils.clamp(goldenFactor * 0.85, 0, 1));
    }
    this.sunLight.color.copy(_cSun);
    this.sunLight.intensity = THREE.MathUtils.lerp(0.38, 2.55, dayFactor) + goldenFactor * 0.45;

    // Sweep sun azimuth & altitude through room windows
    const bias = this.activeRoom?.sunDirectionBias ?? _vDefaultBias;
    const sweep = ((hour - 12) / 6) * 0.85;
    const alt = Math.max(1.4, Math.sin(Math.max(0.18, sunElevRad)) * 8.5);
    this.sunLight.position.set(
      bias.x * 8.5 + (Math.abs(bias.z) > 0.5 ? sweep * 5.2 : 0),
      alt,
      bias.z * 8.5 + (Math.abs(bias.x) > 0.5 ? sweep * 4.8 : 0)
    );
    this.sunLight.target.position.set(0, 0.6, 0);
    this.sunLight.target.updateMatrixWorld();

    // Hemisphere fill (cool sky vs warm floor bounce)
    _cHemiSky.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAY, dayFactor);
    _cHemiSky.lerp(HEMI_SKY_GOLDEN, THREE.MathUtils.clamp(goldenFactor * 0.55, 0, 1));
    _cHemiGround.copy(HEMI_GROUND_NIGHT).lerp(HEMI_GROUND_DAY, dayFactor);
    this.hemiLight.color.copy(_cHemiSky);
    this.hemiLight.groundColor.copy(_cHemiGround);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.32, 0.82, dayFactor);

    // Subtle day/night IBL modulation so nocturnal lamp scenes feel authentically moody
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.38, 0.78, dayFactor);

    // Horizon-matched atmospheric fog
    _cFog.copy(FOG_NIGHT).lerp(FOG_DAY, dayFactor);
    _cFog.lerp(FOG_GOLDEN, THREE.MathUtils.clamp(goldenFactor * 0.5, 0, 1));
    this.fog.color.copy(_cFog);

    // Photorealistic Manhattan streetscape tinting across 24-hour cycle
    _cStreet.copy(STREET_NIGHT).lerp(STREET_DAY, dayFactor);
    if (hour >= 5 && hour < 9) {
      _cStreet.lerp(STREET_DAWN, THREE.MathUtils.clamp(goldenFactor * 0.75, 0, 1));
    } else if (goldenFactor > 0.05) {
      _cStreet.lerp(STREET_GOLDEN, THREE.MathUtils.clamp(goldenFactor * 0.78, 0, 1));
    }

    // Update room-specific exterior sky, street backdrop, sunbeams, dust motes & practical fixtures
    if (this.activeRoom) {
      this.activeRoom.skyBackdropMaterial.color.copy(_cSky);
      if (this.activeRoom.streetBackdropMaterial) {
        this.activeRoom.streetBackdropMaterial.color.copy(_cStreet);
      }
      if (this.activeRoom.streetLampGlowMaterial) {
        this.activeRoom.streetLampGlowMaterial.emissiveIntensity = 0.15 + nightFactor * 1.65;
      }
      if (this.activeRoom.sunbeamMaterials) {
        const beamOpacity = dayFactor * 0.1 + goldenFactor * 0.15 + nightFactor * 0.022;
        for (let i = 0; i < this.activeRoom.sunbeamMaterials.length; i++) {
          const mat = this.activeRoom.sunbeamMaterials[i];
          if (mat.uniforms.uColor) {
            (mat.uniforms.uColor.value as THREE.Color).copy(_cSun);
          }
          if (mat.uniforms.uOpacity) {
            mat.uniforms.uOpacity.value = beamOpacity;
          }
        }
      }
      if (this.activeRoom.dustMotesMaterial) {
        this.activeRoom.dustMotesMaterial.opacity = 0.07 + dayFactor * 0.24 + goldenFactor * 0.24;
        this.activeRoom.dustMotesMaterial.color.copy(_cSun).lerp(_cWarmWhite, 0.35);
      }
      if (this.activeRoom.windowPortals) {
        const portalIntensity = THREE.MathUtils.lerp(0.65, 3.8, dayFactor) + goldenFactor * 1.4;
        for (let i = 0; i < this.activeRoom.windowPortals.length; i++) {
          const portal = this.activeRoom.windowPortals[i];
          portal.color.copy(_cSun).lerp(_cSky, 0.28);
          portal.intensity = portalIntensity;
        }
      }
      this.activeRoom.practicalLights.forEach((rig) => {
        rig.light.intensity = THREE.MathUtils.lerp(rig.dayIntensity, rig.baseIntensity, nightFactor);
        if (rig.emissiveMeshes && rig.emissiveMax !== undefined && rig.emissiveDay !== undefined) {
          const eVal = THREE.MathUtils.lerp(rig.emissiveDay, rig.emissiveMax, nightFactor);
          rig.emissiveMeshes.forEach((mesh) => {
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mat && mat.emissive) {
              mat.emissiveIntensity = eVal;
            }
          });
        }
      });
    }

    // Gentle filmic bloom boost during golden hour and evening practical lamp lighting
    if (this.bloomPass) {
      this.bloomPass.strength = 0.14 + goldenFactor * 0.09 + nightFactor * 0.09;
    }

    // Tone mapping exposure subtly adapts so night interiors stay inviting and legible
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.16, 1.04, dayFactor);

    return nightFactor;
  }

  // --- Collision Checking ---
  private isPositionBlocked(x: number, z: number): boolean {
    const meta = ROOMS[this.currentRoomId];
    const radius = 0.34;
    if (
      x < meta.bounds.minX ||
      x > meta.bounds.maxX ||
      z < meta.bounds.minZ ||
      z > meta.bounds.maxZ
    ) {
      return true;
    }
    for (let i = 0; i < meta.colliders.length; i++) {
      const c = meta.colliders[i];
      if (
        x + radius > c.minX &&
        x - radius < c.maxX &&
        z + radius > c.minZ &&
        z - radius < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  // --- Event Binding ---
  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (
      e.code === 'KeyW' ||
      e.code === 'KeyA' ||
      e.code === 'KeyS' ||
      e.code === 'KeyD' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      this.keys.add(e.code);
      this.unlockAudioIfNeeded();
      this.notifyUserNavigated();
      // Manual walking releases focus or waypoint glide immediately
      if (this.focusedPropId) {
        this.exitFocus();
      } else if (this.transitionActive) {
        this.transitionActive = false;
        this.targetYaw = this.yaw;
        this.targetPitch = this.pitch;
      }
    } else if (e.code === 'Escape') {
      this.exitFocus();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private updatePointerNdc(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    this.unlockAudioIfNeeded();
    this.isPointerDown = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDragDist = 0;
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.isPointerDown) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerDragDist += Math.hypot(dx, dy);

      if (this.pointerDragDist > 5) {
        // Cancel focus/waypoint transition as soon as user drags to look around
        if (this.focusedPropId) {
          this.exitFocus();
        } else if (this.transitionActive) {
          this.transitionActive = false;
          this.targetYaw = this.yaw;
          this.targetPitch = this.pitch;
        }
        this.notifyUserNavigated();
        this.targetYaw -= dx * 0.0042;
        this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * 0.0036, -1.05, 1.05);
        this.renderer.domElement.style.cursor = 'grabbing';
      }
      return;
    }

    // Throttled hover raycasting (~25Hz)
    const now = performance.now();
    if (now - this.lastHoverCheck < 38) return;
    this.lastHoverCheck = now;

    this.updatePointerNdc(e.clientX, e.clientY);
    this.checkHover(e.clientX, e.clientY);
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    try {
      this.renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was lost
    }
    this.renderer.domElement.style.cursor = 'grab';

    // Treat short pointer taps as clicks on props or floor waypoints
    if (this.pointerDragDist < 7) {
      this.updatePointerNdc(e.clientX, e.clientY);
      this.handleCanvasClick();
    }
  };

  private checkHover(clientX: number, clientY: number) {
    if (!this.activeRoom) return;

    // Check interactive props on Layer 1
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const propHits = this.raycaster.intersectObjects(this.activeRoom.interactiveProxies, false);

    if (propHits.length > 0) {
      const propId = propHits[0].object.userData.propId as string;
      const propMeta = ROOMS[this.currentRoomId].props.find((p) => p.id === propId);
      if (propMeta) {
        if (this.hoveredPropId !== propId) {
          this.hoveredPropId = propId;
          if (!this.focusedPropId) {
            this.applyHighlight(propId);
          }
        }
        this.hoveredWaypointId = null;
        this.renderer.domElement.style.cursor = 'pointer';
        this.callbacks.onHoverProp({
          propId,
          title: propMeta.title,
          category: propMeta.category,
          x: clientX,
          y: clientY,
        });
        return;
      }
    }

    // Clear prop hover
    if (this.hoveredPropId) {
      this.hoveredPropId = null;
      if (!this.focusedPropId) {
        this.clearHighlights();
      }
      this.callbacks.onHoverProp(null);
    }

    // Check floor waypoints on Layer 2
    if (this.waypointsVisible && this.waypointMeshes.length > 0) {
      this.raycaster.layers.set(2);
      const wpHits = this.raycaster.intersectObjects(this.waypointMeshes, false);
      if (wpHits.length > 0) {
        const wpId = wpHits[0].object.userData.waypointId as string;
        this.hoveredWaypointId = wpId;
        this.renderer.domElement.style.cursor = 'pointer';
        return;
      }
    }

    this.hoveredWaypointId = null;
    this.renderer.domElement.style.cursor = 'grab';
  }

  private handleCanvasClick() {
    if (!this.activeRoom) return;

    // 1. Interactive Prop click
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const propHits = this.raycaster.intersectObjects(this.activeRoom.interactiveProxies, false);
    if (propHits.length > 0) {
      const propId = propHits[0].object.userData.propId as string;
      this.focusProp(propId);
      return;
    }

    // 2. Floor Waypoint click
    if (this.waypointsVisible && this.waypointMeshes.length > 0) {
      this.raycaster.layers.set(2);
      const wpHits = this.raycaster.intersectObjects(this.waypointMeshes, false);
      if (wpHits.length > 0) {
        const wpId = wpHits[0].object.userData.waypointId as string;
        this.teleportToWaypoint(wpId);
        return;
      }
    }
  }

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
      this.gtaoPass?.setSize(w, h);
      this.bloomPass?.resolution.set(w, h);
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private onContextRestored = () => {
    this.lastTime = performance.now();
    this.tick();
  };

  private bindEvents() {
    const canvas = this.renderer.domElement;
    canvas.style.cursor = 'grab';
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  // --- Frame Pacing for Software WebGL (per threejs skill) ---
  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  // --- Main Render & Simulation Loop ---
  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDtMs = now - this.lastTime;
    const dt = Math.min(rawDtMs / 1000, 0.08);
    this.lastTime = now;
    this.elapsed += dt;

    // Adaptive FPS stabilizer in Auto mode (GPU only)
    if (!this.isSoftwareGl && this.qualityMode === 'auto' && rawDtMs < 250) {
      this.frameTimeAvg = this.frameTimeAvg * 0.92 + rawDtMs * 0.08;
      if (this.frameTimeAvg > 28) {
        this.slowFramesCount++;
        if (this.slowFramesCount > 45 && this.resolvedTier === 'high') {
          this.applyQualityTier('balanced');
        }
      } else {
        this.slowFramesCount = Math.max(0, this.slowFramesCount - 1);
      }
    }

    // 1. Smooth time-of-day interpolation
    let hourDiff = this.targetHour - this.currentHour;
    if (hourDiff > 12) hourDiff -= 24;
    if (hourDiff < -12) hourDiff += 24;
    if (Math.abs(hourDiff) > 0.002) {
      this.currentHour = (this.currentHour + hourDiff * (1 - Math.exp(-6.0 * dt)) + 24) % 24;
    } else {
      this.currentHour = this.targetHour;
    }
    const nightFactor = this.applyLightingForHour(this.currentHour);

    // 2. Camera movement (Transition Glide vs. First-Person Walk)
    if (this.transitionActive) {
      const damp = 1 - Math.exp(-5.4 * dt);
      this.pos.lerp(this.transitionPos, damp);
      this.yaw = THREE.MathUtils.lerp(this.yaw, this.transitionYaw, damp);
      this.pitch = THREE.MathUtils.lerp(this.pitch, this.transitionPitch, damp);
      this.targetYaw = this.yaw;
      this.targetPitch = this.pitch;

      if (
        this.pos.distanceToSquared(this.transitionPos) < 0.0008 &&
        Math.abs(this.yaw - this.transitionYaw) < 0.004 &&
        Math.abs(this.pitch - this.transitionPitch) < 0.004
      ) {
        this.pos.copy(this.transitionPos);
        this.yaw = this.transitionYaw;
        this.pitch = this.transitionPitch;
        if (!this.focusedPropId) {
          this.transitionActive = false;
        }
      }
    } else {
      // Exponential look damping
      const lookDamp = 1 - Math.exp(-12.0 * dt);
      this.yaw += (this.targetYaw - this.yaw) * lookDamp;
      this.pitch += (this.targetPitch - this.pitch) * lookDamp;

      // WASD / Arrow planar movement
      const fwdInput =
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
        (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
      const strafeInput =
        (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

      _vForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      _vRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      _vMove.set(0, 0, 0);
      if (fwdInput !== 0) _vMove.addScaledVector(_vForward, fwdInput);
      if (strafeInput !== 0) _vMove.addScaledVector(_vRight, strafeInput);
      if (_vMove.lengthSq() > 0) {
        _vMove.normalize().multiplyScalar(2.9);
      }

      const moveDamp = 1 - Math.exp(-10.0 * dt);
      this.vel.lerp(_vMove, moveDamp);

      // Axis-separated collision resolution for smooth sliding along furniture
      const nextX = this.pos.x + this.vel.x * dt;
      if (!this.isPositionBlocked(nextX, this.pos.z)) {
        this.pos.x = nextX;
      } else {
        this.vel.x = 0;
      }

      const nextZ = this.pos.z + this.vel.z * dt;
      if (!this.isPositionBlocked(this.pos.x, nextZ)) {
        this.pos.z = nextZ;
      } else {
        this.vel.z = 0;
      }

      // Subtle natural walking head-bob
      const speedSq = this.vel.x * this.vel.x + this.vel.z * this.vel.z;
      const bob = speedSq > 0.08 ? Math.sin(this.elapsed * 9.5) * 0.022 : 0;
      this.pos.y = THREE.MathUtils.damp(this.pos.y, this.eyeHeight + bob, 9.0, dt);
    }

    this.camera.position.copy(this.pos);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // 3. Update 3D Spatial Audio Listener orientation
    this.camera.getWorldDirection(_vForward);
    _vCamUp.copy(_vUp).applyQuaternion(this.camera.quaternion);
    this.audio.updateListener(this.camera.position, _vForward, _vCamUp);

    // 4. Subtle scale feedback on hovered floor waypoint
    if (this.waypointsVisible) {
      for (let i = 0; i < this.waypointGroup.children.length; i++) {
        const ring = this.waypointGroup.children[i] as THREE.Mesh;
        const isHovered = ring.userData.waypointId === this.hoveredWaypointId;
        const targetScale = isHovered ? 1.18 : 1.0;
        const s = THREE.MathUtils.damp(ring.scale.x, targetScale, 10, dt);
        ring.scale.setScalar(s);
      }
    }

    // 5. Update active room micro-animations (ceiling fans, steam, bike wheels, CRT glow)
    this.activeRoom?.update(dt, this.elapsed, nightFactor);

    // 6. Render scene (GPU-only subtle cinematic bloom in high tier; direct render on balanced/software)
    if (this.composer && !this.isSoftwareGl && this.resolvedTier === 'high') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const canvas = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.builtRooms.forEach((r) => r.dispose());
    this.builtRooms.clear();
    this.waypointMeshes.forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.textures.dispose();
    this.envTexture.dispose();
    this.audio.dispose();
    this.gtaoPass?.dispose();
    this.bloomPass?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
