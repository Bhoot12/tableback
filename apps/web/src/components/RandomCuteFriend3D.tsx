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

function addFrontFace(
  head: THREE.Group,
  eyeZ: number,
  spread: number,
  eyeY: number,
  eyeRadius = 0.056,
  cheekColor = 0xe8a59c
) {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.1, metalness: 0.08 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: cheekColor,
    roughness: 0.88,
    transparent: true,
    opacity: 0.6,
  });

  const eyes: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 16, 16), eyeMat);
    eye.position.set(side * spread, eyeY, eyeZ);
    head.add(eye);
    eyes.push(eye);

    const glintBig = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.34, 10, 10), glintMat);
    glintBig.position.set(side * spread + eyeRadius * 0.25, eyeY + eyeRadius * 0.28, eyeZ + eyeRadius * 0.72);
    head.add(glintBig);

    const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.16, 8, 8), glintMat);
    glintSmall.position.set(side * spread - eyeRadius * 0.22, eyeY - eyeRadius * 0.22, eyeZ + eyeRadius * 0.78);
    head.add(glintSmall);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 1.25, 12, 10), cheekMat);
    cheek.scale.set(1.15, 0.68, 0.45);
    cheek.position.set(side * (spread + 0.1), eyeY - 0.1, eyeZ - 0.03);
    head.add(cheek);
  });
  return eyes;
}

export const RandomCuteFriend3D: React.FC<RandomCuteFriend3DProps> = ({
  character,
  onComplete,
  loop = true,
  className = 'h-[210px] sm:h-[240px]',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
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
    const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 30);
    camera.position.set(0, 0.92, 4.4);
    camera.lookAt(0, 0.62, 0);

    scene.add(new THREE.HemisphereLight(0xfffaf0, 0xe8dbc5, 1.35));
    const key = new THREE.DirectionalLight(0xfff5e4, 1.55);
    key.position.set(2.4, 5.2, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.radius = 4;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xf6e4c4, 0.55);
    rim.position.set(-3, 2.2, -2.5);
    scene.add(rim);

    // Seamless transparent shadow floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 8),
      new THREE.ShadowMaterial({ color: 0x3b2f26, opacity: 0.13 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xb58a42, roughness: 0.32, metalness: 0.65 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xf2e3cc, roughness: 0.9 });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x241b16, roughness: 0.25 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc76d59, roughness: 0.78 });

    const root = new THREE.Group();
    scene.add(root);

    let head = new THREE.Group();
    let waveArm: THREE.Group | null = null;
    let earL: THREE.Group | null = null;
    let earR: THREE.Group | null = null;
    let tailPivot: THREE.Group | null = null;
    let eyes: THREE.Mesh[] = [];

    if (chosen === 'duck') {
      const duckMat = new THREE.MeshStandardMaterial({ color: 0xf3d47f, roughness: 0.58 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), duckMat);
      body.scale.set(1.02, 0.92, 0.98);
      body.position.set(0, 0.42, 0);
      body.castShadow = true;
      root.add(body);

      const feetMat = new THREE.MeshStandardMaterial({ color: 0xc88f46, roughness: 0.7 });
      [-0.18, 0.18].forEach((x) => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), feetMat);
        foot.scale.set(0.95, 0.42, 1.35);
        foot.position.set(x, 0.05, 0.08);
        root.add(foot);
      });

      const wingL = new THREE.Group();
      wingL.position.set(-0.38, 0.48, 0);
      const wl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), duckMat);
      wl.scale.set(0.45, 0.95, 0.7);
      wl.position.set(-0.08, -0.05, 0);
      wingL.add(wl);
      root.add(wingL);

      waveArm = new THREE.Group();
      waveArm.position.set(0.38, 0.48, 0);
      const wr = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), duckMat);
      wr.scale.set(0.45, 0.95, 0.7);
      wr.position.set(0.08, -0.05, 0);
      waveArm.add(wr);
      root.add(waveArm);

      head.position.set(0, 0.92, 0.04);
      root.add(head);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 20), duckMat);
      hm.scale.set(1.04, 0.96, 0.98);
      hm.castShadow = true;
      head.add(hm);

      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 10), duckMat);
      tuft.position.set(0, 0.4, -0.02);
      tuft.rotation.z = -0.22;
      head.add(tuft);

      const beakTop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), goldMat);
      beakTop.scale.set(1.15, 0.45, 0.95);
      beakTop.position.set(0, -0.07, 0.35);
      head.add(beakTop);

      eyes = addFrontFace(head, 0.33, 0.155, 0.05, 0.054);
    } else if (chosen === 'dog') {
      const pupMat = new THREE.MeshStandardMaterial({ color: 0xdfa362, roughness: 0.88 });
      const earMat = new THREE.MeshStandardMaterial({ color: 0xba7c3f, roughness: 0.9 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), pupMat);
      body.scale.set(0.95, 1.02, 0.92);
      body.position.set(0, 0.42, 0);
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), creamMat);
      belly.scale.set(0.9, 0.95, 0.52);
      belly.position.set(0, 0.38, 0.25);
      root.add(belly);

      [-0.17, 0.17].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.14, 6, 12), pupMat);
        leg.position.set(x, 0.15, 0.05);
        leg.castShadow = true;
        root.add(leg);
      });

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.055, 10, 24), terracottaMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, 0.68, 0);
      root.add(collar);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), goldMat);
      bell.position.set(0, 0.62, 0.29);
      root.add(bell);

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.3, -0.32);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.26, 6, 10), pupMat);
      tail.position.set(0, 0.16, -0.05);
      tail.rotation.x = -0.3;
      tailPivot.add(tail);
      root.add(tailPivot);

      // Left arm (resting / gentle sway)
      const armL = new THREE.Group();
      armL.position.set(-0.32, 0.55, 0.08);
      const al = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.2, 6, 10), pupMat);
      al.rotation.z = 0.55;
      al.position.set(-0.1, -0.04, 0);
      al.castShadow = true;
      armL.add(al);
      root.add(armL);

      waveArm = new THREE.Group();
      waveArm.position.set(0.32, 0.55, 0.08);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.2, 6, 10), pupMat);
      arm.rotation.z = -0.6;
      arm.position.set(0.1, 0.08, 0);
      arm.castShadow = true;
      waveArm.add(arm);
      root.add(waveArm);

      head.position.set(0, 1.0, 0.03);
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
      const teddyMat = new THREE.MeshStandardMaterial({ color: 0xa97d5a, roughness: 0.94 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 22, 18), teddyMat);
      body.scale.set(0.96, 1.05, 0.92);
      body.position.set(0, 0.42, 0);
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), creamMat);
      belly.scale.set(0.92, 0.96, 0.5);
      belly.position.set(0, 0.38, 0.26);
      root.add(belly);

      [-0.18, 0.18].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.13, 6, 12), teddyMat);
        leg.position.set(x, 0.15, 0.04);
        leg.castShadow = true;
        root.add(leg);
      });

      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.062, 10, 24), goldMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(0, 0.69, 0);
      root.add(scarf);

      // Left arm (resting / gentle sway)
      const armL = new THREE.Group();
      armL.position.set(-0.35, 0.54, 0.05);
      const al = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 6, 10), teddyMat);
      al.rotation.z = 0.55;
      al.position.set(-0.11, -0.04, 0);
      al.castShadow = true;
      armL.add(al);
      root.add(armL);

      waveArm = new THREE.Group();
      waveArm.position.set(0.35, 0.54, 0.05);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 6, 10), teddyMat);
      arm.rotation.z = -0.6;
      arm.position.set(0.11, 0.08, 0);
      arm.castShadow = true;
      waveArm.add(arm);
      root.add(waveArm);

      head.position.set(0, 1.02, 0.02);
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
      // Tabby Kitten (consistent marmalade body AND legs!)
      const catMat = new THREE.MeshStandardMaterial({ color: 0xe39b5d, roughness: 0.9 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xa5622e, roughness: 0.9 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), catMat);
      body.scale.set(0.96, 1.02, 0.92);
      body.position.set(0, 0.4, 0);
      body.castShadow = true;
      root.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), creamMat);
      belly.scale.set(0.88, 0.92, 0.48);
      belly.position.set(0, 0.36, 0.25);
      root.add(belly);

      [-0.16, 0.16].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.13, 6, 12), catMat);
        leg.position.set(x, 0.14, 0.04);
        leg.castShadow = true;
        root.add(leg);
      });

      tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.28, -0.28);
      const tc = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.24, 0.18, -0.1),
        new THREE.Vector3(0.28, 0.46, -0.05),
      ]);
      const tail = new THREE.Mesh(new THREE.TubeGeometry(tc, 14, 0.055, 10, false), catMat);
      tailPivot.add(tail);
      root.add(tailPivot);

      // Left arm (resting / gentle sway)
      const armL = new THREE.Group();
      armL.position.set(-0.3, 0.52, 0.08);
      const al = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.19, 6, 10), catMat);
      al.rotation.z = 0.52;
      al.position.set(-0.1, -0.04, 0);
      al.castShadow = true;
      armL.add(al);
      root.add(armL);

      waveArm = new THREE.Group();
      waveArm.position.set(0.3, 0.52, 0.08);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.19, 6, 10), catMat);
      arm.rotation.z = -0.58;
      arm.position.set(0.1, 0.08, 0);
      arm.castShadow = true;
      waveArm.add(arm);
      root.add(waveArm);

      head.position.set(0, 0.96, 0.02);
      root.add(head);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.39, 24, 20), catMat);
      hm.scale.set(1.08, 0.92, 0.96);
      hm.castShadow = true;
      head.add(hm);

      [-0.08, 0, 0.08].forEach((x) => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.1, 0.035), stripeMat);
        s.position.set(x, 0.28, 0.25);
        s.rotation.x = -0.45;
        head.add(s);
      });

      earL = new THREE.Group();
      earL.position.set(-0.25, 0.32, 0);
      const el = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.25, 12), catMat);
      el.rotation.z = 0.28;
      earL.add(el);
      head.add(earL);

      earR = new THREE.Group();
      earR.position.set(0.25, 0.32, 0);
      const er = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.25, 12), catMat);
      er.rotation.z = -0.28;
      earR.add(er);
      head.add(earR);

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), terracottaMat);
      nose.scale.set(1.2, 0.85, 0.8);
      nose.position.set(0, -0.05, 0.36);
      head.add(nose);

      eyes = addFrontFace(head, 0.34, 0.165, 0.05, 0.056);
    }

    // Subtle celebration confetti chips
    const confettiColors = [0xb58a42, 0x2d6a4f, 0xc76d59, 0x1f1a17, 0xf7f1e3];
    const chips = Array.from({ length: 14 }, (_, i) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.048, 0.015),
        new THREE.MeshStandardMaterial({ color: confettiColors[i % confettiColors.length], roughness: 0.55 })
      );
      scene.add(m);
      return {
        m,
        angle: (i / 14) * Math.PI * 2,
        speed: 0.7 + Math.random() * 0.6,
        vy: 1.4 + Math.random() * 1.1,
      };
    });

    const resize = () => {
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 220;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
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
        // Joyful spring hop & gentle front-facing sway
        root.position.y = Math.abs(Math.sin(t * 5.2)) * 0.16;
        root.rotation.y = Math.sin(t * 2.1) * 0.18;
        head.rotation.z = Math.sin(t * 3.4) * 0.08;
        if (waveArm) waveArm.rotation.z = Math.sin(t * 9.5) * 0.42 + 0.3;
        if (earL) earL.rotation.z = Math.sin(t * 5.2) * 0.1;
        if (earR) earR.rotation.z = -Math.sin(t * 5.2) * 0.1;
        if (tailPivot) tailPivot.rotation.z = Math.sin(t * 11) * 0.3;

        // Cute blink every ~2.6s
        const blinkPhase = t % 2.6;
        const eyeScaleY = blinkPhase > 2.46 ? 0.12 : 1;
        eyes.forEach((e) => {
          e.scale.y = eyeScaleY;
        });

        // Celebratory confetti burst
        const ct = loop ? t % 2.8 : Math.min(t, 2.8);
        chips.forEach((c) => {
          const r = c.speed * ct * 0.9;
          c.m.position.x = Math.cos(c.angle) * r;
          c.m.position.z = Math.sin(c.angle) * r * 0.4;
          c.m.position.y = 0.8 + c.vy * ct - 2.1 * ct * ct;
          c.m.rotation.x = ct * 4;
          c.m.rotation.y = ct * 5;
          c.m.visible = c.m.position.y > 0.02 && ct < 1.9;
        });
      } else {
        chips.forEach((c) => {
          c.m.visible = false;
        });
      }

      renderer.render(scene, camera);

      if (!loop && t >= 2.55 && !completed) {
        completed = true;
        onComplete?.();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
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
  }, [chosen, loop, onComplete]);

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
