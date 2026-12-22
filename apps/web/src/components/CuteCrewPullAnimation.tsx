import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface CuteCrewPullAnimationProps {
  cafeName?: string;
  offerLabel?: string;
  stampStatus?: string;
  codePreview?: string;
  compact?: boolean;
  /** Auto-replays continuously (default true). Set false for one-shot reveal after QR claim. */
  autoLoop?: boolean;
  /** Kept optional for API compatibility; Replay UI is intentionally omitted. */
  showReplay?: boolean;
  replayToken?: number;
  onComplete?: () => void;
  lottieData?: unknown;
  renderLottie?: (data: unknown, onDone: () => void) => React.ReactNode;
}

function createTwineTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#B89262';
  ctx.fillRect(0, 0, 128, 32);
  ctx.strokeStyle = '#E0C69E';
  ctx.lineWidth = 6;
  for (let x = -32; x < 160; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 32);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8F6A3F';
  ctx.lineWidth = 2.5;
  for (let x = -24; x < 160; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 32);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#C99B67';
  ctx.fillRect(0, 0, 128, 64);
  for (let y = 4; y < 64; y += 9) {
    ctx.strokeStyle = y % 18 === 4 ? 'rgba(130,86,44,0.35)' : 'rgba(235,204,162,0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(40, y + 2, 84, y - 2, 128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCardTexture(cafeName: string, offerLabel: string, codePreview: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 392;
  const ctx = c.getContext('2d')!;

  // Card background with rounded corner look
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle gold top header band
  ctx.fillStyle = '#F7F1E3';
  ctx.fillRect(0, 0, c.width, 94);
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 94);
  ctx.lineTo(c.width, 94);
  ctx.stroke();

  // Subtle outer hairline border
  ctx.strokeStyle = '#2A211C';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);

  // Cafe name
  ctx.fillStyle = '#6B6056';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const cleanCafe = cafeName.length > 22 ? `${cafeName.slice(0, 21)}…` : cafeName;
  ctx.fillText(cleanCafe, 38, 48);

  // Offer headline
  ctx.fillStyle = '#1F1A17';
  ctx.font = '600 76px "Fraunces", Georgia, serif';
  ctx.fillText(offerLabel.slice(0, 12), 38, 178);

  // Code
  ctx.fillStyle = '#6B6056';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(codePreview, 38, 252);

  // Dashed perforation line
  ctx.strokeStyle = '#D5CBB9';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(28, 304);
  ctx.lineTo(c.width - 28, 304);
  ctx.stroke();
  ctx.setLineDash([]);

  // Notched side punch semicircles
  ctx.fillStyle = '#FAF7F2';
  ctx.beginPath();
  ctx.arc(0, 304, 22, 0, Math.PI * 2);
  ctx.arc(c.width, 304, 22, 0, Math.PI * 2);
  ctx.fill();

  // Footer
  ctx.fillStyle = '#6B6056';
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SHOW AT BILLING COUNTER', 38, 348);

  // Crisp minimalist QR block on right
  const qx = 468;
  const qy = 122;
  const cell = 12;
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(qx - 10, qy - 10, 148, 148);
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 3;
  ctx.strokeRect(qx - 10, qy - 10, 148, 148);

  const drawFinder = (fx: number, fy: number) => {
    ctx.fillStyle = '#1F1A17';
    ctx.fillRect(fx, fy, cell * 3, cell * 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(fx + cell * 0.55, fy + cell * 0.55, cell * 1.9, cell * 1.9);
    ctx.fillStyle = '#1F1A17';
    ctx.fillRect(fx + cell, fy + cell, cell, cell);
  };
  drawFinder(qx, qy);
  drawFinder(qx + cell * 7.5, qy);
  drawFinder(qx, qy + cell * 7.5);
  ctx.fillStyle = '#1F1A17';
  const dots = [
    [4, 1], [5, 0], [5, 2], [4, 4], [5, 5], [6, 4], [7, 5],
    [1, 5], [2, 4], [3, 6], [5, 7], [6, 7], [8, 5], [9, 6],
    [4, 8], [5, 9], [7, 8], [8, 8], [9, 9], [6, 10], [8, 10],
  ];
  dots.forEach(([dx, dy]) => ctx.fillRect(qx + dx * cell, qy + dy * cell, cell - 1, cell - 1));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createStampTexture(offerLabel: string, stampStatus: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 172;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.fillStyle = 'rgba(250, 247, 242, 0.94)';
  ctx.fillRect(10, 10, c.width - 20, c.height - 20);

  ctx.strokeStyle = '#B58A42';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

  ctx.strokeStyle = '#B58A42';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(28, 28, c.width - 56, c.height - 56);
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#966F2F';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(offerLabel.slice(0, 10).toUpperCase(), c.width / 2, 72);

  ctx.fillStyle = '#2D6A4F';
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(stampStatus.toUpperCase(), c.width / 2, 118);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addCuteEyesAndCheeks(
  headGroup: THREE.Group,
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  eyeSpread: number,
  cheekColor = 0xe8a59c,
  radius = 0.044
) {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x201814, roughness: 0.12, metalness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({ color: cheekColor, roughness: 0.9, transparent: true, opacity: 0.55 });

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 12), eyeMat);
    eye.position.set(eyeX, eyeY, eyeZ + side * eyeSpread);
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.34, 8, 8), glintMat);
    glint.position.set(eyeX + radius * 0.65, eyeY + radius * 0.32, eyeZ + side * (eyeSpread + radius * 0.18));
    headGroup.add(glint);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.15, 10, 8), cheekMat);
    cheek.scale.set(0.5, 0.65, 1.0);
    cheek.position.set(eyeX - 0.03, eyeY - 0.075, eyeZ + side * (eyeSpread + 0.05));
    headGroup.add(cheek);
  });
}

function buildSpokedWheel(radius: number, width: number, woodMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 20), woodMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  wg.add(tire);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, width + 0.02, 12), darkMat);
  hub.rotation.x = Math.PI / 2;
  wg.add(hub);

  const spokeGeo = new THREE.BoxGeometry(radius * 1.7, radius * 0.13, width * 0.55);
  const spoke1 = new THREE.Mesh(spokeGeo, darkMat);
  const spoke2 = new THREE.Mesh(spokeGeo, darkMat);
  spoke2.rotation.z = Math.PI / 2;
  wg.add(spoke1, spoke2);
  return wg;
}

export const CuteCrewPullAnimation: React.FC<CuteCrewPullAnimationProps> = ({
  cafeName = 'Roast & Grain',
  offerLabel = '20% OFF',
  stampStatus = 'READY',
  codePreview = 'RGT-204',
  compact = false,
  autoLoop = true,
  onComplete,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(27, 2.8, 0.1, 40);
    camera.position.set(0, 1.18, 9.6);
    camera.lookAt(0.05, 0.62, 0);

    // Warm tabletop studio lighting
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0xe8dbc5, 1.25);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4e0, 1.55);
    key.position.set(3.5, 6.5, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 3.5;
    key.shadow.camera.bottom = -2.5;
    key.shadow.radius = 3.5;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xf6e4c4, 0.5);
    rim.position.set(-4, 2.8, -3.5);
    scene.add(rim);

    // Seamless invisible shadow floor (ZERO dividing line!)
    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 10),
      new THREE.ShadowMaterial({ color: 0x3b2f26, opacity: 0.14 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = 0;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Shared procedural textures & matte tactile materials
    const woodTex = createWoodTexture();
    const twineTex = createTwineTexture();
    const cardTex = createCardTexture(cafeName, offerLabel, codePreview);
    const stampTex = createStampTexture(offerLabel, stampStatus);

    const oakMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x7b5431, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xb58a42, roughness: 0.34, metalness: 0.65 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc76d59, roughness: 0.78 });
    const sageMat = new THREE.MeshStandardMaterial({ color: 0x5d8267, roughness: 0.82 });
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xf1d07b, roughness: 0.62 });
    const teddyMat = new THREE.MeshStandardMaterial({ color: 0xa87c59, roughness: 0.94 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf0dfc6, roughness: 0.9 });
    const kittenMat = new THREE.MeshStandardMaterial({ color: 0xe39b5d, roughness: 0.9 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xa5622e, roughness: 0.9 });
    const pupMat = new THREE.MeshStandardMaterial({ color: 0xdca060, roughness: 0.88 });
    const pupEarMat = new THREE.MeshStandardMaterial({ color: 0xb97b3e, roughness: 0.9 });
    const darkNoseMat = new THREE.MeshStandardMaterial({ color: 0x261d18, roughness: 0.25 });

    // Master procession group (moves smoothly together so rope & limbs stay 100% synced)
    const parade = new THREE.Group();
    scene.add(parade);

    const wheels: THREE.Group[] = [];

    // 1. WOODEN DUCK ON WHEELS (x = -3.85)
    const duckGroup = new THREE.Group();
    duckGroup.position.set(-3.85, 0, 0);
    parade.add(duckGroup);

    const duckBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.42), oakMat);
    duckBase.position.set(0, 0.2, 0);
    duckBase.castShadow = true;
    duckGroup.add(duckBase);

    [
      [-0.24, 0.14, 0.23],
      [0.24, 0.14, 0.23],
      [-0.24, 0.14, -0.23],
      [0.24, 0.14, -0.23],
    ].forEach(([wx, wy, wz]) => {
      const w = buildSpokedWheel(0.14, 0.06, oakMat, darkWoodMat);
      w.position.set(wx, wy, wz);
      duckGroup.add(w);
      wheels.push(w);
    });

    const duckBodyGroup = new THREE.Group();
    duckBodyGroup.position.set(0, 0.25, 0);
    duckGroup.add(duckBodyGroup);

    const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), duckMat);
    duckBody.scale.set(1.28, 0.86, 0.82);
    duckBody.position.set(-0.04, 0.18, 0);
    duckBody.castShadow = true;
    duckBodyGroup.add(duckBody);

    const duckTail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 12), duckMat);
    duckTail.rotation.z = 1.0;
    duckTail.position.set(-0.34, 0.26, 0);
    duckBodyGroup.add(duckTail);

    const duckHead = new THREE.Group();
    duckHead.position.set(0.2, 0.46, 0);
    duckBodyGroup.add(duckHead);

    const dHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 16), duckMat);
    dHeadMesh.castShadow = true;
    duckHead.add(dHeadMesh);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.19, 12), goldMat);
    beak.rotation.z = -Math.PI / 2;
    beak.scale.set(0.65, 1, 1.15);
    beak.position.set(0.23, -0.02, 0);
    duckHead.add(beak);
    addCuteEyesAndCheeks(duckHead, 0.15, 0.04, 0, 0.095, 0xe8a59c, 0.03);

    // 2. WOODEN PULL-ALONG GIFT CART (x = -2.72)
    const cartGroup = new THREE.Group();
    cartGroup.position.set(-2.72, 0, 0);
    parade.add(cartGroup);

    const cartBox = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.36, 0.56), oakMat);
    cartBox.position.set(0, 0.4, 0);
    cartBox.castShadow = true;
    cartGroup.add(cartBox);

    const giftBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.4), sageMat);
    giftBox.position.set(0, 0.74, 0);
    giftBox.castShadow = true;
    cartGroup.add(giftBox);

    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.07), goldMat);
    rib1.position.set(0, 0.74, 0);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.42), goldMat);
    rib2.position.set(0, 0.74, 0);
    const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 16), goldMat);
    bow1.position.set(-0.07, 0.94, 0);
    bow1.rotation.set(0.2, 0.2, 0.6);
    const bow2 = bow1.clone();
    bow2.position.x = 0.07;
    bow2.rotation.z = -0.6;
    cartGroup.add(rib1, rib2, bow1, bow2);

    [
      [-0.31, 0.18, 0.31],
      [0.31, 0.18, 0.31],
      [-0.31, 0.18, -0.31],
      [0.31, 0.18, -0.31],
    ].forEach(([wx, wy, wz]) => {
      const w = buildSpokedWheel(0.18, 0.07, oakMat, darkWoodMat);
      w.position.set(wx, wy, wz);
      cartGroup.add(w);
      wheels.push(w);
    });

    // 3. TEDDY BEAR CUB (x = -1.52) — fully parented joints!
    const teddy = new THREE.Group();
    teddy.position.set(-1.52, 0, 0);
    parade.add(teddy);

    const tTorso = new THREE.Group();
    tTorso.position.set(0, 0.48, 0);
    teddy.add(tTorso);

    const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), teddyMat);
    tBody.scale.set(0.95, 1.15, 0.9);
    tBody.castShadow = true;
    tTorso.add(tBody);

    const tBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), creamMat);
    tBelly.scale.set(0.55, 0.92, 0.85);
    tBelly.position.set(0.15, -0.02, 0);
    tTorso.add(tBelly);

    // Cozy knit brushed-gold scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.052, 10, 22), goldMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.25, 0);
    tTorso.add(scarf);
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.045, 0.09), goldMat);
    scarfTail.position.set(-0.24, 0.22, 0.14);
    scarfTail.rotation.z = 0.28;
    tTorso.add(scarfTail);

    // Teddy Legs (pivoted at hip joints!)
    const tLegs: THREE.Group[] = [];
    [-0.14, 0.14].forEach((zOff) => {
      const hip = new THREE.Group();
      hip.position.set(0, 0.26, zOff);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.12, 6, 12), teddyMat);
      leg.position.set(0, -0.14, 0);
      leg.castShadow = true;
      hip.add(leg);
      teddy.add(hip);
      tLegs.push(hip);
    });

    // Teddy Arms reaching forward holding rope (pivoted at shoulders!)
    const tArms: THREE.Group[] = [];
    [-0.22, 0.22].forEach((zOff) => {
      const sh = new THREE.Group();
      sh.position.set(0.08, 0.14, zOff);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.18, 6, 12), teddyMat);
      arm.rotation.z = -1.25;
      arm.position.set(0.13, -0.04, 0);
      arm.castShadow = true;
      sh.add(arm);
      tTorso.add(sh);
      tArms.push(sh);
    });

    // Teddy Head + parented ears (NEVER detach!)
    const tHead = new THREE.Group();
    tHead.position.set(0.02, 0.49, 0);
    tTorso.add(tHead);

    const tHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), teddyMat);
    tHeadMesh.castShadow = true;
    tHead.add(tHeadMesh);

    const tSnout = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), creamMat);
    tSnout.scale.set(0.95, 0.72, 1.05);
    tSnout.position.set(0.21, -0.05, 0);
    tHead.add(tSnout);

    const tNose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), darkNoseMat);
    tNose.position.set(0.31, -0.02, 0);
    tHead.add(tNose);

    [-0.19, 0.19].forEach((zOff) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), teddyMat);
      ear.position.set(-0.02, 0.22, zOff);
      ear.castShadow = true;
      const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), creamMat);
      earIn.position.set(0.04, 0.22, zOff);
      tHead.add(ear, earIn);
    });
    addCuteEyesAndCheeks(tHead, 0.23, 0.04, 0, 0.115, 0xe8a59c, 0.036);

    // 4. TABBY KITTEN (x = -0.45) — parented ears & swishing tail!
    const kitten = new THREE.Group();
    kitten.position.set(-0.45, 0, 0);
    parade.add(kitten);

    const kTorso = new THREE.Group();
    kTorso.position.set(0, 0.42, 0);
    kitten.add(kTorso);

    const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 16), kittenMat);
    kBody.scale.set(1.05, 1.05, 0.92);
    kBody.castShadow = true;
    kTorso.add(kBody);

    const kBelly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), creamMat);
    kBelly.scale.set(0.6, 0.85, 0.82);
    kBelly.position.set(0.13, -0.03, 0);
    kTorso.add(kBelly);

    // Kitten curved tail pivoted right inside hip!
    const kTailPivot = new THREE.Group();
    kTailPivot.position.set(-0.2, 0.05, 0);
    const kTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.16, 0.14, 0),
      new THREE.Vector3(-0.18, 0.34, 0),
    ]);
    const kTailMesh = new THREE.Mesh(new THREE.TubeGeometry(kTailCurve, 12, 0.042, 8, false), kittenMat);
    kTailMesh.castShadow = true;
    kTailPivot.add(kTailMesh);
    kTorso.add(kTailPivot);

    const kLegs: THREE.Group[] = [];
    [-0.12, 0.12].forEach((zOff) => {
      const hip = new THREE.Group();
      hip.position.set(0, 0.24, zOff);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 6, 10), kittenMat);
      leg.position.set(0, -0.12, 0);
      leg.castShadow = true;
      hip.add(leg);
      kitten.add(hip);
      kLegs.push(hip);
    });

    const kArms: THREE.Group[] = [];
    [-0.17, 0.17].forEach((zOff) => {
      const sh = new THREE.Group();
      sh.position.set(0.07, 0.11, zOff);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.15, 6, 10), kittenMat);
      arm.rotation.z = -1.3;
      arm.position.set(0.11, -0.02, 0);
      sh.add(arm);
      kTorso.add(sh);
      kArms.push(sh);
    });

    const kHead = new THREE.Group();
    kHead.position.set(0.04, 0.38, 0);
    kTorso.add(kHead);

    const kHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), kittenMat);
    kHeadMesh.scale.set(1.0, 0.92, 1.05);
    kHeadMesh.castShadow = true;
    kHead.add(kHeadMesh);

    // Forehead tabby stripes
    [-0.06, 0, 0.06].forEach((zOff) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.03), stripeMat);
      s.position.set(0.11, 0.19, zOff);
      kHead.add(s);
    });

    [-0.15, 0.15].forEach((zOff) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.16, 10), kittenMat);
      ear.position.set(-0.01, 0.24, zOff);
      ear.rotation.x = zOff < 0 ? 0.25 : -0.25;
      ear.castShadow = true;
      kHead.add(ear);
    });

    const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshStandardMaterial({ color: 0xc76d59 }));
    kNose.position.set(0.24, -0.02, 0);
    kHead.add(kNose);
    addCuteEyesAndCheeks(kHead, 0.21, 0.03, 0, 0.105, 0xe8a59c, 0.034);

    // 5. GOLDEN LABRADOR PUPPY (x = +0.72) — lead tugger!
    const pup = new THREE.Group();
    pup.position.set(0.72, 0, 0);
    parade.add(pup);

    const pTorso = new THREE.Group();
    pTorso.position.set(0, 0.43, 0);
    pup.add(pTorso);

    const pBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.3, 10, 18), pupMat);
    pBody.rotation.z = Math.PI / 2;
    pBody.castShadow = true;
    pTorso.add(pBody);

    // Terracotta collar + shiny gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.042, 10, 22), terracottaMat);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(0.2, 0.08, 0);
    pTorso.add(collar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), goldMat);
    bell.position.set(0.26, -0.09, 0);
    pTorso.add(bell);

    // Wagging curved tail pivoted inside rear hip!
    const pTailPivot = new THREE.Group();
    pTailPivot.position.set(-0.34, 0.09, 0);
    const pTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.14, 0.14, 0),
      new THREE.Vector3(-0.16, 0.32, 0),
    ]);
    const pTail = new THREE.Mesh(new THREE.TubeGeometry(pTailCurve, 12, 0.052, 8, false), pupMat);
    pTail.castShadow = true;
    pTailPivot.add(pTail);
    pTorso.add(pTailPivot);

    // 4 Walking puppy legs pivoted at shoulders/hips!
    const pLegs: THREE.Group[] = [];
    [
      [-0.2, 0.13],
      [-0.2, -0.13],
      [0.18, 0.13],
      [0.18, -0.13],
    ].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.31, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.16, 6, 10), pupMat);
      leg.position.set(0, -0.16, 0);
      leg.castShadow = true;
      hip.add(leg);
      pup.add(hip);
      pLegs.push(hip);
    });

    // Puppy Head + floppy ears pivoted right at temples!
    const pHead = new THREE.Group();
    pHead.position.set(0.32, 0.33, 0);
    pTorso.add(pHead);

    const pHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 18), pupMat);
    pHeadMesh.castShadow = true;
    pHead.add(pHeadMesh);

    const pMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), creamMat);
    pMuzzle.scale.set(1.05, 0.78, 0.96);
    pMuzzle.position.set(0.22, -0.06, 0);
    pHead.add(pMuzzle);

    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), darkNoseMat);
    pNose.position.set(0.35, -0.02, 0);
    pHead.add(pNose);

    const pEars: THREE.Group[] = [];
    [-0.24, 0.24].forEach((zOff) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(0.02, 0.13, zOff);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.19, 6, 10), pupEarMat);
      ear.scale.set(0.9, 1.0, 0.45);
      ear.position.set(-0.02, -0.14, zOff > 0 ? 0.02 : -0.02);
      ear.rotation.z = -0.18;
      ear.castShadow = true;
      earPivot.add(ear);
      pHead.add(earPivot);
      pEars.push(earPivot);
    });
    addCuteEyesAndCheeks(pHead, 0.23, 0.05, 0, 0.125, 0xe8a59c, 0.039);

    // 6. CONTINUOUS 3D BRAIDED TWINE ROPE (Duck -> Cart -> Teddy -> Cat -> Pup -> Card Eyelet)
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.68, 0.36, 0),
      new THREE.Vector3(-3.2, 0.34, 0),
      new THREE.Vector3(-2.22, 0.42, 0),
      new THREE.Vector3(-1.26, 0.56, 0),
      new THREE.Vector3(-0.2, 0.49, 0),
      new THREE.Vector3(0.94, 0.5, 0),
      new THREE.Vector3(1.48, 0.56, 0),
      new THREE.Vector3(1.88, 0.66, 0),
    ]);
    const ropeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ropeCurve, 64, 0.034, 8, false),
      new THREE.MeshStandardMaterial({ map: twineTex, roughness: 0.9 })
    );
    ropeMesh.castShadow = true;
    parade.add(ropeMesh);

    // 7. 3D PERFORATED REWARD PASS CARD (x = +2.85)
    const cardGroup = new THREE.Group();
    cardGroup.position.set(2.86, 0.68, 0);
    parade.add(cardGroup);

    const sideMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.8 });
    const frontMat = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.65 });
    const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.2, 0.065), [
      sideMat, sideMat, sideMat, sideMat, frontMat, sideMat,
    ]);
    cardMesh.castShadow = true;
    cardGroup.add(cardMesh);

    // Brass eyelet physically mounted on card's left edge
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 10, 18), goldMat);
    eyelet.position.set(-0.98, -0.02, 0);
    cardGroup.add(eyelet);

    // 3D Brushed-Gold Stamp Imprint (appears on slam!)
    const stampMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.26, 0.54),
      new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, opacity: 0 })
    );
    stampMesh.position.set(0.02, 0.02, 0.048);
    stampMesh.rotation.z = -0.1;
    cardGroup.add(stampMesh);

    // 18 3D Tumbling Confetti Chips
    const confettiColors = [0xb58a42, 0x2d6a4f, 0xc76d59, 0x1f1a17, 0xe6dfd3];
    const confettiChips: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
    }> = [];
    for (let i = 0; i < 18; i++) {
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.055, 0.014),
        new THREE.MeshStandardMaterial({ color: confettiColors[i % confettiColors.length], roughness: 0.6 })
      );
      chip.visible = false;
      cardGroup.add(chip);
      confettiChips.push({
        mesh: chip,
        vx: (Math.random() - 0.5) * 2.8,
        vy: 1.5 + Math.random() * 1.9,
        vz: (Math.random() - 0.5) * 1.2,
        rx: (Math.random() - 0.5) * 8,
        ry: (Math.random() - 0.5) * 8,
      });
    }

    // ResizeObserver for crisp responsive rendering
    const resize = () => {
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull camera slightly back on narrow mobile widths so whole crew fits comfortably
      camera.position.z = w < 460 ? 14.5 : w < 640 ? 11.4 : 9.4;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Animation loop state
    let rafId = 0;
    let startTime = performance.now();
    let firedComplete = false;
    let confettiLaunched = false;

    const resetConfetti = () => {
      confettiLaunched = false;
      confettiChips.forEach((c) => {
        c.mesh.visible = false;
        c.mesh.position.set(0, 0, 0.08);
      });
    };

    const renderFrame = (now: number) => {
      const cycleLen = autoLoop ? 5.6 : 3.4;
      let t = (now - startTime) / 1000;

      if (reducedMotion) {
        parade.position.x = 0;
        (stampMesh.material as THREE.MeshBasicMaterial).opacity = 1;
        stampMesh.scale.set(1, 1, 1);
        renderer.render(scene, camera);
        if (!firedComplete) {
          firedComplete = true;
          onComplete?.();
        }
        return;
      }

      if (autoLoop && t >= cycleLen) {
        startTime = now;
        t = 0;
        resetConfetti();
      } else if (!autoLoop && t >= cycleLen) {
        t = cycleLen;
        if (!firedComplete) {
          firedComplete = true;
          onComplete?.();
        }
      }

      // Phase timings: 0..2.1s trot in -> 2.1..2.5s stamp slam -> 2.5..4.6s hold -> 4.6..5.6s glide out
      let paradeX = 0;
      let isWalking = false;
      if (t < 2.1) {
        const p = t / 2.1;
        // EaseOutBack overshoot spring stop!
        const c1 = 1.15;
        const c3 = c1 + 1;
        const eased = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
        paradeX = -7.8 + 7.8 * eased;
        isWalking = true;
      } else if (autoLoop && t > 4.65) {
        const p = (t - 4.65) / 0.95;
        paradeX = 8.4 * (p * p);
        isWalking = true;
      }

      parade.position.x = paradeX;

      // Natural walk cycle — every part rotates cleanly around its parent joint!
      const walkFreq = 12.5;
      const walkAmp = isWalking ? 1 : 0.12;
      const phase = t * walkFreq;

      wheels.forEach((w) => {
        if (isWalking) w.rotation.z -= 0.14;
      });

      duckBodyGroup.position.y = 0.25 + Math.abs(Math.sin(phase * 0.9)) * 0.03 * walkAmp;
      tTorso.position.y = 0.48 + Math.abs(Math.sin(phase)) * 0.055 * walkAmp;
      kTorso.position.y = 0.42 + Math.abs(Math.sin(phase + 0.8)) * 0.05 * walkAmp;
      pTorso.position.y = 0.43 + Math.abs(Math.sin(phase + 1.5)) * 0.055 * walkAmp;

      // Head nods & floppy ears
      tHead.rotation.z = Math.sin(phase) * 0.06 * walkAmp;
      kHead.rotation.z = Math.sin(phase + 0.7) * 0.07 * walkAmp;
      pHead.rotation.z = Math.sin(phase + 1.2) * 0.08 * walkAmp;
      pEars[0].rotation.z = Math.sin(phase * 1.1) * 0.22 * walkAmp;
      pEars[1].rotation.z = Math.sin(phase * 1.1 + 0.4) * 0.22 * walkAmp;

      // Happy tail wags
      kTailPivot.rotation.z = Math.sin(t * 9) * 0.22;
      pTailPivot.rotation.z = Math.sin(t * 14) * 0.3;

      // Leg strides
      tLegs[0].rotation.z = Math.sin(phase) * 0.48 * walkAmp;
      tLegs[1].rotation.z = -Math.sin(phase) * 0.48 * walkAmp;
      kLegs[0].rotation.z = Math.sin(phase + 0.9) * 0.46 * walkAmp;
      kLegs[1].rotation.z = -Math.sin(phase + 0.9) * 0.46 * walkAmp;
      pLegs[0].rotation.z = Math.sin(phase + 1.4) * 0.45 * walkAmp;
      pLegs[1].rotation.z = -Math.sin(phase + 1.4) * 0.45 * walkAmp;
      pLegs[2].rotation.z = -Math.sin(phase + 1.4) * 0.45 * walkAmp;
      pLegs[3].rotation.z = Math.sin(phase + 1.4) * 0.45 * walkAmp;

      // Card gently sways while being pulled, settles crisp on stop
      cardGroup.rotation.z = isWalking && t < 2.1 ? Math.sin(phase * 0.5) * 0.045 : 0;
      cardGroup.rotation.y = isWalking && t < 2.1 ? -0.14 * (1 - t / 2.1) : Math.sin(t * 1.6) * 0.035;

      // Stamp slam at t = 2.12s
      const stampMat = stampMesh.material as THREE.MeshBasicMaterial;
      if (t >= 2.12) {
        const sp = Math.min(1, (t - 2.12) / 0.28);
        const sScale = 1 + (1 - sp) * 1.4;
        stampMesh.scale.set(sScale, sScale, 1);
        stampMat.opacity = Math.min(1, sp * 1.6);

        if (!confettiLaunched) {
          confettiLaunched = true;
          confettiChips.forEach((c) => {
            c.mesh.visible = true;
            c.mesh.position.set(0, 0, 0.08);
          });
        }
        const ct = t - 2.12;
        confettiChips.forEach((c) => {
          c.mesh.position.x = c.vx * ct;
          c.mesh.position.y = c.vy * ct - 3.6 * ct * ct;
          c.mesh.position.z = 0.08 + c.vz * ct;
          c.mesh.rotation.x = c.rx * ct;
          c.mesh.rotation.y = c.ry * ct;
          c.mesh.visible = c.mesh.position.y > -0.95;
        });
      } else {
        stampMat.opacity = 0;
      }

      renderer.render(scene, camera);

      if (autoLoop || !firedComplete) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      woodTex.dispose();
      twineTex.dispose();
      cardTex.dispose();
      stampTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material?.dispose();
        }
      });
      renderer.dispose();
    };
  }, [cafeName, offerLabel, stampStatus, codePreview, autoLoop, onComplete]);

  if (webglError) {
    return (
      <div className="flex items-center justify-center rounded-2xl bg-[#FAF7F2] px-6 py-12 text-center text-sm text-[#6B6056]">
        {offerLabel} pass from {cafeName} — {codePreview}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={`w-full overflow-hidden ${compact ? 'h-[190px] sm:h-[225px]' : 'h-[240px] sm:h-[310px]'}`}
      aria-label={`3D animated puppy, kitten, teddy cub, wooden cart, and wheeled duck pulling your ${offerLabel} pass from ${cafeName}`}
    />
  );
};
