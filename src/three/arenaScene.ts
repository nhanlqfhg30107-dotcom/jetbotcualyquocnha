import * as THREE from 'three';

export interface BatteryItem {
  id: string;
  mesh: THREE.Group;
  position: THREE.Vector3;
  collected: boolean;
}

export interface ObstacleItem {
  id: string;
  mesh: THREE.Group;
  position: THREE.Vector3;
  radius: number;
}

export const ARENA_WIDTH = 120;
export const ARENA_DEPTH = 136;
export const ARENA_LIMIT_X = 57.5;
export const ARENA_LIMIT_Z = 65.5;

export class ArenaScene {
  public group: THREE.Group;
  public batteries: BatteryItem[] = [];
  public obstacles: ObstacleItem[] = [];
  public dockingPad: THREE.Group | null = null;
  public dockingBounds = { x: 0, z: -48, radius: 3.4 };

  // Celestial Jupiter Assets
  public jupiterGlobe: THREE.Mesh | null = null;
  public jupiterCloudLayer: THREE.Mesh | null = null;
  public jupiterAtmosphereGlow: THREE.Mesh | null = null;
  public jupiterRing: THREE.Mesh | null = null;
  public moonIo: THREE.Mesh | null = null;
  public moonEuropa: THREE.Mesh | null = null;
  public moonGanymede: THREE.Mesh | null = null;
  public radarDish: THREE.Group | null = null;
  public platformGroup: THREE.Group = new THREE.Group();
  public obstaclesGroup: THREE.Group = new THREE.Group();
  public energyGroup: THREE.Group = new THREE.Group();
  public cosmosGroup: THREE.Group = new THREE.Group();

  // 2D Chaser Character Entity (Yêu cầu: nhân vật 2D hình người dùng gửi chạy đuổi theo robot)
  public chaserGroup: THREE.Group = new THREE.Group();
  public chaserMeshGroup: THREE.Group = new THREE.Group();
  public chaserBillboardMesh: THREE.Mesh | null = null;
  public chaserDangerRing: THREE.Mesh | null = null;
  public chaserLight: THREE.PointLight | null = null;
  public chaserEyeLeft: THREE.Mesh | null = null;
  public chaserEyeRight: THREE.Mesh | null = null;
  public chaserLaserPivot: THREE.Group = new THREE.Group();
  public chaserAimGroup: THREE.Group = new THREE.Group();
  public chaserBeamGroup: THREE.Group = new THREE.Group();
  public chaserPos: THREE.Vector3 = new THREE.Vector3(28, 1.18, -48);
  private particleSpriteTex: THREE.CanvasTexture | null = null;

  // Particle systems (sparks, engine trails & cosmic Jovian dust)
  private sparkParticles: {
    points: THREE.Points;
    velocities: Float32Array;
    lifetimes: Float32Array;
    maxLifetimes: Float32Array;
    aliveCount: number;
  } | null = null;

  private cosmicDustPoints: THREE.Points | null = null;
  private cosmicDustPositions: Float32Array | null = null;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'Jovian_Arena_Course';

    this.group.add(this.cosmosGroup);
    this.group.add(this.platformGroup);
    this.group.add(this.obstaclesGroup);
    this.group.add(this.energyGroup);
    this.group.add(this.chaserGroup);

    this.buildJupiterCosmos();
    this.buildJovianFloorAndPerimeter();
    this.buildObstacles();
    this.buildEnergyCores();
    this.buildChaserEntity();
    this.buildDockingStation();
    this.initParticleSystems();
    this.initCosmicDust();
  }

  /**
   * Builds the majestic celestial scene:
   * Colossal Jupiter with Great Red Spot, Jovian auroras, Moons Io & Europa, and deep starfield
   */
  private buildJupiterCosmos() {
    this.cosmosGroup.name = 'Jovian_Celestial_Sky';
    this.particleSpriteTex = this.createSoftParticleTexture();

    // 1. Procedural High-Definition Jupiter Globe ("Sao Mộc")
    const jupiterRadius = 175;
    const jupiterGeo = new THREE.SphereGeometry(jupiterRadius, 72, 54);
    const jupiterTexture = this.createJupiterTexture();

    const jupiterMat = new THREE.MeshStandardMaterial({
      map: jupiterTexture,
      roughness: 0.84,
      metalness: 0.04,
    });

    this.jupiterGlobe = new THREE.Mesh(jupiterGeo, jupiterMat);
    this.jupiterGlobe.position.set(25, 110, -255);
    this.jupiterGlobe.rotation.z = 0.08;
    this.jupiterGlobe.rotation.y = 1.1;
    this.cosmosGroup.add(this.jupiterGlobe);

    // Upper rotating semi-transparent atmospheric cloud & aurora veil for depth
    const cloudGeo = new THREE.SphereGeometry(jupiterRadius * 1.008, 48, 36);
    const cloudMat = new THREE.MeshBasicMaterial({
      map: jupiterTexture,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.jupiterCloudLayer = new THREE.Mesh(cloudGeo, cloudMat);
    this.jupiterCloudLayer.position.copy(this.jupiterGlobe.position);
    this.jupiterCloudLayer.rotation.z = 0.08;
    this.cosmosGroup.add(this.jupiterCloudLayer);

    // Subtle atmospheric Rayleigh scattering halo around Jupiter
    const glowGeo = new THREE.SphereGeometry(jupiterRadius * 1.032, 48, 36);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.14,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.jupiterAtmosphereGlow = new THREE.Mesh(glowGeo, glowMat);
    this.jupiterAtmosphereGlow.position.copy(this.jupiterGlobe.position);
    this.cosmosGroup.add(this.jupiterAtmosphereGlow);

    // Jupiter Gossamer Planetary Ring ("Vành đai bụi mờ Sao Mộc")
    const ringGeo = new THREE.RingGeometry(jupiterRadius * 1.24, jupiterRadius * 1.58, 96);
    const ringTex = this.createJovianRingTexture();
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.jupiterRing = new THREE.Mesh(ringGeo, ringMat);
    this.jupiterRing.position.copy(this.jupiterGlobe.position);
    this.jupiterRing.rotation.x = Math.PI * 0.44;
    this.jupiterRing.rotation.y = 0.12;
    this.cosmosGroup.add(this.jupiterRing);

    // 2. Volcanic Moon Io ("Vệ tinh Io - Núi lửa & Lưu huỳnh")
    const ioGeo = new THREE.SphereGeometry(9.5, 36, 28);
    const ioTexture = this.createIoTexture();
    const ioMat = new THREE.MeshStandardMaterial({
      map: ioTexture,
      roughness: 0.88,
      metalness: 0.08,
    });
    this.moonIo = new THREE.Mesh(ioGeo, ioMat);
    this.moonIo.position.set(-140, 88, -210);
    this.cosmosGroup.add(this.moonIo);

    // 3. Icy Moon Europa ("Vệ tinh Europa - Băng & Đại dương ngầm")
    const europaGeo = new THREE.SphereGeometry(6.8, 36, 28);
    const europaTexture = this.createEuropaTexture();
    const europaMat = new THREE.MeshStandardMaterial({
      map: europaTexture,
      roughness: 0.55,
      metalness: 0.25,
    });
    this.moonEuropa = new THREE.Mesh(europaGeo, europaMat);
    this.moonEuropa.position.set(175, 105, -230);
    this.cosmosGroup.add(this.moonEuropa);

    // 4. Distant Moon Ganymede ("Vệ tinh Ganymede")
    const ganyGeo = new THREE.SphereGeometry(11.0, 32, 24);
    const ganyMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.85,
      metalness: 0.12,
    });
    this.moonGanymede = new THREE.Mesh(ganyGeo, ganyMat);
    this.moonGanymede.position.set(-220, 118, -280);
    this.cosmosGroup.add(this.moonGanymede);

    // 5. Cosmic Deep Starfield (2000 circular glowing stars)
    const starCount = 2000;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0) * 0.65;
      const r = 340 + Math.random() * 140;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = Math.max(18, r * Math.cos(phi));
      const z = r * Math.sin(phi) * Math.sin(theta);

      starPos[i * 3] = x;
      starPos[i * 3 + 1] = y;
      starPos[i * 3 + 2] = z;

      const cType = Math.random();
      if (cType < 0.6) {
        starColors[i * 3] = 0.92;
        starColors[i * 3 + 1] = 0.96;
        starColors[i * 3 + 2] = 1.0;
      } else if (cType < 0.85) {
        starColors[i * 3] = 1.0;
        starColors[i * 3 + 1] = 0.82;
        starColors[i * 3 + 2] = 0.55;
      } else {
        starColors[i * 3] = 0.55;
        starColors[i * 3 + 1] = 0.92;
        starColors[i * 3 + 2] = 1.0;
      }
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMat = new THREE.PointsMaterial({
      size: 2.1,
      map: this.particleSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starsMesh = new THREE.Points(starGeo, starMat);
    this.cosmosGroup.add(starsMesh);
  }

  private createSoftParticleTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.2)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createJovianRingTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0, 'rgba(251, 191, 36, 0)');
    grad.addColorStop(0.25, 'rgba(251, 191, 36, 0.35)');
    grad.addColorStop(0.55, 'rgba(245, 158, 11, 0.6)');
    grad.addColorStop(0.85, 'rgba(56, 189, 248, 0.25)');
    grad.addColorStop(1.0, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Procedural 2048x1024 high-resolution Jovian atmospheric texture
   * Features Great Red Spot ("Vết Đỏ Lớn"), swirling shear bands, and polar auroral glow
   */
  private createJupiterTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // 1. Base Gradient with authentic Jovian latitudinal belts
    const beltGradient = ctx.createLinearGradient(0, 0, 0, 512);
    beltGradient.addColorStop(0.00, '#362319');
    beltGradient.addColorStop(0.12, '#6d4c38');
    beltGradient.addColorStop(0.22, '#aa754d');
    beltGradient.addColorStop(0.28, '#d6ad85');
    beltGradient.addColorStop(0.36, '#87432b');
    beltGradient.addColorStop(0.44, '#dfc29e');
    beltGradient.addColorStop(0.50, '#f1deb9');
    beltGradient.addColorStop(0.56, '#dfb892');
    beltGradient.addColorStop(0.64, '#944229');
    beltGradient.addColorStop(0.72, '#cf9c70');
    beltGradient.addColorStop(0.80, '#825139');
    beltGradient.addColorStop(0.90, '#543725');
    beltGradient.addColorStop(1.00, '#2b1b12');

    ctx.fillStyle = beltGradient;
    ctx.fillRect(0, 0, 1024, 512);

    // 2. Swirling Shear Bands (fast optimized draw)
    for (let y = 16; y < 496; y += 4) {
      const latRatio = y / 512;
      const isEquatorial = latRatio > 0.32 && latRatio < 0.70;
      const waveFreq = isEquatorial ? 0.03 : 0.05;
      const waveAmp = isEquatorial ? 3.5 : 2;

      ctx.beginPath();
      ctx.lineWidth = 1.2 + Math.sin(y * 0.4) * 0.8;

      if (latRatio > 0.34 && latRatio < 0.40) {
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(74, 28, 16, 0.45)' : 'rgba(186, 94, 60, 0.35)';
      } else if (latRatio >= 0.40 && latRatio <= 0.56) {
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(255, 245, 225, 0.4)' : 'rgba(202, 161, 120, 0.35)';
      } else if (latRatio > 0.56 && latRatio < 0.70) {
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(128, 42, 22, 0.5)' : 'rgba(235, 175, 130, 0.35)';
      } else {
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(50, 30, 20, 0.35)' : 'rgba(160, 110, 75, 0.3)';
      }

      for (let x = 0; x <= 1024; x += 24) {
        const offset = Math.sin(x * waveFreq + y) * waveAmp + Math.cos(x * 0.01) * 3;
        if (x === 0) ctx.moveTo(x, y + offset);
        else ctx.lineTo(x, y + offset);
      }
      ctx.stroke();
    }

    // 3. THE GREAT RED SPOT ("Vết Đỏ Lớn")
    const grsX = 590;
    const grsY = 318;
    const grsRadiusX = 70;
    const grsRadiusY = 41;

    ctx.save();
    ctx.translate(grsX, grsY);
    ctx.rotate(-0.06);

    const grsGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, grsRadiusX);
    grsGrad.addColorStop(0.0, '#b91c1c');
    grsGrad.addColorStop(0.35, '#c2410c');
    grsGrad.addColorStop(0.70, '#ea580c');
    grsGrad.addColorStop(0.88, '#fed7aa');
    grsGrad.addColorStop(1.0, 'rgba(148, 66, 41, 0)');

    ctx.fillStyle = grsGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, grsRadiusX, grsRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 237, 213, 0.45)';
    ctx.lineWidth = 2;
    for (let r = 12; r < grsRadiusX - 8; r += 10) {
      ctx.beginPath();
      ctx.ellipse(
        Math.sin(r) * 3,
        Math.cos(r) * 2,
        r,
        r * (grsRadiusY / grsRadiusX),
        Math.PI * 0.15,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }

    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (let w = 0; w < 5; w++) {
      const wx = grsX + grsRadiusX + 18 + w * 24;
      const wy = grsY + Math.sin(w) * 8;
      ctx.fillStyle = 'rgba(254, 215, 170, 0.4)';
      ctx.beginPath();
      ctx.ellipse(wx, wy, 8 - w * 0.7, 4.5 - w * 0.4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. White Oval Storms
    [160, 340, 775, 910].forEach((ox) => {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(ox, 392, 14, 7, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // 5. Polar Auroras
    const drawAurora = (isNorth: boolean) => {
      const ay = isNorth ? 18 : 492;
      const aGrad = ctx.createRadialGradient(512, ay, 10, 512, ay, 200);
      aGrad.addColorStop(0.0, 'rgba(6, 182, 212, 0.6)');
      aGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.35)');
      aGrad.addColorStop(1.0, 'rgba(6, 182, 212, 0)');

      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.ellipse(512, ay, 210, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawAurora(true);
    drawAurora(false);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 8;
    return texture;
  }

  private createIoTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Sulfurous yellow, orange, and volcanic black caldera surface
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 512, 256);

    // Orange sulfur dioxide frost patches
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 15 + Math.random() * 35;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      grad.addColorStop(0, '#f97316');
      grad.addColorStop(0.6, '#ca8a04');
      grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Volcanic caldera spots (Pele, Loki Patera)
    for (let c = 0; c < 25; c++) {
      const cx = Math.random() * 512;
      const cy = Math.random() * 256;
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(cx, cy, 3 + Math.random() * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private createEuropaTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Icy pale blue-white surface
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(0, 0, 512, 256);

    // Europa's iconic reddish-brown fractured lineae (cracks in the ice)
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 2;
    for (let l = 0; l < 35; l++) {
      ctx.beginPath();
      let sx = Math.random() * 512;
      let sy = Math.random() * 256;
      ctx.moveTo(sx, sy);
      for (let s = 0; s < 4; s++) {
        sx += (Math.random() - 0.5) * 80;
        sy += (Math.random() - 0.5) * 50;
        ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  /**
   * Builds the giant 120x136m high-tech Jovian proving ground + surrounding planetary crust terrain
   */
  private buildJovianFloorAndPerimeter() {
    const floorSizeX = ARENA_WIDTH;
    const floorSizeZ = ARENA_DEPTH;

    // 1. High-Detail Tiling Jovian Exploration Platform Floor (PBR map + bump + roughness)
    const floorGeo = new THREE.PlaneGeometry(floorSizeX, floorSizeZ);
    const floorTexture = this.createJovianPlatformTexture();
    const floorBump = this.createJovianPlatformBumpTexture();

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTexture,
      bumpMap: floorBump,
      bumpScale: 0.04,
      roughnessMap: floorBump,
      roughness: 0.58,
      metalness: 0.68,
    });

    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    this.platformGroup.add(floorMesh);

    // 1b. Non-coplanar Center Runway & Sector Ring Overlay (+0.02m Y to avoid Z-fighting)
    const overlayGeo = new THREE.PlaneGeometry(floorSizeX - 2, floorSizeZ - 2);
    const overlayTex = this.createArenaMasterOverlayTexture();
    const overlayMat = new THREE.MeshBasicMaterial({
      map: overlayTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const overlayMesh = new THREE.Mesh(overlayGeo, overlayMat);
    overlayMesh.rotation.x = -Math.PI / 2;
    overlayMesh.position.y = 0.02;
    this.platformGroup.add(overlayMesh);

    // 1c. Vast Outer Jovian Moon Regolith Crust Terrain (440x440m surrounding craters & ridges)
    this.buildOuterJovianTerrain(floorSizeX, floorSizeZ);

    // 2. High-Tech Planetary Perimeter with Amber/Cyan Laser Curbs & Corner Floodlight Towers
    const wallThickness = 0.75;
    const wallHeight = 0.75;

    const baseCurbMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.32,
      metalness: 0.85,
    });
    const amberLaserMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const cyanLaserMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });

    const createBorder = (width: number, length: number, posX: number, posZ: number, isNorthSouth: boolean) => {
      const curb = new THREE.Group();
      const cMesh = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, length), baseCurbMat);
      cMesh.position.y = wallHeight / 2;
      cMesh.castShadow = true;
      cMesh.receiveShadow = true;
      curb.add(cMesh);

      const stripMesh = new THREE.Mesh(
        new THREE.BoxGeometry(
          width === wallThickness ? 0.14 : width - 0.3,
          0.06,
          length === wallThickness ? 0.14 : length - 0.3
        ),
        isNorthSouth ? amberLaserMat : cyanLaserMat
      );
      stripMesh.position.y = wallHeight + 0.03;
      curb.add(stripMesh);

      curb.position.set(posX, 0, posZ);
      this.platformGroup.add(curb);
    };

    createBorder(floorSizeX, wallThickness, 0, -floorSizeZ / 2, true);
    createBorder(floorSizeX, wallThickness, 0, floorSizeZ / 2, true);
    createBorder(wallThickness, floorSizeZ, -floorSizeX / 2, 0, false);
    createBorder(wallThickness, floorSizeZ, floorSizeX / 2, 0, false);

    // 3. Perimeter Floodlight & Telemetry Pylon Towers around the 120x136 arena
    this.buildPerimeterFloodlightTowers(floorSizeX, floorSizeZ);

    // 4. Instanced Jovian Moon Rocks & Glowing Crystal Monoliths outside perimeter
    this.buildPerimeterJovianRocks(floorSizeX, floorSizeZ);
  }

  private buildOuterJovianTerrain(innerX: number, innerZ: number) {
    const terrainSize = 440;
    const segs = 88;
    const geo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const halfInX = innerX / 2 + 2.5;
    const halfInZ = innerZ / 2 + 2.5;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Keep terrain depressed slightly under the main platform so it never pokes through
      const dx = Math.max(0, Math.abs(x) - halfInX);
      const dz = Math.max(0, Math.abs(z) - halfInZ);
      const edgeDist = Math.hypot(dx, dz);

      let y = -0.35;
      if (edgeDist > 0.5) {
        const blend = Math.min(1, edgeDist / 16);
        const ridge =
          Math.sin(x * 0.045) * Math.cos(z * 0.045) * 4.2 +
          Math.sin(x * 0.11 + z * 0.08) * 1.4 +
          Math.cos(x * 0.022 - z * 0.03) * 3.8;
        // Distant rim mountain rise
        const radial = Math.hypot(x, z);
        const outerRise = Math.max(0, (radial - 95) * 0.16);
        y = -0.25 + blend * (Math.max(-0.4, ridge) + outerRise);
      }
      pos.setY(i, y);

      // Vertex color gradient: dark Jovian basalt crust with warm russet mineral veins
      const shade = 0.5 + 0.5 * Math.sin(x * 0.07 + z * 0.05);
      colors[i * 3] = 0.08 + shade * 0.09;
      colors[i * 3 + 1] = 0.06 + shade * 0.04;
      colors[i * 3 + 2] = 0.08 + (1 - shade) * 0.04;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.08,
    });

    const terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    this.platformGroup.add(terrain);
  }

  private buildPerimeterFloodlightTowers(sizeX: number, sizeZ: number) {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.88, roughness: 0.25 });
    const glowCyanMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });
    const glowAmberMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });

    const hx = sizeX / 2 + 1.8;
    const hz = sizeZ / 2 + 1.8;
    const towerCoords: [number, number, boolean][] = [
      [-hx, -hz, true],
      [hx, -hz, true],
      [-hx, hz, true],
      [hx, hz, true],
      [-hx, -hz * 0.45, false],
      [-hx, hz * 0.45, false],
      [hx, -hz * 0.45, false],
      [hx, hz * 0.45, false],
      [-hx * 0.45, -hz, false],
      [hx * 0.45, -hz, false],
      [-hx * 0.45, hz, true],
      [hx * 0.45, hz, true],
    ];

    towerCoords.forEach(([tx, tz, isAmber]) => {
      const tower = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 0.7, 8), towerMat);
      base.position.y = 0.35;
      base.castShadow = true;

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 7.2, 10), towerMat);
      mast.position.y = 4.2;
      mast.castShadow = true;

      const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.7), isAmber ? glowAmberMat : glowCyanMat);
      head.position.y = 7.9;
      head.lookAt(0, 5.5, 0);

      tower.add(base, mast, head);
      tower.position.set(tx, 0, tz);
      this.platformGroup.add(tower);
    });
  }

  private createJovianPlatformTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle metallic brushed panel noise gradient
    for (let p = 0; p < 16; p++) {
      const gx = (p % 4) * 128;
      const gy = Math.floor(p / 4) * 128;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(15, 23, 42, 0.55)' : 'rgba(12, 19, 34, 0.45)';
      ctx.fillRect(gx + 1, gy + 1, 126, 126);
    }

    // Crisp Hexagonal Tiling Grid
    const hexRadius = 16;
    const hexH = Math.sqrt(3) * hexRadius;
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.78)';
    ctx.lineWidth = 1.2;

    for (let y = 0; y < 512 + hexH; y += hexH) {
      const row = Math.floor(y / hexH);
      const xOffset = (row % 2) * (1.5 * hexRadius);
      for (let x = -hexRadius; x < 512 + hexRadius * 2; x += 3 * hexRadius) {
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const angle = (a * Math.PI) / 3;
          const hx = x + xOffset + Math.cos(angle) * hexRadius;
          const hy = y + Math.sin(angle) * hexRadius;
          if (a === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    // Metric Navigation Sub-grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Corner glowing tech rivets
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    for (let x = 64; x < 512; x += 128) {
      for (let y = 64; y < 512; y += 128) {
        ctx.beginPath();
        ctx.arc(x, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 7);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 8;
    return texture;
  }

  private createJovianPlatformBumpTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#888888';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 512; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    const hexRadius = 16;
    const hexH = Math.sqrt(3) * hexRadius;
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 1.2;
    for (let y = 0; y < 512 + hexH; y += hexH) {
      const row = Math.floor(y / hexH);
      const xOffset = (row % 2) * (1.5 * hexRadius);
      for (let x = -hexRadius; x < 512 + hexRadius * 2; x += 3 * hexRadius) {
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const angle = (a * Math.PI) / 3;
          const hx = x + xOffset + Math.cos(angle) * hexRadius;
          const hy = y + Math.sin(angle) * hexRadius;
          if (a === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 7);
    texture.anisotropy = 16;
    return texture;
  }

  private createArenaMasterOverlayTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 1024, 1024);

    // Outer test-track circuit lane
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([21, 13]);
    ctx.strokeRect(70, 70, 884, 884);

    // Central high-speed axial corridors
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(512, 45);
    ctx.lineTo(512, 979);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(6, 182, 212, 0.72)';
    ctx.beginPath();
    ctx.moveTo(45, 512);
    ctx.lineTo(979, 512);
    ctx.stroke();
    ctx.setLineDash([]);

    // Central compass ring
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(512, 512, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(512, 512, 210, 0, Math.PI * 2);
    ctx.stroke();

    // Sector Legends
    ctx.fillStyle = 'rgba(56, 189, 248, 0.82)';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ JUPITER WIDE PROVING GROUND // 120m x 136m // SECTOR 5.2 AU ★', 512, 52);
    ctx.fillText('NVIDIA JETBOT AUTONOMOUS SPEEDWAY • GRAVITY 1.34G', 512, 982);

    const drawCrosshair = (cx: number, cy: number, label: string) => {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 43, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 55, cy);
      ctx.lineTo(cx + 55, cy);
      ctx.moveTo(cx, cy - 55);
      ctx.lineTo(cx, cy + 55);
      ctx.stroke();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(label, cx, cy + 64);
    };

    drawCrosshair(230, 230, 'SECTOR ALPHA');
    drawCrosshair(794, 230, 'SECTOR BETA');
    drawCrosshair(230, 794, 'SECTOR GAMMA');
    drawCrosshair(794, 794, 'SECTOR DELTA');

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  /**
   * Natural Jovian moon rocks and glowing crystalline monoliths using InstancedMesh
   */
  private buildPerimeterJovianRocks(sizeX: number, sizeZ: number) {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.14,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.65,
      emissive: 0xd97706,
      emissiveIntensity: 0.75,
    });

    const halfX = sizeX / 2 + 4.5;
    const halfZ = sizeZ / 2 + 4.5;

    const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const crystalGeo = new THREE.OctahedronGeometry(1.0, 0);

    const rockCount = 46;
    const crystalCount = 26;
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const crystalInst = new THREE.InstancedMesh(crystalGeo, crystalMat, crystalCount);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    crystalInst.castShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < rockCount; i++) {
      const side = i % 4;
      const spread = ((i / rockCount) - 0.5) * 2;
      let rx = 0;
      let rz = 0;
      if (side === 0) {
        rx = -halfX - 2 - (i % 5) * 4.5;
        rz = spread * (halfZ + 20);
      } else if (side === 1) {
        rx = halfX + 2 + (i % 5) * 4.5;
        rz = spread * (halfZ + 20);
      } else if (side === 2) {
        rx = spread * (halfX + 20);
        rz = -halfZ - 2 - (i % 5) * 4.5;
      } else {
        rx = spread * (halfX + 20);
        rz = halfZ + 2 + (i % 5) * 4.5;
      }
      const scale = 1.6 + (i % 6) * 0.75;
      dummy.position.set(rx, scale * 0.35, rz);
      dummy.rotation.set(i * 0.6, i * 1.1, i * 0.3);
      dummy.scale.set(scale * 1.25, scale * 0.85, scale);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);

      color.setHSL(0.06, 0.28, 0.14 + (i % 5) * 0.03);
      rockInst.setColorAt(i, color);
    }

    for (let i = 0; i < crystalCount; i++) {
      const angle = (i / crystalCount) * Math.PI * 2;
      const radX = halfX + 5 + (i % 3) * 8;
      const radZ = halfZ + 5 + (i % 4) * 8;
      const cx = Math.cos(angle) * radX;
      const cz = Math.sin(angle) * radZ;
      const scale = 1.4 + (i % 4) * 0.7;

      dummy.position.set(cx, scale * 0.9, cz);
      dummy.rotation.set(0.15, i * 0.8, (i % 3 - 1) * 0.2);
      dummy.scale.set(scale * 0.55, scale * 1.9, scale * 0.55);
      dummy.updateMatrix();
      crystalInst.setMatrixAt(i, dummy.matrix);

      color.setHex(i % 3 === 0 ? 0x38bdf8 : 0xf59e0b);
      crystalInst.setColorAt(i, color);
    }

    rockInst.computeBoundingSphere();
    crystalInst.computeBoundingSphere();
    this.platformGroup.add(rockInst, crystalInst);
  }

  /**
   * Extraterrestrial Jovian Obstacles (spread smoothly across the 120x136m arena for Mode 1)
   */
  private buildObstacles() {
    // 1. Jovian Atmospheric Telemetry Sensor Pylons
    const pylonCoords = [
      [-14, -14],
      [14, -14],
      [-16, 12],
      [16, 12],
      [-28, -28],
      [28, -28],
      [-32, 0],
      [32, 0],
      [-28, 28],
      [28, 28],
      [0, 14],
      [0, -18],
      [-42, -16],
      [42, -16],
      [-42, 18],
      [42, 18],
    ];

    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.25,
    });
    const orangeHazMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.35,
      metalness: 0.2,
    });
    const strobeLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    pylonCoords.forEach(([cx, cz], idx) => {
      const pylonGroup = new THREE.Group();

      const baseGeo = new THREE.CylinderGeometry(0.65, 0.75, 0.24, 8);
      baseGeo.translate(0, 0.12, 0);
      const base = new THREE.Mesh(baseGeo, pylonMat);
      base.castShadow = true;
      pylonGroup.add(base);

      const mastGeo = new THREE.CylinderGeometry(0.22, 0.4, 1.75, 12);
      mastGeo.translate(0, 0.95, 0);
      const mast = new THREE.Mesh(mastGeo, orangeHazMat);
      mast.castShadow = true;
      pylonGroup.add(mast);

      const ringGeo = new THREE.TorusGeometry(0.38, 0.04, 8, 16);
      ringGeo.rotateX(Math.PI / 2);
      const ringMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.1 });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.position.y = 0.65;
      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.position.y = 1.25;
      pylonGroup.add(ring1, ring2);

      const domeGeo = new THREE.SphereGeometry(0.2, 12, 12);
      const dome = new THREE.Mesh(domeGeo, strobeLightMat);
      dome.position.y = 1.88;
      pylonGroup.add(dome);

      pylonGroup.position.set(cx, 0, cz);
      this.obstaclesGroup.add(pylonGroup);

      this.obstacles.push({
        id: `pylon_${idx}`,
        mesh: pylonGroup,
        position: new THREE.Vector3(cx, 0, cz),
        radius: 0.95,
      });
    });

    // 2. High-Density Jovian Isotope & Radiation Shield Crates
    const barrierCoords = [
      { x: -22, z: -38, rot: 0.25, w: 4.4, d: 1.4 },
      { x: 22, z: -38, rot: -0.25, w: 4.4, d: 1.4 },
      { x: -18, z: 0, rot: 0, w: 4.0, d: 1.4 },
      { x: 18, z: 0, rot: 0, w: 4.0, d: 1.4 },
      { x: 0, z: -32, rot: 0.0, w: 4.6, d: 1.3 },
      { x: 0, z: 26, rot: 0.0, w: 4.6, d: 1.3 },
      { x: -38, z: -42, rot: 0.5, w: 4.2, d: 1.3 },
      { x: 38, z: -42, rot: -0.5, w: 4.2, d: 1.3 },
      { x: -38, z: 40, rot: -0.45, w: 4.2, d: 1.3 },
      { x: 38, z: 40, rot: 0.45, w: 4.2, d: 1.3 },
    ];

    const crateMat = new THREE.MeshStandardMaterial({
      color: 0x242d3d,
      roughness: 0.36,
      metalness: 0.78,
    });
    const hazStripeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.2,
      roughness: 0.3,
    });

    barrierCoords.forEach((b, idx) => {
      const barGroup = new THREE.Group();
      const bGeo = new THREE.BoxGeometry(b.w, 1.2, b.d);
      bGeo.translate(0, 0.6, 0);
      const bMesh = new THREE.Mesh(bGeo, crateMat);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      barGroup.add(bMesh);

      const hGeo = new THREE.BoxGeometry(b.w * 0.92, 0.1, b.d * 0.96);
      hGeo.translate(0, 1.24, 0);
      const hMesh = new THREE.Mesh(hGeo, hazStripeMat);
      barGroup.add(hMesh);

      const bracketGeo = new THREE.BoxGeometry(0.18, 1.22, 0.18);
      bracketGeo.translate(0, 0.61, 0);
      const brkMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
      const offsets = [
        [-b.w / 2 + 0.09, -b.d / 2 + 0.09],
        [b.w / 2 - 0.09, -b.d / 2 + 0.09],
        [-b.w / 2 + 0.09, b.d / 2 - 0.09],
        [b.w / 2 - 0.09, b.d / 2 - 0.09],
      ];
      offsets.forEach(([ox, oz]) => {
        const brk = new THREE.Mesh(bracketGeo, brkMat);
        brk.position.set(ox, 0, oz);
        barGroup.add(brk);
      });

      barGroup.position.set(b.x, 0, b.z);
      barGroup.rotation.y = b.rot;
      this.obstaclesGroup.add(barGroup);

      this.obstacles.push({
        id: `barrier_${idx}`,
        mesh: barGroup,
        position: new THREE.Vector3(b.x, 0, b.z),
        radius: Math.max(b.w, b.d) * 0.52,
      });
    });
  }

  /**
   * Jovian Fusion Isotope Power Cells ("Lõi Năng Lượng Đồng Vị Sao Mộc")
   * High-detail glowing plasma cylinders with titanium containment endcaps and magnetic gyro rings
   */
  /**
   * Jovian Fusion Isotope Power Cells - Empty (Battery collection removed per user request)
   */
  private buildEnergyCores() {
    this.batteries = [];
  }

  /**
   * 2D Jovian Square Chaser Entity (Nextbot-style)
   * Uses the user's uploaded portrait image (/assets/aistudio/image_6f5d8abe.png)
   * Rendered as a crisp 2D SQUARE billboard with glowing red neon frame,
   * square ground kill-zone perimeter, and smooth gliding pursuit (no bouncing).
   */
  private buildChaserEntity() {
    this.chaserGroup.name = 'Jovian_2D_Chaser_Entity';
    this.chaserGroup.position.copy(this.chaserPos);

    // 1. Texture Loader for the 2D user portrait
    const textureLoader = new THREE.TextureLoader();
    const chaserTexture = textureLoader.load('/assets/aistudio/image_6f5d8abe.png');
    chaserTexture.colorSpace = THREE.SRGBColorSpace;
    chaserTexture.minFilter = THREE.LinearMipmapLinearFilter;
    chaserTexture.magFilter = THREE.LinearFilter;

    // 2. Chaser 2D SQUARE Billboard Mesh (Hình vuông)
    const squareSize = 2.15;
    const avatarGeo = new THREE.PlaneGeometry(squareSize, squareSize);
    const avatarMat = new THREE.MeshBasicMaterial({
      map: chaserTexture,
      side: THREE.FrontSide,
      transparent: true,
    });
    this.chaserBillboardMesh = new THREE.Mesh(avatarGeo, avatarMat);
    this.chaserBillboardMesh.position.z = 0.02;
    this.chaserMeshGroup.add(this.chaserBillboardMesh);

    // Glowing Crimson Neon Square Border Frame
    const borderGeo = new THREE.PlaneGeometry(squareSize + 0.18, squareSize + 0.18);
    const borderMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
    });
    const borderMesh = new THREE.Mesh(borderGeo, borderMat);
    borderMesh.position.z = 0.0;
    this.chaserMeshGroup.add(borderMesh);

    // Backside portrait so it's visible from all 360° angles
    const backAvatarGeo = new THREE.PlaneGeometry(squareSize, squareSize);
    const backAvatarMat = new THREE.MeshBasicMaterial({
      map: chaserTexture,
      side: THREE.FrontSide,
    });
    const backMesh = new THREE.Mesh(backAvatarGeo, backAvatarMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.z = -0.02;
    this.chaserMeshGroup.add(backMesh);

    // 3. Floating Holographic Aggro Badge above the square chaser
    const badgeTexture = this.createChaserBadgeTexture();
    const badgeGeo = new THREE.PlaneGeometry(2.0, 0.54);
    const badgeMat = new THREE.MeshBasicMaterial({
      map: badgeTexture,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const badgeMesh = new THREE.Mesh(badgeGeo, badgeMat);
    badgeMesh.position.y = 1.48;
    this.chaserMeshGroup.add(badgeMesh);

    // Glowing Red Eye Orbs on the Chaser's 2D Face (visible when charging/firing eye laser)
    const eyeGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff1e1e, transparent: true, opacity: 0.95 });
    this.chaserEyeLeft = new THREE.Mesh(eyeGeo, eyeMat);
    this.chaserEyeLeft.position.set(-0.24, 0.24, 0.06);
    this.chaserEyeLeft.visible = false;
    this.chaserEyeRight = new THREE.Mesh(eyeGeo, eyeMat);
    this.chaserEyeRight.position.set(0.24, 0.24, 0.06);
    this.chaserEyeRight.visible = false;
    this.chaserMeshGroup.add(this.chaserEyeLeft, this.chaserEyeRight);

    this.chaserGroup.add(this.chaserMeshGroup);

    // 3b. Dual Eye Laser Pivot (rotates toward locked direction, extends finite segment +Z)
    this.chaserLaserPivot.position.set(0, 1.25, 0);
    this.chaserGroup.add(this.chaserLaserPivot);

    // Aiming Telegraph Warning Rays (CHARGING state)
    const aimGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8);
    aimGeo.rotateX(Math.PI / 2);
    aimGeo.translate(0, 0, 0.5);
    const aimMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const aimL = new THREE.Mesh(aimGeo, aimMat);
    aimL.position.x = -0.22;
    const aimR = new THREE.Mesh(aimGeo, aimMat);
    aimR.position.x = 0.22;
    this.chaserAimGroup.add(aimL, aimR);
    this.chaserAimGroup.visible = false;
    this.chaserLaserPivot.add(this.chaserAimGroup);

    // Full Red Laser Beams (FIRING state - bright white core + outer crimson plasma sheath)
    const coreGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.0, 10);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, 0.5);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const outerGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.0, 12);
    outerGeo.rotateX(Math.PI / 2);
    outerGeo.translate(0, 0, 0.5);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xff1e1e,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    [-0.22, 0.22].forEach((offsetX) => {
      const core = new THREE.Mesh(coreGeo, coreMat);
      core.position.x = offsetX;
      const outer = new THREE.Mesh(outerGeo, outerMat);
      outer.position.x = offsetX;
      this.chaserBeamGroup.add(core, outer);
    });
    this.chaserBeamGroup.visible = false;
    this.chaserLaserPivot.add(this.chaserBeamGroup);

    // 4. Square Ground Danger Zone Perimeter (Kill zone projection)
    const dangerRingGeo = new THREE.RingGeometry(1.55, 1.72, 4);
    dangerRingGeo.rotateX(-Math.PI / 2);
    dangerRingGeo.rotateY(Math.PI / 4); // Align square corners orthogonally
    const dangerRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    this.chaserDangerRing = new THREE.Mesh(dangerRingGeo, dangerRingMat);
    this.chaserDangerRing.position.y = 0.04;
    this.chaserGroup.add(this.chaserDangerRing);

    // Ground Square Soft Shadow
    const shadowGeo = new THREE.PlaneGeometry(2.5, 2.5);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.y = 0.02;
    this.chaserGroup.add(shadow);

    // 5. Ominous Red Point Light attached to chaser
    this.chaserLight = new THREE.PointLight(0xef4444, 3.0, 11.0);
    this.chaserLight.position.set(0, 1.2, 0);
    this.chaserGroup.add(this.chaserLight);
  }

  private createChaserBadgeTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 144;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.rect(8, 8, 496, 128);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 36px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚠ KẺ TRUY ĐUỔI // CHASER', 256, 72);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public updateChaser(
    posX: number,
    posZ: number,
    _delta: number,
    elapsed: number,
    cameraPos: THREE.Vector3,
    isClose: boolean
  ) {
    // Fixed constant height — NO bouncing or swaying ("ko nhún nhảy")
    const fixedHeight = 1.18;
    this.chaserPos.set(posX, fixedHeight, posZ);
    this.chaserGroup.position.set(posX, 0, posZ);

    this.chaserMeshGroup.position.y = fixedHeight;
    this.chaserMeshGroup.rotation.z = 0;

    // Billboard orientation: Face the camera cleanly upright
    this.chaserMeshGroup.lookAt(cameraPos.x, fixedHeight, cameraPos.z);

    // Pulse square danger perimeter & red aura light
    if (this.chaserDangerRing) {
      const scale = 1.0 + Math.sin(elapsed * (isClose ? 14 : 6)) * 0.06;
      this.chaserDangerRing.scale.set(scale, scale, 1);
      (this.chaserDangerRing.material as THREE.MeshBasicMaterial).opacity = isClose
        ? 0.8 + Math.sin(elapsed * 16) * 0.2
        : 0.52 + Math.sin(elapsed * 6) * 0.18;
    }

    if (this.chaserLight) {
      this.chaserLight.intensity = isClose ? 3.8 + Math.sin(elapsed * 16) * 1.6 : 2.4;
    }

    // Subtle crimson glide trail
    if (Math.random() < 0.28) {
      this.triggerSparkBurst(new THREE.Vector3(posX, 0.12, posZ), 0xef4444, 2);
    }
  }

  public updateChaserLaser(
    state: 'IDLE' | 'CHARGING' | 'FIRING',
    aimAngle: number,
    beamLength: number,
    elapsed: number
  ) {
    this.chaserLaserPivot.rotation.y = aimAngle;

    if (state === 'CHARGING') {
      if (this.chaserEyeLeft) {
        this.chaserEyeLeft.visible = true;
        const pulse = 1.0 + Math.sin(elapsed * 26) * 0.45;
        this.chaserEyeLeft.scale.setScalar(pulse);
      }
      if (this.chaserEyeRight) {
        this.chaserEyeRight.visible = true;
        const pulse = 1.0 + Math.sin(elapsed * 26) * 0.45;
        this.chaserEyeRight.scale.setScalar(pulse);
      }
      this.chaserAimGroup.visible = true;
      this.chaserAimGroup.scale.set(1, 1, beamLength);
      this.chaserBeamGroup.visible = false;
    } else if (state === 'FIRING') {
      if (this.chaserEyeLeft) {
        this.chaserEyeLeft.visible = true;
        this.chaserEyeLeft.scale.setScalar(1.65);
      }
      if (this.chaserEyeRight) {
        this.chaserEyeRight.visible = true;
        this.chaserEyeRight.scale.setScalar(1.65);
      }
      this.chaserAimGroup.visible = false;
      this.chaserBeamGroup.visible = true;
      const beamPulse = 1.0 + Math.sin(elapsed * 32) * 0.16;
      this.chaserBeamGroup.scale.set(beamPulse, beamPulse, beamLength);
    } else {
      if (this.chaserEyeLeft) this.chaserEyeLeft.visible = false;
      if (this.chaserEyeRight) this.chaserEyeRight.visible = false;
      this.chaserAimGroup.visible = false;
      this.chaserBeamGroup.visible = false;
    }
  }

  public resetChaser(startX = 0, startZ = -12, visible: boolean = true) {
    this.chaserPos.set(startX, 1.18, startZ);
    this.chaserGroup.position.set(startX, 0, startZ);
    this.chaserGroup.visible = visible;
    if (this.chaserLight) {
      this.chaserLight.visible = visible;
    }
    this.updateChaserLaser('IDLE', 0, 26, 0);
  }

  /**
   * Jovian Surface Lander Docking Hub ("Bãi Đáp Tàu Đổ Bộ Sao Mộc")
   * Radial holographic rings, atmospheric sampling dish, and navigation beacon pylons
   */
  private buildDockingStation() {
    this.dockingPad = new THREE.Group();
    this.dockingPad.name = 'Jovian_Docking_Station';

    // Octagonal reinforced lander platform
    const padGeo = new THREE.CylinderGeometry(2.5, 2.7, 0.18, 8);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.28,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.09;
    pad.receiveShadow = true;
    this.dockingPad.add(pad);

    // Glowing target concentric rings (Amber & Cyan)
    const ringMatAmber = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const ringMatCyan = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.1, 32), ringMatAmber);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.185;

    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 32), ringMatCyan);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.185;

    // Center docking icon crosshair
    const crossBarMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const cross1 = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.3), crossBarMat);
    cross1.rotation.x = -Math.PI / 2;
    cross1.position.y = 0.19;
    const cross2 = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.35), crossBarMat);
    cross2.rotation.x = -Math.PI / 2;
    cross2.position.y = 0.19;

    // 4 Atmospheric Navigation Beacon Pylons at corners
    const pillarGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.5, 16);
    pillarGeo.translate(0, 0.75, 0);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
    const beaconLightMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const beaconPositions = [
      [-1.9, -1.9],
      [1.9, -1.9],
      [-1.9, 1.9],
      [1.9, 1.9],
    ];
    beaconPositions.forEach(([bx, bz]) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(bx, 0.1, bz);
      const bLight = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), beaconLightMat);
      bLight.position.set(bx, 1.55, bz);
      this.dockingPad!.add(p, bLight);
    });

    // Atmospheric Telemetry Radar Dish facing Jupiter
    this.radarDish = new THREE.Group();
    const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 12), pillarMat);
    dishMast.position.y = 0.4;
    const dishParabola = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide })
    );
    dishParabola.rotation.x = -Math.PI / 3;
    dishParabola.position.set(0, 0.8, 0);
    this.radarDish.add(dishMast, dishParabola);
    this.radarDish.position.set(0, 0.15, -2.1);
    this.dockingPad.add(this.radarDish);

    this.dockingPad.add(outerRing, innerRing, cross1, cross2);
    this.dockingPad.position.set(this.dockingBounds.x, 0, this.dockingBounds.z);
    this.energyGroup.add(this.dockingPad);
  }

  private initParticleSystems() {
    const count = 240;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = 0;
      positions[i * 3 + 1] = -100;
      positions[i * 3 + 2] = 0;

      colors[i * 3] = 0.95;
      colors[i * 3 + 1] = 0.65;
      colors[i * 3 + 2] = 0.1;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.particleSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.group.add(points);

    this.sparkParticles = {
      points,
      velocities: new Float32Array(count * 3),
      lifetimes: new Float32Array(count),
      maxLifetimes: new Float32Array(count),
      aliveCount: 0,
    };
  }

  /**
   * Floating Jovian Cosmic Ion Dust Particles across the 120x136m arena
   */
  private initCosmicDust() {
    const count = 520;
    const geo = new THREE.BufferGeometry();
    this.cosmicDustPositions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      this.cosmicDustPositions[i * 3] = (Math.random() - 0.5) * ARENA_WIDTH;
      this.cosmicDustPositions[i * 3 + 1] = 0.25 + Math.random() * 8.0;
      this.cosmicDustPositions[i * 3 + 2] = (Math.random() - 0.5) * ARENA_DEPTH;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(this.cosmicDustPositions, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.22,
      map: this.particleSpriteTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.cosmicDustPoints = new THREE.Points(geo, mat);
    this.cosmicDustPoints.frustumCulled = false;
    this.group.add(this.cosmicDustPoints);
  }

  public triggerSparkBurst(pos: THREE.Vector3, colorHex: number = 0xf59e0b, numSparks: number = 25) {
    if (!this.sparkParticles) return;
    const pool = this.sparkParticles;
    const geo = pool.points.geometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = geo.getAttribute('color') as THREE.BufferAttribute;
    const color = new THREE.Color(colorHex);

    for (let i = 0; i < numSparks; i++) {
      const idx = (pool.aliveCount + i) % 240;
      posAttr.setXYZ(idx, pos.x, pos.y, pos.z);
      colAttr.setXYZ(idx, color.r, color.g, color.b);

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 3.8;
      pool.velocities[idx * 3] = Math.cos(angle) * speed;
      pool.velocities[idx * 3 + 1] = 1.2 + Math.random() * 2.8;
      pool.velocities[idx * 3 + 2] = Math.sin(angle) * speed;

      pool.lifetimes[idx] = 0.0;
      pool.maxLifetimes[idx] = 0.5 + Math.random() * 0.45;
    }
    pool.aliveCount = (pool.aliveCount + numSparks) % 240;
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
  }

  public update(delta: number, elapsed: number) {
    // 1. Slow rotation of giant Jupiter & parallax cloud layer
    if (this.jupiterGlobe) {
      this.jupiterGlobe.rotation.y += delta * 0.018;
    }
    if (this.jupiterCloudLayer) {
      this.jupiterCloudLayer.rotation.y += delta * 0.028;
    }
    if (this.jupiterRing) {
      this.jupiterRing.rotation.z += delta * 0.01;
    }

    // 2. Slow orbital drift of Jovian moons
    if (this.moonIo) {
      this.moonIo.position.x = -140 + Math.sin(elapsed * 0.08) * 12;
      this.moonIo.rotation.y += delta * 0.04;
    }
    if (this.moonEuropa) {
      this.moonEuropa.position.x = 175 + Math.cos(elapsed * 0.06) * 14;
      this.moonEuropa.rotation.y += delta * 0.03;
    }
    if (this.moonGanymede) {
      this.moonGanymede.position.x = -220 + Math.cos(elapsed * 0.04) * 10;
    }

    // 3. Radar dish telemetry sweep
    if (this.radarDish) {
      this.radarDish.rotation.y = Math.sin(elapsed * 0.8) * 0.7;
    }

    // 4. Animate Jovian Energy Cores
    this.batteries.forEach((bat, i) => {
      if (!bat.collected && bat.mesh) {
        bat.mesh.position.y = bat.position.y + Math.sin(elapsed * 2.8 + i) * 0.14;
        bat.mesh.rotation.y += delta * 1.8;

        const gyro = bat.mesh.getObjectByName('Gyro_Ring');
        if (gyro) {
          gyro.rotation.z += delta * 2.5;
        }
      }
    });

    // 5. Docking station pulsing light
    if (this.dockingPad) {
      this.dockingPad.rotation.y = Math.sin(elapsed * 0.4) * 0.04;
    }

    // 6. Floating Cosmic Ion Dust drift
    if (this.cosmicDustPoints && this.cosmicDustPositions) {
      const posAttr = this.cosmicDustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 520; i++) {
        let y = posAttr.getY(i) + Math.sin(elapsed + i) * 0.004;
        if (y > 8.2) y = 0.25;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // 7. Update spark particles
    if (this.sparkParticles) {
      const pool = this.sparkParticles;
      const geo = pool.points.geometry;
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
      let hasAlive = false;

      for (let i = 0; i < 240; i++) {
        if (pool.lifetimes[i] < pool.maxLifetimes[i]) {
          hasAlive = true;
          pool.lifetimes[i] += delta;

          const px = posAttr.getX(i) + pool.velocities[i * 3] * delta;
          const py = posAttr.getY(i) + pool.velocities[i * 3 + 1] * delta;
          const pz = posAttr.getZ(i) + pool.velocities[i * 3 + 2] * delta;

          // Jovian gravity (1.34G)
          pool.velocities[i * 3 + 1] -= delta * 7.5;

          posAttr.setXYZ(i, px, Math.max(0.05, py), pz);

          if (pool.lifetimes[i] >= pool.maxLifetimes[i]) {
            posAttr.setXYZ(i, 0, -100, 0);
          }
        }
      }
      if (hasAlive) {
        posAttr.needsUpdate = true;
      }
    }
  }

  public resetBatteries() {
    this.batteries.forEach((bat) => {
      bat.collected = false;
      bat.mesh.visible = true;
    });
  }

  /**
   * Switch between Arena Proving Ground (Chase or Free Drive) and Inspection Showcase
   * Keeps the majestic Jupiter celestial sky visible in all modes!
   */
  public setMode(isInspection: boolean, isFreeDrive: boolean = false) {
    this.cosmosGroup.visible = true;
    this.platformGroup.visible = !isInspection;
    this.obstaclesGroup.visible = !isInspection && !isFreeDrive;
    this.energyGroup.visible = false; // Bỏ nhặt pin theo yêu cầu của người dùng
    this.chaserGroup.visible = !isInspection && !isFreeDrive;
    if (this.cosmicDustPoints) {
      this.cosmicDustPoints.visible = true;
    }
  }
}
