import * as THREE from 'three';

export interface JetBotPartPhoto {
  url: string;
  captionVi: string;
  captionEn: string;
}

export interface JetBotPartInfo {
  id: string;
  nameVi: string;
  nameEn: string;
  category: 'chassis' | 'compute' | 'vision' | 'drive' | 'sensor' | 'power';
  specVi: string;
  specEn: string;
  realPhotoUrl: string;
  realPhotoLabelVi?: string;
  realPhotoLabelEn?: string;
  galleryPhotos?: JetBotPartPhoto[];
  specsTable?: { labelVi: string; labelEn: string; val: string }[];
  meshGroup: THREE.Object3D;
  initialLocalPos: THREE.Vector3;
  explodedOffset: THREE.Vector3;
}

export class JetBotModel {
  public root: THREE.Group;
  public parts: JetBotPartInfo[] = [];

  // Animated elements
  public leftWheelGroup: THREE.Group;
  public rightWheelGroup: THREE.Group;
  public lidarTurret: THREE.Group;
  public lidarPulley: THREE.Group;
  public laserBeamGroup: THREE.Group;
  public oledCanvasTexture: THREE.CanvasTexture;
  private oledCtx: CanvasRenderingContext2D | null = null;
  private oledCanvas: HTMLCanvasElement;

  // Wheel & Lidar animation tracking
  public wheelRotationL: number = 0;
  public wheelRotationR: number = 0;
  public lidarAngle: number = 0;

  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'JetBot_Robot';

    // ==========================================
    // PROCEDURAL PBR MATERIALS (HIGH-FIDELITY STUDIO GRADE)
    // Realistic metalness, roughness, clearcoat matching physical robot photos
    // ==========================================
    // Metallic Lime-Green Anodized Aluminum (Chassis Plate & Camera Bracket)
    const limeGreenChassisMat = new THREE.MeshPhysicalMaterial({
      color: 0x16a34a, // Vibrant metallic emerald-lime green
      emissive: 0x052e16,
      emissiveIntensity: 0.06,
      metalness: 0.78,
      roughness: 0.20,
      clearcoat: 0.85,
      clearcoatRoughness: 0.10,
      reflectivity: 0.85,
    });

    // Dark charcoal matte engineering plastic (housings, fans, antennas)
    const blackPlasticMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.70,
      metalness: 0.18,
    });

    // Black anodized aluminum metal (Tier 3 deck, motor bracket)
    const darkAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0x1f1f23,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.15,
    });

    // Deep-tread knobby tire rubber
    const rubberTireMat = new THREE.MeshStandardMaterial({
      color: 0x111113,
      roughness: 0.92,
      metalness: 0.05,
      bumpMap: this.createKnobbyTireTreadTexture(),
      bumpScale: 0.16,
    });

    // Metallic Electric Cyan-Blue 10-Spoke Wheel Rims (matching photo)
    const blueAnodizedRimMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7, // Glossy vibrant cyan/blue metallic
      roughness: 0.12,
      metalness: 0.94,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
      reflectivity: 0.95,
    });

    // Brass / Gold M3 Hexagonal Standoffs, Bulkhead SMA Nuts, Couplers
    const brassStandoffMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706, // Real gold/brass
      roughness: 0.18,
      metalness: 0.95,
      clearcoat: 0.50,
      clearcoatRoughness: 0.12,
    });

    // Silver Brushed & Nickel Metals (screws, ports, DC motor can)
    const silverMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.14,
      metalness: 0.98,
      clearcoat: 0.65,
      clearcoatRoughness: 0.10,
    });

    // Shiny Brushed Silver for RPLIDAR DC Motor Cylinder
    const brushedSilverMotorMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.24,
      metalness: 0.96,
      clearcoat: 0.40,
    });

    // Blue plastic inserts inside USB 3.0 jacks (Signature Jetson SuperSpeed ports)
    const usbBluePlasticMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.38,
      metalness: 0.12,
    });

    // Black heatsink coating
    const heatsinkMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a0c,
      roughness: 0.32,
      metalness: 0.82,
    });

    // Camera Lens Optical Glass (Multi-coated optical glass with AR sheen)
    const lensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.02,
      metalness: 0.05,
      transmission: 0.96,
      transparent: true,
      opacity: 0.95,
      ior: 1.58,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    // White Clean Molded Plastic for JST-XH sockets
    const whitePlasticMat = new THREE.MeshStandardMaterial({
      color: 0xf4f4f5,
      roughness: 0.55,
      metalness: 0.08,
    });

    // RPLIDAR Top Cap Material with authentic SLAMTEC RPLIDAR branding
    const rplidarCapMat = new THREE.MeshStandardMaterial({
      map: this.createRplidarCapTexture(),
      roughness: 0.40,
      metalness: 0.28,
    });

    // White CSI Ribbon Cable Material with "AWM 20706" text
    const ribbonCableMat = new THREE.MeshStandardMaterial({
      map: this.createRibbonCableTexture(),
      roughness: 0.52,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });

    // Rubber timing belt material
    const beltMat = new THREE.MeshStandardMaterial({
      color: 0x1f1f23,
      roughness: 0.88,
      metalness: 0.08,
    });

    // Industrial Cobalt Blue Heat-Shrink Material for 3S Li-ion Battery Pack ("cục pin màu xanh")
    const blueBatteryTexture = this.createBlueBatteryPackTexture();
    const batteryBlueWrapMat = new THREE.MeshPhysicalMaterial({
      map: blueBatteryTexture,
      roughness: 0.24,
      metalness: 0.18,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });

    // Amber / Gold Translucent Kapton Insulation Tape Material
    const kaptonTapeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
      metalness: 0.35,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
    });

    // Setup OLED Canvas Texture
    this.oledCanvas = document.createElement('canvas');
    this.oledCanvas.width = 256;
    this.oledCanvas.height = 64;
    this.oledCtx = this.oledCanvas.getContext('2d');
    this.oledCanvasTexture = new THREE.CanvasTexture(this.oledCanvas);
    this.oledCanvasTexture.colorSpace = THREE.SRGBColorSpace;
    this.updateOledDisplay('SLAMTEC RPLIDAR A1', '192.168.1.104', 'BATT: 98%');

    const oledMat = new THREE.MeshBasicMaterial({
      map: this.oledCanvasTexture,
    });

    // ==========================================
    // TIER 0: CIRCULAR METALLIC GREEN BASE CHASSIS WITH WHEEL CUTOUTS
    // (As shown in Photos 1, 2, 3: Round green aluminum plate with wheel recesses)
    // ==========================================
    const baseChassisGroup = new THREE.Group();
    baseChassisGroup.name = 'Chassis_Base_Circular';

    const circularShape = this.createCircularDeckShape(1.85, 1.05, 0.65);
    const extrudeSettings = {
      depth: 0.07,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.02,
      bevelThickness: 0.02,
    };

    const baseGeo = new THREE.ExtrudeGeometry(circularShape, extrudeSettings);
    baseGeo.rotateX(Math.PI / 2);
    baseGeo.center();

    const baseMesh = new THREE.Mesh(baseGeo, limeGreenChassisMat);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    baseChassisGroup.add(baseMesh);

    // Motor mounting brackets (left and right under chassis)
    const bracketGeo = new THREE.BoxGeometry(0.12, 0.24, 0.6);
    const leftBracket = new THREE.Mesh(bracketGeo, silverMetalMat);
    leftBracket.position.set(-0.95, -0.06, 0);
    const rightBracket = new THREE.Mesh(bracketGeo, silverMetalMat);
    rightBracket.position.set(0.95, -0.06, 0);
    baseChassisGroup.add(leftBracket, rightBracket);

    // Motor shaft brass couplers
    const couplerGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.32, 12);
    couplerGeo.rotateZ(Math.PI / 2);
    const leftCoupler = new THREE.Mesh(couplerGeo, brassStandoffMat);
    leftCoupler.position.set(-1.18, -0.05, 0);
    const rightCoupler = new THREE.Mesh(couplerGeo, brassStandoffMat);
    rightCoupler.position.set(1.18, -0.05, 0);
    baseChassisGroup.add(leftCoupler, rightCoupler);

    // Front Swivel Caster Wheel with Stamped Metal Bracket (as seen in Photo 2)
    const casterGroup = new THREE.Group();
    casterGroup.name = 'Front_Swivel_Caster';
    // Metal mounting plate & pivot collar
    const casterPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), silverMetalMat);
    casterPlate.position.set(0, -0.05, 1.35);
    const casterPivot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), silverMetalMat);
    casterPivot.position.set(0, -0.09, 1.35);
    // Fork arms holding wheel axle
    const forkArmGeo = new THREE.BoxGeometry(0.03, 0.26, 0.16);
    const forkLeft = new THREE.Mesh(forkArmGeo, silverMetalMat);
    forkLeft.position.set(-0.10, -0.22, 1.31);
    const forkRight = new THREE.Mesh(forkArmGeo, silverMetalMat);
    forkRight.position.set(0.10, -0.22, 1.31);
    // Caster Wheel Roller
    const casterRollerGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.14, 20);
    casterRollerGeo.rotateZ(Math.PI / 2);
    const casterRoller = new THREE.Mesh(casterRollerGeo, blackPlasticMat);
    casterRoller.position.set(0, -0.26, 1.30);
    // Silver axle pin
    const casterAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), silverMetalMat);
    casterAxle.rotation.z = Math.PI / 2;
    casterAxle.position.set(0, -0.26, 1.30);
    casterGroup.add(casterPlate, casterPivot, forkLeft, forkRight, casterRoller, casterAxle);
    baseChassisGroup.add(casterGroup);

    // 4 Lower Brass Standoffs (Connecting Green Chassis to Tier 1 Black Expansion Deck)
    const standoffGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.34, 6);
    const standoffCoords = [
      [-0.68, -0.75],
      [0.68, -0.75],
      [-0.68, 0.68],
      [0.68, 0.68],
    ];
    standoffCoords.forEach(([x, z]) => {
      const so = new THREE.Mesh(standoffGeo, brassStandoffMat);
      so.position.set(x, 0.18, z);
      so.castShadow = true;
      baseChassisGroup.add(so);
    });

    baseChassisGroup.position.set(0, 0.45, 0);
    this.root.add(baseChassisGroup);

    this.registerPart({
      id: 'base_chassis',
      nameVi: 'Khung Gầm Tròn Nhôm Anodized Xanh Lá & Bánh Dẫn Hướng',
      nameEn: 'Circular Lime-Green Anodized Aluminum Chassis & Caster',
      category: 'chassis',
      realPhotoUrl: '/assets/aistudio/image_c006c28a.png',
      realPhotoLabelVi: 'Ảnh thực tế gầm dưới khung nhôm xanh, cặp bánh dẫn hướng xoay & động cơ',
      realPhotoLabelEn: 'Real underside view of green circular chassis, swivel casters & motors',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_c006c28a.png',
          captionVi: 'Mặt dưới khung nhôm xanh, cặp bánh xoay caster & động cơ giảm tốc',
          captionEn: 'Underside green aluminum plate, dual swivel casters & gearmotors',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện JetBot (#4 Khung gầm xanh & #12 Bánh dẫn hướng)',
          captionEn: 'JetBot kit diagram (#4 Green Chassis & #12 Swivel Caster)',
        },
        {
          url: '/assets/aistudio/image_595ee2bf.png',
          captionVi: 'Góc nghiêng khung nhôm xanh & bánh dẫn hướng sau',
          captionEn: 'Side angle showing green aluminum frame & rear caster',
        },
      ],
      specsTable: [
        { labelVi: 'Vật liệu khung', labelEn: 'Chassis Material', val: 'Nhôm Hàng Không 6061-T6 Anodize Xanh Cốm' },
        { labelVi: 'Độ dày kim loại', labelEn: 'Sheet Thickness', val: '2.5 mm gia công CNC chính xác' },
        { labelVi: 'Bánh dẫn hướng', labelEn: 'Front Caster', val: 'Bánh xoay bi cầu chịu lực 360 độ' },
        { labelVi: 'Kích thước đế', labelEn: 'Base Dimensions', val: '220 mm x 200 mm' },
      ],
      specVi: 'Tấm nhôm hàng không 2.5mm cắt CNC tròn với hốc bánh xe vi sai, mạ anode xanh cốm chống trầy xước, tích hợp cụm bánh xoay caster chịu tải.',
      specEn: '2.5mm aviation-grade CNC circular aluminum chassis with differential wheel recesses, emerald anodized finish, and swivel caster.',
      meshGroup: baseChassisGroup,
      initialLocalPos: baseChassisGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, -0.35, 0),
    });

    // ==========================================
    // DUAL WI-FI ANTENNAS MOUNTED ON GREEN CHASSIS WINGS
    // (Exact match to Photos 1, 2, 3: Bolted directly to rear wings of green plate
    // with brass SMA bulkhead hex nuts & washers, black RF coax pigtails)
    // ==========================================
    const antennaGroup = new THREE.Group();
    antennaGroup.name = 'WiFi_Antennas';

    const buildSmaAntenna = (isLeft: boolean) => {
      const ant = new THREE.Group();
      const xPos = isLeft ? -0.80 : 0.80;
      const zPos = -0.68;
      ant.position.set(xPos, 0.485, zPos);

      // Brass gold washer resting on green aluminum plate
      const washerGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.015, 16);
      const washer = new THREE.Mesh(washerGeo, brassStandoffMat);
      washer.position.y = 0.008;
      ant.add(washer);

      // Brass gold SMA bulkhead hex nut
      const nutGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.045, 6);
      const nut = new THREE.Mesh(nutGeo, brassStandoffMat);
      nut.position.y = 0.035;
      ant.add(nut);

      // Threaded brass collar
      const threadGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16);
      const thread = new THREE.Mesh(threadGeo, brassStandoffMat);
      thread.position.y = 0.075;
      ant.add(thread);

      // Black knurled base of rubber ducky antenna
      const knurlGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.12, 16);
      const knurl = new THREE.Mesh(knurlGeo, blackPlasticMat);
      knurl.position.y = 0.145;
      ant.add(knurl);

      // Swivel hinge knuckle joint
      const hingeGeo = new THREE.SphereGeometry(0.06, 12, 12);
      const hinge = new THREE.Mesh(hingeGeo, blackPlasticMat);
      hinge.position.y = 0.22;
      ant.add(hinge);

      // Antenna Dipole Mast (Tapered rubber cylinder, rising up ~1.4 units)
      const mastGeo = new THREE.CylinderGeometry(0.038, 0.052, 1.45, 16);
      mastGeo.translate(0, 0.725, 0);
      const mast = new THREE.Mesh(mastGeo, blackPlasticMat);
      mast.position.y = 0.23;
      // Slight outward and backward tilt matching photo
      mast.rotation.z = isLeft ? 0.08 : -0.08;
      mast.rotation.x = -0.06;
      ant.add(mast);

      // Rounded antenna tip cap
      const tipGeo = new THREE.SphereGeometry(0.038, 12, 12);
      const tip = new THREE.Mesh(tipGeo, blackPlasticMat);
      tip.position.set(isLeft ? -0.11 : 0.11, 1.68, -0.08);
      ant.add(tip);

      // Black RF coaxial pigtail wire curving under chassis
      const coaxCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -0.12, -0.05),
        new THREE.Vector3(isLeft ? 0.2 : -0.2, -0.18, 0.1),
        new THREE.Vector3(isLeft ? 0.35 : -0.35, -0.05, 0.25)
      );
      const coaxGeo = new THREE.TubeGeometry(coaxCurve, 16, 0.014, 8, false);
      const coaxWire = new THREE.Mesh(coaxGeo, blackPlasticMat);
      ant.add(coaxWire);

      return ant;
    };

    const leftAnt = buildSmaAntenna(true);
    const rightAnt = buildSmaAntenna(false);
    antennaGroup.add(leftAnt, rightAnt);

    this.root.add(antennaGroup);

    this.registerPart({
      id: 'wifi_antennas',
      nameVi: 'Cặp Ăng-Ten Wi-Fi Kép Gắn Cánh Khung Gầm (Dual SMA Bulkhead Antennas)',
      nameEn: 'Dual Chassis-Mounted 2.4/5GHz SMA Bulkhead Wi-Fi Antennas',
      category: 'sensor',
      realPhotoUrl: '/assets/aistudio/image_45392a1b.png',
      realPhotoLabelVi: 'Cận cảnh cặp ăng-ten Wi-Fi kép siết ốc đồng SMA phía sau robot',
      realPhotoLabelEn: 'Close-up of dual rear SMA Wi-Fi antennas bolted to green chassis',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_45392a1b.png',
          captionVi: 'Ảnh thực tế cặp ăng-ten Wi-Fi gắn cánh khung gầm phía sau',
          captionEn: 'Real rear photo of dual chassis-mounted SMA Wi-Fi antennas',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#9 Card Intel AC8265 & bộ ăng-ten SMA kép)',
          captionEn: 'Kit diagram (#9 Intel AC8265 Wi-Fi card & dual SMA antennas)',
        },
      ],
      specsTable: [
        { labelVi: 'Dải tần hoạt động', labelEn: 'Frequency Bands', val: '2.4 GHz & 5.8 GHz Dual-Band Wi-Fi / BT 4.2' },
        { labelVi: 'Độ lợi ăng-ten', labelEn: 'Antenna Gain', val: '3 dBi Omni-directional High Sensitivity' },
        { labelVi: 'Đầu nối gắn khung', labelEn: 'Bulkhead Mount', val: 'SMA Cái mạ vàng kèm đai ốc đồng & đệm' },
        { labelVi: 'Cáp dẫn tín hiệu', labelEn: 'Coaxial Cable', val: 'RG-178 Coax Pigtail dẫn vào card M.2 Intel' },
      ],
      specVi: 'Đầu nối SMA cái mạ vàng siết ốc đồng trực tiếp lên cánh nhôm xanh của khung gầm theo đúng ảnh thực tế, nối cáp đồng trục RF đen dẫn ngầm vào card Intel AC-8265.',
      specEn: 'Dual gold-plated SMA bulkhead connectors bolted directly to green chassis wings as seen in real photos, with RG-178 black coax pigtails routing underneath.',
      meshGroup: antennaGroup,
      initialLocalPos: antennaGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 0.25, -0.55),
    });

    // ==========================================
    // TIER 1: BLACK EXPANSION & MOTOR CARRIER DECK
    // (Rounded rectangular black PCB at Y ~ 0.80 on brass standoffs)
    // Matches Photo 1, 2, 3: Rear slide switch, flat OLED, DC jack,
    // white JST sockets on side, screw terminals, capacitors.
    // ==========================================
    const upperDeckGroup = new THREE.Group();
    upperDeckGroup.name = 'Chassis_Black_Expansion_Deck';

    const deckWidth = 1.62;
    const deckLength = 1.84;
    const deckCornerRadius = 0.08;
    const rectShape = this.createRoundedRectShape(deckWidth, deckLength, deckCornerRadius);

    const blackDeckGeo = new THREE.ExtrudeGeometry(rectShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    blackDeckGeo.rotateX(Math.PI / 2);
    blackDeckGeo.center();

    const blackDeckMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.5,
      metalness: 0.35,
      map: this.createBlackExpansionDeckTexture(),
    });

    const blackDeckMesh = new THREE.Mesh(blackDeckGeo, blackDeckMat);
    blackDeckMesh.castShadow = true;
    blackDeckMesh.receiveShadow = true;
    upperDeckGroup.add(blackDeckMesh);

    // 4 Brass retaining nuts on the 4 corners of Tier 1
    const nutGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.035, 6);
    standoffCoords.forEach(([x, z]) => {
      const nut = new THREE.Mesh(nutGeo, brassStandoffMat);
      nut.position.set(x, 0.032, z);
      nut.castShadow = true;
      upperDeckGroup.add(nut);
    });

    // 4 Standoffs rising from Tier 1 to Tier 2 (Jetson Nano)
    const jetsonStandoffGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.18, 6);
    const jetsonStandoffCoords = [
      [-0.56, -0.45],
      [0.56, -0.45],
      [-0.56, 0.45],
      [0.56, 0.45],
    ];
    jetsonStandoffCoords.forEach(([jx, jz]) => {
      const jso = new THREE.Mesh(jetsonStandoffGeo, brassStandoffMat);
      jso.position.set(jx, 0.11, jz);
      upperDeckGroup.add(jso);
    });

    // --- REAR COMPONENTS ON TIER 1 (Exact match to Photo 3) ---
    // 1. Rear Slide Power Switch on the left [ON | OFF]
    const switchBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), whitePlasticMat);
    switchBase.position.set(-0.45, 0.045, -0.82);
    const switchToggle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.08), blackPlasticMat);
    switchToggle.position.set(-0.48, 0.08, -0.82);
    upperDeckGroup.add(switchBase, switchToggle);

    // 2. Rear Flat OLED Display (Mounted horizontally flat on carrier PCB in Photo 3)
    const oledGroup = new THREE.Group();
    oledGroup.name = 'OLED_Display';
    const oledPcb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 0.32), blackPlasticMat);
    oledPcb.position.set(0, 0.035, -0.48);
    const oledGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.22), oledMat);
    oledGlass.rotation.x = -Math.PI / 2;
    oledGlass.position.set(0, 0.05, -0.48);
    // 4 gold header solder pins connecting OLED to carrier
    for (let op = -0.12; op <= 0.12; op += 0.08) {
      const opin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), brassStandoffMat);
      opin.position.set(op, 0.045, -0.32);
      oledGroup.add(opin);
    }
    oledGroup.add(oledPcb, oledGlass);
    upperDeckGroup.add(oledGroup);

    // 3. Rear DC 12.6V Barrel Power Jack with metallic center pin (labeled "A1 PWR" in Photo 3)
    const dcJackHousing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.22), blackPlasticMat);
    dcJackHousing.position.set(0.48, 0.07, -0.80);
    const dcCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), silverMetalMat);
    dcCollar.position.set(0.48, 0.07, -0.91);
    const dcCenterPin = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.04, 8), silverMetalMat);
    dcCenterPin.position.set(0.48, 0.07, -0.91);
    upperDeckGroup.add(dcJackHousing, dcCollar, dcCenterPin);

    // 4. White JST-XH Sockets along Left Edge (Photo 1)
    const jst2Group = new THREE.Group();
    const jst2Body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.16), whitePlasticMat);
    jst2Group.add(jst2Body);
    const pinGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8);
    const pin1 = new THREE.Mesh(pinGeo, silverMetalMat);
    pin1.position.set(0, 0.02, -0.04);
    const pin2 = new THREE.Mesh(pinGeo, silverMetalMat);
    pin2.position.set(0, 0.02, 0.04);
    jst2Group.add(pin1, pin2);
    jst2Group.position.set(-0.68, 0.055, -0.15);
    upperDeckGroup.add(jst2Group);

    const jst3Group = new THREE.Group();
    const jst3Body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.22), whitePlasticMat);
    jst3Group.add(jst3Body);
    for (let p = -1; p <= 1; p++) {
      const pMesh = new THREE.Mesh(pinGeo, silverMetalMat);
      pMesh.position.set(0, 0.02, p * 0.06);
      jst3Group.add(pMesh);
    }
    jst3Group.position.set(-0.68, 0.055, 0.15);
    upperDeckGroup.add(jst3Group);

    // 5. Green 2-Pin Screw Terminal Block (Motor/Battery High Current)
    const terminalMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 });
    const terminalBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.22), terminalMat);
    terminalBody.position.set(-0.66, 0.08, 0.42);
    const termScrew1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), silverMetalMat);
    termScrew1.position.set(-0.66, 0.165, 0.37);
    const termScrew2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 12), silverMetalMat);
    termScrew2.position.set(-0.66, 0.165, 0.47);
    upperDeckGroup.add(terminalBody, termScrew1, termScrew2);

    // 6. Aluminum Electrolytic Filter Capacitors
    const capacitorGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.13, 16);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
    const cap1 = new THREE.Mesh(capacitorGeo, capMat);
    cap1.position.set(-0.46, 0.065, 0.15);
    const cap2 = new THREE.Mesh(capacitorGeo, capMat);
    cap2.position.set(-0.46, 0.065, 0.30);
    upperDeckGroup.add(cap1, cap2);

    // 7. Double-row 40-pin GPIO female socket on carrier board
    const gpioSocket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.72), blackPlasticMat);
    gpioSocket.position.set(0.48, 0.06, 0.05);
    upperDeckGroup.add(gpioSocket);

    upperDeckGroup.position.set(0, 0.78, 0);
    this.root.add(upperDeckGroup);

    this.registerPart({
      id: 'upper_deck',
      nameVi: 'Mạch Mở Rộng Linh Kiện Tầng 1 (Black Carrier & Expansion Deck)',
      nameEn: 'Tier 1 Black Expansion & Motor Carrier Deck',
      category: 'chassis',
      realPhotoUrl: '/assets/aistudio/image_674fd945.png',
      realPhotoLabelVi: 'Cận cảnh bo mạch mở rộng JetBot: Công tắc ON/OFF, màn hình OLED & jack nguồn DC',
      realPhotoLabelEn: 'Close-up of JetBot Expansion Board: ON/OFF switch, OLED display & DC barrel jack',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_674fd945.png',
          captionVi: 'Mặt sau bo mạch mở rộng: công tắc gạt nguồn, màn hình OLED & cổng DC',
          captionEn: 'Expansion board rear: ON/OFF slide switch, OLED screen & DC input jack',
        },
        {
          url: '/assets/aistudio/image_45392a1b.png',
          captionVi: 'Bo mạch hoạt động thực tế với đèn LED báo nguồn & OLED hiển thị IP',
          captionEn: 'Active carrier board showing power status LED & OLED telemetry',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#5 Bo mạch mở rộng điều khiển động cơ & sạc pin)',
          captionEn: 'Kit diagram (#5 Motor driver & battery expansion board)',
        },
      ],
      specsTable: [
        { labelVi: 'Bo mạch mang linh kiện', labelEn: 'Carrier Board', val: 'FR-4 Đen 4 lớp chống nhiễu JetBot Expansion' },
        { labelVi: 'Màn hình hiển thị', labelEn: 'OLED Display', val: '0.91 inch I2C OLED 128x32 Monochrome SSD1306' },
        { labelVi: 'Cổng cấp nguồn DC', labelEn: 'Power Input Port', val: 'Jack DC 5.5x2.1mm 12.6V kèm công tắc gạt' },
        { labelVi: 'Giao tiếp mở rộng', labelEn: 'Expansion Ports', val: 'Đầu nối JST-XH động cơ & Header I2C/UART/GPIO' },
      ],
      specVi: 'Sàn tầng 1 bằng tấm mạch đen FR-4 gia cường nâng bằng 4 cọc đồng M3, tích hợp cổng sạc DC 12.6V, công tắc nguồn sau, màn hình OLED phẳng hiển thị telemetry, đầu nối JST trắng và cọc bắt vít xanh.',
      specEn: 'Tier 1 black reinforced FR-4 carrier platform elevated on 4 brass M3 standoffs, carrying rear 12.6V DC jack, power switch, flat OLED telemetry display, white JST headers, and motor terminals.',
      meshGroup: upperDeckGroup,
      initialLocalPos: upperDeckGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 0.28, 0),
    });

    // ==========================================
    // TIER 2: NVIDIA JETSON NANO DEV KIT BOARD & HEATSINK WITH 4010 FAN
    // (Exact match to Photo 1 & 2: Front I/O cluster with 4x USB 3.0 blue ports,
    // RJ45 Ethernet, HDMI, DC jack, black finned heatsink, 4010 cooling fan on top)
    // ==========================================
    const jetsonGroup = new THREE.Group();
    jetsonGroup.name = 'Jetson_Nano_Module';

    // Jetson Nano PCB Board
    const somBaseGeo = new THREE.BoxGeometry(1.28, 0.035, 1.05);
    const somBase = new THREE.Mesh(somBaseGeo, new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.5,
      metalness: 0.3,
      map: this.createCarrierPcbTexture(),
    }));
    somBase.castShadow = true;
    jetsonGroup.add(somBase);

    // --- SIDE I/O PORTS CLUSTER (Facing Left Flank -X, matching photo WIN_20261029_10_29_15_Pro_4bbf7b13.jpg) ---
    // Ports ordered from Front (+Z) to Rear (-Z): DC Jack -> HDMI -> USB 1 -> USB 2 (Waveshare) -> RJ45 Ethernet
    const ioClusterGroup = new THREE.Group();
    ioClusterGroup.position.set(-0.52, 0.02, 0);
    ioClusterGroup.rotation.y = -Math.PI / 2;

    // 1. DC 5V Barrel Jack (frontmost port toward camera)
    const jetsonDc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.18), blackPlasticMat);
    jetsonDc.position.set(-0.50, 0.08, 0);
    const jetsonDcCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), silverMetalMat);
    jetsonDcCollar.rotateX(Math.PI / 2);
    jetsonDcCollar.position.set(-0.50, 0.08, 0.09);
    ioClusterGroup.add(jetsonDc, jetsonDcCollar);

    // 2. HDMI Port Shield
    const hdmi = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.18), silverMetalMat);
    hdmi.position.set(-0.30, 0.08, 0);
    const hdmiSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.04), blackPlasticMat);
    hdmiSlot.position.set(-0.30, 0.08, 0.09);
    ioClusterGroup.add(hdmi, hdmiSlot);

    // 3. 4x USB 3.0 Ports (Two dual-stacked metal cans with BRIGHT BLUE inserts in Photo 1 & user photo!)
    const buildDualUsb = (xOffset: number, hasLogo: boolean) => {
      const usbStack = new THREE.Group();
      usbStack.position.set(xOffset, 0.09, 0);

      // Outer metal housing
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.17, 0.19), silverMetalMat);
      usbStack.add(housing);

      // 2 Blue plastic tongue inserts
      const topBlue = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.05), usbBluePlasticMat);
      topBlue.position.set(0, 0.04, 0.08);
      const btmBlue = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.05), usbBluePlasticMat);
      btmBlue.position.set(0, -0.04, 0.08);
      usbStack.add(topBlue, btmBlue);

      // Waveshare "Ws" white logo badge on side of USB housing (seen in Photo 1 & user photo!)
      if (hasLogo) {
        const logoBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.08), new THREE.MeshBasicMaterial({
          map: this.createWaveshareLogoTexture(),
          transparent: true,
        }));
        logoBadge.position.set(0, 0.01, 0.10);
        usbStack.add(logoBadge);
      }

      return usbStack;
    };

    const usb1 = buildDualUsb(-0.06, false);
    const usb2 = buildDualUsb(0.18, true);
    ioClusterGroup.add(usb1, usb2);

    // 4. RJ45 Gigabit Ethernet Port (rearmost port toward antennas)
    const rj45Housing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), silverMetalMat);
    rj45Housing.position.set(0.42, 0.10, 0.01);
    const rj45Cavity = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.04), blackPlasticMat);
    rj45Cavity.position.set(0.42, 0.09, 0.11);
    // Green & Amber activity indicator LEDs
    const ledGrn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, 0.02), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    ledGrn.position.set(0.37, 0.16, 0.11);
    const ledAmb = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, 0.02), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    ledAmb.position.set(0.47, 0.16, 0.11);
    ioClusterGroup.add(rj45Housing, rj45Cavity, ledGrn, ledAmb);

    jetsonGroup.add(ioClusterGroup);

    // 40-Pin GPIO Header on Jetson Board (Gold pins facing Right Flank +X)
    const jetsonGpio = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.15, 0.68), brassStandoffMat);
    jetsonGpio.position.set(0.48, 0.09, 0);
    jetsonGroup.add(jetsonGpio);

    // Micro-USB programming port
    const microUsb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.08), silverMetalMat);
    microUsb.position.set(-0.52, 0.04, -0.48);
    jetsonGroup.add(microUsb);

    // CSI Camera Connector Socket on Jetson Board (front edge +Z)
    const csiSocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.06), whitePlasticMat);
    csiSocket.position.set(0, 0.04, 0.46);
    jetsonGroup.add(csiSocket);

    // --- HEATSINK WITH 8 DEEP COOLING FINS ---
    const heatsinkBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.62), heatsinkMat);
    heatsinkBase.position.set(0, 0.06, 0);
    jetsonGroup.add(heatsinkBase);

    const finCount = 8;
    const finSpacing = 0.075;
    const finGeo = new THREE.BoxGeometry(0.86, 0.16, 0.022);
    for (let i = 0; i < finCount; i++) {
      const fin = new THREE.Mesh(finGeo, heatsinkMat);
      fin.position.set(0, 0.15, -0.26 + i * finSpacing);
      fin.castShadow = true;
      jetsonGroup.add(fin);
    }

    // --- 4010 SQUARE COOLING FAN ON TOP OF HEATSINK (Photos 1, 2, 3 & user photo) ---
    const fanGroup = new THREE.Group();
    fanGroup.name = 'Jetson_4010_Cooling_Fan';
    fanGroup.position.set(0, 0.26, 0);

    // Fan outer square shroud (40mm x 40mm x 10mm scale)
    const fanShroudGeo = new THREE.BoxGeometry(0.64, 0.08, 0.64);
    const fanShroud = new THREE.Mesh(fanShroudGeo, blackPlasticMat);
    fanGroup.add(fanShroud);

    // Circular center bore recess
    const fanBoreGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.085, 24);
    const fanBore = new THREE.Mesh(fanBoreGeo, new THREE.MeshBasicMaterial({ color: 0x09090b }));
    fanGroup.add(fanBore);

    // 4 Silver corner mounting screws
    const fanScrewGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8);
    const fanScrewCoords = [
      [-0.26, -0.26],
      [0.26, -0.26],
      [-0.26, 0.26],
      [0.26, 0.26],
    ];
    fanScrewCoords.forEach(([fx, fz]) => {
      const fs = new THREE.Mesh(fanScrewGeo, silverMetalMat);
      fs.position.set(fx, 0.045, fz);
      fanGroup.add(fs);
    });

    // Center fan hub sticker
    const hubGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.09, 16);
    const hub = new THREE.Mesh(hubGeo, blackPlasticMat);
    fanGroup.add(hub);

    // Fan colored jumper wires (Red, Yellow, Black as seen in Photo 1 & user photo WIN_20261029_10_29_15_Pro_4bbf7b13.jpg)
    // Curving gracefully toward -X and over the top of the USB ports down to the carrier board
    const fanWireColors = [0xef4444, 0xeab308, 0x18181b];
    fanWireColors.forEach((wc, widx) => {
      const wCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(-0.06, 0.08, -0.10 + widx * 0.04),
        new THREE.Vector3(-0.25, 0.06, -0.08 + widx * 0.04),
        new THREE.Vector3(-0.46, -0.02, -0.06 + widx * 0.04),
        new THREE.Vector3(-0.52, -0.18, -0.04 + widx * 0.04)
      );
      const wGeo = new THREE.TubeGeometry(wCurve, 12, 0.012, 6, false);
      const wMat = new THREE.MeshStandardMaterial({ color: wc, roughness: 0.5 });
      const wMesh = new THREE.Mesh(wGeo, wMat);
      fanGroup.add(wMesh);
    });

    jetsonGroup.add(fanGroup);

    // 4 Tall Brass Standoffs (Rising from Tier 2 / carrier to Tier 3 LIDAR Mount Plate)
    const upperStandoffGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.44, 6);
    const upperStandoffCoords = [
      [-0.56, -0.42],
      [0.56, -0.42],
      [-0.56, 0.38],
      [0.56, 0.38],
    ];
    upperStandoffCoords.forEach(([ux, uz]) => {
      const uso = new THREE.Mesh(upperStandoffGeo, brassStandoffMat);
      uso.position.set(ux, 0.28, uz);
      uso.castShadow = true;
      jetsonGroup.add(uso);
    });

    jetsonGroup.position.set(0, 0.98, -0.04);
    this.root.add(jetsonGroup);

    this.registerPart({
      id: 'jetson_nano',
      nameVi: 'Bo Mạch NVIDIA Jetson Nano Dev Kit, Tản Nhiệt & Quạt 4010',
      nameEn: 'NVIDIA Jetson Nano Dev Kit, Heatsink & 4010 Cooling Fan',
      category: 'compute',
      realPhotoUrl: '/assets/aistudio/image_3996c161.png',
      realPhotoLabelVi: 'Cận cảnh quạt tản nhiệt 4010, khối nhôm heatsink & cáp CSI trên Jetson Nano',
      realPhotoLabelEn: 'Close-up of 4010 PWM fan, heatsink & CSI ribbon cable on Jetson Nano',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_3996c161.png',
          captionVi: 'Quạt 4010 4 ốc vít, dây nguồn PWM đỏ/vàng/đen & khe cắm cáp camera CSI',
          captionEn: '4010 cooling fan, PWM wire harness & CSI ribbon cable slot',
        },
        {
          url: '/assets/aistudio/WIN_20261029_10_29_15_Pro_4bbf7b13.jpg',
          captionVi: 'Cạnh bên cụm 4 cổng USB 3.0 xanh, cổng mạng LAN & jack nguồn Jetson',
          captionEn: 'Side I/O bank: 4x blue USB 3.0 ports, Gigabit LAN & DC power jack',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#1 Bo mạch NVIDIA Jetson Nano & #13 Quạt 4010)',
          captionEn: 'Kit diagram (#1 NVIDIA Jetson Nano Dev Kit & #13 Cooling Fan)',
        },
      ],
      specsTable: [
        { labelVi: 'Bộ vi xử lý CPU', labelEn: 'CPU Processor', val: 'Quad-Core ARM Cortex-A57 MPCore @ 1.43 GHz' },
        { labelVi: 'Nhân đồ họa AI GPU', labelEn: 'AI GPU Architecture', val: '128-core NVIDIA Maxwell™ 472 GFLOPS FP16' },
        { labelVi: 'Bộ nhớ RAM', labelEn: 'System Memory', val: '4GB 64-bit LPDDR4 25.6 GB/s' },
        { labelVi: 'Cổng I/O thực tế', labelEn: 'Physical I/O Ports', val: '4x USB 3.0 Type-A chân xanh, Gigabit LAN, HDMI 2.0' },
        { labelVi: 'Hệ thống tản nhiệt', labelEn: 'Thermal System', val: 'Tản nhiệt nhôm đen rãnh sâu + quạt 4010 5V PWM' },
      ],
      specVi: 'Bộ vi xử lý Quad-core ARM A57, GPU 128-core Maxwell 472 GFLOPS, cụm 4 cổng USB 3.0 chân xanh Waveshare, Gigabit Ethernet, HDMI, khối tản nhiệt nhôm đen 8 rãnh và quạt làm mát 4010 kèm dây bện 3 màu.',
      specEn: 'Quad-core ARM A57, 128-core Maxwell GPU, 4x signature blue USB 3.0 ports with Waveshare logo, Gigabit Ethernet, 8-fin heatsink, and 4010 cooling fan with tricolor harness.',
      meshGroup: jetsonGroup,
      initialLocalPos: jetsonGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 0.52, -0.10),
    });

    // ==========================================
    // TIER 3: INTERMEDIATE BLACK LIDAR MOUNTING DECK
    // (As seen in Photos 1, 2, 3: Black rectangular deck supporting RPLIDAR
    // elevated by 4 tall brass standoffs above the Jetson fan)
    // ==========================================
    const lidarDeckGroup = new THREE.Group();
    lidarDeckGroup.name = 'Chassis_Lidar_Deck_Tier3';

    const lidarDeckShape = this.createRoundedRectShape(1.48, 1.48, 0.06);
    const lidarDeckGeo = new THREE.ExtrudeGeometry(lidarDeckShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    lidarDeckGeo.rotateX(Math.PI / 2);
    lidarDeckGeo.center();

    const lidarDeckMesh = new THREE.Mesh(lidarDeckGeo, darkAnodizedMat);
    lidarDeckMesh.castShadow = true;
    lidarDeckMesh.receiveShadow = true;
    lidarDeckGroup.add(lidarDeckMesh);

    // 4 Corner retaining brass nuts on top of Tier 3 deck
    upperStandoffCoords.forEach(([ux, uz]) => {
      const lnut = new THREE.Mesh(nutGeo, brassStandoffMat);
      lnut.position.set(ux, 0.026, uz);
      lidarDeckGroup.add(lnut);
    });

    lidarDeckGroup.position.set(0, 1.48, -0.06);
    this.root.add(lidarDeckGroup);

    this.registerPart({
      id: 'lidar_deck',
      nameVi: 'Tấm Sàn Tầng 3 Đỡ Cảm Biến Laser (LIDAR Platform Deck)',
      nameEn: 'Tier 3 Intermediate LIDAR Mounting Platform',
      category: 'chassis',
      realPhotoUrl: '/assets/aistudio/image_3c91e4ba.png',
      realPhotoLabelVi: 'Sơ đồ linh kiện (#8 Giá đỡ tầng trên & #20 Trụ đồng M3)',
      realPhotoLabelEn: 'Kit diagram (#8 Upper LIDAR bracket & #20 Brass M3 standoffs)',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#8 Giá đỡ đen tầng trên & #20 Trụ đồng lục giác)',
          captionEn: 'Kit diagram (#8 Top black mount & #20 Brass hex standoffs)',
        },
        {
          url: '/assets/aistudio/image_94d0cb9e.png',
          captionVi: 'Tấm sàn tầng trên đỡ cụm cảm biến RPLIDAR A1',
          captionEn: 'Upper platform mounting deck supporting the RPLIDAR A1 module',
        },
      ],
      specsTable: [
        { labelVi: 'Vật liệu tấm tầng', labelEn: 'Plate Material', val: 'Nhôm tấm 1.5mm mạ Anodize Đen mờ chống phản xạ' },
        { labelVi: 'Cọc trụ liên kết', labelEn: 'Support Standoffs', val: '4x Trụ đồng thau lục giác M3 x 35mm mạ vàng' },
        { labelVi: 'Chức năng kỹ thuật', labelEn: 'Engineering Role', val: 'Cách ly rung động cơ khí quạt tản nhiệt với mắt laser' },
      ],
      specVi: 'Tấm nhôm anodized đen gia cường chống rung đặt trên 4 cọc đồng M3 phía trên quạt Jetson, đóng vai trò mặt sàn đỡ vững chắc cho toàn bộ cụm quét laser RPLIDAR A1.',
      specEn: 'Anti-vibration black anodized aluminum deck elevated on 4 brass M3 standoffs above the Jetson cooling fan, providing rigid support for the RPLIDAR A1 unit.',
      meshGroup: lidarDeckGroup,
      initialLocalPos: lidarDeckGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 0.75, 0.02),
    });

    // ==========================================
    // TIER 4: "CỤC ĐÓ" - SLAMTEC RPLIDAR A1 360° LASER SCANNER
    // (Exact match to Photos 1, 2, 3: Black rotating turret with dual optical
    // windows, silver cylindrical DC drive motor on the side/rear, black rubber
    // O-ring belt pulley, and mini green driver PCB with wire harness)
    // ==========================================
    const rplidarGroup = new THREE.Group();
    rplidarGroup.name = 'SLAMTEC_RPLIDAR_Module';

    // 1. RPLIDAR Base Housing Plate (Irregular shape matching physical RPLIDAR A1)
    const basePlateShape = new THREE.Shape();
    basePlateShape.moveTo(-0.42, -0.52);
    basePlateShape.lineTo(0.50, -0.15);
    basePlateShape.arc(-0.50, 0.30, 0.58, -Math.PI / 4, (Math.PI * 3) / 4, false);
    basePlateShape.lineTo(-0.58, -0.18);
    basePlateShape.arc(0.18, -0.16, 0.22, Math.PI * 0.9, Math.PI * 1.5, false);
    basePlateShape.closePath();

    const basePlateGeo = new THREE.ExtrudeGeometry(basePlateShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    basePlateGeo.rotateX(Math.PI / 2);
    basePlateGeo.center();

    const basePlateMesh = new THREE.Mesh(basePlateGeo, darkAnodizedMat);
    basePlateMesh.castShadow = true;
    basePlateMesh.position.set(-0.04, 0.025, 0);
    rplidarGroup.add(basePlateMesh);

    // Green Mini Driver PCB visible underneath RPLIDAR base (Photos 1, 2)
    const miniPcbGeo = new THREE.BoxGeometry(0.72, 0.02, 0.44);
    const miniPcb = new THREE.Mesh(miniPcbGeo, new THREE.MeshStandardMaterial({
      color: 0x15803d, // Classic circuit board green
      roughness: 0.4,
      metalness: 0.2,
    }));
    miniPcb.position.set(-0.06, -0.01, -0.05);
    rplidarGroup.add(miniPcb);

    // 4-wire harness (Red, Black, Yellow, Blue) connecting RPLIDAR driver PCB to Jetson
    const lidarWireColors = [0xef4444, 0x18181b, 0xeab308, 0x2563eb];
    lidarWireColors.forEach((lc, lidx) => {
      const lCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(-0.15 + lidx * 0.03, -0.02, -0.22),
        new THREE.Vector3(-0.25 + lidx * 0.03, -0.12, -0.28),
        new THREE.Vector3(-0.35 + lidx * 0.02, -0.28, -0.15),
        new THREE.Vector3(-0.45 + lidx * 0.02, -0.42, 0.05)
      );
      const lGeo = new THREE.TubeGeometry(lCurve, 12, 0.010, 6, false);
      const lMesh = new THREE.Mesh(lGeo, new THREE.MeshStandardMaterial({ color: lc, roughness: 0.5 }));
      rplidarGroup.add(lMesh);
    });

    // 4 Silver Mounting Screws on Base Plate
    const screwGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.035, 12);
    const screwPositions = [
      [-0.42, 0.055, -0.10],
      [-0.42, 0.055, 0.22],
      [0.38, 0.055, -0.32],
      [0.38, 0.055, 0.32],
    ];
    screwPositions.forEach(([sx, sy, sz]) => {
      const screw = new THREE.Mesh(screwGeo, silverMetalMat);
      screw.position.set(sx, sy, sz);
      rplidarGroup.add(screw);
    });

    // 2. Drive Motor Assembly (Photos 1, 2, 3: Silver cylindrical DC motor can on the rear/side)
    this.lidarPulley = new THREE.Group();
    this.lidarPulley.name = 'Lidar_Drive_Motor_Pulley';

    // Silver cylindrical brushed metal motor can (prominently visible in Photo 2 & 3!)
    const motorCylGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.28, 24);
    const motorCyl = new THREE.Mesh(motorCylGeo, brushedSilverMotorMat);
    motorCyl.castShadow = true;
    this.lidarPulley.add(motorCyl);

    // Motor Cog Pulley on top of motor
    const pulleyGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16);
    const pulleyMesh = new THREE.Mesh(pulleyGeo, silverMetalMat);
    pulleyMesh.position.set(0, 0.18, 0);
    this.lidarPulley.add(pulleyMesh);

    // Center shaft screw
    const pulleyScrewGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10);
    const pulleyScrew = new THREE.Mesh(pulleyScrewGeo, darkAnodizedMat);
    pulleyScrew.position.set(0, 0.25, 0);
    this.lidarPulley.add(pulleyScrew);

    this.lidarPulley.position.set(-0.44, 0.14, -0.10);
    rplidarGroup.add(this.lidarPulley);

    // 3. Rubber Drive Belt (Stretched between motor pulley and main turret base)
    const beltShape = new THREE.Shape();
    beltShape.moveTo(-0.44, -0.22);
    beltShape.lineTo(0.10, -0.44);
    beltShape.arc(0, 0.44, 0.44, -Math.PI / 2, Math.PI / 2, false);
    beltShape.lineTo(-0.44, 0.02);
    beltShape.arc(0, -0.12, 0.12, Math.PI / 2, (Math.PI * 3) / 2, false);
    beltShape.closePath();

    const beltGeo = new THREE.ExtrudeGeometry(beltShape, {
      depth: 0.065,
      bevelEnabled: false,
    });
    beltGeo.rotateX(Math.PI / 2);
    beltGeo.center();

    const beltMesh = new THREE.Mesh(beltGeo, beltMat);
    beltMesh.position.set(-0.14, 0.28, -0.01);
    rplidarGroup.add(beltMesh);

    // 4. Main Rotating RPLIDAR Turret Head ("Cục đó")
    this.lidarTurret = new THREE.Group();
    this.lidarTurret.name = 'RPLIDAR_Rotating_Head';

    // Turret Lower Belt Drum / Bearing Collar
    const drumGeo = new THREE.CylinderGeometry(0.48, 0.50, 0.15, 32);
    const drumMesh = new THREE.Mesh(drumGeo, darkAnodizedMat);
    drumMesh.position.set(0, 0.08, 0);
    this.lidarTurret.add(drumMesh);

    // Turret Middle Optical Housing
    const opticalHousingGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.28, 36);
    const opticalHousingMesh = new THREE.Mesh(opticalHousingGeo, blackPlasticMat);
    opticalHousingMesh.position.set(0, 0.28, 0);
    this.lidarTurret.add(opticalHousingMesh);

    // Dual Optical Lens Windows (Transmitter Laser Diode & Receiver Sensor)
    // Transmitter window (narrow collimated beam)
    const txLensGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.12, 16);
    txLensGeo.rotateX(Math.PI / 2);
    const txLensMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const txLens = new THREE.Mesh(txLensGeo, txLensMat);
    txLens.position.set(0.15, 0.28, 0.50);
    this.lidarTurret.add(txLens);

    // Receiver window (wide optical lens)
    const rxLensGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.12, 20);
    rxLensGeo.rotateX(Math.PI / 2);
    const rxLens = new THREE.Mesh(rxLensGeo, lensGlassMat);
    rxLens.position.set(-0.15, 0.28, 0.50);
    this.lidarTurret.add(rxLens);

    // Turret Top Beveled Cap with authentic "RPLIDAR" branding
    const capGeo = new THREE.CylinderGeometry(0.56, 0.54, 0.08, 36);
    const capMesh = new THREE.Mesh(capGeo, blackPlasticMat);
    capMesh.position.set(0, 0.44, 0);
    this.lidarTurret.add(capMesh);

    // Top Disc with textured RPLIDAR logo
    const topDiscGeo = new THREE.CircleGeometry(0.53, 36);
    topDiscGeo.rotateX(-Math.PI / 2);
    const topDiscMesh = new THREE.Mesh(topDiscGeo, rplidarCapMat);
    topDiscMesh.position.set(0, 0.485, 0);
    this.lidarTurret.add(topDiscMesh);

    // 5. Real-Time Laser Scanning Visualizer
    this.laserBeamGroup = new THREE.Group();
    this.laserBeamGroup.name = 'Laser_Scan_Beam';

    const rayGeo = new THREE.CylinderGeometry(0.015, 0.015, 5.0, 8);
    rayGeo.rotateX(Math.PI / 2);
    rayGeo.translate(0, 0, 2.5);
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
    });
    const laserRay = new THREE.Mesh(rayGeo, rayMat);
    laserRay.position.set(0.15, 0.28, 0.5);
    this.laserBeamGroup.add(laserRay);

    // 360-degree holographic lidar scan plane disk
    const scanPlaneGeo = new THREE.RingGeometry(0.6, 5.2, 48);
    scanPlaneGeo.rotateX(-Math.PI / 2);
    const scanPlaneMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const scanPlane = new THREE.Mesh(scanPlaneGeo, scanPlaneMat);
    scanPlane.position.set(0, 0.28, 0);
    this.laserBeamGroup.add(scanPlane);

    this.lidarTurret.add(this.laserBeamGroup);

    this.lidarTurret.position.set(0.10, 0.08, 0.02);
    rplidarGroup.add(this.lidarTurret);

    rplidarGroup.position.set(0, 1.54, -0.06);
    this.root.add(rplidarGroup);

    this.registerPart({
      id: 'lidar_scanner',
      nameVi: 'Cảm Biến Quét Laser RPLIDAR A1 360° ("Cục Đó")',
      nameEn: 'SLAMTEC RPLIDAR A1 360° Laser Scanner Module',
      category: 'sensor',
      realPhotoUrl: '/assets/aistudio/image_94d0cb9e.png',
      realPhotoLabelVi: 'Cảm biến laser RPLIDAR A1 360°, củ mô-tơ bạc & dây curoa truyền động',
      realPhotoLabelEn: 'SLAMTEC RPLIDAR A1 360° Laser Scanner, Silver Motor & Belt Pulley',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_94d0cb9e.png',
          captionVi: 'Ảnh chụp cận cảnh cụm cảm biến laser RPLIDAR A1 thực tế',
          captionEn: 'Real close-up photo of the RPLIDAR A1 laser scanner assembly',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#6 Cảm biến RPLIDAR A1 & mạch chuyển đổi UART)',
          captionEn: 'Kit diagram (#6 RPLIDAR A1 scanner & green USB/UART adapter PCB)',
        },
      ],
      specsTable: [
        { labelVi: 'Nguyên lý đo', labelEn: 'Measurement Principle', val: 'Tam giác quang học Laser Triangulation 360°' },
        { labelVi: 'Tốc độ quét', labelEn: 'Scan Rate', val: '5.5 Hz - 10 Hz (330 - 600 RPM)' },
        { labelVi: 'Tần số lấy mẫu', labelEn: 'Sample Rate', val: '8000 điểm đo / giây (8K Samples/s)' },
        { labelVi: 'Bán kính quét', labelEn: 'Scanning Range', val: '0.15 m - 12.0 m (Góc phủ 360 độ)' },
        { labelVi: 'Cơ cấu truyền động', labelEn: 'Drive Mechanism', val: 'Củ động cơ DC vỏ bạc + Dây curoa đai cao su' },
      ],
      specVi: 'Module quét laser tam giác quang học 360 độ ("Cục đó"), gồm củ động cơ DC vỏ bạc truyền động dây curoa cao su, cụm mắt phát laser hồng ngoại xoay 10Hz quét 8000 mẫu/giây phục vụ định vị ROS SLAM.',
      specEn: 'Triangulation 360-degree laser range scanner with brushed silver DC drive motor, rubber belt pulley, 10Hz rotational scan, and 8000 samples/s for ROS SLAM autonomous navigation.',
      meshGroup: rplidarGroup,
      initialLocalPos: rplidarGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 1.05, 0.02),
    });

    // ==========================================
    // CAMERA BRACKET & CSI RIBBON CABLE
    // (Exact match to Photos 1 & 2: Articulated metallic green aluminum bracket
    // on front-right with knurled silver thumbscrews, wide white CSI ribbon cable
    // looping gracefully into the Jetson CSI slot)
    // ==========================================
    const cameraGroup = new THREE.Group();
    cameraGroup.name = 'Wide_Angle_Camera_Mast';

    // Green Anodized Aluminum Camera Bracket (matching chassis green in Photos 1 & 2)
    const bracketBaseGeo = new THREE.BoxGeometry(0.16, 0.04, 0.22);
    const bracketBase = new THREE.Mesh(bracketBaseGeo, limeGreenChassisMat);
    bracketBase.position.set(0, 0.02, 0);
    cameraGroup.add(bracketBase);

    // Vertical riser arm
    const riserGeo = new THREE.BoxGeometry(0.06, 0.45, 0.16);
    const riser = new THREE.Mesh(riserGeo, limeGreenChassisMat);
    riser.position.set(0, 0.24, 0.03);
    cameraGroup.add(riser);

    // Articulated tilt plate
    const tiltPlateGeo = new THREE.BoxGeometry(0.24, 0.26, 0.04);
    const tiltPlate = new THREE.Mesh(tiltPlateGeo, limeGreenChassisMat);
    tiltPlate.position.set(0, 0.48, 0.12);
    tiltPlate.rotation.x = -0.22;
    cameraGroup.add(tiltPlate);

    // Silver knurled thumb adjustment screws on sides of bracket
    const thumbScrewGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16);
    thumbScrewGeo.rotateZ(Math.PI / 2);
    const thumbL = new THREE.Mesh(thumbScrewGeo, silverMetalMat);
    thumbL.position.set(-0.14, 0.46, 0.10);
    const thumbR = new THREE.Mesh(thumbScrewGeo, silverMetalMat);
    thumbR.position.set(0.14, 0.46, 0.10);
    cameraGroup.add(thumbL, thumbR);

    // Camera PCB board
    const camPcbGeo = new THREE.BoxGeometry(0.32, 0.32, 0.035);
    const camPcb = new THREE.Mesh(camPcbGeo, new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.5,
      metalness: 0.2,
    }));
    camPcb.position.set(0, 0.48, 0.16);
    camPcb.rotation.x = -0.22;
    cameraGroup.add(camPcb);

    // Black Lens Barrel
    const lensBarrelGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.16, 24);
    lensBarrelGeo.rotateX(Math.PI / 2);
    const lensBarrel = new THREE.Mesh(lensBarrelGeo, blackPlasticMat);
    lensBarrel.position.set(0, 0.48, 0.25);
    lensBarrel.rotation.x = -0.22;
    cameraGroup.add(lensBarrel);

    // Silver / Chrome Outer Aperture Bezel Ring (High-end camera lens ring)
    const bezelRingGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.025, 24);
    bezelRingGeo.rotateX(Math.PI / 2);
    const bezelRing = new THREE.Mesh(bezelRingGeo, silverMetalMat);
    bezelRing.position.set(0, 0.48, 0.32);
    bezelRing.rotation.x = -0.22;
    cameraGroup.add(bezelRing);

    // Front Optical Glass Element (Multi-coated dome)
    const lensGlassGeo = new THREE.SphereGeometry(0.095, 20, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    lensGlassGeo.rotateX(Math.PI / 2);
    const lensGlass = new THREE.Mesh(lensGlassGeo, lensGlassMat);
    lensGlass.position.set(0, 0.48, 0.33);
    lensGlass.rotation.x = -0.22;
    cameraGroup.add(lensGlass);

    // White CSI Flexible Flat Cable (FFC Ribbon Cable "AWM 20706")
    // Beautiful looping arc from back of camera into Jetson CSI port along centerline
    const cableCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, 0.48, 0.16),
      new THREE.Vector3(0, 0.95, -0.15),
      new THREE.Vector3(0, 0.65, -0.55),
      new THREE.Vector3(0, 0.14, -0.76)
    );
    const ribbonGeo = new THREE.PlaneGeometry(0.20, 0.95, 4, 20);
    const posAttr = ribbonGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const v = (posAttr.getY(i) + 0.475) / 0.95;
      const pt = cableCurve.getPoint(Math.min(1, Math.max(0, v)));
      posAttr.setY(i, pt.y);
      posAttr.setZ(i, pt.z);
    }
    ribbonGeo.computeVertexNormals();

    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonCableMat);
    ribbonMesh.castShadow = true;
    cameraGroup.add(ribbonMesh);

    // 4-pin white/black accessory wire running alongside bracket
    const auxWireCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0.06, 0.48, 0.16),
      new THREE.Vector3(0.08, 0.28, 0.05),
      new THREE.Vector3(0.06, 0.12, -0.15),
      new THREE.Vector3(0, 0.04, -0.35)
    );
    const auxWireGeo = new THREE.TubeGeometry(auxWireCurve, 12, 0.012, 6, false);
    const auxWire = new THREE.Mesh(auxWireGeo, whitePlasticMat);
    cameraGroup.add(auxWire);

    // Mounted exactly at the FRONT-CENTER of the robot (X=0) as requested ("cam ở giữa")
    cameraGroup.position.set(0, 0.485, 1.28);
    this.root.add(cameraGroup);

    this.registerPart({
      id: 'camera_module',
      nameVi: 'Cụm Camera CSI Giá Đỡ Nhôm Xanh Chính Giữa Đầu Xe (Center Mounted)',
      nameEn: 'Front-Center CSI Wide-Angle Camera & Green Aluminum Bracket',
      category: 'vision',
      realPhotoUrl: '/assets/aistudio/image_f7e98a71.png',
      realPhotoLabelVi: 'Cận cảnh mặt trước camera góc rộng Sony IMX219 trên giá đỡ xanh & cáp CSI',
      realPhotoLabelEn: 'Front close-up of IMX219 wide-angle camera on green bracket & CSI ribbon cable',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_f7e98a71.png',
          captionVi: 'Ảnh chụp chính diện ống kính camera 160° trên giá đỡ nhôm xanh',
          captionEn: 'Front close-up of 160° wide-angle lens & green mount bracket',
        },
        {
          url: '/assets/aistudio/WIN_20261029_10_29_15_Pro_4bbf7b13.jpg',
          captionVi: 'Góc nghiêng cụm camera gắn chính giữa mũi xe & đường dây CSI',
          captionEn: 'Side profile showing centered camera mount & CSI cable loop',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#10 Camera IMX219 & #17 Giá đỡ camera)',
          captionEn: 'Kit diagram (#10 IMX219 Camera & #17 Camera mount bracket)',
        },
      ],
      specsTable: [
        { labelVi: 'Vị trí lắp đặt', labelEn: 'Mount Position', val: 'Chính giữa tâm xe (Center-Mounted X=0)' },
        { labelVi: 'Cảm biến quang học', labelEn: 'Image Sensor', val: 'Sony IMX219 8 Megapixel Color CMOS' },
        { labelVi: 'Góc nhìn trường rộng', labelEn: 'Field of View (FOV)', val: '160° Fisheye siêu rộng cho thị giác máy' },
        { labelVi: 'Chuẩn cáp kết nối', labelEn: 'Ribbon Cable', val: 'Cáp dẹp FFC AWM 20706 15-pin nối khe CSI' },
        { labelVi: 'Giá đỡ điều chỉnh', labelEn: 'Adjustable Bracket', val: 'Nhôm xanh Anodized có vít siết tay M3' },
      ],
      specVi: 'Giá đỡ nhôm xanh anodized đặt chính giữa đầu xe (X=0) theo đúng ảnh chụp thực tế, có vít siết tay điều chỉnh góc, cảm biến Sony IMX219 8MP góc rộng 160°, cáp dẹp mềm FFC AWM 20706 uốn vòng cung nối vào khe CSI Jetson.',
      specEn: 'Green anodized aluminum bracket centered at the nose of the robot (X=0) with knurled thumbscrews, Sony IMX219 8MP 160° fisheye camera, and arched white FFC ribbon cable (AWM 20706) leading to the Jetson CSI bus.',
      meshGroup: cameraGroup,
      initialLocalPos: cameraGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 0.40, 0.70),
    });

    // ==========================================
    // METALLIC CYAN-BLUE 10-SPOKE WHEELS & OFF-ROAD TIRES
    // (Exact match to Photos 1 & 2: 10 metallic blue chrome spokes radiating
    // from center hub with silver Phillips screw, deep knobby tread rubber tire)
    // ==========================================
    const wheelRadius = 0.56;
    const wheelWidth = 0.28;

    const buildTenSpokeWheel = () => {
      const wg = new THREE.Group();

      // 1. Tire Outer Rubber Ring
      const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 36);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, rubberTireMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      wg.add(tire);

      // 2. Off-Road Knobby Rubber Tread Blocks (18 blocks around circumference)
      const treadCount = 18;
      const blockGeo = new THREE.BoxGeometry(wheelWidth * 0.88, 0.045, 0.08);
      for (let t = 0; t < treadCount; t++) {
        const angle = (t / treadCount) * Math.PI * 2;
        const block = new THREE.Mesh(blockGeo, rubberTireMat);
        block.position.set(0, Math.sin(angle) * (wheelRadius + 0.015), Math.cos(angle) * (wheelRadius + 0.015));
        block.rotation.x = -angle;
        wg.add(block);
      }

      // 3. Inner Anodized Blue Rim Base Cylinder
      const rimBaseGeo = new THREE.CylinderGeometry(wheelRadius * 0.74, wheelRadius * 0.74, wheelWidth * 0.96, 32);
      rimBaseGeo.rotateZ(Math.PI / 2);
      const rimBase = new THREE.Mesh(rimBaseGeo, blueAnodizedRimMat);
      wg.add(rimBase);

      // 4. Outer Rim Lip / Flange
      const lipGeo = new THREE.TorusGeometry(wheelRadius * 0.72, 0.025, 12, 32);
      lipGeo.rotateY(Math.PI / 2);
      const lipOuter = new THREE.Mesh(lipGeo, blueAnodizedRimMat);
      lipOuter.position.set(wheelWidth * 0.46, 0, 0);
      const lipInner = new THREE.Mesh(lipGeo, blueAnodizedRimMat);
      lipInner.position.set(-wheelWidth * 0.46, 0, 0);
      wg.add(lipOuter, lipInner);

      // 5. Center Metallic Blue Hub
      const centerHubGeo = new THREE.CylinderGeometry(0.14, 0.14, wheelWidth * 1.05, 20);
      centerHubGeo.rotateZ(Math.PI / 2);
      const centerHub = new THREE.Mesh(centerHubGeo, blueAnodizedRimMat);
      wg.add(centerHub);

      // 6. Silver Center Phillips-Head Retaining Screw (Visible in Photo 1 & 2!)
      const screwHeadGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16);
      screwHeadGeo.rotateZ(Math.PI / 2);
      const screwHead = new THREE.Mesh(screwHeadGeo, silverMetalMat);
      screwHead.position.set(wheelWidth * 0.54, 0, 0);
      // Cross recess for Phillips screw
      const crossGeo = new THREE.BoxGeometry(0.02, 0.06, 0.015);
      const cross1 = new THREE.Mesh(crossGeo, blackPlasticMat);
      cross1.position.set(wheelWidth * 0.556, 0, 0);
      const cross2 = new THREE.Mesh(crossGeo, blackPlasticMat);
      cross2.position.set(wheelWidth * 0.556, 0, 0);
      cross2.rotation.x = Math.PI / 2;
      wg.add(screwHead, cross1, cross2);

      // 7. 10 Radiating Metallic Blue Spokes (Exact match to Photo 1 & 2!)
      const spokeCount = 10;
      const spokeLength = wheelRadius * 0.62;
      const spokeGeo = new THREE.BoxGeometry(wheelWidth * 0.88, 0.032, spokeLength);
      spokeGeo.translate(0, 0, spokeLength / 2);

      for (let s = 0; s < spokeCount; s++) {
        const spokeAngle = (s / spokeCount) * Math.PI * 2;
        const spoke = new THREE.Mesh(spokeGeo, blueAnodizedRimMat);
        spoke.rotation.x = spokeAngle;
        wg.add(spoke);
      }

      return wg;
    };

    // Left Wheel Group
    this.leftWheelGroup = buildTenSpokeWheel();
    this.leftWheelGroup.name = 'Left_Drive_Wheel';
    this.leftWheelGroup.position.set(-1.42, 0.55, 0);
    this.root.add(this.leftWheelGroup);

    this.registerPart({
      id: 'left_wheel',
      nameVi: 'Bánh Xe Trái Vành Xanh Dương 10 Chấu & Lốp Gai Địa Hình',
      nameEn: 'Left Drive Wheel, 10-Spoke Metallic Blue Rim & Knobby Tire',
      category: 'drive',
      realPhotoUrl: '/assets/aistudio/image_595ee2bf.png',
      realPhotoLabelVi: 'Cận cảnh thực tế bánh xe vành nhôm xanh dương 10 chấu & lốp gai',
      realPhotoLabelEn: 'Real close-up of 10-spoke metallic blue rim & knobby tire',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_595ee2bf.png',
          captionVi: 'Ảnh thực tế vành hợp kim xanh dương 10 chấu & lốp gai bám đường',
          captionEn: 'Close-up of 10-spoke blue alloy rim & off-road knobby tire',
        },
        {
          url: '/assets/aistudio/WIN_20261029_10_29_15_Pro_4bbf7b13.jpg',
          captionVi: 'Bánh xe lắp hoàn chỉnh trên khung robot JetBot',
          captionEn: 'Wheel mounted on the assembled JetBot robot chassis',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#14 Bánh xe đường kính 65mm)',
          captionEn: 'Kit diagram (#14 65mm blue-rim off-road wheel)',
        },
      ],
      specsTable: [
        { labelVi: 'Vành bánh xe', labelEn: 'Wheel Rim', val: 'Hợp kim nhôm xi mạ xanh dương bóng 10 chấu' },
        { labelVi: 'Lốp cao su', labelEn: 'Rubber Tire', val: 'Cao su đúc rãnh gai sâu địa hình chống trượt' },
        { labelVi: 'Kích thước bánh', labelEn: 'Wheel Dimensions', val: 'Đường kính 65 mm x Bề rộng bản lốp 26 mm' },
        { labelVi: 'Khóa trục truyền động', labelEn: 'Axle Coupler', val: 'Khớp nối lục giác đồng M4 + ốc vít bạc tâm' },
      ],
      specVi: 'Lốp cao su gai địa hình sâu bám đường cao, vành nhôm xi mạ xanh dương bóng 10 chấu thể thao, ốc vít bạc trung tâm siết trục đồng lục giác M4.',
      specEn: 'High-traction knobby rubber tire, 10-spoke metallic blue anodized sports rim, and silver center retaining screw locking onto brass M4 coupler.',
      meshGroup: this.leftWheelGroup,
      initialLocalPos: this.leftWheelGroup.position.clone(),
      explodedOffset: new THREE.Vector3(-0.85, 0, 0),
    });

    // Right Wheel Group
    this.rightWheelGroup = buildTenSpokeWheel();
    this.rightWheelGroup.name = 'Right_Drive_Wheel';
    this.rightWheelGroup.position.set(1.42, 0.55, 0);
    this.root.add(this.rightWheelGroup);

    this.registerPart({
      id: 'right_wheel',
      nameVi: 'Bánh Xe Phải Vành Xanh Dương 10 Chấu & Lốp Gai Địa Hình',
      nameEn: 'Right Drive Wheel, 10-Spoke Metallic Blue Rim & Knobby Tire',
      category: 'drive',
      realPhotoUrl: '/assets/aistudio/image_595ee2bf.png',
      realPhotoLabelVi: 'Cận cảnh thực tế bánh xe vành nhôm xanh dương 10 chấu & lốp gai',
      realPhotoLabelEn: 'Real close-up of 10-spoke metallic blue rim & knobby tire',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_595ee2bf.png',
          captionVi: 'Ảnh thực tế vành hợp kim xanh dương 10 chấu & lốp gai bám đường',
          captionEn: 'Close-up of 10-spoke blue alloy rim & off-road knobby tire',
        },
        {
          url: '/assets/aistudio/WIN_20261029_10_29_15_Pro_4bbf7b13.jpg',
          captionVi: 'Bánh xe lắp hoàn chỉnh trên khung robot JetBot',
          captionEn: 'Wheel mounted on the assembled JetBot robot chassis',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#14 Bánh xe đường kính 65mm)',
          captionEn: 'Kit diagram (#14 65mm blue-rim off-road wheel)',
        },
      ],
      specsTable: [
        { labelVi: 'Vành bánh xe', labelEn: 'Wheel Rim', val: 'Hợp kim nhôm xi mạ xanh dương bóng 10 chấu' },
        { labelVi: 'Lốp cao su', labelEn: 'Rubber Tire', val: 'Cao su đúc rãnh gai sâu địa hình chống trượt' },
        { labelVi: 'Kích thước bánh', labelEn: 'Wheel Dimensions', val: 'Đường kính 65 mm x Bề rộng bản lốp 26 mm' },
        { labelVi: 'Khóa trục truyền động', labelEn: 'Axle Coupler', val: 'Khớp nối lục giác đồng M4 + ốc vít bạc tâm' },
      ],
      specVi: 'Lốp cao su gai địa hình sâu bám đường cao, vành nhôm xi mạ xanh dương bóng 10 chấu thể thao, ốc vít bạc trung tâm siết trục đồng lục giác M4.',
      specEn: 'High-traction knobby rubber tire, 10-spoke metallic blue anodized sports rim, and silver center retaining screw locking onto brass M4 coupler.',
      meshGroup: this.rightWheelGroup,
      initialLocalPos: this.rightWheelGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0.85, 0, 0),
    });

    // ==========================================
    // DC GEARED MOTORS (Left & Right)
    // ==========================================
    const motorsGroup = new THREE.Group();
    motorsGroup.name = 'DC_Geared_Motors';
    const motorBoxGeo = new THREE.BoxGeometry(0.35, 0.35, 0.70);
    const motorShaftGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.35, 12);
    motorShaftGeo.rotateZ(Math.PI / 2);

    const leftMotor = new THREE.Mesh(motorBoxGeo, blackPlasticMat);
    leftMotor.position.set(-0.95, 0.45, 0);
    const leftShaft = new THREE.Mesh(motorShaftGeo, silverMetalMat);
    leftShaft.position.set(-1.18, 0.45, 0);
    motorsGroup.add(leftMotor, leftShaft);

    const rightMotor = new THREE.Mesh(motorBoxGeo, blackPlasticMat);
    rightMotor.position.set(0.95, 0.45, 0);
    const rightShaft = new THREE.Mesh(motorShaftGeo, silverMetalMat);
    rightShaft.position.set(1.18, 0.45, 0);
    motorsGroup.add(rightMotor, rightShaft);

    this.root.add(motorsGroup);

    this.registerPart({
      id: 'dc_motors',
      nameVi: 'Cặp Động Cơ Giảm Tốc DC 1:48 Kim Loại Kèm Encoder',
      nameEn: 'Dual 1:48 All-Metal DC Gearmotors with Encoders',
      category: 'drive',
      realPhotoUrl: '/assets/aistudio/image_c006c28a.png',
      realPhotoLabelVi: 'Ảnh thực tế cặp động cơ DC vỏ bạc kèm mạch encoder sáng đèn dưới gầm',
      realPhotoLabelEn: 'Underside close-up of dual brushed silver DC gearmotors with green encoder LEDs',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_c006c28a.png',
          captionVi: 'Ảnh thực tế cặp mô-tơ giảm tốc gắn dưới khung gầm xanh',
          captionEn: 'Real underside view of twin gearmotors mounted under green chassis',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#7 Động cơ giảm tốc kim loại kèm cáp encoder)',
          captionEn: 'Kit diagram (#7 Metal DC gearmotor with encoder cable)',
        },
      ],
      specsTable: [
        { labelVi: 'Tỉ số truyền bánh răng', labelEn: 'Gear Ratio', val: '1:48 Full Metal Gearbox chống mòn' },
        { labelVi: 'Điện áp định mức', labelEn: 'Rated Voltage', val: '6.0 V - 12.0 V DC' },
        { labelVi: 'Mô-men xoắn', labelEn: 'Output Torque', val: '0.8 kg.cm @ 6V (Đỉnh 1.5 kg.cm)' },
        { labelVi: 'Encoder phản hồi', labelEn: 'Encoder Feedback', val: 'Cảm biến quang 2 kênh AB 13 xung/vòng' },
      ],
      specVi: 'Hộp số bánh răng thép tôi tỉ số 1:48, mô-men xoắn 0.8 kg.cm @ 6V, tích hợp đĩa mã hóa encoder quang học đo vận tốc.',
      specEn: 'Precision 1:48 metal gearbox, 0.8 kg.cm torque @ 6V with dual optical quadrature wheel encoders.',
      meshGroup: motorsGroup,
      initialLocalPos: motorsGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, -0.25, 0),
    });

    // ==========================================
    // LI-ION BATTERY POWER PACK (Under Carrier Deck)
    // Matches User Request: "cục pin của nó là màu xanh, chi tiết hơn nữa"
    // Industrial Cobalt Blue PVC heat-shrink wrap, crisp silkscreen specs, 3 visible 18650 cell contours,
    // amber Kapton tape bands, terminal barley paper gaskets, nickel busbars, BMS board with LED,
    // 16AWG red/black silicone power leads with XT60 connector, and 4-wire JST-XH balance lead.
    // ==========================================
    const batteryGroup = new THREE.Group();
    batteryGroup.name = 'Battery_Pack';

    // 1. Triple-Cell Internal 18650 Battery Array in Cobalt Blue Heat-Shrink
    const cellRadius = 0.136;
    const cellLength = 1.15;
    const cellGeo = new THREE.CylinderGeometry(cellRadius, cellRadius, cellLength, 28);
    cellGeo.rotateX(Math.PI / 2);

    const cellOffsets = [-0.25, 0, 0.25];
    cellOffsets.forEach((cx) => {
      const cellMesh = new THREE.Mesh(cellGeo, batteryBlueWrapMat);
      cellMesh.position.set(cx, 0, 0);
      cellMesh.castShadow = true;
      batteryGroup.add(cellMesh);
    });

    // 2. Contoured Blue Heat-Shrink Outer Enclosure & Silkscreen Body
    const blueCasingGeo = new THREE.BoxGeometry(0.80, 0.276, 1.14);
    const blueCasing = new THREE.Mesh(blueCasingGeo, batteryBlueWrapMat);
    blueCasing.position.set(0, 0, 0);
    blueCasing.castShadow = true;
    batteryGroup.add(blueCasing);

    // 3. Barley Paper Gaskets & Nickel Spot-Weld Busbars on Terminal Ends
    cellOffsets.forEach((cx) => {
      // Circular terminal insulator ring (barley paper)
      const ringGeo = new THREE.RingGeometry(0.045, 0.11, 16);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide });
      const ringFront = new THREE.Mesh(ringGeo, ringMat);
      ringFront.position.set(cx, 0, 0.574);
      const ringRear = new THREE.Mesh(ringGeo, ringMat);
      ringRear.position.set(cx, 0, -0.574);
      batteryGroup.add(ringFront, ringRear);

      // Nickel-plated positive / negative terminal button
      const termGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.015, 16);
      termGeo.rotateX(Math.PI / 2);
      const termFront = new THREE.Mesh(termGeo, silverMetalMat);
      termFront.position.set(cx, 0, 0.578);
      const termRear = new THREE.Mesh(termGeo, silverMetalMat);
      termRear.position.set(cx, 0, -0.578);
      batteryGroup.add(termFront, termRear);
    });

    // Nickel interconnect busbar strip connecting cells 1-2 and 2-3 in series
    const busbarGeo = new THREE.BoxGeometry(0.28, 0.015, 0.06);
    const busbar1 = new THREE.Mesh(busbarGeo, silverMetalMat);
    busbar1.position.set(-0.125, 0, 0.58);
    const busbar2 = new THREE.Mesh(busbarGeo, silverMetalMat);
    busbar2.position.set(0.125, 0, -0.58);
    batteryGroup.add(busbar1, busbar2);

    // 4. Semi-Translucent Amber / Gold Kapton Tape Bands (Authentic RC / Drone hobby detail)
    const kaptonGeo = new THREE.BoxGeometry(0.812, 0.282, 0.14);
    const kaptonFront = new THREE.Mesh(kaptonGeo, kaptonTapeMat);
    kaptonFront.position.set(0, 0, 0.32);
    const kaptonRear = new THREE.Mesh(kaptonGeo, kaptonTapeMat);
    kaptonRear.position.set(0, 0, -0.32);
    batteryGroup.add(kaptonFront, kaptonRear);

    // 5. Embedded Smart BMS (Battery Management System) Board with Active Green LED
    const bmsPcbGeo = new THREE.BoxGeometry(0.72, 0.035, 0.12);
    const bmsPcbMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
    const bmsPcb = new THREE.Mesh(bmsPcbGeo, bmsPcbMat);
    bmsPcb.position.set(0, 0.145, 0.42);
    // Miniature surface-mount MOSFET switches
    for (let m = -0.22; m <= 0.22; m += 0.14) {
      const mosfet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.06), blackPlasticMat);
      mosfet.position.set(m, 0.165, 0.42);
      batteryGroup.add(mosfet);
    }
    // Active glowing green BMS power status LED
    const bmsLed = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.015, 0.022), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    bmsLed.position.set(0.28, 0.165, 0.42);
    batteryGroup.add(bmsPcb, bmsLed);

    // 6. Heavy-Duty Flexible Silicone Power Leads (16AWG Red (+) & Black (-))
    // Positive Red Lead
    const redWireCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(-0.16, 0.10, 0.48),
      new THREE.Vector3(-0.24, 0.18, 0.58),
      new THREE.Vector3(-0.28, 0.20, 0.35),
      new THREE.Vector3(-0.22, 0.18, 0.15)
    );
    const redWireGeo = new THREE.TubeGeometry(redWireCurve, 16, 0.022, 8, false);
    const redWire = new THREE.Mesh(redWireGeo, new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.55,
      metalness: 0.08,
    }));
    batteryGroup.add(redWire);

    // Negative Black Lead
    const blkWireCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0.16, 0.10, 0.48),
      new THREE.Vector3(0.24, 0.18, 0.58),
      new THREE.Vector3(0.20, 0.20, 0.35),
      new THREE.Vector3(0.12, 0.18, 0.15)
    );
    const blkWireGeo = new THREE.TubeGeometry(blkWireCurve, 16, 0.022, 8, false);
    const blkWire = new THREE.Mesh(blkWireGeo, new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.55,
      metalness: 0.08,
    }));
    batteryGroup.add(blkWire);

    // High-Temperature Nylon Yellow XT60 Power Connector
    const xt60HousingGeo = new THREE.BoxGeometry(0.14, 0.10, 0.18);
    const xt60Mat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.35,
      metalness: 0.15,
    });
    const xt60Housing = new THREE.Mesh(xt60HousingGeo, xt60Mat);
    xt60Housing.position.set(-0.05, 0.18, 0.12);
    // Gold contact bullet pins inside XT60
    const goldPinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.06, 10);
    goldPinGeo.rotateX(Math.PI / 2);
    const gpin1 = new THREE.Mesh(goldPinGeo, brassStandoffMat);
    gpin1.position.set(-0.08, 0.18, 0.20);
    const gpin2 = new THREE.Mesh(goldPinGeo, brassStandoffMat);
    gpin2.position.set(-0.02, 0.18, 0.20);
    batteryGroup.add(xt60Housing, gpin1, gpin2);

    // 7. Multi-Wire 4-Pin JST-XH Balance Charging Cable (Red, Yellow, Blue, Black 24AWG)
    const balanceWireColors = [0xef4444, 0xeab308, 0x38bdf8, 0x18181b];
    balanceWireColors.forEach((bwc, bidx) => {
      const bCurve = new THREE.CubicBezierCurve3(
        new THREE.Vector3(0.36, 0.04 + bidx * 0.015, 0.44),
        new THREE.Vector3(0.42, 0.04 + bidx * 0.015, 0.28),
        new THREE.Vector3(0.44, 0.05 + bidx * 0.015, 0.05),
        new THREE.Vector3(0.42, 0.08 + bidx * 0.015, -0.12)
      );
      const bGeo = new THREE.TubeGeometry(bCurve, 12, 0.008, 6, false);
      const bWire = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ color: bwc, roughness: 0.5 }));
      batteryGroup.add(bWire);
    });

    // White Molded 4-Pin JST-XH Balance Connector Plug
    const balancePlug = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.14), whitePlasticMat);
    balancePlug.position.set(0.42, 0.10, -0.16);
    batteryGroup.add(balancePlug);

    // 8. Dual Black Aluminum Battery Retention Straps with Silver M2.5 Hex Screws
    const strapGeo = new THREE.BoxGeometry(0.825, 0.29, 0.075);
    const strapMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.4,
      metalness: 0.8,
    });
    const strapFront = new THREE.Mesh(strapGeo, strapMat);
    strapFront.position.set(0, 0, 0.32);
    const strapRear = new THREE.Mesh(strapGeo, strapMat);
    strapRear.position.set(0, 0, -0.32);
    batteryGroup.add(strapFront, strapRear);

    // Silver socket head screws on straps
    [-0.38, 0.38].forEach((sx) => {
      [0.32, -0.32].forEach((sz) => {
        const sScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.04, 10), silverMetalMat);
        sScrew.position.set(sx, 0.15, sz);
        batteryGroup.add(sScrew);
      });
    });

    // Positioned in the main chassis body (between green chassis Y=0.485 and black carrier deck Y=0.78)
    batteryGroup.position.set(0, 0.62, -0.04);
    this.root.add(batteryGroup);

    this.registerPart({
      id: 'battery_pack',
      nameVi: 'Khối Pin Nguồn 3S Li-ion Xanh Dương 12.6V Cao Cấp (Cobalt Blue Pack)',
      nameEn: 'Cobalt Blue 3S Li-ion 12.6V High-Discharge Battery Pack',
      category: 'power',
      realPhotoUrl: '/assets/aistudio/image_674fd945.png',
      realPhotoLabelVi: 'Cụm khay cấp nguồn 3S 18650 trên bo mạch mở rộng & cổng sạc 12.6V',
      realPhotoLabelEn: '3S 18650 battery power stage & 12.6V charging input on expansion board',
      galleryPhotos: [
        {
          url: '/assets/aistudio/image_674fd945.png',
          captionVi: 'Mạch quản lý nguồn 12.6V, công tắc nguồn & màn hình báo áp pin',
          captionEn: '12.6V battery management circuit, power switch & voltage OLED',
        },
        {
          url: '/assets/aistudio/image_3c91e4ba.png',
          captionVi: 'Sơ đồ linh kiện (#5 Khay pin 3 cell 18650 & #19 Sạc 12.6V)',
          captionEn: 'Kit diagram (#5 Triple 18650 battery bay & #19 12.6V charger)',
        },
        {
          url: '/assets/aistudio/image_9e7ce9d1.png',
          captionVi: 'Vị trí khối pin lắp gọn bên dưới sàn linh kiện robot',
          captionEn: 'Battery compartment mounted beneath the carrier deck',
        },
      ],
      specsTable: [
        { labelVi: 'Cấu hình cell pin', labelEn: 'Cell Configuration', val: '3S1P (3 cell 18650 mắc nối tiếp, bọc PVC xanh dương)' },
        { labelVi: 'Điện áp danh định', labelEn: 'Nominal Voltage', val: '11.1 V (Đầy tải 12.6 V DC)' },
        { labelVi: 'Dung lượng & Năng lượng', labelEn: 'Capacity & Energy', val: '2600 mAh / 28.86 Wh dòng xả cao 15A' },
        { labelVi: 'Mạch bảo vệ BMS', labelEn: 'Battery Management (BMS)', val: 'Tích hợp bảo vệ quá nạp/quá xả/chập tải kèm LED báo' },
        { labelVi: 'Chuẩn dây & Đầu cắm', labelEn: 'Power Leads & Connectors', val: 'Dây silicon chịu nhiệt 16AWG + Jack XT60 & JST-XH 4P' },
      ],
      specVi: 'Khối pin 3S 18650 bọc màng co nhiệt xanh dương công nghiệp (Cobalt Blue PVC), in thông số 11.1V-12.6V 2600mAh 28.86Wh, dán băng dính Kapton vàng cách nhiệt, mạch BMS bảo vệ cân bằng cell kèm LED báo, dây nguồn silicon 16AWG đỏ/đen nối giắc XT60 và giắc sạc cân bằng 4-pin JST-XH.',
      specEn: 'Industrial cobalt blue PVC heat-shrink 3S 18650 Li-ion battery pack, silkscreened 11.1V-12.6V 2600mAh (28.86Wh), amber Kapton insulation, integrated BMS with status LED, 16AWG silicone leads with XT60 connector, and 4-pin JST-XH balance lead.',
      meshGroup: batteryGroup,
      initialLocalPos: batteryGroup.position.clone(),
      explodedOffset: new THREE.Vector3(0, 0.12, -0.45),
    });

    // Realistic Contact shadow beneath the robot
    const shadowGeo = new THREE.PlaneGeometry(4.4, 4.4);
    const shadowTexture = this.createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.02;
    this.root.add(shadowMesh);
  }

  /**
   * Helper: Circular chassis shape with rectangular wheel cutouts
   */
  private createCircularDeckShape(radius: number, wheelInnerX: number, wheelHalfZ: number): THREE.Shape {
    const shape = new THREE.Shape();
    const angleFrontRight = Math.asin(wheelHalfZ / radius);
    const angleFrontLeft = Math.PI - angleFrontRight;
    const angleRearLeft = Math.PI + angleFrontRight;
    const angleRearRight = Math.PI * 2 - angleFrontRight;

    shape.moveTo(wheelInnerX, wheelHalfZ);
    shape.absarc(0, 0, radius, angleFrontRight, angleFrontLeft, false);
    shape.lineTo(-wheelInnerX, wheelHalfZ);
    shape.lineTo(-wheelInnerX, -wheelHalfZ);
    shape.absarc(0, 0, radius, angleRearLeft, angleRearRight, false);
    shape.lineTo(wheelInnerX, -wheelHalfZ);
    shape.lineTo(wheelInnerX, wheelHalfZ);

    return shape;
  }

  /**
   * Helper: Rounded rectangular chassis shape
   */
  private createRoundedRectShape(width: number, length: number, radius: number): THREE.Shape {
    const shape = new THREE.Shape();
    const x = -width / 2;
    const y = -length / 2;
    const w = width;
    const h = length;
    const r = Math.min(radius, w / 2, h / 2);

    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);

    return shape;
  }

  /**
   * Procedural High-Detail Matte Black Expansion PCB Carrier Texture
   * Matches physical JetBot photos: white silkscreen, copper routing traces,
   * gold standoff pads, and port labels.
   */
  private createBlackExpansionDeckTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    // Matte black FR-4 PCB solder mask background
    ctx.fillStyle = '#141416';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle etched copper ground hatch pattern
    ctx.strokeStyle = '#1e1e24';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 1024; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    // Etched copper routing tracks
    ctx.strokeStyle = '#2d2d35';
    ctx.lineWidth = 3.0;
    const traces = [
      [80, 200, 180, 200, 240, 260, 240, 500],
      [80, 320, 160, 320, 220, 380, 220, 700],
      [80, 480, 200, 480, 280, 560, 280, 850],
      [860, 240, 780, 240, 720, 300, 720, 800],
      [860, 520, 760, 520, 700, 580, 700, 920],
      [360, 850, 420, 850, 460, 890, 560, 890],
    ];
    traces.forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let p = 2; p < pts.length; p += 2) {
        ctx.lineTo(pts[p], pts[p + 1]);
      }
      ctx.stroke();
    });

    // Gold / copper SMD test points & via pads
    ctx.fillStyle = '#d97706';
    for (let vx = 140; vx <= 880; vx += 110) {
      for (let vy = 120; vy <= 900; vy += 130) {
        ctx.beginPath();
        ctx.arc(vx + ((vy * 7) % 40) - 20, vy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Gold ground ring washers around the 4 M3 brass standoff mounting holes
    const standoffs = [
      [-0.68, -0.75],
      [0.68, -0.75],
      [-0.68, 0.68],
      [0.68, 0.68],
    ];
    standoffs.forEach(([sx, sz]) => {
      const cx = (sx / 1.62 + 0.5) * 1024;
      const cy = (sz / 1.84 + 0.5) * 1024;

      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.fillStyle = '#ca8a04';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fillStyle = '#eab308';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#09090b';
      ctx.fill();
    });

    // Crisp White Silkscreen Annotations & Component Markings
    ctx.fillStyle = '#f4f4f5';
    ctx.textAlign = 'left';

    // Left Edge Peripheral Markings
    ctx.font = 'bold 15px monospace';
    ctx.fillText('JST-XH BATT 3S', 45, 175);
    ctx.fillText('11.1V - 12.6V', 45, 195);
    ctx.fillText('SENSOR/I2C', 45, 290);
    ctx.fillText('3-PIN 5V/GND', 45, 310);

    // Rear Edge Markings (Matching Photo 3)
    ctx.font = 'bold 16px monospace';
    ctx.fillText('A1 PWR // 12.6V DC IN', 680, 880);
    ctx.font = 'bold 16px monospace';
    ctx.fillText('PWR [ON / OFF]', 80, 880);
    ctx.fillText('OLED 0.91" I2C', 420, 720);

    // Center Silkscreen
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('JETBOT AI ROBOTICS PLATFORM', 512, 100);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#a1a1aa';
    ctx.fillText('EXPANSION & MOTOR CARRIER DECK REV 2.4', 512, 125);
    ctx.fillText('WAVESHARE / NVIDIA JETSON NANO COMPATIBLE', 512, 145);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    return texture;
  }

  /**
   * Procedural Waveshare "Ws" logo texture for USB port side badge (Photo 1)
   */
  private createWaveshareLogoTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('W', 50, 58);
    ctx.font = 'bold 36px sans-serif';
    ctx.fillText('s', 86, 52);
    ctx.font = 'bold 14px monospace';
    ctx.fillText('Waveshare', 64, 94);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private registerPart(part: JetBotPartInfo) {
    this.parts.push(part);
    part.meshGroup.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData = { partId: part.id, partNameVi: part.nameVi, partNameEn: part.nameEn };
      }
    });
  }

  /**
   * Exploded view interpolation (0.0 to 1.0)
   */
  public setExploded(factor: number) {
    const t = Math.max(0, Math.min(1, factor));
    this.parts.forEach((part) => {
      part.meshGroup.position.lerpVectors(
        part.initialLocalPos,
        part.initialLocalPos.clone().add(part.explodedOffset.clone().multiplyScalar(t)),
        1.0
      );
    });
  }

  /**
   * Tick animation for wheels and RPLIDAR rotation
   */
  public update(delta: number, speedL: number = 0, speedR: number = 0) {
    this.wheelRotationL += speedL * delta * 12;
    this.wheelRotationR += speedR * delta * 12;

    if (this.leftWheelGroup) {
      this.leftWheelGroup.rotation.x = this.wheelRotationL;
    }
    if (this.rightWheelGroup) {
      this.rightWheelGroup.rotation.x = this.wheelRotationR;
    }

    const spinSpeed = 16.0;
    this.lidarAngle += delta * spinSpeed;

    if (this.lidarTurret) {
      this.lidarTurret.rotation.y = this.lidarAngle;
    }

    if (this.lidarPulley) {
      this.lidarPulley.rotation.y = this.lidarAngle * 2.8;
    }
  }

  public updateOledDisplay(line1: string, line2: string, line3: string) {
    if (!this.oledCtx) return;
    const ctx = this.oledCtx;
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, 0, 256, 64);

    // Neon cyan OLED pixels
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('JETBOT-ROS v4.2', 12, 18);

    ctx.font = '13px monospace';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText(line1, 12, 34);
    ctx.fillText(line2, 12, 48);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(line3, 160, 18);

    // Battery icon
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(230, 8, 18, 10);
    ctx.fillRect(248, 11, 2, 4);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(232, 10, 11, 6);

    this.oledCanvasTexture.needsUpdate = true;
  }

  /**
   * Procedural RPLIDAR Cap texture with authentic "RPLIDAR" label
   */
  private createRplidarCapTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#1c1c1f';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 256, 230, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 200, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#141416';
    ctx.beginPath();
    ctx.arc(256, 256, 175, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(Math.PI);
    ctx.fillStyle = '#e4e4e7';
    ctx.font = '900 48px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.letterSpacing = '5px';
    ctx.fillText('RPLIDAR', 0, 0);

    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 16px monospace';
    ctx.letterSpacing = '3px';
    ctx.fillText('SLAMTEC // A1M8', 0, 42);
    ctx.restore();

    const drawHole = (x: number, y: number, r: number) => {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3f3f46';
      ctx.lineWidth = 2;
      ctx.stroke();
    };

    drawHole(150, 160, 18);
    drawHole(360, 160, 18);
    drawHole(360, 360, 16);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    return texture;
  }

  /**
   * Procedural CSI Flexible Flat Cable (FFC Ribbon Cable) texture
   */
  private createRibbonCableTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 256, 512);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    for (let x = 16; x < 240; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 256, 35);
    ctx.fillRect(0, 480, 256, 32);

    ctx.save();
    ctx.translate(140, 256);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AWM 20706 105C 60V VW-1', 0, 0);
    ctx.fillText('CSI HIGH SPEED BUS', 0, 22);
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    return texture;
  }

  /**
   * Procedural Knobby Off-road Tire Tread Texture
   */
  private createKnobbyTireTreadTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#ffffff';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(16, y + 4, 80, 20);
      ctx.fillRect(160, y + 4, 80, 20);
      ctx.fillRect(80, y + 18, 96, 12);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 6);
    return texture;
  }

  /**
   * Procedural Carrier PCB Texture
   */
  private createCarrierPcbTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 2.5;
    for (let i = 30; i < 480; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 30);
      ctx.lineTo(i, 200);
      ctx.lineTo(i + 30, 240);
      ctx.lineTo(i + 30, 480);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('12.6V PWR', 40, 60);
    ctx.fillText('LED ACT', 40, 100);
    ctx.fillText('RPLIDAR I/O', 280, 60);
    ctx.fillText('RESET', 420, 240);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    return texture;
  }

  private createContactShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createRadialGradient(128, 128, 30, 128, 128, 120);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.45)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  /**
   * Procedural High-Detail Cobalt Blue Li-ion 3S Battery Pack Texture
   * Matches user request: "cục pin của nó là màu xanh, chi tiết hơn nữa"
   */
  private createBlueBatteryPackTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // 1. Industrial Cobalt Blue Heat-Shrink Background
    ctx.fillStyle = '#1d4ed8'; // Vibrant cobalt blue
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle cell separation highlights & sheen
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0.0, 'rgba(30, 64, 175, 0.45)');
    grad.addColorStop(0.18, 'rgba(147, 197, 253, 0.25)');
    grad.addColorStop(0.33, 'rgba(15, 23, 42, 0.45)');
    grad.addColorStop(0.50, 'rgba(147, 197, 253, 0.25)');
    grad.addColorStop(0.66, 'rgba(15, 23, 42, 0.45)');
    grad.addColorStop(0.82, 'rgba(147, 197, 253, 0.25)');
    grad.addColorStop(1.0, 'rgba(30, 64, 175, 0.45)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Fine heat-shrink shrink lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < 512; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    // Top & Bottom heat-shrink pinch seams
    ctx.fillStyle = '#1e40af';
    ctx.fillRect(0, 0, 1024, 18);
    ctx.fillRect(0, 494, 1024, 18);

    // 2. High-Contrast Crisp White & Silver Silkscreen Labeling
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';

    // Battery Brand Header
    ctx.font = 'bold 32px monospace';
    ctx.fillText('JETBOT ROBOTICS // 3S RECHARGEABLE LI-ION', 512, 75);

    // Main Voltage & Capacity
    ctx.font = '900 64px system-ui, -apple-system, sans-serif';
    ctx.fillText('11.1V (12.6V MAX)  2600mAh', 512, 155);

    // Energy & Chemistry
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText('28.86Wh  •  HIGH-DISCHARGE 18650 3S1P PACK', 512, 205);

    // Charge level gauge bar
    const gaugeX = 262;
    const gaugeY = 245;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(gaugeX, gaugeY, 500, 36);
    ctx.fillRect(gaugeX + 500, gaugeY + 10, 12, 16);
    // 4 Green Battery Segments
    ctx.fillStyle = '#22c55e';
    for (let g = 0; g < 4; g++) {
      ctx.fillRect(gaugeX + 8 + g * 123, gaugeY + 6, 114, 24);
    }

    // Specs & Ratings
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CONTINUOUS DISCHARGE: 20A  |  BURST PEAK: 35A (13C)', 512, 330);
    ctx.font = '17px monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('BUILT-IN SMART BMS PROTECTION WITH CELL AUTO-BALANCING', 512, 365);

    // Polarity Badges
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ef4444'; // Red (+)
    ctx.fillRect(60, 410, 150, 45);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(' (+) POS ', 70, 442);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a'; // Black (-)
    ctx.fillRect(814, 410, 150, 45);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(' (-) NEG ', 954, 442);

    // Center Warning & Certifications
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('⚠ DO NOT CRUSH, HEAT, OR SHORT-CIRCUIT • CE • RoHS • KC', 512, 435);

    // Barcode & Serial Number
    ctx.fillStyle = '#ffffff';
    const barX = 360;
    const barY = 465;
    const barW = [4, 2, 6, 2, 4, 8, 2, 6, 4, 2, 8, 4, 6, 2, 4, 8, 2, 4, 6, 4];
    let curX = barX;
    barW.forEach((w) => {
      ctx.fillRect(curX, barY, w, 24);
      curX += w + 6;
    });
    ctx.font = '12px monospace';
    ctx.fillText('SN: JB-3S26-202610-A1', 512, 502);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 16;
    return texture;
  }
}
