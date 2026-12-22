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
  /** Kept optional for API compatibility */
  showReplay?: boolean;
  replayToken?: number;
  onComplete?: () => void;
  lottieData?: unknown;
  renderLottie?: (data: unknown, onDone: () => void) => React.ReactNode;
}

function createFeltBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const v = 105 + Math.floor(Math.random() * 50);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createTwineTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#C29A67';
  ctx.fillRect(0, 0, 128, 32);
  ctx.strokeStyle = '#E6CFA8';
  ctx.lineWidth = 6;
  for (let x = -32; x < 160; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 18, 32);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8A6338';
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
  tex.repeat.set(16, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#D1A572';
  ctx.fillRect(0, 0, 128, 64);
  for (let y = 4; y < 64; y += 8) {
    ctx.strokeStyle = y % 16 === 4 ? 'rgba(128,82,38,0.3)' : 'rgba(242,216,178,0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(42, y + 2, 84, y - 2, 128, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCardTexture(cafeName: string, offerLabel: string, codePreview: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 588;
  const ctx = c.getContext('2d')!;

  // Crisp paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, c.width, c.height);

  // Warm gold header band
  ctx.fillStyle = '#F7F1E3';
  ctx.fillRect(0, 0, c.width, 138);
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 138);
  ctx.lineTo(c.width, 138);
  ctx.stroke();

  // Editorial espresso frame
  ctx.strokeStyle = '#251D18';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, c.width - 14, c.height - 14);

  // Subtle gold inner hairline
  ctx.strokeStyle = 'rgba(181,138,66,0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, c.width - 48, c.height - 48);

  // Cafe name
  ctx.fillStyle = '#6B6056';
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const cleanCafe = cafeName.length > 22 ? `${cafeName.slice(0, 21)}…` : cafeName;
  ctx.fillText(cleanCafe, 58, 74);

  // Top-right "REWARD PASS" pill
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(676, 44, 224, 56);
  ctx.strokeStyle = '#D8CEBF';
  ctx.lineWidth = 3;
  ctx.strokeRect(676, 44, 224, 56);
  ctx.fillStyle = '#966F2F';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REWARD PASS', 788, 73);
  ctx.textAlign = 'left';

  // Offer headline (placed cleanly on left so stamp in bottom-left/center-right never obscures it)
  ctx.fillStyle = '#1F1A17';
  ctx.font = '700 104px "Fraunces", Georgia, serif';
  ctx.fillText(offerLabel.slice(0, 12), 58, 258);

  // Code pill
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(58, 336, 300, 64);
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 336, 300, 64);
  ctx.fillStyle = '#1F1A17';
  ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(codePreview, 84, 370);

  // Perforation tear line
  ctx.strokeStyle = '#D5CBB9';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(42, 456);
  ctx.lineTo(c.width - 42, 456);
  ctx.stroke();
  ctx.setLineDash([]);

  // Side ticket notches
  ctx.fillStyle = '#FAF7F2';
  ctx.beginPath();
  ctx.arc(0, 456, 30, 0, Math.PI * 2);
  ctx.arc(c.width, 456, 30, 0, Math.PI * 2);
  ctx.fill();

  // Footer microcopy
  ctx.fillStyle = '#6B6056';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SHOW AT BILLING COUNTER · TABLEBACK', 58, 520);

  // Crisp QR block on right
  const qx = 696;
  const qy = 180;
  const cell = 18;
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(qx - 16, qy - 16, 224, 224);
  ctx.strokeStyle = '#E6DFD3';
  ctx.lineWidth = 4;
  ctx.strokeRect(qx - 16, qy - 16, 224, 224);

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
    [9, 4], [4, 6], [7, 7], [10, 8],
  ];
  dots.forEach(([dx, dy]) => ctx.fillRect(qx + dx * cell, qy + dy * cell, cell - 2, cell - 2));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createStampTexture(stampStatus: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 152;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.fillStyle = 'rgba(250, 247, 242, 0.96)';
  ctx.fillRect(10, 10, c.width - 20, c.height - 20);

  ctx.strokeStyle = '#2D6A4F';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, c.width - 28, c.height - 28);

  ctx.strokeStyle = '#B58A42';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(28, 28, c.width - 56, c.height - 56);
  ctx.setLineDash([]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2D6A4F';
  ctx.font = '800 46px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(stampStatus.slice(0, 10).toUpperCase(), c.width / 2, 66);

  ctx.fillStyle = '#966F2F';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('VERIFIED PASS', c.width / 2, 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addProfileFace(
  headGroup: THREE.Group,
  eyeX: number,
  eyeY: number,
  eyeSpread: number,
  radius = 0.04,
  cheekColor = 0xe89c92
): THREE.Mesh[] {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.1, metalness: 0.12 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: cheekColor,
    roughness: 0.92,
    transparent: true,
    opacity: 0.58,
  });

  const eyes: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 14), eyeMat);
    eye.position.set(eyeX, eyeY, side * eyeSpread);
    headGroup.add(eye);
    eyes.push(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.36, 8, 8), glintMat);
    glint.position.set(eyeX + radius * 0.62, eyeY + radius * 0.32, side * (eyeSpread + radius * 0.22));
    headGroup.add(glint);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 10, 8), cheekMat);
    cheek.scale.set(0.42, 0.58, 0.92);
    cheek.position.set(eyeX - 0.02, eyeY - 0.068, side * (eyeSpread + 0.025));
    headGroup.add(cheek);
  });
  return eyes;
}

function addCuteSmile(headGroup: THREE.Group, x: number, y: number, scale = 1) {
  const smileMat = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.5 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.052 * scale, 0.01 * scale, 8, 16, Math.PI * 0.8), smileMat);
  arc.position.set(x, y, 0);
  arc.rotation.y = Math.PI / 2;
  arc.rotation.z = Math.PI + 0.32;
  headGroup.add(arc);
}

function buildSpokedWheel(radius: number, width: number, woodMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 24), woodMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  wg.add(tire);

  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, width * 0.16, 8, 24), darkMat);
  rimRing.position.z = width * 0.45;
  wg.add(rimRing);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.26, radius * 0.26, width + 0.02, 12), darkMat);
  hub.rotation.x = Math.PI / 2;
  wg.add(hub);

  const spokeGeo = new THREE.BoxGeometry(radius * 1.65, radius * 0.12, width * 0.52);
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
  replayToken = 0,
  onComplete,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 2.6, 0.1, 45);
    camera.position.set(0.25, 1.24, 9.8);
    camera.lookAt(0.25, 0.62, 0);

    // Warm tabletop editorial studio lighting
    const hemi = new THREE.HemisphereLight(0xfffcf5, 0xe7d8c0, 1.3);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e4, 1.6);
    key.position.set(3.8, 7.2, 5.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -6.5;
    key.shadow.camera.right = 6.5;
    key.shadow.camera.top = 3.5;
    key.shadow.camera.bottom = -2.5;
    key.shadow.radius = 3.5;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xf6e2bc, 0.65);
    rim.position.set(-4.5, 3.2, -3.5);
    scene.add(rim);

    // Seamless invisible shadow catcher floor
    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 10),
      new THREE.ShadowMaterial({ color: 0x3b2f26, opacity: 0.14 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Shared procedural textures & tactile plush/wood materials
    const feltBump = createFeltBumpTexture();
    const woodTex = createWoodTexture();
    const twineTex = createTwineTexture();
    const cardTex = createCardTexture(cafeName, offerLabel, codePreview);
    const stampTex = createStampTexture(stampStatus);

    const oakMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x734d2c, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xb58a42, roughness: 0.34, metalness: 0.62 });
    const knitGoldMat = new THREE.MeshStandardMaterial({ color: 0xc89a4a, roughness: 0.92, bumpMap: feltBump, bumpScale: 0.012 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc46752, roughness: 0.84, bumpMap: feltBump, bumpScale: 0.008 });
    const sageMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8 });
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xf4d47c, roughness: 0.5 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xe08a38, roughness: 0.55 });
    const teddyMat = new THREE.MeshStandardMaterial({ color: 0xa67856, roughness: 0.95, bumpMap: feltBump, bumpScale: 0.015 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf2e3cc, roughness: 0.92, bumpMap: feltBump, bumpScale: 0.008 });
    const kittenMat = new THREE.MeshStandardMaterial({ color: 0xe69f61, roughness: 0.93, bumpMap: feltBump, bumpScale: 0.014 });
    const innerPinkMat = new THREE.MeshStandardMaterial({ color: 0xebb1a8, roughness: 0.88 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xa9632f, roughness: 0.92 });
    const pupMat = new THREE.MeshStandardMaterial({ color: 0xdfa463, roughness: 0.92, bumpMap: feltBump, bumpScale: 0.014 });
    const pupEarMat = new THREE.MeshStandardMaterial({ color: 0xb8793d, roughness: 0.94, bumpMap: feltBump, bumpScale: 0.014 });
    const darkNoseMat = new THREE.MeshStandardMaterial({ color: 0x241b16, roughness: 0.2 });
    const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x4c372a, roughness: 0.6 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe5878a, roughness: 0.6 });

    const parade = new THREE.Group();
    scene.add(parade);

    const wheels: THREE.Group[] = [];
    const allEyes: THREE.Mesh[] = [];

    // ---------------------------------------------------------
    // 1. 3D PERFORATED REWARD PASS CARD (TRAILING ON LEFT: x = -2.05)
    // Physically pulled forward by the crew on the right!
    // ---------------------------------------------------------
    const cardGroup = new THREE.Group();
    cardGroup.position.set(-2.05, 0.72, 0.04);
    parade.add(cardGroup);

    const sideMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.75 });
    const frontMat = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.62 });
    const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.31, 0.068), [
      sideMat, sideMat, sideMat, sideMat, frontMat, sideMat,
    ]);
    cardMesh.castShadow = true;
    cardGroup.add(cardMesh);

    // Brass eyelet mounted cleanly on card's RIGHT edge (where taut rope attaches!)
    const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.024, 12, 20), goldMat);
    eyelet.position.set(1.07, -0.04, 0.02);
    cardGroup.add(eyelet);

    // Brushed-gold & sage stamp badge (lands in lower-center clear zone — never covers offer headline!)
    const stampMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.34),
      new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, opacity: 0 })
    );
    stampMesh.position.set(0.06, -0.17, 0.052);
    stampMesh.rotation.z = -0.09;
    cardGroup.add(stampMesh);

    // 22 3D Tumbling Confetti Chips
    const confettiColors = [0xb58a42, 0x2d6a4f, 0xc76d59, 0x1f1a17, 0xf2e3cc];
    const confettiChips = Array.from({ length: 22 }, (_, i) => {
      const chip = new THREE.Mesh(
        new THREE.BoxGeometry(0.095, 0.056, 0.015),
        new THREE.MeshStandardMaterial({ color: confettiColors[i % confettiColors.length], roughness: 0.55 })
      );
      chip.visible = false;
      cardGroup.add(chip);
      return {
        mesh: chip,
        vx: (Math.random() - 0.5) * 3.1,
        vy: 1.5 + Math.random() * 2.1,
        vz: (Math.random() - 0.5) * 1.1,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
      };
    });

    // ---------------------------------------------------------
    // 2. TEDDY BEAR CUB (x = -0.08) — holding taut rope in front paws!
    // ---------------------------------------------------------
    const teddy = new THREE.Group();
    teddy.position.set(-0.08, 0, 0);
    parade.add(teddy);

    const tTorso = new THREE.Group();
    tTorso.position.set(0, 0.5, 0);
    tTorso.rotation.z = -0.11; // subtle forward pulling lean!
    teddy.add(tTorso);

    const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), teddyMat);
    tBody.scale.set(0.96, 1.14, 0.92);
    tBody.castShadow = true;
    tTorso.add(tBody);

    const tBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), creamMat);
    tBelly.scale.set(0.55, 0.9, 0.84);
    tBelly.position.set(0.15, -0.02, 0);
    tTorso.add(tBelly);

    // Cozy knit scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.055, 10, 24), knitGoldMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.24, 0);
    tTorso.add(scarf);
    const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 6, 10), knitGoldMat);
    scarfTail.position.set(-0.22, 0.19, 0.14);
    scarfTail.rotation.z = 0.65;
    tTorso.add(scarfTail);

    // Teddy legs
    const tLegs: THREE.Group[] = [];
    [-0.14, 0.14].forEach((zOff) => {
      const hip = new THREE.Group();
      hip.position.set(0, 0.27, zOff);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.12, 8, 14), teddyMat);
      leg.position.set(0, -0.14, 0);
      leg.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), creamMat);
      paw.scale.set(1.15, 0.55, 0.92);
      paw.position.set(0.04, -0.23, 0);
      hip.add(leg, paw);
      teddy.add(hip);
      tLegs.push(hip);
    });

    // Teddy arms gripping the rope along z = +0.23
    const tArmNear = new THREE.Group();
    tArmNear.position.set(0.05, 0.12, 0.22);
    const tArmNearMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.19, 6, 12), teddyMat);
    tArmNearMesh.rotation.z = -1.15;
    tArmNearMesh.position.set(0.12, -0.03, 0.02);
    tArmNearMesh.castShadow = true;
    tArmNear.add(tArmNearMesh);
    tTorso.add(tArmNear);

    const tArmFar = new THREE.Group();
    tArmFar.position.set(0.05, 0.12, -0.2);
    const tArmFarMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.17, 6, 12), teddyMat);
    tArmFarMesh.rotation.z = -0.8;
    tArmFarMesh.position.set(0.1, -0.06, 0);
    tArmFar.add(tArmFarMesh);
    tTorso.add(tArmFar);

    const tHead = new THREE.Group();
    tHead.position.set(0.03, 0.48, 0);
    tTorso.add(tHead);

    const tHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.275, 24, 20), teddyMat);
    tHeadMesh.castShadow = true;
    tHead.add(tHeadMesh);

    const tSnout = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), creamMat);
    tSnout.scale.set(0.95, 0.72, 1.05);
    tSnout.position.set(0.21, -0.055, 0);
    tHead.add(tSnout);

    const tNose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), darkNoseMat);
    tNose.scale.set(0.85, 0.85, 1.2);
    tNose.position.set(0.315, -0.025, 0);
    tHead.add(tNose);
    addCuteSmile(tHead, 0.27, -0.095, 0.9);

    [-0.19, 0.19].forEach((zOff) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.096, 14, 12), teddyMat);
      ear.position.set(-0.02, 0.22, zOff);
      ear.castShadow = true;
      const earIn = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), creamMat);
      earIn.position.set(0.04, 0.22, zOff);
      tHead.add(ear, earIn);
    });
    allEyes.push(...addProfileFace(tHead, 0.23, 0.045, 0.115, 0.037));

    // ---------------------------------------------------------
    // 3. TABBY KITTEN (x = +0.96) — plush marmalade with whiskers!
    // ---------------------------------------------------------
    const kitten = new THREE.Group();
    kitten.position.set(0.96, 0, 0);
    parade.add(kitten);

    const kTorso = new THREE.Group();
    kTorso.position.set(0, 0.44, 0);
    kTorso.rotation.z = -0.1;
    kitten.add(kTorso);

    const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.235, 22, 18), kittenMat);
    kBody.scale.set(1.04, 1.06, 0.92);
    kBody.castShadow = true;
    kTorso.add(kBody);

    const kBelly = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), creamMat);
    kBelly.scale.set(0.6, 0.85, 0.82);
    kBelly.position.set(0.13, -0.03, 0);
    kTorso.add(kBelly);

    // Swishing curved kitten tail
    const kTailPivot = new THREE.Group();
    kTailPivot.position.set(-0.2, 0.06, 0);
    const kTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.15, 0.15, 0),
      new THREE.Vector3(-0.17, 0.36, 0),
    ]);
    const kTailMesh = new THREE.Mesh(new THREE.TubeGeometry(kTailCurve, 14, 0.043, 10, false), kittenMat);
    kTailMesh.castShadow = true;
    kTailPivot.add(kTailMesh);
    kTorso.add(kTailPivot);

    const kLegs: THREE.Group[] = [];
    [-0.12, 0.12].forEach((zOff) => {
      const hip = new THREE.Group();
      hip.position.set(0, 0.24, zOff);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 6, 12), kittenMat);
      leg.position.set(0, -0.12, 0);
      leg.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), creamMat);
      paw.scale.set(1.15, 0.52, 0.9);
      paw.position.set(0.03, -0.2, 0);
      hip.add(leg, paw);
      kitten.add(hip);
      kLegs.push(hip);
    });

    // Kitten arms gripping rope at z = +0.21
    const kArmNear = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 6, 10), kittenMat);
    kArmNear.rotation.z = -1.2;
    kArmNear.position.set(0.14, 0.09, 0.2);
    kTorso.add(kArmNear);

    const kArmFar = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.15, 6, 10), kittenMat);
    kArmFar.rotation.z = -0.8;
    kArmFar.position.set(0.11, 0.05, -0.18);
    kTorso.add(kArmFar);

    const kHead = new THREE.Group();
    kHead.position.set(0.04, 0.39, 0);
    kTorso.add(kHead);

    const kHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 20), kittenMat);
    kHeadMesh.scale.set(1.0, 0.92, 1.06);
    kHeadMesh.castShadow = true;
    kHead.add(kHeadMesh);

    // Smooth curved forehead tabby markings (capsule arcs flush with head)
    [-0.065, 0, 0.065].forEach((zOff) => {
      const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 4, 8), stripeMat);
      s.rotation.z = Math.PI / 2 - 0.55;
      s.position.set(0.11, 0.185, zOff);
      kHead.add(s);
    });

    // Soft rounded cat ears with pink inner ears
    [-0.15, 0.15].forEach((zOff) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.17, 14), kittenMat);
      ear.position.set(-0.01, 0.24, zOff);
      ear.rotation.x = zOff < 0 ? 0.24 : -0.24;
      ear.castShadow = true;
      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.105, 10), innerPinkMat);
      earIn.position.set(0.028, 0.23, zOff);
      earIn.rotation.x = zOff < 0 ? 0.24 : -0.24;
      kHead.add(ear, earIn);
    });

    const kNose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), terracottaMat);
    kNose.scale.set(0.9, 0.78, 1.2);
    kNose.position.set(0.24, -0.02, 0);
    kHead.add(kNose);
    addCuteSmile(kHead, 0.22, -0.068, 0.78);

    // Delicate cat whiskers
    [-1, 1].forEach((side) => {
      [-0.022, 0.012].forEach((wy, idx) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.14, 6), whiskerMat);
        w.rotation.x = Math.PI / 2;
        w.rotation.z = side * (idx === 0 ? 0.12 : -0.14);
        w.position.set(0.2, -0.04 + wy, side * 0.165);
        kHead.add(w);
      });
    });
    allEyes.push(...addProfileFace(kHead, 0.215, 0.032, 0.108, 0.035));

    // ---------------------------------------------------------
    // 4. GOLDEN LABRADOR PUPPY (x = +2.10) — lead tugger!
    // ---------------------------------------------------------
    const pup = new THREE.Group();
    pup.position.set(2.1, 0, 0);
    parade.add(pup);

    const pTorso = new THREE.Group();
    pTorso.position.set(0, 0.44, 0);
    pup.add(pTorso);

    const pBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.225, 0.31, 12, 20), pupMat);
    pBody.rotation.z = Math.PI / 2;
    pBody.castShadow = true;
    pTorso.add(pBody);

    // Terracotta collar + shiny gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.044, 10, 24), terracottaMat);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(0.2, 0.08, 0);
    pTorso.add(collar);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), goldMat);
    bell.position.set(0.26, -0.095, 0);
    pTorso.add(bell);

    // Wagging tail
    const pTailPivot = new THREE.Group();
    pTailPivot.position.set(-0.34, 0.09, 0);
    const pTailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.14, 0.15, 0),
      new THREE.Vector3(-0.16, 0.34, 0),
    ]);
    const pTail = new THREE.Mesh(new THREE.TubeGeometry(pTailCurve, 12, 0.052, 10, false), pupMat);
    pTail.castShadow = true;
    pTailPivot.add(pTail);
    pTorso.add(pTailPivot);

    // 4 trotting legs with cream paws
    const pLegs: THREE.Group[] = [];
    [
      [-0.2, 0.135],
      [-0.2, -0.135],
      [0.18, 0.135],
      [0.18, -0.135],
    ].forEach(([lx, lz]) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.32, lz);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.16, 6, 12), pupMat);
      leg.position.set(0, -0.16, 0);
      leg.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), creamMat);
      paw.scale.set(1.15, 0.55, 0.92);
      paw.position.set(0.03, -0.26, 0);
      hip.add(leg, paw);
      pup.add(hip);
      pLegs.push(hip);
    });

    const pHead = new THREE.Group();
    pHead.position.set(0.32, 0.34, 0);
    pTorso.add(pHead);

    const pHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.275, 24, 20), pupMat);
    pHeadMesh.castShadow = true;
    pHead.add(pHeadMesh);

    const pMuzzle = new THREE.Mesh(new THREE.SphereGeometry(0.138, 16, 12), creamMat);
    pMuzzle.scale.set(1.06, 0.78, 0.96);
    pMuzzle.position.set(0.22, -0.06, 0);
    pHead.add(pMuzzle);

    const pNose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), darkNoseMat);
    pNose.scale.set(0.9, 0.85, 1.2);
    pNose.position.set(0.355, -0.02, 0);
    pHead.add(pNose);

    addCuteSmile(pHead, 0.29, -0.105, 0.95);
    const pTongue = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), tongueMat);
    pTongue.scale.set(0.85, 1.2, 0.8);
    pTongue.position.set(0.31, -0.13, 0);
    pHead.add(pTongue);

    const pEars: THREE.Group[] = [];
    [-0.245, 0.245].forEach((zOff) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(0.02, 0.13, zOff);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.19, 8, 12), pupEarMat);
      ear.scale.set(0.92, 1.0, 0.45);
      ear.position.set(-0.02, -0.14, zOff > 0 ? 0.02 : -0.02);
      ear.rotation.z = -0.18;
      ear.castShadow = true;
      earPivot.add(ear);
      pHead.add(earPivot);
      pEars.push(earPivot);
    });
    allEyes.push(...addProfileFace(pHead, 0.235, 0.055, 0.125, 0.04));

    // ---------------------------------------------------------
    // 5. WOODEN PULL-ALONG DUCK ON WHEELS (x = +3.35) — cheerful scout!
    // ---------------------------------------------------------
    const duckGroup = new THREE.Group();
    duckGroup.position.set(3.35, 0, 0);
    parade.add(duckGroup);

    const duckBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.44), oakMat);
    duckBase.position.set(0, 0.19, 0);
    duckBase.castShadow = true;
    duckGroup.add(duckBase);

    [
      [-0.23, 0.14, 0.24],
      [0.23, 0.14, 0.24],
      [-0.23, 0.14, -0.24],
      [0.23, 0.14, -0.24],
    ].forEach(([wx, wy, wz]) => {
      const w = buildSpokedWheel(0.14, 0.06, oakMat, darkWoodMat);
      w.position.set(wx, wy, wz);
      duckGroup.add(w);
      wheels.push(w);
    });

    const duckBodyGroup = new THREE.Group();
    duckBodyGroup.position.set(0, 0.24, 0);
    duckGroup.add(duckBodyGroup);

    const duckBody = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), duckMat);
    duckBody.scale.set(1.26, 0.88, 0.84);
    duckBody.position.set(-0.04, 0.18, 0);
    duckBody.castShadow = true;
    duckBodyGroup.add(duckBody);

    // Cute wing accent
    [-0.19, 0.19].forEach((zOff) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), duckMat);
      wing.scale.set(1.2, 0.65, 0.35);
      wing.position.set(-0.06, 0.19, zOff);
      duckBodyGroup.add(wing);
    });

    const duckTail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.21, 12), duckMat);
    duckTail.rotation.z = 1.05;
    duckTail.position.set(-0.33, 0.26, 0);
    duckBodyGroup.add(duckTail);

    // Sage ribbon bow on duck's neck
    const duckBow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 8, 18), sageMat);
    duckBow.rotation.x = Math.PI / 2;
    duckBow.position.set(0.12, 0.34, 0);
    duckBodyGroup.add(duckBow);

    const duckHead = new THREE.Group();
    duckHead.position.set(0.19, 0.48, 0);
    duckBodyGroup.add(duckHead);

    const dHeadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 16), duckMat);
    dHeadMesh.castShadow = true;
    duckHead.add(dHeadMesh);

    const dTuft = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 10), duckMat);
    dTuft.position.set(-0.02, 0.21, 0);
    dTuft.rotation.z = 0.25;
    duckHead.add(dTuft);

    // Warm matte orange duck beak (NOT metallic!)
    const beak = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), beakMat);
    beak.scale.set(1.35, 0.48, 0.88);
    beak.position.set(0.22, -0.02, 0);
    duckHead.add(beak);
    allEyes.push(...addProfileFace(duckHead, 0.145, 0.045, 0.095, 0.031));

    // ---------------------------------------------------------
    // 6. TAUT 3D BRAIDED TWINE ROPE — physically held in paws along z = +0.23!
    // Card right eyelet (-0.98) -> Teddy paw (-0.08) -> Kitten paw (+0.96) -> Puppy harness (+2.25) -> Duck lead (+2.98)
    // ---------------------------------------------------------
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.98, 0.68, 0.08),
      new THREE.Vector3(-0.56, 0.6, 0.19),
      new THREE.Vector3(0.06, 0.59, 0.24),
      new THREE.Vector3(0.55, 0.54, 0.24),
      new THREE.Vector3(1.12, 0.54, 0.22),
      new THREE.Vector3(1.65, 0.52, 0.18),
      new THREE.Vector3(2.26, 0.52, 0.15),
      new THREE.Vector3(2.74, 0.38, 0.1),
      new THREE.Vector3(3.0, 0.24, 0.02),
    ]);
    const ropeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ropeCurve, 72, 0.032, 8, false),
      new THREE.MeshStandardMaterial({ map: twineTex, roughness: 0.88 })
    );
    ropeMesh.castShadow = true;
    parade.add(ropeMesh);

    // Responsive aspect-aware framing
    const resize = () => {
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const targetWidthUnits = 7.4;
      const vFovRad = (camera.fov * Math.PI) / 180;
      const neededZForWidth = targetWidthUnits / (2 * Math.tan(vFovRad / 2) * Math.max(0.8, camera.aspect));
      camera.position.z = Math.max(8.8, Math.min(16.5, neededZForWidth));
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let startTime = performance.now();
    let lastNow = startTime;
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
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const cycleLen = autoLoop ? 5.8 : 3.5;
      let t = (now - startTime) / 1000;

      if (reducedMotion) {
        parade.position.x = 0;
        (stampMesh.material as THREE.MeshBasicMaterial).opacity = 1;
        stampMesh.scale.set(1, 1, 1);
        renderer.render(scene, camera);
        if (!firedComplete) {
          firedComplete = true;
          onCompleteRef.current?.();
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
          onCompleteRef.current?.();
        }
      }

      // Phase timings: 0..2.1s pull in (Left -> Right) -> 2.15s stamp slam -> hold -> 4.8..5.8s exit right
      let paradeX = 0;
      let isWalking = false;
      let walkSpeed = 0;
      if (t < 2.1) {
        const p = t / 2.1;
        const c1 = 1.1;
        const c3 = c1 + 1;
        const eased = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
        paradeX = -7.6 + 7.6 * eased;
        isWalking = true;
        walkSpeed = Math.max(0.2, 1 - p * 0.65);
      } else if (autoLoop && t > 4.75) {
        const p = (t - 4.75) / 1.05;
        paradeX = 8.4 * (p * p);
        isWalking = true;
        walkSpeed = 0.6 + p * 1.1;
      }

      parade.position.x = paradeX;

      const walkFreq = 12.2;
      const walkAmp = isWalking ? 1 : 0.1;
      const phase = t * walkFreq;

      // Delta-time wheel spin (identical speed on 60Hz & 144Hz monitors!)
      if (isWalking) {
        wheels.forEach((w) => {
          w.rotation.z -= 7.8 * dt * walkSpeed;
        });
      }

      duckBodyGroup.position.y = 0.24 + Math.abs(Math.sin(phase * 0.9)) * 0.028 * walkAmp;
      tTorso.position.y = 0.5 + Math.abs(Math.sin(phase)) * 0.05 * walkAmp;
      kTorso.position.y = 0.44 + Math.abs(Math.sin(phase + 0.8)) * 0.048 * walkAmp;
      pTorso.position.y = 0.44 + Math.abs(Math.sin(phase + 1.5)) * 0.052 * walkAmp;

      // Forward tug lean while pulling, upright proud stance on arrival
      const lean = isWalking ? -0.14 : -0.02;
      tTorso.rotation.z = lean;
      kTorso.rotation.z = lean * 0.9;

      // Head nods & floppy ears
      duckHead.rotation.z = Math.sin(phase * 0.9) * 0.05 * walkAmp;
      tHead.rotation.z = Math.sin(phase) * 0.06 * walkAmp;
      kHead.rotation.z = Math.sin(phase + 0.7) * 0.07 * walkAmp;
      pHead.rotation.z = Math.sin(phase + 1.2) * 0.08 * walkAmp;
      pEars[0].rotation.z = Math.sin(phase * 1.1) * 0.2 * walkAmp;
      pEars[1].rotation.z = Math.sin(phase * 1.1 + 0.4) * 0.2 * walkAmp;

      // Joyful blinks every ~2.8s
      const blinkPhase = t % 2.8;
      const eyeScaleY = blinkPhase > 2.68 ? 0.14 : 1;
      allEyes.forEach((eye) => {
        eye.scale.y = eyeScaleY;
      });

      // Happy tails
      kTailPivot.rotation.z = Math.sin(t * 8.5) * 0.22;
      pTailPivot.rotation.z = Math.sin(t * 14) * 0.32;

      // Coordinated leg strides
      tLegs[0].rotation.z = Math.sin(phase) * 0.46 * walkAmp;
      tLegs[1].rotation.z = -Math.sin(phase) * 0.46 * walkAmp;
      kLegs[0].rotation.z = Math.sin(phase + 0.9) * 0.44 * walkAmp;
      kLegs[1].rotation.z = -Math.sin(phase + 0.9) * 0.44 * walkAmp;
      pLegs[0].rotation.z = Math.sin(phase + 1.4) * 0.44 * walkAmp;
      pLegs[1].rotation.z = -Math.sin(phase + 1.4) * 0.44 * walkAmp;
      pLegs[2].rotation.z = -Math.sin(phase + 1.4) * 0.44 * walkAmp;
      pLegs[3].rotation.z = Math.sin(phase + 1.4) * 0.44 * walkAmp;

      // Card tilts subtly while dragged, settles crisp & legible at rest
      cardGroup.rotation.z = isWalking && t < 2.1 ? Math.sin(phase * 0.5) * 0.04 : 0;
      cardGroup.rotation.y = isWalking && t < 2.1 ? 0.12 * (1 - t / 2.1) : Math.sin(t * 1.5) * 0.03;

      // Stamp slam at t = 2.14s
      const stampMat = stampMesh.material as THREE.MeshBasicMaterial;
      if (t >= 2.14) {
        const sp = Math.min(1, (t - 2.14) / 0.26);
        const sScale = 1 + (1 - sp) * 1.35;
        stampMesh.scale.set(sScale, sScale, 1);
        stampMat.opacity = Math.min(1, sp * 1.7);

        if (!confettiLaunched) {
          confettiLaunched = true;
          confettiChips.forEach((c) => {
            c.mesh.visible = true;
            c.mesh.position.set(0.06, -0.1, 0.1);
          });
        }
        const ct = t - 2.14;
        confettiChips.forEach((c) => {
          c.mesh.position.x = 0.06 + c.vx * ct;
          c.mesh.position.y = -0.1 + c.vy * ct - 3.7 * ct * ct;
          c.mesh.position.z = 0.1 + c.vz * ct;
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
      feltBump.dispose();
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
  }, [cafeName, offerLabel, stampStatus, codePreview, autoLoop, replayToken]);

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
      className={`w-full overflow-hidden ${compact ? 'h-[200px] sm:h-[235px]' : 'h-[245px] sm:h-[315px]'}`}
      aria-label={`3D animated puppy, kitten, teddy cub, and wooden duck pulling your ${offerLabel} pass from ${cafeName}`}
    />
  );
};
