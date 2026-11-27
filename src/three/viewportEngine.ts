import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { JetBotModel, JetBotPartInfo } from './jetbotModel';
import { ArenaScene, ARENA_LIMIT_X, ARENA_LIMIT_Z } from './arenaScene';
import { soundManager } from '../game/soundManager';

export type CameraMode = 'CHASE' | 'FIRST_PERSON' | 'TOP_DOWN' | 'ORBIT';
export type AppViewMode = 'INSPECTION' | 'ARENA_GAME';
export type GamePlayMode = 'CHASE_SURVIVAL' | 'FREE_DRIVE';
export type ChaseDifficulty = 'EASY' | 'NORMAL' | 'HARD';

export interface GameStatus {
  mode: AppViewMode;
  gameMode: GamePlayMode;
  chaseDifficulty: ChaseDifficulty;
  cameraMode: CameraMode;
  batteriesCollected: number;
  totalBatteries: number;
  score: number;
  timeRemaining: number;
  isGameOver: boolean;
  isVictory: boolean;
  isPaused: boolean;
  speedMps: number;
  batteryPct: number;
  fps: number;
  isTurbo: boolean;
  isAiNavigating: boolean;
  aiStepDescription: string;
  isFlipped: boolean;
  flipRecoverCountdown: number;
  chaserDistance: number;
  threatLevel: 'SAFE' | 'CAUTION' | 'DANGER';
  isCaught: boolean;
  robotHp: number;
  robotMaxHp: number;
  laserState: 'IDLE' | 'CHARGING' | 'FIRING';
  laserCooldown: number;
  laserHitFlash: boolean;
}

export class ViewportEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private isSoftwareGl: boolean = false;
  private keyLight!: THREE.DirectionalLight;
  private headlight!: THREE.SpotLight;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;

  public jetbot: JetBotModel;
  public arena: ArenaScene;

  // Reusable scratch objects (Zero GC in loop)
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _camPos = new THREE.Vector3();
  private readonly _camLook = new THREE.Vector3();
  private readonly _raycaster = new THREE.Raycaster();
  private readonly _mouse = new THREE.Vector2();

  // App & Game State
  public viewMode: AppViewMode = 'INSPECTION';
  public gameMode: GamePlayMode = 'CHASE_SURVIVAL';
  public chaseDifficulty: ChaseDifficulty = 'EASY';
  public cameraMode: CameraMode = 'ORBIT';
  public isPaused: boolean = false;
  public isGameOver: boolean = false;
  public isVictory: boolean = false;
  public score: number = 0;
  public batteriesCollected: number = 0;
  public totalBatteries: number = 0;
  public timeRemaining: number = 60; // 60 seconds survival challenge
  public batteryCharge: number = 98; // percentage
  public isAutoRotateEnabled: boolean = true;

  // 2D Character Chaser & Eye Laser State
  public chaserX: number = 28;
  public chaserZ: number = -48;
  public chaserDistance: number = 96;
  public chaserThreat: 'SAFE' | 'CAUTION' | 'DANGER' = 'SAFE';
  public isCaught: boolean = false;
  private proximityBeepCooldown: number = 0;

  // Eye Laser & HP State (Normal = 7s cooldown / 2s beam / 3 HP; Hard = 5s cooldown / 2.2s beam / 3 HP)
  public robotHp: number = 1;
  public robotMaxHp: number = 1;
  public laserState: 'IDLE' | 'CHARGING' | 'FIRING' = 'IDLE';
  public laserTimer: number = 7.0;
  public laserAimAngle: number = 0;
  public laserRange: number = 26;
  private laserHitInvuln: number = 0;
  private laserHitFlashTimer: number = 0;

  // Showcase Turntable Pedestal
  public showcasePedestal!: THREE.Group;
  private pedestalNeonMat!: THREE.MeshStandardMaterial;

  // Robot Physics State
  public posX: number = 0;
  public posZ: number = 44; // Start at southern area of wide map
  public heading: number = Math.PI; // Face north toward Jupiter
  public linearVel: number = 0;
  public angularVel: number = 0;
  public isTurbo: boolean = false;

  // Knocked-Over / Flip Physics State (Xe bị ngã do tông vật cản)
  public isFlipped: boolean = false;
  public flipRoll: number = 0;
  public flipPitch: number = 0;
  public flipHeight: number = 0;
  public targetRoll: number = 0;
  public targetPitch: number = 0;
  public targetHeight: number = 0;
  public flipRecoverTimer: number = 0;

  // AI Autonomous Mission Execution
  public isAiNavigating: boolean = false;
  public aiActionQueue: Array<{
    action: string;
    speed: number;
    duration: number;
    rationale: string;
    leftSpeed?: number;
    rightSpeed?: number;
  }> = [];
  public currentAiStepIndex: number = 0;
  public aiStepTimer: number = 0;
  public aiCurrentActionDescription: string = '';
  private pointerDownX: number = 0;
  private pointerDownY: number = 0;

  // Hitstop / Screen Shake
  private hitstopDuration: number = 0;
  private shakeIntensity: number = 0;

  // Frame timing
  private lastTime: number = 0;
  private frameId: number = 0;
  private fpsCounter: number = 60;
  private frameCount: number = 0;
  private fpsTimer: number = 0;
  private lastStatusEmitTime: number = 0;
  private lastStatusSignature: string = '';

  // User input tracking (tracks both physical e.code and e.key so Vietnamese IME/CapsLock never drops keys)
  private keysHeld: Record<string, boolean> = {};
  private codesHeld: Record<string, boolean> = {};
  private virtualThrottle: number = 0;
  private virtualSteer: number = 0;
  private virtualTurbo: boolean = false;
  public onStatusUpdate?: (status: GameStatus) => void;
  public onPartSelected?: (part: JetBotPartInfo | null) => void;

  constructor(container: HTMLElement) {
    this.container = container;

    // Detect software WebGL
    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    // 1. Scene setup (Extraterrestrial Jovian Cosmic Environment)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02040b);
    this.scene.fog = new THREE.Fog(0x040818, 95, 620);

    // 2. Camera setup (Extended view distance for wide 120x136m map & Jupiter vista)
    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(55, aspect, 0.1, 750);
    this.camera.position.set(0, 8, 18);

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);

    // 3b. GPU Post-Processing (Subtle Bloom + ACES OutputPass; skipped on Software WebGL)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.setPixelRatio(dpr);
      this.composer.setSize(container.clientWidth, container.clientHeight);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(container.clientWidth, container.clientHeight),
        0.24, // clean subtle glow without washing out bright surfaces
        0.42, // radius
        0.92  // high threshold so only true neon/lasers/stars bloom
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // 4. Studio & Jovian Environment Lighting
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    // Key Light (Follows JetBot across the 120x136m arena for razor-sharp shadows everywhere)
    this.keyLight = new THREE.DirectionalLight(0xffedd5, 2.75);
    this.keyLight.position.set(22, 36, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 110;
    this.keyLight.shadow.camera.left = -30;
    this.keyLight.shadow.camera.right = 30;
    this.keyLight.shadow.camera.top = 30;
    this.keyLight.shadow.camera.bottom = -30;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Fill Light (Cool Jovian Aurora / Ion Cyan Fill)
    const fillLight = new THREE.DirectionalLight(0x06b6d4, 1.4);
    fillLight.position.set(-28, 22, -24);
    this.scene.add(fillLight);

    // High-Clarity Studio Rim Light
    const rimLight = new THREE.DirectionalLight(0xffffff, 2.0);
    rimLight.position.set(0, 18, -26);
    this.scene.add(rimLight);

    // Overhead Softbox Light
    const softboxLight = new THREE.DirectionalLight(0xfae8ff, 0.85);
    softboxLight.position.set(0, 28, 0);
    this.scene.add(softboxLight);

    // Hemisphere Light
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x050814, 1.08);
    this.scene.add(hemiLight);

    // JetBot Front Tactical Headlight (Soft glare-free beam ahead of nose)
    this.headlight = new THREE.SpotLight(0xe0f2fe, 3.6, 32, Math.PI / 3.8, 0.85, 1.8);
    this.scene.add(this.headlight);
    this.scene.add(this.headlight.target);

    // 5. Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 135;
    this.controls.autoRotate = !this.isSoftwareGl;
    this.controls.autoRotateSpeed = 0.85;

    // 6. Build Models & Showcase Pedestal
    this.showcasePedestal = this.createShowcasePedestal();
    this.scene.add(this.showcasePedestal);

    this.arena = new ArenaScene();
    this.scene.add(this.arena.group);

    this.jetbot = new JetBotModel();
    this.scene.add(this.jetbot.root);

    // Default to Inspection Showcase
    this.setViewMode('INSPECTION');

    // 7. Event listeners
    this.bindEvents();

    // 8. Start loop
    this.lastTime = performance.now();
    this.tick = this.tick.bind(this);
    this.frameId = requestAnimationFrame(this.tick);
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
  }

  private onResize = () => {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
  };

  private isTypingTarget(target: EventTarget | null): boolean {
    const el = target as HTMLElement | null;
    if (!el) return false;
    return (
      el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.tagName === 'SELECT' ||
      el.isContentEditable
    );
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.isTypingTarget(e.target)) return;
    soundManager.enableAudio();

    const code = e.code;
    const key = e.key.toLowerCase();

    // Prevent Space / Arrow keys from scrolling or triggering focused HUD buttons (e.g. Pause/Mode buttons!)
    if (
      code === 'Space' ||
      key === ' ' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
      if (document.activeElement instanceof HTMLButtonElement) {
        document.activeElement.blur();
      }
    }

    if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD') {
      if (document.activeElement instanceof HTMLButtonElement) {
        document.activeElement.blur();
      }
    }

    this.keysHeld[key] = true;
    if (code) this.codesHeld[code] = true;

    if ((key === ' ' || code === 'Space') && !this.isTurbo) {
      this.isTurbo = true;
      soundManager.playTurbo();
    }
    if (!e.repeat && (code === 'KeyC' || key === 'c')) {
      this.cycleCameraMode();
    }
    if (!e.repeat && (code === 'KeyR' || key === 'r')) {
      this.recoverRobot();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const code = e.code;
    this.keysHeld[key] = false;
    if (code) this.codesHeld[code] = false;

    // Also clear paired Vietnamese Telex key quirks safely when releasing physical WASD
    if (code === 'KeyW') {
      this.keysHeld['w'] = false;
      this.keysHeld['ư'] = false;
    } else if (code === 'KeyA') {
      this.keysHeld['a'] = false;
      this.keysHeld['ă'] = false;
      this.keysHeld['â'] = false;
    } else if (code === 'KeyD') {
      this.keysHeld['d'] = false;
      this.keysHeld['đ'] = false;
    } else if (code === 'KeyS') {
      this.keysHeld['s'] = false;
    }

    if (key === ' ' || code === 'Space') {
      this.isTurbo = false;
    }
  };

  private onBlur = () => {
    this.keysHeld = {};
    this.codesHeld = {};
    this.isTurbo = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dragDist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    if (dragDist > 8) return; // Ignore orbit camera drags

    soundManager.enableAudio();

    const rect = this.renderer.domElement.getBoundingClientRect();
    this._mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this._mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this._raycaster.setFromCamera(this._mouse, this.camera);
    const intersects = this._raycaster.intersectObjects(this.jetbot.root.children, true);

    if (intersects.length > 0) {
      let hitMesh: THREE.Object3D | null = intersects[0].object;
      while (hitMesh && !hitMesh.userData?.partId && hitMesh.parent) {
        hitMesh = hitMesh.parent;
      }
      if (hitMesh && hitMesh.userData?.partId) {
        const found = this.jetbot.parts.find((p) => p.id === hitMesh!.userData.partId);
        if (found) {
          soundManager.playClick();
          this.arena.triggerSparkBurst(intersects[0].point, 0x38bdf8, 12);
          this.onPartSelected?.(found);
          return;
        }
      }
    }
    if (this.viewMode === 'INSPECTION') {
      this.onPartSelected?.(null);
    }
  };

  public cycleCameraMode() {
    if (this.cameraMode === 'CHASE') {
      this.setCameraMode('FIRST_PERSON');
    } else if (this.cameraMode === 'FIRST_PERSON') {
      this.setCameraMode('TOP_DOWN');
    } else if (this.cameraMode === 'TOP_DOWN') {
      this.setCameraMode('ORBIT');
    } else {
      this.setCameraMode('CHASE');
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    if (mode === 'ORBIT') {
      this.controls.enabled = true;
      this.controls.target.set(this.posX, 0.8, this.posZ);
    } else {
      this.controls.enabled = false;
    }
  }

  public setViewMode(mode: AppViewMode) {
    this.viewMode = mode;
    const isFreeDrive = this.gameMode === 'FREE_DRIVE';
    if (mode === 'INSPECTION') {
      this.arena.setMode(true, isFreeDrive);
      this.showcasePedestal.visible = true;
      this.setCameraMode('ORBIT');
      this.controls.autoRotate = this.isAutoRotateEnabled;
      this.controls.autoRotateSpeed = 0.85;
      this.posX = 0;
      this.posZ = 0;
      this.heading = 0;
      this.linearVel = 0;
      this.angularVel = 0;
      this.updateJetbotTransform();
      // Frame robot from side-front angle matching user photo WIN_20261029_10_29_15_Pro_4bbf7b13.jpg
      this.camera.position.set(-3.5, 1.6, 2.8);
      this.controls.target.set(0, 0.78, 0);
    } else {
      this.arena.setMode(false, isFreeDrive);
      this.showcasePedestal.visible = false;
      this.controls.autoRotate = false;
      this.jetbot.setExploded(0);
      if (this.cameraMode === 'ORBIT') {
        this.setCameraMode('CHASE');
      }
    }
  }

  public setGamePlayMode(mode: GamePlayMode, difficulty?: ChaseDifficulty) {
    this.gameMode = mode;
    if (difficulty) {
      this.chaseDifficulty = difficulty;
    }
    this.setViewMode('ARENA_GAME');
    this.restartGame();
  }

  public setChaseDifficulty(difficulty: ChaseDifficulty) {
    this.chaseDifficulty = difficulty;
    if (this.gameMode === 'CHASE_SURVIVAL' && this.viewMode === 'ARENA_GAME') {
      this.restartGame();
    }
  }

  public toggleAutoRotate(): boolean {
    this.isAutoRotateEnabled = !this.isAutoRotateEnabled;
    if (this.viewMode === 'INSPECTION') {
      this.controls.autoRotate = this.isAutoRotateEnabled;
    }
    return this.isAutoRotateEnabled;
  }

  public setExplodedFactor(val: number) {
    this.jetbot.setExploded(val);
  }

  public restartGame() {
    this.isGameOver = false;
    this.isVictory = false;
    this.score = 0;
    this.batteriesCollected = 0;
    this.timeRemaining = 60; // 60s survival chase
    this.batteryCharge = 98;
    // Spawn in wide southern proving ground zone
    this.posX = 0;
    this.posZ = 44;
    this.heading = Math.PI;
    this.linearVel = 0;
    this.angularVel = 0;
    this.isTurbo = false;
    this.isAiNavigating = false;
    this.aiActionQueue = [];
    this.isFlipped = false;
    this.flipRoll = 0;
    this.flipPitch = 0;
    this.flipHeight = 0;
    this.targetRoll = 0;
    this.targetPitch = 0;
    this.targetHeight = 0;
    this.flipRecoverTimer = 0;

    // Reset 2D Chaser & Difficulty-based Laser/HP state
    const showChaser = this.gameMode === 'CHASE_SURVIVAL';
    this.chaserX = 28;
    this.chaserZ = -48;
    this.chaserDistance = 96;
    this.chaserThreat = 'SAFE';
    this.isCaught = false;

    const hasLaser = showChaser && (this.chaseDifficulty === 'NORMAL' || this.chaseDifficulty === 'HARD');
    this.robotMaxHp = hasLaser ? 3 : 1;
    this.robotHp = this.robotMaxHp;
    this.laserState = 'IDLE';
    this.laserTimer = this.chaseDifficulty === 'HARD' ? 5.0 : 7.0;
    this.laserRange = this.chaseDifficulty === 'HARD' ? 34.0 : 26.0;
    this.laserHitInvuln = 0;
    this.laserHitFlashTimer = 0;

    this.arena.resetChaser(this.chaserX, this.chaserZ, showChaser);
    this.arena.setMode(this.viewMode === 'INSPECTION', this.gameMode === 'FREE_DRIVE');

    this.updateJetbotTransform();
  }

  /**
   * Triggers robot knock-over / flip when crashing into obstacle
   */
  public triggerFlip(impactAngleX: number = 0, impactSpeed: number = 2.5) {
    if (this.isFlipped) return;
    this.isFlipped = true;

    // Determine tilt direction: tilt towards side of impact
    const rollDir = impactAngleX >= 0 ? 1 : -1;
    this.targetRoll = rollDir * (Math.PI / 2 * 0.94);
    this.targetPitch = -0.35 + (Math.random() * 0.2 - 0.1);
    this.targetHeight = 0.38;
    this.flipRecoverTimer = 4.0; // Auto-recover after 4s if not manually restored

    // Halt forward momentum and apply tumble kickback
    this.linearVel = -this.linearVel * 0.35;
    this.angularVel = rollDir * 2.8;

    if (this.isAiNavigating) {
      this.isAiNavigating = false;
      this.aiCurrentActionDescription = 'CẢNH BÁO: Va chạm mạnh, xe đã bị ngã!';
    }

    // Heavy feedback
    this.shakeCamera(0.7);
    this.hitstopDuration = 0.08; // 80ms hitstop
    soundManager.playFlip();
    this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.6, this.posZ), 0xef4444, 30);
  }

  /**
   * Self-righting servo recovery (Press R or Click button)
   */
  public recoverRobot() {
    if (!this.isFlipped && Math.abs(this.flipRoll) < 0.05 && Math.abs(this.flipPitch) < 0.05) return;
    this.isFlipped = false;
    this.targetRoll = 0;
    this.targetPitch = 0;
    this.targetHeight = 0;
    this.flipRecoverTimer = 0;
    this.linearVel = 0;
    this.angularVel = 0;

    soundManager.playRecover();
    this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.7, this.posZ), 0x38bdf8, 25);
  }

  public executeAiMissionPlan(
    plan: Array<{
      action: string;
      speed: number;
      duration: number;
      rationale: string;
      leftSpeed?: number;
      rightSpeed?: number;
    }>
  ) {
    if (!plan || plan.length === 0) return;
    if (this.isFlipped) this.recoverRobot();
    this.isAiNavigating = true;
    this.aiActionQueue = [...plan];
    this.currentAiStepIndex = 0;
    this.aiStepTimer = 0;
    this.aiCurrentActionDescription = plan[0]?.rationale || 'Starting Autonomous Code Run';
    soundManager.playTurbo();
  }

  public stopAiNavigation() {
    this.isAiNavigating = false;
    this.aiActionQueue = [];
    this.linearVel = 0;
    this.angularVel = 0;
  }

  // Set virtual joystick input from mobile/touch overlay
  public setVirtualInput(throttle: number, steer: number, turbo: boolean) {
    this.virtualThrottle = throttle;
    this.virtualSteer = steer;
    this.virtualTurbo = turbo;
    if (turbo) {
      this.isTurbo = true;
    } else if (!this.codesHeld['Space'] && !this.keysHeld[' ']) {
      this.isTurbo = false;
    }
  }

  private tick(now: number) {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05); // Clamp frame delta

    // FPS counter
    this.frameCount++;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 1.0) {
      this.fpsCounter = this.frameCount;
      this.frameCount = 0;
      this.fpsTimer = 0;
    }

    // Handle hitstop
    if (this.hitstopDuration > 0) {
      this.hitstopDuration -= dt;
      this.renderScene();
      this.scheduleNextTick();
      return;
    }

    if (!this.isPaused && !this.isGameOver && !this.isVictory && this.viewMode === 'ARENA_GAME') {
      if (this.gameMode === 'CHASE_SURVIVAL') {
        this.timeRemaining -= dt;

        // 1. VICTORY CHECK
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          this.isVictory = true;
          this.isGameOver = true;
          this.score = 3500 + Math.floor(this.chaserDistance * 80);
          soundManager.playVictory();
          this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 1.2, this.posZ), 0x38bdf8, 60);
        } else {
          this.score = Math.floor((60 - this.timeRemaining) * 50);
        }
      }

      // Update Robot Physics
      this.updatePhysics(dt);

      // Subtle Turbo Thruster Particles when boosting
      if (this.isTurbo && Math.abs(this.linearVel) > 1.5 && Math.random() < 0.45) {
        const backX = this.posX - Math.sin(this.heading) * 1.1;
        const backZ = this.posZ - Math.cos(this.heading) * 1.1;
        this.arena.triggerSparkBurst(new THREE.Vector3(backX, 0.4, backZ), 0x38bdf8, 2);
      }

      if (this.gameMode === 'CHASE_SURVIVAL') {
        let cdx = this.posX - this.chaserX;
        let cdz = this.posZ - this.chaserZ;
        const dist = Math.hypot(cdx, cdz);
        this.chaserDistance = dist;

        // Speed ramp tuned per difficulty
        const timeProgress = Math.max(0, Math.min(1, (60 - this.timeRemaining) / 60));
        const baseSpd = this.chaseDifficulty === 'HARD' ? 6.2 : this.chaseDifficulty === 'NORMAL' ? 5.6 : 5.2;
        const rampSpd = this.chaseDifficulty === 'HARD' ? 3.2 : 2.8;
        const chaserSpeed = baseSpd + timeProgress * rampSpd;

        if (dist > 0.05) {
          cdx /= dist;
          cdz /= dist;

          for (const obs of this.arena.obstacles) {
            const odx = obs.position.x - this.chaserX;
            const odz = obs.position.z - this.chaserZ;
            const oDist = Math.hypot(odx, odz);
            const avoidR = obs.radius + 1.3;
            if (oDist < avoidR && oDist > 0.01) {
              const repel = (avoidR - oDist) / avoidR;
              cdx -= (odx / oDist) * repel * 1.6;
              cdz -= (odz / oDist) * repel * 1.6;
            }
          }

          const moveLen = Math.hypot(cdx, cdz);
          if (moveLen > 0.01) {
            this.chaserX += (cdx / moveLen) * chaserSpeed * dt;
            this.chaserZ += (cdz / moveLen) * chaserSpeed * dt;
          }
        }

        // Clamp chaser to wide arena limits
        this.chaserX = Math.max(-ARENA_LIMIT_X, Math.min(ARENA_LIMIT_X, this.chaserX));
        this.chaserZ = Math.max(-ARENA_LIMIT_Z, Math.min(ARENA_LIMIT_Z, this.chaserZ));

        if (dist < 8.5) {
          this.chaserThreat = 'DANGER';
          this.proximityBeepCooldown -= dt;
          if (this.proximityBeepCooldown <= 0) {
            soundManager.playProximityWarning();
            this.proximityBeepCooldown = Math.max(0.18, (dist / 8.5) * 0.65);
          }
        } else if (dist < 18.0) {
          this.chaserThreat = 'CAUTION';
        } else {
          this.chaserThreat = 'SAFE';
        }

        // Eye Laser Logic for NORMAL (7s cooldown, 2s beam, 26m) & HARD (5s cooldown, 2.2s beam, 34m)
        if (this.laserHitInvuln > 0) this.laserHitInvuln = Math.max(0, this.laserHitInvuln - dt);
        if (this.laserHitFlashTimer > 0) this.laserHitFlashTimer = Math.max(0, this.laserHitFlashTimer - dt);

        if (this.chaseDifficulty === 'NORMAL' || this.chaseDifficulty === 'HARD') {
          const cooldownMax = this.chaseDifficulty === 'HARD' ? 5.0 : 7.0;
          const chargeDur = this.chaseDifficulty === 'HARD' ? 0.7 : 0.85;
          const fireDur = this.chaseDifficulty === 'HARD' ? 2.2 : 2.0;
          this.laserRange = this.chaseDifficulty === 'HARD' ? 34.0 : 26.0;

          this.laserTimer -= dt;
          if (this.laserState === 'IDLE') {
            if (this.laserTimer <= 0) {
              this.laserState = 'CHARGING';
              this.laserTimer = chargeDur;
              this.laserAimAngle = Math.atan2(this.posX - this.chaserX, this.posZ - this.chaserZ);
              soundManager.playLaserCharge();
            }
          } else if (this.laserState === 'CHARGING') {
            // Track target during early charge, lock aim during last 0.25s so player can dodge!
            if (this.laserTimer > 0.25) {
              this.laserAimAngle = Math.atan2(this.posX - this.chaserX, this.posZ - this.chaserZ);
            }
            if (this.laserTimer <= 0) {
              this.laserState = 'FIRING';
              this.laserTimer = fireDur;
              soundManager.playLaserFire();
            }
          } else if (this.laserState === 'FIRING') {
            // Finite-length segment collision check ("bắn ra một đoạn")
            const dirX = Math.sin(this.laserAimAngle);
            const dirZ = Math.cos(this.laserAimAngle);
            const relX = this.posX - this.chaserX;
            const relZ = this.posZ - this.chaserZ;
            const proj = relX * dirX + relZ * dirZ;
            const perp = Math.abs(relX * dirZ - relZ * dirX);

            if (proj >= 0 && proj <= this.laserRange && perp < 1.35 && this.laserHitInvuln <= 0 && !this.isGameOver) {
              this.robotHp = Math.max(0, this.robotHp - 1);
              this.laserHitInvuln = 1.65;
              this.laserHitFlashTimer = 0.45;
              this.shakeCamera(0.65);
              soundManager.playCrash(1.3);
              this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.8, this.posZ), 0xff1e1e, 32);

              if (this.robotHp <= 0) {
                this.isGameOver = true;
                this.isVictory = false;
                this.isCaught = true;
                this.triggerFlip(dirX, 2.5);
                this.hitstopDuration = 0.08;
              }
            }

            if (this.laserTimer <= 0) {
              this.laserState = 'IDLE';
              this.laserTimer = cooldownMax;
            }
          }

          this.arena.updateChaserLaser(this.laserState, this.laserAimAngle, this.laserRange, now * 0.001);
        } else {
          this.laserState = 'IDLE';
          this.arena.updateChaserLaser('IDLE', 0, 26, now * 0.001);
        }

        // Catch radius = 1.8m (Direct touch always catches)
        if (dist < 1.8 && !this.isGameOver) {
          this.isGameOver = true;
          this.isVictory = false;
          this.isCaught = true;
          this.triggerFlip(cdx, 2.5);
          this.shakeCamera(0.85);
          this.hitstopDuration = 0.08;
          this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.6, this.posZ), 0xef4444, 45);
        }

        this.arena.updateChaser(
          this.chaserX,
          this.chaserZ,
          dt,
          now * 0.001,
          this.camera.position,
          dist < 8.5 || this.laserState !== 'IDLE'
        );
      } else {
        this.chaserThreat = 'SAFE';
        this.isCaught = false;
        this.laserState = 'IDLE';
        this.arena.chaserGroup.visible = false;
        this.arena.updateChaserLaser('IDLE', 0, 26, now * 0.001);
      }

      // Check Arena Collisions
      this.checkArenaCollisions();
    }

    // AI Step Progression
    if (this.isAiNavigating && this.aiActionQueue.length > 0) {
      this.updateAiExecution(dt);
    }

    // Animate Showcase Pedestal Neon Glow
    if (this.showcasePedestal?.visible && this.pedestalNeonMat) {
      const pulse = Math.sin(now * 0.0025) * 0.35 + 1.85;
      this.pedestalNeonMat.emissiveIntensity = pulse;
    }

    // Dynamic Key Shadow Frustum & JetBot Headlight Tracking across wide map
    this.keyLight.position.set(this.posX + 22, 36, this.posZ + 18);
    this.keyLight.target.position.set(this.posX, 0, this.posZ);
    this.keyLight.target.updateMatrixWorld();

    if (this.viewMode === 'ARENA_GAME') {
      // Disable harsh close-up floor glare in 1st-person mode; keep soft beam in 3rd-person/top-down
      this.headlight.visible = this.cameraMode !== 'FIRST_PERSON';
      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);
      this.headlight.position.set(this.posX + fwdX * 1.65, 0.68 + this.flipHeight, this.posZ + fwdZ * 1.65);
      this.headlight.target.position.set(this.posX + fwdX * 16, 0, this.posZ + fwdZ * 16);
      this.headlight.target.updateMatrixWorld();
    } else {
      this.headlight.visible = false;
    }

    // Animate Models & Particles
    const speedRatio = this.linearVel / 7.0;
    const speedL = this.linearVel - this.angularVel * 0.4;
    const speedR = this.linearVel + this.angularVel * 0.4;
    this.jetbot.update(dt, speedL, speedR);
    this.arena.update(dt, now * 0.001);

    // Audio modulation
    soundManager.updateMotorSound(speedRatio, this.isTurbo);

    // Camera follow & damping
    this.updateCamera(dt);

    // Render Frame (EffectComposer on GPU, direct renderer on Software WebGL)
    this.renderScene();

    // Broadcast Status (throttled ~12Hz for smooth driving, immediate on discrete state changes)
    const sig = `${this.viewMode}|${this.gameMode}|${this.chaseDifficulty}|${this.cameraMode}|${this.isPaused}|${this.isGameOver}|${this.isVictory}|${this.isFlipped}|${this.isCaught}|${this.isTurbo}|${this.isAiNavigating}|${this.laserState}|${this.robotHp}|${this.chaserThreat}|${this.laserHitFlashTimer > 0}`;
    if (sig !== this.lastStatusSignature || now - this.lastStatusEmitTime >= 80) {
      this.lastStatusSignature = sig;
      this.lastStatusEmitTime = now;
      this.onStatusUpdate?.({
        mode: this.viewMode,
        gameMode: this.gameMode,
        chaseDifficulty: this.chaseDifficulty,
        cameraMode: this.cameraMode,
        batteriesCollected: this.batteriesCollected,
        totalBatteries: this.totalBatteries,
        score: this.score,
        timeRemaining: Math.ceil(this.timeRemaining),
        isGameOver: this.isGameOver,
        isVictory: this.isVictory,
        isPaused: this.isPaused,
        speedMps: Math.abs(Number(this.linearVel.toFixed(1))),
        batteryPct: Math.round(this.batteryCharge),
        fps: this.fpsCounter,
        isTurbo: this.isTurbo,
        isAiNavigating: this.isAiNavigating,
        aiStepDescription: this.aiCurrentActionDescription,
        isFlipped: this.isFlipped,
        flipRecoverCountdown: Math.max(0, Math.ceil(this.flipRecoverTimer)),
        chaserDistance: Number(this.chaserDistance.toFixed(1)),
        threatLevel: this.chaserThreat,
        isCaught: this.isCaught,
        robotHp: this.robotHp,
        robotMaxHp: this.robotMaxHp,
        laserState: this.laserState,
        laserCooldown: Math.max(0, Math.ceil(this.laserTimer)),
        laserHitFlash: this.laserHitFlashTimer > 0,
      });
    }

    this.scheduleNextTick();
  }

  private renderScene() {
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private scheduleNextTick() {
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl?.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (gl && sync) {
        gl.flush();
        const poll = () => {
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            this.frameId = window.setTimeout(() => this.tick(performance.now()), 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
      this.frameId = window.setTimeout(() => this.tick(performance.now()), 80);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private updatePhysics(dt: number) {
    // If robot is knocked over / flipped from collision
    if (this.isFlipped) {
      this.flipRecoverTimer -= dt;
      if (this.flipRecoverTimer <= 0) {
        this.recoverRobot();
      }

      this.linearVel = THREE.MathUtils.damp(this.linearVel, 0, 8.0, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, 0, 8.0, dt);

      this.flipRoll = THREE.MathUtils.damp(this.flipRoll, this.targetRoll, 8.0, dt);
      this.flipPitch = THREE.MathUtils.damp(this.flipPitch, this.targetPitch, 8.0, dt);
      this.flipHeight = THREE.MathUtils.damp(this.flipHeight, this.targetHeight, 8.0, dt);

      this.updateJetbotTransform();
      return;
    }

    // Smoothly restore upright posture when active
    this.flipRoll = THREE.MathUtils.damp(this.flipRoll, 0, 10.0, dt);
    this.flipPitch = THREE.MathUtils.damp(this.flipPitch, 0, 10.0, dt);
    this.flipHeight = THREE.MathUtils.damp(this.flipHeight, 0, 10.0, dt);

    if (this.isAiNavigating) return; // Handled by AI executor

    // Keyboard controls (Physical e.code first so Vietnamese IME / CapsLock never breaks driving!)
    const forward =
      this.codesHeld['KeyW'] ||
      this.codesHeld['ArrowUp'] ||
      this.keysHeld['w'] ||
      this.keysHeld['arrowup'];
    const backward =
      this.codesHeld['KeyS'] ||
      this.codesHeld['ArrowDown'] ||
      this.keysHeld['s'] ||
      this.keysHeld['arrowdown'];
    const left =
      this.codesHeld['KeyA'] ||
      this.codesHeld['ArrowLeft'] ||
      this.keysHeld['a'] ||
      this.keysHeld['arrowleft'];
    const right =
      this.codesHeld['KeyD'] ||
      this.codesHeld['ArrowRight'] ||
      this.keysHeld['d'] ||
      this.keysHeld['arrowright'];

    const turboActive = this.isTurbo || this.virtualTurbo;
    const maxSpeed = turboActive ? 9.5 : 5.8;
    const accel = turboActive ? 16 : 10;
    const turnSpeed = 3.6;

    let targetLinear = 0;
    if (forward) targetLinear = maxSpeed;
    if (backward) targetLinear = -maxSpeed * 0.65;
    if (Math.abs(this.virtualThrottle) > 0.01) targetLinear = -this.virtualThrottle * maxSpeed;

    let targetAngular = 0;
    if (left) targetAngular = turnSpeed;
    if (right) targetAngular = -turnSpeed;
    if (Math.abs(this.virtualSteer) > 0.01) targetAngular = this.virtualSteer * turnSpeed;

    this.linearVel = THREE.MathUtils.damp(this.linearVel, targetLinear, accel, dt);
    this.angularVel = THREE.MathUtils.damp(this.angularVel, targetAngular, 12, dt);

    // Apply movement
    this.heading += this.angularVel * dt;
    this.posX += Math.sin(this.heading) * this.linearVel * dt;
    this.posZ += Math.cos(this.heading) * this.linearVel * dt;

    // Deplete battery slightly on movement / turbo
    if (Math.abs(this.linearVel) > 0.1) {
      this.batteryCharge = Math.max(5, this.batteryCharge - dt * (this.isTurbo ? 0.45 : 0.15));
    }

    // Spawn turbo particles behind wheels
    if (this.isTurbo && Math.abs(this.linearVel) > 2.0) {
      const trailPos = new THREE.Vector3(
        this.posX - Math.sin(this.heading) * 1.5,
        0.3,
        this.posZ - Math.cos(this.heading) * 1.5
      );
      this.arena.triggerSparkBurst(trailPos, 0x06b6d4, 2);
    }

    this.updateJetbotTransform();
  }

  private updateAiExecution(dt: number) {
    if (this.currentAiStepIndex >= this.aiActionQueue.length) {
      this.isAiNavigating = false;
      this.linearVel = 0;
      this.angularVel = 0;
      this.aiCurrentActionDescription = 'Đã hoàn tất kịch bản tự hành!';
      return;
    }

    const currentStep = this.aiActionQueue[this.currentAiStepIndex];
    this.aiCurrentActionDescription = `[Bước ${this.currentAiStepIndex + 1}/${this.aiActionQueue.length}] ${currentStep.rationale}`;
    this.aiStepTimer += dt;

    const baseSpeed = currentStep.speed * 6.0;
    if (currentStep.action === 'DRIVE_FORWARD') {
      this.linearVel = THREE.MathUtils.damp(this.linearVel, baseSpeed, 12, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, 0, 10, dt);
    } else if (currentStep.action === 'TURBO_SPRINT') {
      this.linearVel = THREE.MathUtils.damp(this.linearVel, baseSpeed * 1.45, 15, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, 0, 10, dt);
      this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.4, this.posZ), 0x06b6d4, 1);
    } else if (currentStep.action === 'TURN_LEFT') {
      this.linearVel = THREE.MathUtils.damp(this.linearVel, 0.4, 8, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, Math.max(1.8, currentStep.speed * 5.0), 12, dt);
    } else if (currentStep.action === 'TURN_RIGHT') {
      this.linearVel = THREE.MathUtils.damp(this.linearVel, 0.4, 8, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, -Math.max(1.8, currentStep.speed * 5.0), 12, dt);
    } else if (currentStep.action === 'DRIVE_REVERSE') {
      this.linearVel = THREE.MathUtils.damp(this.linearVel, -baseSpeed * 0.7, 10, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, 0, 10, dt);
    } else if (currentStep.action === 'SET_MOTORS') {
      const vL = currentStep.leftSpeed ?? 0;
      const vR = currentStep.rightSpeed ?? 0;
      const targetLinear = ((vL + vR) * 0.5) * 6.2;
      const targetAngular = (vR - vL) * 4.5;
      this.linearVel = THREE.MathUtils.damp(this.linearVel, targetLinear, 12, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, targetAngular, 12, dt);
    } else if (currentStep.action === 'STOP') {
      this.linearVel = THREE.MathUtils.damp(this.linearVel, 0, 14, dt);
      this.angularVel = THREE.MathUtils.damp(this.angularVel, 0, 14, dt);
    }

    this.heading += this.angularVel * dt;
    this.posX += Math.sin(this.heading) * this.linearVel * dt;
    this.posZ += Math.cos(this.heading) * this.linearVel * dt;
    this.updateJetbotTransform();

    if (this.aiStepTimer >= currentStep.duration) {
      this.aiStepTimer = 0;
      this.currentAiStepIndex++;
    }
  }

  private checkArenaCollisions() {
    const robotRadius = 1.35;

    // 1. Wide 120x136m Perimeter boundary limits
    const limitX = ARENA_LIMIT_X;
    const limitZ = ARENA_LIMIT_Z;

    if (Math.abs(this.posX) > limitX) {
      this.posX = Math.sign(this.posX) * limitX;
      const impactSpeed = Math.abs(this.linearVel);
      if (this.gameMode === 'CHASE_SURVIVAL' && (impactSpeed > 1.8 || this.isTurbo)) {
        this.triggerFlip(-Math.sign(this.posX), impactSpeed);
      } else {
        this.linearVel = -this.linearVel * 0.35;
        this.shakeCamera(0.18);
        soundManager.playCrash(0.6);
        this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.5, this.posZ), 0xf59e0b, 12);
      }
    }
    if (Math.abs(this.posZ) > limitZ) {
      this.posZ = Math.sign(this.posZ) * limitZ;
      const impactSpeed = Math.abs(this.linearVel);
      if (this.gameMode === 'CHASE_SURVIVAL' && (impactSpeed > 1.8 || this.isTurbo)) {
        this.triggerFlip(Math.random() > 0.5 ? 1 : -1, impactSpeed);
      } else {
        this.linearVel = -this.linearVel * 0.35;
        this.shakeCamera(0.18);
        soundManager.playCrash(0.6);
        this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.5, this.posZ), 0xf59e0b, 12);
      }
    }

    // 2. Obstacles collisions (only active in CHASE_SURVIVAL; FREE_DRIVE is wide-open test track)
    if (this.gameMode === 'CHASE_SURVIVAL') {
      this.arena.obstacles.forEach((obs) => {
        const dx = this.posX - obs.position.x;
        const dz = this.posZ - obs.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        const minDist = robotRadius + obs.radius;

        if (dist < minDist) {
          // Elastic rebound
          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          this.posX += nx * overlap;
          this.posZ += nz * overlap;

          const impactSpeed = Math.abs(this.linearVel);
          // Khi xe tông vào chướng ngại vật sẽ bị ngã / lật xe
          if (impactSpeed > 0.8 || this.isTurbo) {
            this.triggerFlip(dx, impactSpeed);
          } else {
            this.linearVel = -this.linearVel * 0.5;
            this.shakeCamera(0.35);
            this.hitstopDuration = 0.04;
            soundManager.playCrash(1.2);
            this.arena.triggerSparkBurst(new THREE.Vector3(this.posX, 0.6, this.posZ), 0xef4444, 20);
          }
        }
      });
    }

    // 3. Survival mode uses countdown + 2D chaser avoidance (battery collection removed)
  }

  private shakeCamera(intensity: number) {
    this.shakeIntensity = intensity;
  }

  private updateCamera(dt: number) {
    // Camera shake decay
    let offsetX = 0;
    let offsetZ = 0;
    if (this.shakeIntensity > 0.01) {
      offsetX = (Math.random() - 0.5) * this.shakeIntensity;
      offsetZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 10, dt);
    }

    // Dynamic FOV Warp on Turbo boost & wider FOV for 1st-person FPV camera
    const baseFov = this.cameraMode === 'FIRST_PERSON' ? 72 : 52;
    const targetFov =
      this.viewMode === 'ARENA_GAME' && this.isTurbo && Math.abs(this.linearVel) > 2.0 ? baseFov + 10 : baseFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7.0, dt);
      this.camera.updateProjectionMatrix();
    }

    if (this.cameraMode === 'CHASE') {
      const distance = 8.5;
      const height = 4.2;

      const targetX = this.posX - Math.sin(this.heading) * distance + offsetX;
      const targetZ = this.posZ - Math.cos(this.heading) * distance + offsetZ;
      const targetY = height;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 5.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 5.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ, 5.0, dt);

      this._camLook.set(this.posX, 1.0, this.posZ);
      this.camera.lookAt(this._camLook);
    } else if (this.cameraMode === 'FIRST_PERSON') {
      // Mounted cleanly in front of the JetBot's IMX219 lens dome (clear of white CSI ribbon & chassis)
      const fwdX = Math.sin(this.heading);
      const fwdZ = Math.cos(this.heading);
      const camX = this.posX + fwdX * 1.72 + offsetX * 0.25;
      const camZ = this.posZ + fwdZ * 1.72 + offsetZ * 0.25;
      const camY = 1.06 + this.flipHeight;

      this.camera.position.set(camX, camY, camZ);

      this._camLook.set(
        this.posX + fwdX * 26,
        0.82 + this.flipHeight - this.flipPitch * 8,
        this.posZ + fwdZ * 26
      );
      this.camera.lookAt(this._camLook);
    } else if (this.cameraMode === 'TOP_DOWN') {
      const targetX = this.posX;
      const targetZ = this.posZ;
      const targetY = 38.0;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 4.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 4.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetZ + 0.1, 4.0, dt);

      this._camLook.set(this.posX, 0, this.posZ);
      this.camera.lookAt(this._camLook);
    } else if (this.cameraMode === 'ORBIT') {
      this.controls.update();
    }
  }

  private updateJetbotTransform() {
    this.jetbot.root.position.set(this.posX, this.flipHeight, this.posZ);
    this.jetbot.root.rotation.order = 'YXZ';
    this.jetbot.root.rotation.y = this.heading;
    this.jetbot.root.rotation.x = this.flipPitch;
    this.jetbot.root.rotation.z = this.flipRoll;

    // Update real-time OLED screen on robot with Jovian telemetry
    if (this.isFlipped) {
      this.jetbot.updateOledDisplay('! JUPITER IMPACT !', 'GRAV 1.34G COLLISION', 'PRESS [R] KHÔI PHỤC');
    } else {
      const speedStr = `${Math.abs(this.linearVel).toFixed(1)} m/s`;
      const battStr = `BAT:${Math.round(this.batteryCharge)}%`;
      this.jetbot.updateOledDisplay('LOC: JUPITER BASE', `SPD: ${speedStr}`, battStr);
    }
  }

  public getTelemetryState() {
    return {
      robotPosition: { x: Number(this.posX.toFixed(2)), z: Number(this.posZ.toFixed(2)) },
      headingDegrees: Math.round((this.heading * 180) / Math.PI) % 360,
      linearVelocity: Number(this.linearVel.toFixed(2)),
      chaserPosition: { x: Number(this.chaserX.toFixed(2)), z: Number(this.chaserZ.toFixed(2)) },
      chaserDistanceMeters: Number(this.chaserDistance.toFixed(2)),
      threatLevel: this.chaserThreat,
      survivalSecondsRemaining: Math.ceil(this.timeRemaining),
      nearbyObstacles: this.arena.obstacles.map((o) => ({
        id: o.id,
        x: o.position.x,
        z: o.position.z,
        radius: o.radius,
      })),
    };
  }

  /**
   * High-Tech Sci-Fi Showcase Turntable Pedestal
   * Renders when inspecting robot or on presentation title screen
   */
  private createShowcasePedestal(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'Showcase_Pedestal';

    // 1. Soft Floor Shadow Disc
    const shadowGeo = new THREE.PlaneGeometry(7.2, 7.2);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.createPedestalShadowTexture(),
      transparent: true,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.y = -0.005;
    group.add(shadowMesh);

    // 2. Main Pedestal Beveled Base Cylinder
    const baseGeo = new THREE.CylinderGeometry(2.65, 2.76, 0.16, 48);
    baseGeo.translate(0, -0.08, 0);
    const baseMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      metalness: 0.88,
      roughness: 0.35,
      clearcoat: 0.40,
      clearcoatRoughness: 0.15,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.receiveShadow = true;
    group.add(baseMesh);

    // 3. Chamfered Outer Aluminum Rim Ring
    const rimGeo = new THREE.TorusGeometry(2.68, 0.035, 16, 64);
    rimGeo.rotateX(Math.PI / 2);
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.94,
      roughness: 0.18,
      clearcoat: 0.80,
      clearcoatRoughness: 0.10,
    });
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = -0.01;
    group.add(rimMesh);

    // 4. Laser-Etched Graphic Turntable Deck Disc
    const deckGeo = new THREE.CircleGeometry(2.62, 64);
    deckGeo.rotateX(-Math.PI / 2);
    const deckMat = new THREE.MeshStandardMaterial({
      map: this.createPedestalTopTexture(),
      roughness: 0.42,
      metalness: 0.65,
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.y = 0.002;
    deckMesh.receiveShadow = true;
    group.add(deckMesh);

    // 5. Embedded Glowing Neon Cyan LED Ring
    const neonGeo = new THREE.TorusGeometry(2.36, 0.02, 16, 64);
    neonGeo.rotateX(Math.PI / 2);
    this.pedestalNeonMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.0,
      roughness: 0.2,
      metalness: 0.1,
    });
    const neonRing = new THREE.Mesh(neonGeo, this.pedestalNeonMat);
    neonRing.position.y = 0.006;
    group.add(neonRing);

    // 6. Accent Under-Glow Point Light for the Robot Underbody
    const underGlow = new THREE.PointLight(0x06b6d4, 1.2, 3.8);
    underGlow.position.set(0, 0.25, 0);
    group.add(underGlow);

    return group;
  }

  private createPedestalShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(256, 256, 60, 256, 256, 250);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.40)');
    grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.12)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  private createPedestalTopTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Carbon dark slate circular background
    ctx.fillStyle = '#080d1a';
    ctx.fillRect(0, 0, 1024, 1024);

    // Fine concentric brushed rings
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    for (let r = 80; r < 480; r += 16) {
      ctx.beginPath();
      ctx.arc(512, 512, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer neon ring boundary
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(512, 512, 460, 0, Math.PI * 2);
    ctx.stroke();

    // Inner glowing ring
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(512, 512, 380, 0, Math.PI * 2);
    ctx.stroke();

    // 24 Radial tick marks
    ctx.save();
    ctx.translate(512, 512);
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      ctx.rotate(Math.PI * 2 / 24);
      const isMajor = i % 6 === 0;
      ctx.strokeStyle = isMajor ? '#38bdf8' : 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 420);
      ctx.lineTo(0, isMajor ? 450 : 440);
      ctx.stroke();
    }
    ctx.restore();

    // 4 Cardinal Direction Labels (0 Front, 90 Right, 180 Rear, 270 Left)
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0° [FRONT]', 512, 100);
    ctx.fillText('180° [REAR]', 512, 924);
    ctx.fillText('90° [RIGHT]', 910, 512);
    ctx.fillText('270° [LEFT]', 114, 512);

    // Tech Silkscreen Circular Legend
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('// NVIDIA JETBOT ROS 2 HUMBLE ROBOTICS PLATFORM //', 512, 320);
    ctx.fillText('★ 360° PRECISION GIMBAL ★ AI DIFFERENTIAL DRIVE ★', 512, 704);

    // Center Crosshair Target
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(512, 512, 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(492, 512);
    ctx.lineTo(532, 512);
    ctx.moveTo(512, 492);
    ctx.lineTo(512, 532);
    ctx.stroke();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    return texture;
  }

  public dispose() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.composer?.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    this.pmremGenerator.dispose();
  }
}
