import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

export type CuteFriendKind = 'duck' | 'dog' | 'bear' | 'cat';

const FRIENDS: CuteFriendKind[] = ['duck', 'dog', 'bear', 'cat'];

export const FRIEND_LABEL: Record<CuteFriendKind, string> = {
  duck: 'Duckling',
  dog: 'Golden Pup',
  bear: 'Teddy Cub',
  cat: 'Tabby Kitten',
};

export interface RandomCuteFriend3DProps {
  /** Force a specific character, or leave unset to pick randomly every mount */
  character?: CuteFriendKind;
  /** Fires after the ~2.5s happy celebration (optional) */
  onComplete?: () => void;
  /** Keep looping smoothly (default true) */
  loop?: boolean;
  className?: string;
}

function createPlushBump(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 96, 96);
  for (let i = 0; i < 1200; i++) {
    const v = 108 + Math.floor(Math.random() * 44);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 96, Math.random() * 96, 2, 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function addFrontFace(
  head: THREE.Group,
  eyeZ: number,
  spread: number,
  eyeY: number,
  eyeRadius = 0.056,
  cheekColor = 0xe89c92
) {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1b1410, roughness: 0.09, metalness: 0.1 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: cheekColor,
    roughness: 0.9,
    transparent: true,
    opacity: 0.6,
  });

  const eyes: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 16, 16), eyeMat);
    eye.position.set(side * spread, eyeY, eyeZ);
    head.add(eye);
    eyes.push(eye);

    const glintBig = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.35, 10, 10), glintMat);
    glintBig.position.set(side * spread + eyeRadius * 0.26, eyeY + eyeRadius * 0.28, eyeZ + eyeRadius * 0.72);
    head.add(glintBig);

    const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.16, 8, 8), glintMat);
    glintSmall.position.set(side * spread - eyeRadius * 0.22, eyeY - eyeRadius * 0.22, eyeZ + eyeRadius * 0.78);
    head.add(glintSmall);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 1.2, 12, 10), cheekMat);
    cheek.scale.set(1.15, 0.62, 0.4);
    cheek.position.set(side * (spread + 0.095), eyeY - 0.095, eyeZ - 0.03);
    head.add(cheek);
  });
  return eyes;
}

function addFrontSmile(head: THREE.Group, y: number, z: number, scale = 1) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b2820, roughness: 0.5 });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.062 * scale, 0.012 * scale, 8, 16, Math.PI * 0.8), mat);
  smile.position.set(0, y, z);
  smile.rotation.z = Math.PI + 0.32;
  head.add(smile);
}

export const RandomCuteFriend3D: React.FC<RandomCuteFriend3DProps> = ({
  character,
  onComplete,
  loop = true,
  className = 'h-[210px] sm:h-[240px]',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [webglError, setWebglError] = useState(false);

  const chosen = useMemo<CuteFriendKind>(
    () => character || FRIENDS[Math.floor(Math.random() * FRIENDS.length)],
    [character]
  );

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
    renderer.toneMappingExposure = 1.07;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(29, 1.5, 0.1, 30);
    camera.position.set(0, 0.96, 4.7);
    camera.lookAt(0, 0.68, 0);

    scene.add(new THREE.HemisphereLight(0xfffcf5, 0xe8d9c0, 1.38));
    const key = new THREE.DirectionalLight(0xfff5e4, 1.55);
    key.position.set(2.4, 5.4, 4.4);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.radius = 4;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xf6e4c4, 0.62);
    rim.position.set(-3, 2.4, -2.5);
    scene.add(rim);

    // Seamless shadow catcher floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.ShadowMaterial({ color: 0x3b2f26, opacity: 0.14 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const plushBump = createPlushBump();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xb58a42, roughness: 0.32, metalness: 0.62 });
    const knitGoldMat = new THREE.MeshStandardMaterial({ color: 0xc89a4a, roughness: 0.92, bumpMap: plushBump, bumpScale: 0.012 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf2e3cc, roughness: 0.92, bumpMap: plushBump, bumpScale: 0.008 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x241b16, roughness: 0.22 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc46752, roughness: 0.82 });
    const innerPinkMat = new THREE.MeshStandardMaterial({ color: 0xebb1a8, roughness: 0.88 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe5878a, roughness: 0.6 });
    const whiskerMat = new THREE.MeshStandardMaterial({ color: 0x4c372a, roughness: 0.6 });

    const root = new THREE.Group();
    scene.add(root);

    const head = new THREE.Group();
    let waveArm: THREE.Group | null = null;
    let restArm: THREE.Group | null = null;
    let earL: THREE.Group | null = null;
    let earR: THREE.Group | null = null;
    let footL: THREE.Group | null = null;
    let footR: THREE.Group | null = null;
    let tailPivot: THREE.Group | null = null;
    let eyes: THREE.Mesh[] = [];

    if (chosen === 'duck') {
      const duckMat = new THREE.MeshStandardMaterial({ color: 0xf4d47c, roughness: 0.5 });
      const beakMat = new THREE.MeshStandardMaterial({ color: 0xe08a38, roughness: 0.52 });
      const sageMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.8 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), duckMat);
      body.scale.set(1.02, 0.92, 0.98);
      body.position.set(0, 0.43, 0);
      body.castShadow = true;
      root.add(body);

      // Cute sage bow ribbon
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 10, 22), sageMat);
      ribbon.rotation.x = Math.PI / 2;
      ribbon.position.set(0, 0.69, 0.01);
      root.add(ribbon);

      footL = new THREE.Group();
      footL.position.set(-0.17, 0.1, 0.04);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), beakMat);
      fl.scale.set(0.95, 0.42, 1.38);
      fl.position.set(0, -0.04, 0.04);
      footL.add(fl);
      root.add(footL);

      footR = new THREE.Group();
      footR.position.set(0.17, 0.1, 0.04);
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), beakMat);
      fr.scale.set(0.95, 0.42, 1.38);
      fr.position.set(0, -0.04, 0.04);
      footR.add(fr);
      root.add(footR);

      restArm = new THREE.Group();
      restArm.position.set(-0.38, 0.49, 0);
      const wl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), duckMat);
      wl.scale.set(0.45, 0.95, 0.7);
      wl.position.set(-0.08, -0.05, 0);
      restArm.add(wl);
      root.add(restArm);

      waveArm = new THREE.Group();
      waveArm.position.set(0.38, 0.49, 0);
      const wr = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), duckMat);
      wr.scale.set(0.45, 0.95, 0.7);
      wr.position.set(0.08, -0.02, 0);
      waveArm.add(wr);
      root.add(waveArm);

      head.position.set(0, 0.93, 0.04);
      root.add(head);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), duckMat);
      hm.scale.set(1.04, 0.96, 0.98);
      hm.castShadow = true;
      head.add(hm);

      // Soft double feather tuft
      const tuft1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.09, 6, 10), duckMat);
      tuft1.position.set(0.02, 0.39, -0.01);
      tuft1.rotation.z = -0.24;
      const tuft2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.07, 6, 10), duckMat);
      tuft2.position.set(-0.05, 0.37, 0.01);
      tuft2.rotation.z = 0.32;
      head.add(tuft1, tuft2);

      // Warm matte two-part duck bill with happy smile
      const beakTop = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), beakMat);
      beakTop.scale.set(1.18, 0.42, 0.95);
      beakTop.position.set(0, -0.055, 0.35);
      const beakBot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), beakMat);
      beakBot.scale.set(1.02, 0.32, 0.85);
      beakBot.position.set(0, -0.105, 0.33);
      head.add(beakTop, beakBot);

      eyes = addFrontFace(head, 0.33, 0.155, 0.055, 0.054);
    } else if (chosen === 'dog') {
      const pupMat = new THREE.MeshStandardMaterial({ color: 0xdfa362, roughness: 0.92, bumpMap: plushBump, bumpScale: 0.014 });
      const earMat = new THREE.MeshStandardMaterial({ color: 0xb8793d, roughness: 0.94, bumpMap: plushBump, bumpScale: 0.014 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), pupMat);
      body.scale.set(0.95, 1.02, 0.92);
      body.position.set(0, 0.43, 0);
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), creamMat);
      belly.scale.set(0.9, 0.95, 0.52);
      belly.position.set(0, 0.39, 0.25);
      root.add(belly);

      footL = new THREE.Group();
      footL.position.set(-0.17, 0.22, 0.05);
      const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.13, 6, 12), pupMat);
      legL.position.set(0, -0.07, 0);
      legL.castShadow = true;
      const pawL = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), creamMat);
      pawL.scale.set(1.0, 0.55, 1.25);
      pawL.position.set(0, -0.17, 0.03);
      footL.add(legL, pawL);
      root.add(footL);

      footR = new THREE.Group();
      footR.position.set(0.17, 0.22, 0.05);
      const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.13, 6, 12), pupMat);
      legR.position.set(0, -0.07, 0);
      legR.castShadow = true;
      const pawR = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), creamMat);
      pawR.scale.set(1.0, 0.55, 1.25);
      pawR.position.set(0, -0.17, 0.03);
      footR.add(legR, pawR);
      root.add(footR);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.055, 10, 24), terracottaMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.69, 0);
      root.add(collar);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), goldMat);
      bell.position.set(0, 0.63, 0.29);
      root.add(bell);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.31, -0.32);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.26, 6, 10), pupMat);
      tail.position.set(0, 0.16, -0.05);
      tail.rotation.x = -0.3;
      tailPivot.add(tail);
      root.add(tailPivot);

      restArm = new THREE.Group();
      restArm.position.set(-0.32, 0.56, 0.08);
      const al = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.2, 6, 10), pupMat);
      al.rotation.z = 0.55;
      al.position.set(-0.1, -0.04, 0);
      al.castShadow = true;
      restArm.add(al);
      root.add(restArm);

      waveArm = new THREE.Group();
      waveArm.position.set(0.32, 0.56, 0.08);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.2, 6, 10), pupMat);
      arm.rotation.z = -0.6;
      arm.position.set(0.1, 0.08, 0);
      arm.castShadow = true;
      waveArm.add(arm);
      root.add(waveArm);

      head.position.set(0, 1.01, 0.03);
      root.add(head);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 20), pupMat);
      hm.scale.set(1.04, 0.94, 0.98);
      hm.castShadow = true;
      head.add(hm);

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), creamMat);
      muzzle.scale.set(1.12, 0.72, 0.75);
      muzzle.position.set(0, -0.1, 0.31);
      head.add(muzzle);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), noseMat);
      nose.scale.set(1.25, 0.85, 0.8);
      nose.position.set(0, -0.04, 0.43);
      head.add(nose);

      addFrontSmile(head, -0.115, 0.41, 1.0);
      const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), tongueMat);
      tongue.scale.set(0.95, 1.2, 0.65);
      tongue.position.set(0, -0.175, 0.415);
      head.add(tongue);

      earL = new THREE.Group();
      earL.position.set(-0.37, 0.18, 0);
      const el = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.24, 8, 12), earMat);
      el.scale.set(0.55, 1.0, 0.92);
      el.position.set(-0.04, -0.18, 0.02);
      el.rotation.z = 0.22;
      earL.add(el);
      head.add(earL);

      earR = new THREE.Group();
      earR.position.set(0.37, 0.18, 0);
      const er = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.24, 8, 12), earMat);
      er.scale.set(0.55, 1.0, 0.92);
      er.position.set(0.04, -0.18, 0.02);
      er.rotation.z = -0.22;
      earR.add(er);
      head.add(earR);

      eyes = addFrontFace(head, 0.36, 0.175, 0.06, 0.056);
    } else if (chosen === 'bear') {
      const teddyMat = new THREE.MeshStandardMaterial({ color: 0xa67856, roughness: 0.95, bumpMap: plushBump, bumpScale: 0.015 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 20), teddyMat);
      body.scale.set(0.96, 1.05, 0.92);
      body.position.set(0, 0.43, 0);
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), creamMat);
      belly.scale.set(0.92, 0.96, 0.5);
      belly.position.set(0, 0.39, 0.26);
      root.add(belly);

      footL = new THREE.Group();
      footL.position.set(-0.18, 0.22, 0.04);
      const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.12, 6, 12), teddyMat);
      legL.position.set(0, -0.07, 0);
      legL.castShadow = true;
      const pawL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), creamMat);
      pawL.scale.set(1.0, 0.55, 1.2);
      pawL.position.set(0, -0.17, 0.04);
      footL.add(legL, pawL);
      root.add(footL);

      footR = new THREE.Group();
      footR.position.set(0.18, 0.22, 0.04);
      const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.12, 6, 12), teddyMat);
      legR.position.set(0, -0.07, 0);
      legR.castShadow = true;
      const pawR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), creamMat);
      pawR.scale.set(1.0, 0.55, 1.2);
      pawR.position.set(0, -0.17, 0.04);
      footR.add(legR, pawR);
      root.add(footR);

      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.062, 10, 24), knitGoldMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.7, 0);
      root.add(scarf);
      const scarfEnd = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.17, 6, 10), knitGoldMat);
      scarfEnd.position.set(-0.19, 0.57, 0.23);
      scarfEnd.rotation.z = 0.22;
      root.add(scarfEnd);

      restArm = new THREE.Group();
      restArm.position.set(-0.35, 0.55, 0.05);
      const al = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 6, 10), teddyMat);
      al.rotation.z = 0.55;
      al.position.set(-0.11, -0.04, 0);
      al.castShadow = true;
      restArm.add(al);
      root.add(restArm);

      waveArm = new THREE.Group();
      waveArm.position.set(0.35, 0.55, 0.05);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 6, 10), teddyMat);
      arm.rotation.z = -0.6;
      arm.position.set(0.11, 0.08, 0);
      arm.castShadow = true;
      waveArm.add(arm);
      root.add(waveArm);

      head.position.set(0, 1.03, 0.02);
      root.add(head);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.41, 24, 20), teddyMat);
      hm.scale.set(1.05, 0.94, 0.96);
      hm.castShadow = true;
      head.add(hm);

      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), creamMat);
      snout.scale.set(1.12, 0.72, 0.68);
      snout.position.set(0, -0.09, 0.32);
      head.add(snout);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), noseMat);
      nose.scale.set(1.25, 0.85, 0.8);
      nose.position.set(0, -0.04, 0.42);
      head.add(nose);
      addFrontSmile(head, -0.105, 0.41, 0.95);

      earL = new THREE.Group();
      earL.position.set(-0.29, 0.32, 0);
      earL.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), teddyMat));
      const eil = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), creamMat);
      eil.position.z = 0.075;
      earL.add(eil);
      head.add(earL);

      earR = new THREE.Group();
      earR.position.set(0.29, 0.32, 0);
      earR.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), teddyMat));
      const eir = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), creamMat);
      eir.position.z = 0.075;
      earR.add(eir);
      head.add(earR);

      eyes = addFrontFace(head, 0.35, 0.165, 0.06, 0.052);
    } else {
      // Tabby Kitten
      const catMat = new THREE.MeshStandardMaterial({ color: 0xe69f61, roughness: 0.93, bumpMap: plushBump, bumpScale: 0.014 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xa9632f, roughness: 0.92 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), catMat);
      body.scale.set(0.96, 1.02, 0.92);
      body.position.set(0, 0.41, 0);
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), creamMat);
      belly.scale.set(0.88, 0.92, 0.48);
      belly.position.set(0, 0.37, 0.25);
      root.add(belly);

      footL = new THREE.Group();
      footL.position.set(-0.16, 0.21, 0.04);
      const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.12, 6, 12), catMat);
      legL.position.set(0, -0.07, 0);
      legL.castShadow = true;
      const pawL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), creamMat);
      pawL.scale.set(1.0, 0.52, 1.2);
      pawL.position.set(0, -0.16, 0.03);
      footL.add(legL, pawL);
      root.add(footL);

      footR = new THREE.Group();
      footR.position.set(0.16, 0.21, 0.04);
      const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.12, 6, 12), catMat);
      legR.position.set(0, -0.07, 0);
      legR.castShadow = true;
      const pawR = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), creamMat);
      pawR.scale.set(1.0, 0.52, 1.2);
      pawR.position.set(0, -0.16, 0.03);
      footR.add(legR, pawR);
      root.add(footR);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.29, -0.28);
      const tc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.24, 0.18, -0.1),
        new THREE.Vector3(0.28, 0.48, -0.05),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(tc, 14, 0.055, 10, false), catMat);
      tailPivot.add(tail);
      root.add(tailPivot);

      restArm = new THREE.Group();
      restArm.position.set(-0.3, 0.53, 0.08);
      const al = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.19, 6, 10), catMat);
      al.rotation.z = 0.52;
      al.position.set(-0.1, -0.04, 0);
      al.castShadow = true;
      restArm.add(al);
      root.add(restArm);

      waveArm = new THREE.Group();
      waveArm.position.set(0.3, 0.53, 0.08);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.19, 6, 10), catMat);
      arm.rotation.z = -0.58;
      arm.position.set(0.1, 0.08, 0);
      arm.castShadow = true;
      waveArm.add(arm);
      root.add(waveArm);

      head.position.set(0, 0.97, 0.02);
      root.add(head);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.39, 24, 20), catMat);
      hm.scale.set(1.08, 0.92, 0.96);
      hm.castShadow = true;
      head.add(hm);

      // Soft curved forehead stripes flush with skull
      [-0.08, 0, 0.08].forEach((x) => {
        const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.075, 4, 8), stripeMat);
        s.position.set(x, 0.275, 0.24);
        s.rotation.x = -0.52;
        head.add(s);
      });

      // Soft cat ears with pink inner ears
      earL = new THREE.Group();
      earL.position.set(-0.24, 0.31, 0);
      const el = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.25, 16), catMat);
      el.rotation.z = 0.28;
      const elIn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 12), innerPinkMat);
      elIn.position.set(0.01, -0.015, 0.055);
      elIn.rotation.z = 0.28;
      earL.add(el, elIn);
      head.add(earL);

      earR = new THREE.Group();
      earR.position.set(0.24, 0.31, 0);
      const er = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.25, 16), catMat);
      er.rotation.z = -0.28;
      const erIn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.15, 12), innerPinkMat);
      erIn.position.set(-0.01, -0.015, 0.055);
      erIn.rotation.z = -0.28;
      earR.add(er, erIn);
      head.add(earR);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), terracottaMat);
      nose.scale.set(1.2, 0.82, 0.78);
      nose.position.set(0, -0.045, 0.365);
      head.add(nose);
      addFrontSmile(head, -0.088, 0.36, 0.82);

      // Cute cat whiskers
      [-1, 1].forEach((side) => {
        [-0.024, 0.015].forEach((wy, idx) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.19, 6), whiskerMat);
          w.rotation.z = Math.PI / 2 + side * (idx === 0 ? 0.12 : -0.14);
          w.position.set(side * 0.24, -0.065 + wy, 0.32);
          head.add(w);
        });
      });

      eyes = addFrontFace(head, 0.34, 0.165, 0.05, 0.056);
    }

    // Celebratory confetti chips
    const confettiColors = [0xb58a42, 0x2d6a4f, 0xc76d59, 0x1f1a17, 0xf2e3cc];
    const chips = Array.from({ length: 16 }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.082, 0.048, 0.015),
        new THREE.MeshStandardMaterial({ color: confettiColors[i % confettiColors.length], roughness: 0.5 })
      );
      scene.add(m);
      return {
        m,
        angle: (i / 16) * Math.PI * 2,
        speed: 0.68 + Math.random() * 0.55,
        vy: 1.45 + Math.random() * 1.05,
      };
    });

    // Aspect-aware camera framing so ears & hops never clip on any card size
    const resize = () => {
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vFovRad = (camera.fov * Math.PI) / 180;
      const needHeightZ = 1.95 / (2 * Math.tan(vFovRad / 2));
      const needWidthZ = 1.9 / (2 * Math.tan(vFovRad / 2) * Math.max(0.65, camera.aspect));
      camera.position.z = Math.max(4.5, needHeightZ + 0.8, needWidthZ + 0.8);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const start = performance.now();
    let completed = false;

    const tick = (now: number) => {
      const t = (now - start) / 1000;

      if (!reducedMotion) {
        const hop = Math.abs(Math.sin(t * 5.0));
        root.position.y = hop * 0.14;
        root.rotation.y = Math.sin(t * 2.1) * 0.16;
        head.rotation.z = Math.sin(t * 3.3) * 0.07;

        if (waveArm) waveArm.rotation.z = Math.sin(t * 9.2) * 0.42 + 0.3;
        if (restArm) restArm.rotation.z = Math.sin(t * 4.5) * 0.1;
        if (footL) footL.rotation.x = hop * 0.28;
        if (footR) footR.rotation.x = -hop * 0.18;
        if (earL) earL.rotation.z = Math.sin(t * 5.0) * 0.09;
        if (earR) earR.rotation.z = -Math.sin(t * 5.0) * 0.09;
        if (tailPivot) tailPivot.rotation.z = Math.sin(t * 11) * 0.3;

        const blinkPhase = t % 2.65;
        const eyeScaleY = blinkPhase > 2.52 ? 0.12 : 1;
        eyes.forEach((e) => {
          e.scale.y = eyeScaleY;
        });

        const ct = loop ? t % 2.8 : Math.min(t, 2.8);
        chips.forEach((c) => {
          const r = c.speed * ct * 0.88;
          c.m.position.x = Math.cos(c.angle) * r;
          c.m.position.z = Math.sin(c.angle) * r * 0.35;
          c.m.position.y = 0.85 + c.vy * ct - 2.15 * ct * ct;
          c.m.rotation.x = ct * 4;
          c.m.rotation.y = ct * 5;
          c.m.visible = c.m.position.y > 0.03 && ct < 1.85;
        });
      } else {
        chips.forEach((c) => {
          c.m.visible = false;
        });
      }

      renderer.render(scene, camera);

      if (!loop && t >= 2.55 && !completed) {
        completed = true;
        onCompleteRef.current?.();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      plushBump.dispose();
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
  }, [chosen, loop]);

  if (webglError) {
    return (
      <div className="py-10 text-center text-sm text-[#6B6056]">
        Your {FRIEND_LABEL[chosen]} is unlocking your pass…
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={`w-full overflow-hidden ${className}`}
      aria-label={`Front-facing 3D ${FRIEND_LABEL[chosen]} celebrating your reward pass`}
    />
  );
};
