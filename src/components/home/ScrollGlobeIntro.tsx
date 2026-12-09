import { useEffect, useRef, useState } from 'react';
import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  BackSide,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { prefersReducedMotion } from '@/animations/motion';
import { decodeWorldRings } from './scrollGlobeGeo';

const W = Math.PI * 2;
const H = (W * 9) / 16;
const TP = W;

const RC = 1.7;
const PH = 2.75;
const LA = RC * PH;
const R0 = 0.07;
const K = 0.006;

const eio = (x: number) => {
  const clamped = Math.min(1, Math.max(0, x));
  return 0.5 - 0.5 * Math.cos(Math.PI * clamped);
};

const sm = (x: number) => {
  const clamped = Math.min(1, Math.max(0, x));
  return clamped * clamped * (3 - 2 * clamped);
};

function pathPoint(l: number, f: number): [number, number] {
  let ax: number;
  let az: number;
  if (l <= LA) {
    const p = PH - l / RC;
    ax = RC * Math.sin(p);
    az = RC * Math.cos(p);
  } else {
    ax = -(l - LA);
    az = RC;
  }
  return [ax + (W / 2 - l - ax) * f, az + (RC - az) * f];
}

function paintWorldTexture(
  rings: Array<Array<[number, number]>>,
  globe: boolean,
  cw: number,
  ch: number,
  anisotropy: number,
): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const fallback = new CanvasTexture(canvas);
    fallback.colorSpace = SRGBColorSpace;
    return fallback;
  }

  const scale = cw / 4096;
  const project = (lo: number, la: number): [number, number] => [
    ((lo + 180) / 360) * cw,
    ((90 - la) / 180) * ch,
  ];

  if (globe) {
    ctx.fillStyle = 'rgba(9,34,56,.88)';
    ctx.fillRect(0, 0, cw, ch);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, '#0e3050');
    grad.addColorStop(1, '#08233b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }

  ctx.strokeStyle = globe ? 'rgba(220,235,241,.26)' : 'rgba(220,235,241,.10)';
  ctx.lineWidth = 2 * scale;
  const step = globe ? 15 : 30;
  for (let lo = -180; lo <= 180; lo += step) {
    ctx.beginPath();
    ctx.moveTo(...project(lo, 90));
    ctx.lineTo(...project(lo, -90));
    ctx.stroke();
  }
  for (let la = -90 + step; la < 90; la += step) {
    ctx.beginPath();
    ctx.moveTo(...project(-180, la));
    ctx.lineTo(...project(180, la));
    ctx.stroke();
  }

  ctx.lineJoin = 'round';
  const targetRings = globe
    ? rings.concat([
        [
          [-190, -70],
          [190, -70],
          [190, -100],
          [-190, -100],
        ],
      ])
    : rings;

  for (const ring of targetRings) {
    ctx.beginPath();
    ring.forEach((pt, idx) => {
      const [x, y] = project(pt[0], pt[1]);
      if (idx > 0) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = globe ? 'rgba(220,235,241,.12)' : 'rgba(208,184,135,.5)';
    ctx.fill();

    ctx.strokeStyle = globe ? 'rgba(220,235,241,.95)' : 'rgba(247,245,239,.8)';
    ctx.lineWidth = (globe ? 3.5 : 2.5) * scale;
    ctx.beginPath();
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      if (Math.abs(a[0]) >= 179.5 && Math.abs(b[0]) >= 179.5 && a[0] * b[0] > 0) {
        continue;
      }
      ctx.moveTo(...project(a[0], a[1]));
      ctx.lineTo(...project(b[0], b[1]));
    }
    ctx.stroke();
  }

  const texture = new CanvasTexture(canvas);
  texture.anisotropy = Math.min(8, anisotropy);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function createHaloTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 60, 128, 128, 128);
    grad.addColorStop(0, 'rgba(120,185,240,.5)');
    grad.addColorStop(1, 'rgba(120,185,240,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

type ScrollGlobeIntroProps = {
  onRevealStart?: () => void;
  onComplete: () => void;
};

const FADE_DURATION_MS = 700;

export function ScrollGlobeIntro({
  onRevealStart,
  onComplete,
}: ScrollGlobeIntroProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  onRevealStartRef.current = onRevealStart;
  onCompleteRef.current = onComplete;

  const exitingRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const [fadingOut, setFadingOut] = useState(false);
  const [disabled, setDisabled] = useState(() => prefersReducedMotion());

  const triggerExit = () => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setFadingOut(true);
    onRevealStartRef.current?.();
    exitTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, FADE_DURATION_MS);
  };

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setDisabled(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!disabled) return;
    onRevealStartRef.current?.();
    onCompleteRef.current();
  }, [disabled]);

  useEffect(() => {
    if (disabled) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    window.scrollTo({ top: 0, behavior: 'auto' });
    overlayRef.current?.focus({ preventScroll: true });

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [disabled]);

  useEffect(() => {
    if (disabled) return;
    const overlay = overlayRef.current;
    const stage = stageRef.current;
    if (!overlay || !stage) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setDisabled(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    stage.appendChild(renderer.domElement);

    const scene = new Scene();
    scene.background = new Color(0x071d33);

    const cam = new PerspectiveCamera(40, 16 / 9, 0.1, 50);
    cam.position.z = W / (2 * Math.tan(MathUtils.degToRad(20)) * (16 / 9));
    cam.lookAt(0, 0, 0);

    const resize = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width > 0 && height > 0) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height, false);
      }
    };
    resize();

    const rings = decodeWorldRings();
    const maxTexSize = renderer.capabilities.maxTextureSize || 4096;
    const cw = maxTexSize >= 4096 ? 4096 : 2048;
    const ch = cw / 2;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const globeTex = paintWorldTexture(rings, true, cw, ch, maxAniso);
    const mapTex = paintWorldTexture(rings, false, cw, ch, maxAniso);
    const haloTex = createHaloTexture();

    scene.add(new AmbientLight(0x9fb8c8, 0.7));
    const key = new DirectionalLight(0xf7f5ef, 1.0);
    key.position.set(-3, 4, 6);
    scene.add(key);
    const gold = new PointLight(0xc5a052, 1.2, 30, 1);
    gold.position.set(5, 1, 3);
    scene.add(gold);

    const makeGlobeMaterial = (side: typeof BackSide | typeof FrontSide, opacity: number) => {
      const mat = new MeshStandardMaterial({
        map: globeTex,
        roughness: 0.5,
        metalness: 0.2,
        side,
        transparent: true,
        opacity,
        depthWrite: false,
      });
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          'float fr=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),2.2);totalEmissiveRadiance=diffuseColor.rgb*.8+vec3(.45,.72,.95)*fr*1.4;',
        );
      };
      return mat;
    };

    const sphereGeo = new SphereGeometry(0.95, 96, 64);
    const backMat = makeGlobeMaterial(BackSide, 0.45);
    const frontMat = makeGlobeMaterial(FrontSide, 0.95);
    const back = new Mesh(sphereGeo, backMat);
    const front = new Mesh(sphereGeo, frontMat);
    back.renderOrder = 1;
    front.renderOrder = 2;

    const spin = new Group();
    spin.add(back, front);
    const tilt = new Group();
    tilt.rotation.x = 0.18;
    tilt.add(spin);
    const globe = new Group();
    globe.add(tilt);
    scene.add(globe);

    const haloMat = new SpriteMaterial({
      map: haloTex,
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    });
    const halo = new Sprite(haloMat);
    halo.position.z = -0.6;
    halo.scale.setScalar(3.6);
    scene.add(halo);

    const NX = 260;
    const NY = 40;
    const sheetGeo = new PlaneGeometry(W, H, NX, NY);
    const posAttr = sheetGeo.attributes.position as BufferAttribute;
    const vertexCount = posAttr.count;
    const ox = new Float32Array(vertexCount);
    const oy = new Float32Array(vertexCount);
    for (let i = 0; i < vertexCount; i++) {
      ox[i] = posAttr.getX(i);
      oy[i] = posAttr.getY(i);
    }

    const sheetMat = new MeshStandardMaterial({
      map: mapTex,
      emissive: 0xffffff,
      emissiveMap: mapTex,
      emissiveIntensity: 0.5,
      roughness: 0.6,
      metalness: 0.15,
      side: DoubleSide,
      vertexColors: true,
    });
    sheetMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;',
      );
    };

    const colors = new Float32Array(vertexCount * 3);
    sheetGeo.setAttribute('color', new BufferAttribute(colors, 3));
    const sheet = new Mesh(sheetGeo, sheetMat);
    scene.add(sheet);

    const sheetUpdate = (lr: number, f: number, q: number) => {
      const ys = 0.5 + 0.28 * sm((q - 0.05) / 0.5) + 0.22 * f;
      const ramp = sm(q * 7);
      const h = pathPoint(lr, f);
      const h2 = pathPoint(lr + 0.01, f);
      let tx = h2[0] - h[0];
      let tz = h2[1] - h[1];
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl;
      tz /= tl;
      const nx = tz;
      const nz = -tx;

      for (let i = 0; i < vertexCount; i++) {
        const l = W / 2 - ox[i];
        let x: number;
        let z: number;
        if (l <= lr) {
          const pt = pathPoint(l, f);
          x = pt[0];
          z = pt[1];
        } else {
          const s = l - lr;
          const c = (-R0 + Math.sqrt(R0 * R0 + 2 * K * s)) / K;
          const rho = R0 + K * c;
          const sn = rho * Math.sin(c);
          const cs = rho * (1 - Math.cos(c));
          x = h[0] + tx * sn - nx * cs;
          z = h[1] + tz * sn - nz * cs;
        }
        posAttr.setXYZ(i, x, oy[i] * ys, z);
        const b = (0.25 + 0.75 * sm((z + 1.2) / 1.6)) * ramp;
        const ci = i * 3;
        colors[ci] = b;
        colors[ci + 1] = b;
        colors[ci + 2] = b;
      }

      posAttr.needsUpdate = true;
      (sheetGeo.attributes.color as BufferAttribute).needsUpdate = true;
      sheetGeo.computeVertexNormals();
    };

    let target = 0;
    let ps = 0;
    let frameId = 0;

    const readScroll = () => {
      const scrollable = Math.max(1, overlay.scrollHeight - overlay.clientHeight);
      target = Math.min(1, Math.max(0, overlay.scrollTop / scrollable));
    };

    const renderFrame = (p: number) => {
      spin.rotation.y = 4.36 + p * TP * 2.2;
      const q = eio((p - 0.12) / 0.5);
      const f = sm((p - 0.55) / 0.23);
      sheetUpdate(q * W * 1.0001, f, q);
      sheet.visible = q > 0;

      const g = 1 - sm((p - 0.4) / 0.25);
      globe.visible = g > 0.01;
      frontMat.opacity = 0.95 * g;
      backMat.opacity = 0.45 * g;
      halo.scale.setScalar(3.6);
      haloMat.opacity = g;

      const pm = ((W / 2) * RC) / cam.position.z;
      const pan = eio((p - 0.78) / 0.22);
      const cx = -pm * f + 2 * pm * pan;
      cam.position.x = cx;
      cam.lookAt(cx, 0, 0);

      if (hintRef.current) {
        hintRef.current.style.opacity = p < 0.02 ? '0.6' : '0';
      }
      if (skipRef.current) {
        skipRef.current.style.opacity = p < 0.96 ? '0.78' : '0';
        skipRef.current.style.pointerEvents = p < 0.96 ? 'auto' : 'none';
      }
    };

    const stopLoop = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    };

    const tick = () => {
      frameId = 0;
      if (document.visibilityState !== 'visible') return;
      readScroll();
      const diff = target - ps;
      if (Math.abs(diff) < 0.0002) {
        ps = target;
      } else {
        ps += diff * 0.1;
      }

      const atBottom =
        target >= 0.995 ||
        overlay.scrollTop + overlay.clientHeight >= overlay.scrollHeight - 4;
      if (!exitingRef.current && atBottom && ps >= 0.99) {
        ps = 1;
        renderFrame(1);
        renderer.render(scene, cam);
        stopLoop();
        triggerExit();
        return;
      }

      renderFrame(ps);
      renderer.render(scene, cam);
      frameId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!frameId && document.visibilityState === 'visible' && !exitingRef.current) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      readScroll();
      startLoop();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        readScroll();
        startLoop();
      } else {
        stopLoop();
      }
    };

    let resizeObserver: ResizeObserver | undefined;
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(stage);
    }

    overlay.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);

    readScroll();
    ps = target;
    renderFrame(ps);
    renderer.render(scene, cam);
    startLoop();

    return () => {
      stopLoop();
      overlay.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver?.disconnect();

      if (renderer.domElement.parentNode === stage) {
        stage.removeChild(renderer.domElement);
      }
      sphereGeo.dispose();
      sheetGeo.dispose();
      backMat.dispose();
      frontMat.dispose();
      haloMat.dispose();
      sheetMat.dispose();
      globeTex.dispose();
      mapTex.dispose();
      haloTex.dispose();
      renderer.dispose();
    };
  }, [disabled]);

  if (disabled) {
    return null;
  }

  return (
    <div
      ref={overlayRef}
      tabIndex={-1}
      data-lenis-prevent
      className={`scroll-globe-overlay${fadingOut ? ' is-fading-out' : ''}`}
      aria-label="Interactive 3D Diplomatic Globe Introduction"
    >
      <div className="scroll-globe-track">
        <div className="scroll-globe-sticky">
          <div
            ref={stageRef}
            className="scroll-globe-canvas-wrap"
            aria-hidden="true"
          />
          <div ref={hintRef} className="scroll-globe-hint" aria-hidden="true">
            SCROLL
          </div>
          <button
            ref={skipRef}
            type="button"
            onClick={triggerExit}
            className="scroll-globe-skip"
          >
            <span>Skip Intro</span>
            <span className="material-symbols-outlined text-sm" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
