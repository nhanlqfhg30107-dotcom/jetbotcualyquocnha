import * as THREE from 'three';
import { ObstacleItem } from './arenaScene';

export type ThreatLevel = 'SAFE' | 'CAUTION' | 'DANGER';

export class JovianChaser {
  public group: THREE.Group;
  public posX: number = 0;
  public posZ: number = -16;
  public posY: number = 1.35;
  public speed: number = 4.6;
  public baseSpeed: number = 4.6;
  public maxSpeed: number = 6.8;
  public distanceToRobot: number = 20;
  public isCatchTriggered: boolean = false;

  // Visual Meshes
  private billboardMesh!: THREE.Mesh;
  private auraRingMesh!: THREE.Mesh;
  private shadowMesh!: THREE.Mesh;
  private nameplateMesh!: THREE.Mesh;
  private nameplateTexture!: THREE.CanvasTexture;
  private nameplateCanvas!: HTMLCanvasElement;
  private nameplateCtx!: CanvasRenderingContext2D;
  private auraMat!: THREE.MeshBasicMaterial;

  // Trail Particles
  private trailPoints!: THREE.Points;
  private trailPositions!: Float32Array;
  private trailAlphas!: Float32Array;
  private readonly trailCount: number = 40;
  private trailHeadIdx: number = 0;
  private trailSpawnTimer: number = 0;

  // Animation clocks
  private animTime: number = 0;
  private runTime: number = 0;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'Jovian_2D_Chaser';

    this.buildCharacterVisuals();
    this.buildTrailParticles();
    this.reset(12, -14);
  }

  private buildCharacterVisuals() {
    // 1. Texture Loader for the User's uploaded 2D character portrait
    const textureLoader = new THREE.TextureLoader();
    const characterTexture = textureLoader.load('/assets/aistudio/image_6f5d8abe.png');
    characterTexture.colorSpace = THREE.SRGBColorSpace;
    characterTexture.minFilter = THREE.LinearMipmapLinearFilter;
    characterTexture.magFilter = THREE.LinearFilter;

    // 2. High-Tech Holographic Billboard Card with rounded look
    // 2.1m width x 2.4m height
    const cardGeo = new THREE.PlaneGeometry(2.1, 2.4);
    const cardMat = new THREE.MeshStandardMaterial({
      map: characterTexture,
      roughness: 0.35,
      metalness: 0.15,
      transparent: true,
      side: THREE.DoubleSide,
    });

    this.billboardMesh = new THREE.Mesh(cardGeo, cardMat);
    this.billboardMesh.position.y = 0;
    this.billboardMesh.castShadow = true;
    this.group.add(this.billboardMesh);

    // Subtle holographic border frame
    const frameGeo = new THREE.RingGeometry(1.2, 1.28, 36);
    this.auraMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    this.auraRingMesh = new THREE.Mesh(frameGeo, this.auraMat);
    this.auraRingMesh.position.set(0, 0, -0.02);
    this.group.add(this.auraRingMesh);

    // 3. Ground Contact Shadow
    const shadowGeo = new THREE.CircleGeometry(1.2, 32);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.03;
    // Keep shadow outside floating bobbing group
    this.group.add(this.shadowMesh);

    // 4. Overhead Threat Telemetry HUD Canvas Nameplate
    this.nameplateCanvas = document.createElement('canvas');
    this.nameplateCanvas.width = 512;
    this.nameplateCanvas.height = 128;
    this.nameplateCtx = this.nameplateCanvas.getContext('2d')!;

    this.nameplateTexture = new THREE.CanvasTexture(this.nameplateCanvas);
    this.nameplateTexture.colorSpace = THREE.SRGBColorSpace;

    const nameplateMat = new THREE.MeshBasicMaterial({
      map: this.nameplateTexture,
      transparent: true,
      depthWrite: false,
    });
    const nameplateGeo = new THREE.PlaneGeometry(2.4, 0.6);
    this.nameplateMesh = new THREE.Mesh(nameplateGeo, nameplateMat);
    this.nameplateMesh.position.set(0, 1.65, 0);
    this.group.add(this.nameplateMesh);

    this.updateNameplate(20, 'SAFE');
  }

  private buildTrailParticles() {
    const geo = new THREE.BufferGeometry();
    this.trailPositions = new Float32Array(this.trailCount * 3);
    this.trailAlphas = new Float32Array(this.trailCount);

    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i * 3 + 0] = 0;
      this.trailPositions[i * 3 + 1] = -100; // start hidden
      this.trailPositions[i * 3 + 2] = 0;
      this.trailAlphas[i] = 0.0;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));

    // Canvas particle texture
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 64;
    pCanvas.height = 64;
    const pCtx = pCanvas.getContext('2d')!;
    const grad = pCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 100, 50, 1)');
    grad.addColorStop(0.4, 'rgba(239, 68, 68, 0.8)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, 64, 64);

    const pTex = new THREE.CanvasTexture(pCanvas);
    const pMat = new THREE.PointsMaterial({
      map: pTex,
      size: 0.9,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.trailPoints = new THREE.Points(geo, pMat);
    this.group.add(this.trailPoints);
  }

  private updateNameplate(distance: number, threat: ThreatLevel) {
    const ctx = this.nameplateCtx;
    ctx.clearRect(0, 0, 512, 128);

    // Pill background
    ctx.fillStyle = threat === 'DANGER'
      ? 'rgba(127, 29, 29, 0.95)'
      : threat === 'CAUTION'
      ? 'rgba(120, 53, 15, 0.92)'
      : 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = threat === 'DANGER'
      ? '#ef4444'
      : threat === 'CAUTION'
      ? '#f59e0b'
      : '#38bdf8';
    ctx.lineWidth = 4;

    const x = 16;
    const y = 16;
    const w = 480;
    const h = 96;
    const r = 24;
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
    ctx.fill();
    ctx.stroke();

    // Text Header
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ 2D JOVIAN HUNTER', 256, 52);

    // Distance readouts
    ctx.font = 'bold 32px monospace';
    ctx.fillStyle = threat === 'DANGER'
      ? '#fecaca'
      : threat === 'CAUTION'
      ? '#fef08a'
      : '#bae6fd';
    ctx.fillText(`CÁCH: ${distance.toFixed(1)} M`, 256, 94);

    this.nameplateTexture.needsUpdate = true;
  }

  /**
   * Resets chaser position on restart
   */
  public reset(spawnX: number = 12, spawnZ: number = -14) {
    this.posX = spawnX;
    this.posZ = spawnZ;
    this.posY = 1.35;
    this.speed = this.baseSpeed;
    this.isCatchTriggered = false;
    this.animTime = 0;
    this.runTime = 0;

    this.group.position.set(this.posX, 0, this.posZ);
  }

  /**
   * Main simulation tick
   */
  public update(
    dt: number,
    botX: number,
    botZ: number,
    timeRemaining: number,
    obstacles: ObstacleItem[],
    cameraPos: THREE.Vector3
  ): { distance: number; threat: ThreatLevel; isCaught: boolean } {
    this.animTime += dt;
    this.runTime += dt;

    // 1. Dynamic Speed Ramp: Accelerates as survival time depletes!
    // 60s -> baseSpeed (4.6 m/s)
    // 0s  -> maxSpeed (6.8 m/s)
    const timeProgress = Math.max(0, Math.min(1, (60 - timeRemaining) / 60));
    this.speed = this.baseSpeed + timeProgress * (this.maxSpeed - this.baseSpeed);

    // 2. Vector towards JetBot
    let dx = botX - this.posX;
    let dz = botZ - this.posZ;
    const dist = Math.hypot(dx, dz);
    this.distanceToRobot = dist;

    if (dist > 0.05) {
      dx /= dist;
      dz /= dist;

      // Obstacle avoidance deflection
      for (const obs of obstacles) {
        const obsDx = obs.position.x - this.posX;
        const obsDz = obs.position.z - this.posZ;
        const obsDist = Math.hypot(obsDx, obsDz);
        const avoidDist = obs.radius + 1.2;
        if (obsDist < avoidDist && obsDist > 0.01) {
          // Push away tangent
          const repelFactor = (avoidDist - obsDist) / avoidDist;
          dx -= (obsDx / obsDist) * repelFactor * 1.5;
          dz -= (obsDz / obsDist) * repelFactor * 1.5;
        }
      }

      // Normalize movement direction
      const moveLen = Math.hypot(dx, dz);
      if (moveLen > 0.01) {
        dx /= moveLen;
        dz /= moveLen;
      }

      // Apply displacement
      this.posX += dx * this.speed * dt;
      this.posZ += dz * this.speed * dt;
    }

    // Arena boundary clamp (-22 to 22)
    this.posX = Math.max(-21.5, Math.min(21.5, this.posX));
    this.posZ = Math.max(-21.5, Math.min(21.5, this.posZ));

    // 3. Dynamic Animated Running Bobbing & Tilt
    const bob = Math.sin(this.runTime * 14) * 0.16;
    const tilt = Math.sin(this.runTime * 7) * 0.08;
    this.posY = 1.35 + Math.abs(bob);

    // Position group
    this.group.position.set(this.posX, 0, this.posZ);
    this.billboardMesh.position.y = this.posY;
    this.billboardMesh.rotation.z = tilt;

    this.auraRingMesh.position.set(0, this.posY, -0.02);
    this.nameplateMesh.position.set(0, this.posY + 1.45, 0);

    // 4. Billboard orientation: Always face camera nicely
    const angleToCam = Math.atan2(cameraPos.x - this.posX, cameraPos.z - this.posZ);
    this.billboardMesh.rotation.y = angleToCam;
    this.auraRingMesh.rotation.y = angleToCam;
    this.nameplateMesh.rotation.y = angleToCam;

    // 5. Threat Level & Aura Color Modulation
    let threat: ThreatLevel = 'SAFE';
    if (dist < 6.0) {
      threat = 'DANGER';
    } else if (dist < 12.0) {
      threat = 'CAUTION';
    }

    // Aura Pulsing
    const pulseSpeed = threat === 'DANGER' ? 18 : threat === 'CAUTION' ? 10 : 4;
    const pulseAlpha = 0.55 + Math.sin(this.animTime * pulseSpeed) * 0.35;
    this.auraMat.opacity = pulseAlpha;

    if (threat === 'DANGER') {
      this.auraMat.color.setHex(0xef4444); // Crimson danger
      const scale = 1.0 + Math.sin(this.animTime * 16) * 0.08;
      this.auraRingMesh.scale.set(scale, scale, 1);
    } else if (threat === 'CAUTION') {
      this.auraMat.color.setHex(0xf59e0b); // Amber caution
      this.auraRingMesh.scale.set(1.0, 1.0, 1);
    } else {
      this.auraMat.color.setHex(0x0284c7); // Cyan safe
      this.auraRingMesh.scale.set(1.0, 1.0, 1);
    }

    // Ground shadow scales subtly with height
    const shadowScale = 1.0 - (this.posY - 1.35) * 0.4;
    this.shadowMesh.scale.set(shadowScale, shadowScale, 1);

    // Update nameplate every few frames
    if (Math.floor(this.animTime * 20) % 3 === 0) {
      this.updateNameplate(dist, threat);
    }

    // 6. Spawn Trail Particles behind movement direction
    this.trailSpawnTimer += dt;
    if (this.trailSpawnTimer > 0.04) {
      this.trailSpawnTimer = 0;
      const idx = this.trailHeadIdx;
      this.trailPositions[idx * 3 + 0] = -dx * 0.6 + (Math.random() - 0.5) * 0.3;
      this.trailPositions[idx * 3 + 1] = 0.4 + (Math.random() - 0.5) * 0.3;
      this.trailPositions[idx * 3 + 2] = -dz * 0.6 + (Math.random() - 0.5) * 0.3;
      this.trailAlphas[idx] = 1.0;
      this.trailHeadIdx = (this.trailHeadIdx + 1) % this.trailCount;
    }

    // Fade trail
    for (let i = 0; i < this.trailCount; i++) {
      if (this.trailPositions[i * 3 + 1] > -50) {
        this.trailPositions[i * 3 + 1] += 0.4 * dt;
      }
    }
    this.trailPoints.geometry.attributes.position.needsUpdate = true;

    // 7. Catch collision check (Radius 1.75 meters)
    const isCaught = dist < 1.75;
    if (isCaught) {
      this.isCatchTriggered = true;
    }

    return { distance: dist, threat, isCaught };
  }
}
