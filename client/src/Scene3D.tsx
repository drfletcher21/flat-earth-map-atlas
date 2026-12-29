import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { City, Model, Place } from "./data";
import { PLACES } from "./data";
import earthDayUrl from "./assets/earth-day-disc.jpg";
import earthNightUrl from "./assets/earth-night-disc.jpg";
import earthCloudsUrl from "./assets/earth-clouds-disc.jpg";
import iceShelfUrl from "./assets/ice-shelf.jpg";

export function project(lat: number, lon: number, R = 10): { x: number; z: number } {
  const r = ((90 - lat) / 180) * R;
  const a = ((lon - 20) * Math.PI) / 180;
  return { x: r * Math.sin(a), z: -r * Math.cos(a) };
}

// Transparent overlay: graticule rings + labels only — the photographic
// NASA Blue Marble / Black Marble disc texture sits underneath.
function overlayTexture(showGrid: boolean, showLabels: boolean, centerLabel: string, edgeLabel: string, parchment = false): THREE.CanvasTexture {
  const S = 2048, c = document.createElement("canvas"); c.width = S; c.height = S;
  const g = c.getContext("2d")!;
  const cx = S / 2, cy = S / 2, R = S / 2 - 6;
  const pt = (lat: number, lon: number) => {
    const r = ((90 - lat) / 180) * R, a = ((lon - 20) * Math.PI) / 180;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)] as const;
  };
  if (parchment) {
    // antique wash over the photograph: sepia veil, age spots, burnt rim
    g.fillStyle = "rgba(196,158,96,0.42)";
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 420; i++) {
      const a = (i * 2.399963) % (Math.PI * 2), rr = R * Math.sqrt(((i * 104729) % 1000) / 1000);
      g.beginPath(); g.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3 + ((i * 29) % 30), 0, Math.PI * 2);
      g.fillStyle = `rgba(122,84,38,${0.04 + ((i * 7) % 10) / 160})`; g.fill();
    }
    const eg = g.createRadialGradient(cx, cy, R * 0.80, cx, cy, R);
    eg.addColorStop(0, "rgba(88,56,22,0)"); eg.addColorStop(1, "rgba(88,56,22,0.6)");
    g.fillStyle = eg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
  }
  if (showGrid) {
    g.strokeStyle = parchment ? "rgba(92,61,18,0.5)" : "rgba(226,205,160,0.30)"; g.lineWidth = 1.4;
    for (const lat of [60, 30, 0, -30, -60]) { g.beginPath(); g.arc(cx, cy, ((90 - lat) / 180) * R, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = parchment ? "rgba(92,61,18,0.32)" : "rgba(226,205,160,0.18)";
    for (let lon = -180; lon < 180; lon += 30) {
      const [x, y] = pt(-85, lon); g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
    }
    g.fillStyle = parchment ? "rgba(74,48,16,0.9)" : "rgba(240,230,205,0.75)"; g.font = "600 25px Georgia";
    g.fillText("EQUATOR", cx + ((90 - 0) / 180) * R * 0.72, cy - 8);
    g.fillText("TROPIC RINGS · 30°", cx - R * 0.62, cy - R * 0.30);
  }
  if (showLabels) {
    g.textAlign = "center";
    g.shadowColor = "rgba(0,0,0,0.85)"; g.shadowBlur = 7;
    g.fillStyle = parchment ? "#3f2a10" : "rgba(245,240,226,0.92)"; g.font = "600 33px Georgia";
    const label = (t: string, lat: number, lon: number) => { const [x, y] = pt(lat, lon); g.fillText(t, x, y); };
    label("NORTH AMERICA", 48, -102); label("SOUTH AMERICA", -18, -60); label("AFRICA", 6, 20);
    label("EURASIA", 52, 85); label("AUSTRALIA", -26, 134); label("EUROPE", 50, 14);
    g.font = "700 29px Georgia"; g.fillStyle = parchment ? "#5c3d12" : "#ffe9a8";
    g.fillText(centerLabel, cx, cy + 6);
    g.font = "600 25px Georgia"; g.fillStyle = parchment ? "#6e4f24" : "rgba(205,238,250,0.9)";
    g.fillText(edgeLabel, cx, cy + R * 0.90);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Procedural detail texture (value-noise fbm) for rock / stone / land surfaces
function noiseTexture(base: string, dark: string, light: string, size = 512, strata = false): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  let seed = 1234567;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let oct = 0; oct < 5; oct++) {
    const cells = 4 * Math.pow(2, oct), cell = size / cells;
    const layer = document.createElement("canvas"); layer.width = layer.height = cells;
    const lg = layer.getContext("2d")!;
    const img = lg.createImageData(cells, cells);
    for (let i = 0; i < cells * cells; i++) {
      const v = Math.floor(rnd() * 255);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
    g.globalAlpha = 0.16 / (oct * 0.55 + 1);
    g.globalCompositeOperation = oct % 2 ? "overlay" : "soft-light";
    g.imageSmoothingEnabled = true;
    g.drawImage(layer, 0, 0, size, size);
    void cell;
  }
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  // speckle grain
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rnd() > 0.5 ? dark : light;
    g.globalAlpha = 0.05 + rnd() * 0.13;
    g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * 2.4, 1 + rnd() * 2.4);
  }
  g.globalAlpha = 1;
  if (strata) {
    for (let y = 0; y < size; y += 7 + rnd() * 16) {
      g.fillStyle = dark; g.globalAlpha = 0.10 + rnd() * 0.16;
      g.fillRect(0, y, size, 1.5 + rnd() * 3.5);
    }
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function loadTex(url: string): THREE.Texture {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function textSprite(text: string, color = "#cfe8ff", size = 42): THREE.Sprite {
  const c = document.createElement("canvas"); c.width = 512; c.height = 96;
  const g = c.getContext("2d")!;
  g.font = `600 ${size}px Georgia`; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "rgba(0,0,0,0.9)"; g.shadowBlur = 8;
  g.fillStyle = color; g.fillText(text, 256, 48);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.95 }));
  sp.scale.set(3.4, 0.64, 1);
  return sp;
}

let _glowTex: THREE.CanvasTexture | null = null;
function glowTexture(): THREE.CanvasTexture {
  if (_glowTex) return _glowTex;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64,64,0,64,64,64);
  gr.addColorStop(0,"rgba(255,255,255,1)"); gr.addColorStop(0.35,"rgba(255,255,255,0.45)"); gr.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0,0,128,128);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}
// Constellation star patterns (2D offsets) placed on dome
const CONSTELLATIONS: { name: string; az: number; el: number; pts: [number, number][]; lines: [number, number][] }[] = [
 { name:"URSA MAJOR", az:20, el:58, pts:[[0,0],[.5,.15],[1,.1],[1.5,.35],[1.9,.9],[2.5,1.05],[2.45,.45]], lines:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]] },
 { name:"CASSIOPEIA", az:95, el:62, pts:[[0,0],[.5,.45],[1,.05],[1.5,.5],[2,.1]], lines:[[0,1],[1,2],[2,3],[3,4]] },
 { name:"ORION", az:170, el:38, pts:[[-.6,1],[.6,1],[-.18,.25],[0,.18],[.18,.1],[-.45,-.9],[.5,-.85],[0,1.35]], lines:[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,7],[7,1]] },
 { name:"SOUTHERN CROSS", az:255, el:30, pts:[[0,1],[0,-1],[-.55,.1],[.55,.25],[.18,-.35]], lines:[[0,1],[2,3]] },
 { name:"CYGNUS", az:310, el:55, pts:[[0,1.2],[0,.4],[0,-.5],[-.8,.55],[.8,.55]], lines:[[0,1],[1,2],[3,1],[1,4]] },
 { name:"LEO", az:140, el:48, pts:[[0,0],[.4,.5],[.9,.55],[1.2,.1],[1.8,-.15],[2.3,.15]], lines:[[0,1],[1,2],[2,3],[3,4],[4,5]] },
];
const ZODIAC = ["ARIES","TAURUS","GEMINI","CANCER","LEO","VIRGO","LIBRA","SCORPIUS","SAGITTARIUS","CAPRICORN","AQUARIUS","PISCES"];

export interface SceneProps {
  model: Model; time: number; playing: boolean; season: "summer" | "equinox" | "winter";
  layers: { continents: boolean; grid: boolean; labels: boolean; routes: boolean; dome: boolean; paths: boolean; ice: boolean; constellations: boolean; clouds: boolean; outer: boolean };
  domeOpacity: number; cameraPreset: string; presetNonce: number;
  styleMode: "realistic" | "parchment"; ancientScene: string | null;
  routeFrom: City; routeTo: City; onPoleClick: () => void;
  pinpoint: Place | null; onPlaceClick: (id: string) => void;
}

export function Scene3D(props: SceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(props);
  stateRef.current = props;
  const apiRef = useRef<{ setPreset: (p: string) => void } | null>(null);

  useEffect(() => { apiRef.current?.setPreset(props.cameraPreset); }, [props.cameraPreset, props.presetNonce]);

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%"; renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block"; renderer.domElement.style.touchAction = "none";
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04070f, 0.0042);
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
    camera.position.set(0, 27, 4.5); // TOP OF FIRMAMENT hero view
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 4; controls.maxDistance = 55;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0x5a6d94, 0.55));
    const hemi = new THREE.HemisphereLight(0x8fb4d8, 0x1a1c22, 0.35); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff2d8, 0.55); key.position.set(8, 16, 6); scene.add(key);
    const rim = new THREE.DirectionalLight(0x6fa8c8, 0.35); rim.position.set(-12, 4, -8); scene.add(rim);

    // starfield background
    {
      const n = 2600, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), r = 70 + Math.random() * 30;
        pos[i*3] = r * Math.sin(ph) * Math.cos(th); pos[i*3+1] = Math.abs(r * Math.cos(ph)) * 0.7 - 8; pos[i*3+2] = r * Math.sin(ph) * Math.sin(th);
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const c = document.createElement("canvas"); c.width = c.height = 32;
      const g = c.getContext("2d")!; const gr = g.createRadialGradient(16,16,0,16,16,16);
      gr.addColorStop(0,"rgba(255,255,255,1)"); gr.addColorStop(1,"rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0,0,32,32);
      const starTex = new THREE.CanvasTexture(c);
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.34, map: starTex, transparent: true, depthWrite: false, color: 0xcfe0ff, opacity: 0.62 })));
      const n2 = 500, pos2 = new Float32Array(n2 * 3);
      for (let i = 0; i < n2; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), r = 46 + Math.random() * 18;
        pos2[i*3] = r * Math.sin(ph) * Math.cos(th); pos2[i*3+1] = Math.abs(r * Math.cos(ph)) * 0.7 - 6; pos2[i*3+2] = r * Math.sin(ph) * Math.sin(th); }
      const geo2 = new THREE.BufferGeometry(); geo2.setAttribute("position", new THREE.BufferAttribute(pos2, 3));
      scene.add(new THREE.Points(geo2, new THREE.PointsMaterial({ size: 0.55, map: starTex, transparent: true, depthWrite: false, color: 0xffe9c4, opacity: 0.8 })));
    }

    const world = new THREE.Group(); scene.add(world);
    // Photographic disc: NASA Blue Marble (day) + Black Marble (night lights),
    // reprojected north-polar azimuthal; sun pool, ocean glint, atmosphere rim.
    const discUniforms = {
      dayMap: { value: loadTex(earthDayUrl) },
      nightMap: { value: loadTex(earthNightUrl) },
      sunXZ: { value: new THREE.Vector2(0, 0) },
      poolR: { value: 4.6 },
      parchmentMix: { value: 0 },
    };
    const discMat = new THREE.ShaderMaterial({
      uniforms: discUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform sampler2D dayMap; uniform sampler2D nightMap;
        uniform vec2 sunXZ; uniform float poolR; uniform float parchmentMix;
        varying vec2 vUv;
        void main(){
          vec3 day = texture2D(dayMap, vUv).rgb;
          vec3 night = texture2D(nightMap, vUv).rgb;
          vec2 xz = vec2((vUv.x - 0.5) * 20.0, (0.5 - vUv.y) * 20.0);
          float d = distance(xz, sunXZ);
          float daylight = smoothstep(poolR * 1.95, poolR * 0.35, d);
          daylight = pow(daylight, 1.25);
          // real Earth visible across the whole disc: blue earthshine base,
          // full Blue Marble colour inside the sun's daylight pool
          vec3 earthshine = day * vec3(0.42, 0.52, 0.72) * 0.85;
          vec3 col = mix(earthshine, day * 1.28, daylight);
          col += night * (1.0 - daylight) * 1.35;
          // warm terminator band around the pool edge
          float term = smoothstep(poolR * 2.1, poolR * 1.15, d) * (1.0 - daylight);
          col += day * vec3(1.0, 0.52, 0.26) * term * 0.30;
          // ocean sun glint (blue-dominant dark pixels = water)
          float ocean = smoothstep(0.02, 0.10, day.b - day.r) * smoothstep(0.55, 0.18, day.b);
          float glint = pow(clamp(1.0 - d / (poolR * 1.25), 0.0, 1.0), 3.0);
          col += vec3(1.0, 0.86, 0.62) * ocean * glint * 0.55;
          // atmospheric scattering rim at the disc edge
          float rr = length(vUv - 0.5) * 2.0;
          float rimGlow = smoothstep(0.90, 1.0, rr);
          col += vec3(0.30, 0.55, 0.95) * rimGlow * (0.10 + daylight * 0.30);
          // parchment mode: sepia antique grade, flatter light
          float lum = dot(col, vec3(0.299, 0.587, 0.114));
          vec3 sepia = lum * vec3(1.22, 0.98, 0.66) + vec3(0.05, 0.03, 0.0);
          col = mix(col, sepia * (0.55 + daylight * 0.65), parchmentMix);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(10, 128), discMat);
    disc.rotation.x = -Math.PI / 2; world.add(disc);
    let overlayTex = overlayTexture(true, true, "NORTH POLE", "ICE WALL");
    const overlayMat = new THREE.MeshBasicMaterial({ map: overlayTex, transparent: true, depthWrite: false });
    const overlay = new THREE.Mesh(new THREE.CircleGeometry(10, 96), overlayMat);
    overlay.rotation.x = -Math.PI / 2; overlay.position.y = 0.018; overlay.renderOrder = 2; world.add(overlay);
    const rockTex = noiseTexture("#4a4038", "#241c14", "#8a7a66", 512, true);
    rockTex.repeat.set(18, 1);
    const discSide = new THREE.Mesh(new THREE.CylinderGeometry(10, 9.55, 0.6, 128, 1, true),
      new THREE.MeshStandardMaterial({ map: rockTex, color: 0x9a8c7c, roughness: 0.98, side: THREE.DoubleSide }));
    discSide.position.y = -0.3; world.add(discSide);
    const discBottom = new THREE.Mesh(new THREE.CircleGeometry(9.55, 64),
      new THREE.MeshStandardMaterial({ map: rockTex, color: 0x554a3e, roughness: 1 }));
    discBottom.rotation.x = Math.PI / 2; discBottom.position.y = -0.6; world.add(discBottom);
    // Square slab
    const square = new THREE.Group();
    const slabTex = noiseTexture("#5c5148", "#33291e", "#97876e", 512, true);
    slabTex.repeat.set(4, 4);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(21, 1.1, 21),
      new THREE.MeshStandardMaterial({ map: slabTex, color: 0xa89a86, roughness: 0.95 }));
    slab.position.y = -0.58; square.add(slab);
    for (const [sx, sz] of [[-9.6,-9.6],[9.6,-9.6],[-9.6,9.6],[9.6,9.6]] as const) {
      const angel = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.9, 6),
        new THREE.MeshStandardMaterial({ color: 0xd8cdb4, roughness: 0.65, emissive: 0x1a1408 }));
      angel.position.set(sx, 0.95, sz); square.add(angel);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8),
        new THREE.MeshStandardMaterial({ color: 0xf5efdc, roughness: 0.6 }));
      wing.scale.set(1.5, 0.45, 0.5); wing.position.set(sx, 1.45, sz); square.add(wing);
    }
    square.visible = false; world.add(square);
    // Bowl (concave)
    const bowlTex = noiseTexture("#33506e", "#16283e", "#6d8cae", 512);
    bowlTex.repeat.set(8, 3);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(11, 64, 24, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ map: bowlTex, color: 0xbcccdc, roughness: 0.85, side: THREE.DoubleSide }));
    bowl.position.y = 4.4; bowl.visible = false; world.add(bowl);
    // Torus
    const torus = new THREE.Mesh(new THREE.TorusGeometry(7, 2.6, 36, 96),
      new THREE.MeshStandardMaterial({ map: bowlTex, color: 0xaebfd2, roughness: 0.8 }));
    torus.rotation.x = Math.PI / 2; torus.visible = false; world.add(torus);

    // Ice wall: Antarctic ice-shelf cliff (textured) + irregular ice chunks
    const iceGroup = new THREE.Group(); world.add(iceGroup);
    {
      const iceTex = loadTex(iceShelfUrl);
      iceTex.wrapS = THREE.RepeatWrapping; iceTex.repeat.set(28, 1);
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(10.02, 10.12, 0.78, 160, 1, true),
        new THREE.MeshStandardMaterial({ map: iceTex, color: 0xe8f2f8, roughness: 0.52, side: THREE.DoubleSide }));
      cliff.position.y = 0.38; iceGroup.add(cliff);
      const shelfTex = loadTex(iceShelfUrl);
      shelfTex.wrapS = shelfTex.wrapT = THREE.RepeatWrapping; shelfTex.repeat.set(20, 2);
      const shelf = new THREE.Mesh(new THREE.RingGeometry(9.35, 10.05, 160, 1),
        new THREE.MeshStandardMaterial({ map: shelfTex, color: 0xc4d6e2, roughness: 0.62, transparent: true, opacity: 0.55 }));
      shelf.rotation.x = -Math.PI / 2; shelf.position.y = 0.78; iceGroup.add(shelf);
      const chunkGeo = new THREE.IcosahedronGeometry(0.23, 1);
      const cp = chunkGeo.getAttribute("position");
      for (let i = 0; i < cp.count; i++) {
        const n = 1 + Math.sin(i * 12.9898) * 0.22;
        cp.setXYZ(i, cp.getX(i) * n, cp.getY(i) * (1 + Math.cos(i * 7.3) * 0.3), cp.getZ(i) * n);
      }
      chunkGeo.computeVertexNormals();
      const chunkMat = new THREE.MeshStandardMaterial({ map: shelfTex, color: 0xbdcedd, roughness: 0.55, flatShading: true });
      const chunks = new THREE.InstancedMesh(chunkGeo, chunkMat, 190);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      for (let i = 0; i < 190; i++) {
        const a = (i / 190) * Math.PI * 2 + Math.sin(i * 3.7) * 0.012;
        const r = 9.72 + Math.sin(i * 7.3) * 0.22;
        e.set(Math.sin(i * 3.1) * 0.5, a * 3, Math.cos(i * 5.7) * 0.5); q.setFromEuler(e);
        const h = 0.4 + ((i * 37) % 10) / 13;
        sc.set(1 + ((i * 13) % 7) / 9, h, 1);
        v.set(Math.cos(a) * r, 0.66 + h * 0.12, Math.sin(a) * r);
        m.compose(v, q, sc); chunks.setMatrixAt(i, m);
      }
      iceGroup.add(chunks);
    }
    // Hidden gate in ice wall (easter egg — glows when camera nears edge)
    const gateAngle = 2.25;
    const gate = new THREE.Group();
    const gateArch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xd4a94e, emissive: 0x000000, roughness: 0.4 }));
    gate.add(gateArch);
    const gateLight = new THREE.PointLight(0xffc766, 0, 7); gateLight.position.y = 0.7; gate.add(gateLight);
    gate.position.set(Math.cos(gateAngle) * 9.9, 0.05, Math.sin(gateAngle) * 9.9);
    gate.rotation.y = -gateAngle + Math.PI / 2;
    world.add(gate);

    // North pole pin (clickable)
    const pin = new THREE.Group();
    const pinBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0xd4a94e, emissive: 0x664400, roughness: 0.3, metalness: 0.7 }));
    pinBall.position.y = 0.55; pinBall.name = "pole"; pin.add(pinBall);
    const pinStem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4a94e, metalness: 0.8, roughness: 0.3 }));
    pinStem.position.y = 0.27; pin.add(pinStem);
    world.add(pin);

    // Dome / firmament: near-invisible glass, fresnel edge only
    const domeUniforms = { uOpacity: { value: 0.14 } };
    const domeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: domeUniforms,
      vertexShader: "varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vW = mv.xyz; gl_Position = projectionMatrix * mv; }",
      fragmentShader: `uniform float uOpacity; varying vec3 vN; varying vec3 vW;
        void main(){
          float f = pow(1.0 - abs(dot(normalize(vN), normalize(-vW))), 3.0);
          vec3 col = mix(vec3(0.45,0.65,0.9), vec3(0.75,0.88,1.0), f);
          gl_FragColor = vec4(col, f * uOpacity * 2.6 + uOpacity * 0.10);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(10.6, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
    dome.renderOrder = 5; world.add(dome);
    const ribs = new THREE.Group();
    for (const el of [15, 35, 55, 75]) {
      const r = 10.6 * Math.cos(el * Math.PI / 180), y = 10.6 * Math.sin(el * Math.PI / 180);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 6, 128),
        new THREE.MeshBasicMaterial({ color: 0xc9a95c, transparent: true, opacity: 0.20 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = y; ribs.add(ring);
    }
    world.add(ribs);
    // Atmospheric scattering shell hugging the dome edge
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(10.95, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color(0x3d8fd0) } },
        vertexShader: "varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vW = mv.xyz; gl_Position = projectionMatrix * mv; }",
        fragmentShader: "uniform vec3 c; varying vec3 vN; varying vec3 vW; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(-vW))), 3.2); gl_FragColor = vec4(c, f * 0.55); }" }));
    atmo.renderOrder = 6; world.add(atmo);
    // Cloud layer: real NASA Blue Marble cloud composite, daylight-tinted
    const cloudGroup = new THREE.Group(); world.add(cloudGroup);
    {
      const cloudAlpha = loadTex(earthCloudsUrl);
      cloudAlpha.colorSpace = THREE.NoColorSpace;
      const cloudMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: {
          alphaMap: { value: cloudAlpha },
          sunXZ: discUniforms.sunXZ, poolR: discUniforms.poolR,
          parchmentMix: discUniforms.parchmentMix,
        },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform sampler2D alphaMap; uniform vec2 sunXZ; uniform float poolR; uniform float parchmentMix;
          varying vec2 vUv;
          void main(){
            float a = texture2D(alphaMap, vUv).g;
            vec2 xz = vec2((vUv.x - 0.5) * 19.84, (0.5 - vUv.y) * 19.84);
            float d = distance(xz, sunXZ);
            float daylight = pow(smoothstep(poolR * 1.95, poolR * 0.35, d), 1.25);
            vec3 nightCol = vec3(0.16, 0.20, 0.30);
            vec3 dayCol = vec3(1.04, 1.02, 0.99);
            vec3 col = mix(nightCol, dayCol, daylight);
            float term = smoothstep(poolR * 2.1, poolR * 1.15, d) * (1.0 - daylight);
            col += vec3(0.55, 0.26, 0.12) * term;
            col = mix(col, vec3(0.82, 0.72, 0.55), parchmentMix * 0.7);
            gl_FragColor = vec4(col, a * 0.62);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const clouds = new THREE.Mesh(new THREE.CircleGeometry(9.92, 96), cloudMat);
      clouds.rotation.x = -Math.PI / 2; clouds.position.y = 0.52; clouds.renderOrder = 4;
      cloudGroup.add(clouds);
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(9.92, 96),
        new THREE.MeshBasicMaterial({ color: 0x060a14, alphaMap: cloudAlpha, transparent: true,
          opacity: 0.16, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.14, 0.03, 0.10); shadow.renderOrder = 3;
      cloudGroup.add(shadow);
    }

    // --- Raised mountain ranges on the disc ---
    const terrainGroup = new THREE.Group(); world.add(terrainGroup);
    {
      const RANGES: { from: [number, number]; to: [number, number]; n: number; h: number }[] = [
        { from: [54, -126], to: [36, -108], n: 26, h: 0.62 },   // Rockies (lat,lon)
        { from: [6, -75], to: [-38, -70], n: 30, h: 0.78 },     // Andes
        { from: [34, 72], to: [28, 96], n: 24, h: 0.85 },       // Himalaya
        { from: [46, 6], to: [47, 15], n: 12, h: 0.5 },         // Alps
        { from: [32, -7], to: [34, 3], n: 10, h: 0.42 },        // Atlas
        { from: [-20, 147], to: [-37, 149], n: 14, h: 0.4 },    // Great Dividing
        { from: [2, 37], to: [-13, 35], n: 12, h: 0.48 },       // East African highlands
        { from: [42, 44], to: [41, 48], n: 8, h: 0.5 },         // Caucasus
        { from: [66, 60], to: [51, 58], n: 12, h: 0.36 },       // Urals
        { from: [35, 138], to: [43, 142], n: 9, h: 0.44 },      // Japan spine
        { from: [63, 8], to: [69, 18], n: 10, h: 0.42 },        // Scandes
        { from: [29, 100], to: [36, 104], n: 10, h: 0.55 },     // Tibetan rim
      ];
      let total = 0; for (const r of RANGES) total += r.n;
      const peakGeo = new THREE.ConeGeometry(0.20, 1, 9, 4);
      const ppk = peakGeo.getAttribute("position");
      for (let i = 0; i < ppk.count; i++) {
        const n = 1 + Math.sin(i * 9.7) * 0.16;
        ppk.setX(i, ppk.getX(i) * n); ppk.setZ(i, ppk.getZ(i) * (1 + Math.cos(i * 6.3) * 0.16));
      }
      peakGeo.computeVertexNormals();
      const peakMat = new THREE.MeshStandardMaterial({ roughness: 0.97, flatShading: true });
      const peaks = new THREE.InstancedMesh(peakGeo, peakMat, total);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      const rockCol = new THREE.Color(0x6a6258), snowCol = new THREE.Color(0xdde6ec), tmpCol = new THREE.Color();
      let idx = 0;
      for (const range of RANGES) {
        for (let i = 0; i < range.n; i++) {
          const t = range.n === 1 ? 0 : i / (range.n - 1);
          const lat = range.from[0] + (range.to[0] - range.from[0]) * t + Math.sin(i * 2.9) * 1.7;
          const lon = range.from[1] + (range.to[1] - range.from[1]) * t + Math.cos(i * 3.7) * 1.9;
          const p = project(lat, lon);
          const h = range.h * 0.30 * (0.55 + ((i * 37) % 10) / 12);
          e.set(0, i * 1.3, 0); q.setFromEuler(e);
          sc.set(1 + h * 0.7, h, 1 + h * 0.7);
          v.set(p.x, h / 2, p.z);
          m4.compose(v, q, sc); peaks.setMatrixAt(idx, m4);
          tmpCol.copy(rockCol).lerp(snowCol, THREE.MathUtils.clamp((h - 0.20) * 2.2, 0, 0.8));
          peaks.setColorAt(idx, tmpCol);
          idx++;
        }
      }
      terrainGroup.add(peaks);
    }
    // --- Outer lands beyond the ice wall (lore layer, toggleable) ---
    const outerGroup = new THREE.Group(); outerGroup.visible = false; world.add(outerGroup);
    {
      const outerLands: { name: string; angle: number; dist: number; r: number; col: number }[] = [
        { name: "TERRA INFINITA ?", angle: 0.4, dist: 15.5, r: 3.4, col: 0x8a9a7c },
        { name: "GREATER EARTH ?", angle: 1.5, dist: 16.5, r: 2.7, col: 0xa8b28e },
        { name: "NAGÛ REGIONS", angle: 2.6, dist: 15, r: 2.3, col: 0xb8a888 },
        { name: "ELYSIUM ?", angle: 3.7, dist: 16, r: 2.9, col: 0x84a48c },
        { name: "TERRA AUSTRALIS ?", angle: 4.8, dist: 15.5, r: 3.1, col: 0xa4b08c },
        { name: "LOKĀLOKA BEYOND", angle: 5.8, dist: 16.5, r: 2.4, col: 0x94a4ae },
      ];
      const landTex = noiseTexture("#5c6b4a", "#2e3a26", "#9aa87e", 512);
      landTex.repeat.set(3, 3);
      const causewayMat = new THREE.MeshStandardMaterial({ map: landTex, color: 0xb8a888, roughness: 0.9 });
      for (const land of outerLands) {
        const cx = Math.cos(land.angle) * land.dist, cz = Math.sin(land.angle) * land.dist;
        const blob = new THREE.Mesh(new THREE.CylinderGeometry(land.r, land.r * 1.12, 0.55, 14),
          new THREE.MeshStandardMaterial({ map: landTex, color: land.col, roughness: 0.97 }));
        blob.position.set(cx, 0.1, cz); blob.rotation.y = land.angle * 2.3;
        blob.scale.set(1, 1, 0.78);
        outerGroup.add(blob);
        for (let i = 0; i < 5; i++) {
          const a = land.angle + i * 1.26;
          const peak = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.8 + (i % 3) * 0.35, 6),
            new THREE.MeshStandardMaterial({ color: 0x6e675c, roughness: 0.97, flatShading: true }));
          peak.position.set(cx + Math.cos(a) * land.r * 0.5, 0.75, cz + Math.sin(a) * land.r * 0.38);
          outerGroup.add(peak);
        }
        const label = textSprite(land.name, "#ffb3a8", 38);
        label.scale.set(3.6, 0.66, 1); label.position.set(cx, 1.9, cz);
        outerGroup.add(label);
        // causeway across the ice ring connecting disc to outer land
        const innerR = 9.4, outerR = land.dist - land.r * 0.8;
        const len = outerR - innerR;
        const causeway = new THREE.Mesh(new THREE.BoxGeometry(len, 0.22, 0.55), causewayMat);
        const midR = (innerR + outerR) / 2;
        causeway.position.set(Math.cos(land.angle) * midR, 0.32, Math.sin(land.angle) * midR);
        causeway.rotation.y = -land.angle;
        outerGroup.add(causeway);
        // gate arch where causeway crosses the ice wall
        const gateArch2 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 10, 24, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0xd4a94e, emissive: 0x664400, roughness: 0.4 }));
        gateArch2.position.set(Math.cos(land.angle) * 9.95, 0.1, Math.sin(land.angle) * 9.95);
        gateArch2.rotation.y = -land.angle + Math.PI / 2;
        outerGroup.add(gateArch2);
      }
      const loreLabel = textSprite("OUTER LANDS — OLD-MAP LORE / CLAIMS, UNVERIFIED", "#ffb3a8", 34);
      loreLabel.scale.set(7.5, 1.35, 1); loreLabel.position.set(0, 3.4, -17.5);
      outerGroup.add(loreLabel);
    }

    // --- Ground-view pinpoints (clickable) ---
    const pinpointGroup = new THREE.Group(); world.add(pinpointGroup);
    const placeHitMeshes: THREE.Mesh[] = [];
    for (const place of PLACES) {
      const p = project(place.lat, place.lon);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xe8c87a }));
      dot.position.set(p.x, 0.22, p.z);
      dot.name = "place:" + place.id;
      pinpointGroup.add(dot); placeHitMeshes.push(dot);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd166, transparent: true, opacity: 0.55, depthWrite: false }));
      halo.scale.set(0.5, 0.5, 1); halo.position.copy(dot.position);
      pinpointGroup.add(halo);
    }
    const activePin = new THREE.Group(); activePin.visible = false; world.add(activePin);
    const activeBall = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xff6b9d }));
    activeBall.position.y = 0.55; activePin.add(activeBall);
    const activeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8),
      new THREE.MeshBasicMaterial({ color: 0xff6b9d }));
    activeStem.position.y = 0.27; activePin.add(activeStem);
    const activeRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xff6b9d, transparent: true, opacity: 0.85 }));
    activeRing.rotation.x = Math.PI / 2; activeRing.position.y = 0.06; activePin.add(activeRing);
    let activeLabel: THREE.Sprite | null = null;
    let lastPinpointId: string | null = "__init__";

    // Ancient-worlds overlay group (rebuilt per selection)
    const ancientGroup = new THREE.Group(); world.add(ancientGroup);

    // Constellations on dome
    const constGroup = new THREE.Group(); world.add(constGroup);
    const domePoint = (azDeg: number, elDeg: number, r = 10.45) => {
      const az = azDeg * Math.PI / 180, el = elDeg * Math.PI / 180;
      return new THREE.Vector3(r * Math.cos(el) * Math.sin(az), r * Math.sin(el), -r * Math.cos(el) * Math.cos(az));
    };
    for (const con of CONSTELLATIONS) {
      const base = domePoint(con.az, con.el);
      const up = base.clone().normalize();
      const east = new THREE.Vector3(0, 1, 0).cross(up).normalize();
      const north = up.clone().cross(east).normalize();
      const pts3 = con.pts.map(([dx, dy]) => base.clone().add(east.clone().multiplyScalar(dx * 1.15)).add(north.clone().multiplyScalar(dy * 1.15)).normalize().multiplyScalar(10.45));
      for (const [a, b] of con.lines) {
        const pa = pts3[a], pb = pts3[b]; if (!pa || !pb) continue;
        const geo = new THREE.BufferGeometry().setFromPoints([pa, pb]);
        constGroup.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x9fd8f0, transparent: true, opacity: 0.42 })));
      }
      for (const p of pts3) {
        const star = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xffffff }));
        star.position.copy(p); constGroup.add(star);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xbfe3ff, transparent: true, opacity: 0.5, depthWrite: false }));
        halo.scale.set(0.36, 0.36, 1); halo.position.copy(p); constGroup.add(halo);
      }
      const label = textSprite(con.name, "rgba(255,233,168,0.88)", 36);
      label.position.copy(base.clone().add(north.clone().multiplyScalar(1.9)).normalize().multiplyScalar(10.5));
      label.scale.set(2.9, 0.54, 1);
      constGroup.add(label);
    }
    // Zodiac band
    const zodiac = new THREE.Group(); constGroup.add(zodiac);
    {
      const bandRing = new THREE.Mesh(new THREE.TorusGeometry(9.4, 0.02, 6, 128),
        new THREE.MeshBasicMaterial({ color: 0xc9a95c, transparent: true, opacity: 0.34 }));
      bandRing.rotation.x = Math.PI / 2 - 0.42; bandRing.position.y = 4.6; zodiac.add(bandRing);
      ZODIAC.forEach((name, i) => {
        const a = (i / 12) * Math.PI * 2;
        const p = new THREE.Vector3(Math.cos(a) * 9.4, 4.6 + Math.sin(a) * 9.4 * Math.sin(0.42), Math.sin(a) * 9.4 * Math.cos(0.42));
        const sp = textSprite(name, "#d4a94e", 34); sp.scale.set(2.0, 0.38, 1); sp.position.copy(p);
        zodiac.add(sp);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
        dot.position.copy(p); zodiac.add(dot);
      });
    }
    // Secret constellation (easter egg): heart + F+E, appears at a specific hour
    const secret = new THREE.Group(); secret.visible = false; world.add(secret);
    {
      const heartPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
        heartPts.push(new THREE.Vector3(x * 0.075, 8.6 + y * 0.075, -4.2));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(heartPts);
      secret.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xff9ec4, transparent: true, opacity: 0.95 })));
      for (let i = 0; i < heartPts.length; i += 4) {
        const p = heartPts[i]; if (!p) continue;
        const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffc4da }));
        s.position.copy(p); secret.add(s);
      }
      const fe = textSprite("F + E", "#ffc4da", 52); fe.position.set(0, 6.9, -4.2); fe.scale.set(2.2, 0.42, 1); secret.add(fe);
    }

    // Sun & moon + paths + light pool
    const sun = new THREE.Group();
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(0.40, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    sun.add(sunBall);
    const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffb347, transparent: true, opacity: 0.75, depthWrite: false }));
    sunGlow.scale.set(2.7, 2.7, 1); sun.add(sunGlow);
    const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff8c3a, transparent: true, opacity: 0.38, depthWrite: false }));
    corona.scale.set(4.6, 4.6, 1); sun.add(corona);
    const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xfff6d8, transparent: true, opacity: 0.95, depthWrite: false }));
    coreGlow.scale.set(1.7, 1.7, 1); sun.add(coreGlow);
    const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd9a0, transparent: true, opacity: 0.5, depthWrite: false }));
    flare.scale.set(5.2, 0.34, 1); sun.add(flare);
    const sunLabel = textSprite("SUN", "#ffd166", 40); sunLabel.scale.set(1.3, 0.26, 1); sunLabel.position.y = 0.82; sun.add(sunLabel);
    world.add(sun);
    const moon = new THREE.Group();
    const moonCanvas = document.createElement("canvas"); moonCanvas.width = 512; moonCanvas.height = 256;
    { const g = moonCanvas.getContext("2d")!;
      const grad = g.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, "#cfd6df"); grad.addColorStop(1, "#aab4c2");
      g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
      let mseed = 4242; const mrnd = () => { mseed = (mseed * 16807) % 2147483647; return (mseed - 1) / 2147483646; };
      for (let i = 0; i < 26; i++) { // maria blotches
        const x = mrnd() * 512, y = 40 + mrnd() * 176, r = 22 + mrnd() * 62;
        const mg = g.createRadialGradient(x, y, 0, x, y, r);
        mg.addColorStop(0, "rgba(96,108,128,0.5)"); mg.addColorStop(1, "rgba(96,108,128,0)");
        g.fillStyle = mg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 700; i++) { // craters with rim light
        const x = mrnd() * 512, y = mrnd() * 256, r = 1 + mrnd() * 7;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
        g.fillStyle = `rgba(105,116,134,${0.16 + mrnd() * 0.3})`; g.fill();
        g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.72, Math.PI * 0.7, Math.PI * 1.7);
        g.strokeStyle = "rgba(245,248,252,0.4)"; g.lineWidth = 1; g.stroke();
      }
      for (let i = 0; i < 2600; i++) { // grain
        g.fillStyle = mrnd() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(70,80,98,0.07)";
        g.fillRect(mrnd() * 512, mrnd() * 256, 1.6, 1.6);
      } }
    const moonTex = new THREE.CanvasTexture(moonCanvas); moonTex.colorSpace = THREE.SRGBColorSpace;
    const moonBall = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18),
      new THREE.MeshStandardMaterial({ map: moonTex, bumpMap: moonTex, bumpScale: 0.6, roughness: 0.95, emissive: 0x11182a }));
    moon.add(moonBall);
    const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xaFC4e8, transparent: true, opacity: 0.5, depthWrite: false }));
    moonGlow.scale.set(1.7, 1.7, 1); moon.add(moonGlow);
    const moonLabel = textSprite("MOON", "#cfe0ff", 44); moonLabel.scale.set(1.7, 0.32, 1); moonLabel.position.y = 0.8; moon.add(moonLabel);
    world.add(moon);
    const sunLight = new THREE.PointLight(0xffc766, 60, 40, 1.6); world.add(sunLight);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.10, depthWrite: false, blending: THREE.AdditiveBlending }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.04; pool.renderOrder = 2; world.add(pool);
    const poolRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.025, 6, 72),
      new THREE.MeshBasicMaterial({ color: 0xd9b96a, transparent: true, opacity: 0.38 }));
    poolRing.rotation.x = Math.PI / 2; poolRing.position.y = 0.05; world.add(poolRing);
    const pathGroup = new THREE.Group(); world.add(pathGroup);
    const mkPath = (r: number, y: number, color: number, op: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
      return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: op }));
    };
    let sunPath = mkPath(5.5, 3.1, 0xd9a24e, 0.55); pathGroup.add(sunPath);
    let moonPath = mkPath(5.5, 2.7, 0xaFC4e8, 0.38); pathGroup.add(moonPath);
    for (const r of [3.5, 7.5]) pathGroup.add(mkPath(r, 3.1, 0xc9a95c, 0.15)); // tropic paths

    // Route arc + city pins
    const routeGroup = new THREE.Group(); world.add(routeGroup);
    let routeLine: THREE.Line | null = null;
    const cityPins = new THREE.Group(); world.add(cityPins);

    // Shooting star (rare easter egg)
    const meteor = new THREE.Group();
    const meteorHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    meteor.add(meteorHead);
    const trailPts = [new THREE.Vector3(0,0,0), new THREE.Vector3(-2.4, 0.7, 0)];
    meteor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(trailPts),
      new THREE.LineBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.8 })));
    meteor.visible = false; scene.add(meteor);
    let meteorT = -1, nextMeteor = 14 + Math.random() * 20;

    // Camera preset animation
    let camAnim: { fromP: THREE.Vector3; toP: THREE.Vector3; fromT: THREE.Vector3; toT: THREE.Vector3; t: number } | null = null;
    const presets: Record<string, { p: [number,number,number]; t: [number,number,number] }> = {
      top: { p: [0, 27, 4.5], t: [0, 0, 0] },
      inside: { p: [0, 1.4, 8.2], t: [0, 5.2, -2] },
      side: { p: [24, 3.2, 0], t: [0, 2.2, 0] },
      free: { p: [14, 12, 15], t: [0, 0.6, 0] },
    };
    apiRef.current = {
      setPreset: (name: string) => {
        const pr = presets[name]; if (!pr) return;
        camAnim = { fromP: camera.position.clone(), toP: new THREE.Vector3(...pr.p),
          fromT: controls.target.clone(), toT: new THREE.Vector3(...pr.t), t: 0 };
      },
    };

    // Pole click
    const ray = new THREE.Raycaster(); const mouse = new THREE.Vector2();
    let downAt = 0;
    const onDown = () => { downAt = performance.now(); };
    const onUp = (ev: PointerEvent) => {
      if (performance.now() - downAt > 260) return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(mouse, camera);
      if (ray.intersectObject(pin, true).length) { stateRef.current.onPoleClick(); return; }
      const hit = ray.intersectObjects(placeHitMeshes, false)[0];
      if (hit) stateRef.current.onPlaceClick(hit.object.name.replace("place:", ""));
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const resize = () => {
      const w = mount.clientWidth || 600, h = mount.clientHeight || 480;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);


    // --- Ancient worlds overlay builder ---
    let lastAncient: string | null = "__init__";
    const buildAncient = (key: string | null) => {
      ancientGroup.clear();
      if (!key) return;
      const gold = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.55, emissive: 0x1c1406 });
      const stone = new THREE.MeshStandardMaterial({ color: 0x7d6f58, roughness: 0.95 });
      const addLabel = (t: string, x: number, y: number, z: number, col = "#ffe9a8") => {
        const sp = textSprite(t, col, 38); sp.scale.set(3.0, 0.56, 1); sp.position.set(x, y, z); ancientGroup.add(sp);
      };
      if (key === "triangles") {
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2;
          const tri = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.5, 3), stone);
          tri.rotation.y = -a; tri.position.set(Math.cos(a) * 12.3, 0.25, Math.sin(a) * 12.3); ancientGroup.add(tri); }
        addLabel("NAGÛ · REGIONS BEYOND THE BITTER RIVER", 0, 2.2, -12.3);
        addLabel("WHERE SHAMASH IS NOT SEEN", 8.8, 1.6, -8.8, "#bfe9f7");
      } else if (key === "nut") {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.42, 12, 64, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0x2a4a7d, roughness: 0.5, emissive: 0x112244 }));
        arch.position.y = 0.2; ancientGroup.add(arch);
        for (let i = 0; i < 60; i++) { const a = (i / 59) * Math.PI;
          const st = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c4 }));
          st.position.set(Math.cos(a) * 8.6, 0.2 + Math.sin(a) * 8.6, ((i * 37) % 10) / 10 - 0.5); ancientGroup.add(st); }
        const duat = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.16, 8, 64, Math.PI),
          new THREE.MeshStandardMaterial({ color: 0x6b4a8a, emissive: 0x221133, roughness: 0.6 }));
        duat.rotation.z = Math.PI; duat.position.y = -0.4; ancientGroup.add(duat);
        addLabel("NUT · THE STARRY SKY", 0, 10.2, 0); addLabel("DUAT · RA'S NIGHT ROAD", 0, -2.4, 0, "#d8bfff");
      } else if (key === "meru") {
        const meru = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.2, 8), gold);
        meru.position.y = 2.6; meru.rotation.x = Math.PI; meru.position.y = 2.6; ancientGroup.add(meru);
        const city = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12),
          new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0x775511 }));
        city.position.y = 5.5; ancientGroup.add(city);
        const oceanCols = [0x2a6a9a, 0xd8c86a, 0x8a3a5c, 0xe8d88a, 0xf0ead8, 0xf5f2e8, 0x7fd4e8];
        oceanCols.forEach((col, i) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6 + i * 1.05, 0.34, 8, 72),
            new THREE.MeshStandardMaterial({ color: col, roughness: 0.55 }));
          ring.rotation.x = Math.PI / 2; ring.position.y = 0.18; ancientGroup.add(ring); });
        addLabel("MOUNT MERU · BRAHMAPURI", 0, 6.8, 0);
        addLabel("SEVEN DVIPAS · SEVEN OCEANS", 0, 1.5, 9.6, "#bfe9f7");
        addLabel("LOKĀLOKA · WORLD AND NO-WORLD", 0, 2.4, -10.6, "#d8bfff");
      } else if (key === "canopy") {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 17), stone); sq.position.y = -0.25; ancientGroup.add(sq);
        const canopy = new THREE.Mesh(new THREE.SphereGeometry(10.4, 48, 20, 0, Math.PI * 2, 0, Math.PI * 0.42),
          new THREE.MeshStandardMaterial({ color: 0xb85450, transparent: true, opacity: 0.4, side: THREE.DoubleSide, roughness: 0.6 }));
        canopy.position.y = 1.2; ancientGroup.add(canopy);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6.5, 8), gold); pole.position.y = 3.2; ancientGroup.add(pole);
        addLabel("TIAN YUAN · HEAVEN ROUND", 0, 8.6, 0); addLabel("DI FANG · EARTH SQUARE", 0, 1.2, 9.4, "#ffb3a8");
      } else if (key === "yggdrasil") {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.75, 7.5, 10),
          new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.95 }));
        trunk.position.y = 3.75; ancientGroup.add(trunk);
        for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2;
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 3.6, 7),
            new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.95 }));
          br.position.set(Math.cos(a) * 1.7, 7.6, Math.sin(a) * 1.7);
          br.rotation.z = Math.cos(a) * 0.85; br.rotation.x = -Math.sin(a) * 0.85; ancientGroup.add(br);
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 10),
            new THREE.MeshStandardMaterial({ color: 0x3f6b3a, roughness: 0.9, transparent: true, opacity: 0.92 }));
          leaf.position.set(Math.cos(a) * 3.3, 8.9 + (i % 3) * 0.4, Math.sin(a) * 3.3); ancientGroup.add(leaf); }
        const worlds: [string, number, number, string][] = [["ASGARD",0,10.6,"#ffe9a8"],["ALFHEIM",-4.6,8.2,"#c4ffd8"],["VANAHEIM",4.6,8.2,"#a8e6ff"],["MIDGARD",0,4.4,"#ffffff"],["JÖTUNHEIM",-6.4,4.6,"#ffb3a8"],["MUSPELHEIM",6.4,4.6,"#ff9e6b"],["NIFLHEIM",-4.8,1.2,"#bfe9f7"],["SVARTALFHEIM",4.8,1.2,"#d8bfff"],["HEL",0,-1.4,"#9aa8c4"]];
        for (const [name, x, y, col] of worlds) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10),
            new THREE.MeshStandardMaterial({ color: new THREE.Color(col), emissive: 0x222222, roughness: 0.4 }));
          orb.position.set(x, y, 0); ancientGroup.add(orb); addLabel(name, x, y + 0.85, 0, col); }
        addLabel("YGGDRASIL", 0, 12.2, 0);
      } else if (key === "greek") {
        const ocean = new THREE.Mesh(new THREE.TorusGeometry(10.9, 0.5, 10, 96),
          new THREE.MeshStandardMaterial({ color: 0x2a6a9a, roughness: 0.4, emissive: 0x0a2a44 }));
        ocean.rotation.x = Math.PI / 2; ocean.position.y = 0.25; ancientGroup.add(ocean);
        addLabel("OCEANUS · THE ENCIRCLING RIVER", 0, 1.8, -11);
        addLabel("ELYSIUM BEYOND", 7.8, 1.4, 7.8, "#c4ffd8");
        addLabel("ANAXIMANDER'S CYLINDER", 0, -2.2, 0, "#bfe9f7");
      } else if (key === "to" || key === "hereford") {
        const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 19), new THREE.MeshStandardMaterial({ color: 0x2a6a9a, emissive: 0x0a2a44 }));
        bar1.position.y = 0.12; ancientGroup.add(bar1);
        const bar2 = new THREE.Mesh(new THREE.BoxGeometry(19, 0.22, 0.55), bar1.material as THREE.Material);
        bar2.position.y = 0.12; ancientGroup.add(bar2);
        addLabel("ASIA · SHEM", 0, 1.6, -5.2); addLabel("EUROPE · JAPHETH", -4.8, 1.4, 4.6, "#bfe9f7");
        addLabel("AFRICA · HAM", 4.8, 1.4, 4.6, "#ffd9a8");
        addLabel(key === "hereford" ? "JERUSALEM AT THE CENTRE · EAST AT TOP" : "EAST AT TOP · PARADISE AT THE RIM", 0, 2.6, 0);
        if (key === "hereford") for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2;
          const beast = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 5), stone);
          beast.position.set(Math.cos(a) * 9.2, 0.45, Math.sin(a) * 9.2); ancientGroup.add(beast); }
      } else if (key === "framauro" || key === "pirireis") {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(10.7, 0.14, 8, 96), gold);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; ancientGroup.add(ring);
        for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2;
          const tick = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.5), gold);
          tick.position.set(Math.cos(a) * 10.7, 0.3, Math.sin(a) * 10.7); tick.rotation.y = -a; ancientGroup.add(tick); }
        addLabel(key === "framauro" ? "FRA MAURO · SOUTH AT TOP · 3,000 NOTES" : "PIRI REIS · 1513 · FROM 20 CHARTS", 0, 2.4, -10.4);
        addLabel(key === "framauro" ? "AFRICA CIRCUMNAVIGABLE" : "THE BENT SOUTHERN LAND ?", 5.5, 1.5, 8.6, "#ffb3a8");
      } else if (key === "mercator") {
        for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const isle = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.9, 0.55, 7), stone);
          isle.position.set(Math.cos(a) * 5.4, 0.28, Math.sin(a) * 5.4); ancientGroup.add(isle); }
        const rock = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.4, 7),
          new THREE.MeshStandardMaterial({ color: 0x1c1c22, roughness: 0.6, emissive: 0x111122 }));
        rock.position.y = 1.7; ancientGroup.add(rock);
        const spiralPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 140; i++) { const t = i / 140, a = t * Math.PI * 7, r = 0.7 + t * 3.4;
          spiralPts.push(new THREE.Vector3(Math.cos(a) * r, 0.22, Math.sin(a) * r)); }
        ancientGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(spiralPts),
          new THREE.LineBasicMaterial({ color: 0x7fd4e8, transparent: true, opacity: 0.9 })));
        addLabel("RUPES NIGRA · MAGNETIC MOUNTAIN", 0, 4.4, 0);
        addLabel("FOUR ARCTIC ISLANDS · POLAR WHIRLPOOL", 0, 1.8, 8.8, "#bfe9f7");
        addLabel("TERRA AUSTRALIS ? (SOUTH)", 0, 1.8, -9.6, "#ffd9a8");
      } else if (key === "hollow") {
        for (let i = 0; i < 4; i++) {
          const shell = new THREE.Mesh(new THREE.TorusGeometry(3.2 + i * 1.7, 0.3, 10, 72),
            new THREE.MeshStandardMaterial({ color: [0xd8bfff, 0x9b8ec4, 0x7a6ba8, 0x5c4f8a][i], roughness: 0.6 }));
          shell.rotation.x = Math.PI / 2; shell.position.y = -1.6 - i * 0.15; ancientGroup.add(shell); }
        const innerSun = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 14), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
        innerSun.position.y = -1.6; ancientGroup.add(innerSun);
        const hole = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 8, 48),
          new THREE.MeshStandardMaterial({ color: 0x7fd4e8, emissive: 0x1a4a5c }));
        hole.rotation.x = Math.PI / 2; hole.position.y = 0.35; ancientGroup.add(hole);
        addLabel("SYMMES' POLAR OPENING ?", 0, 2.2, 0, "#bfe9f7");
        addLabel("AGARTHA / SHAMBHALA (LORE)", 0, -3.6, 0, "#d8bfff");
      } else if (key === "beyond") {
        for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.35;
          const land = new THREE.Mesh(new THREE.CylinderGeometry(1.9 + (i % 3) * 0.7, 2.3 + (i % 3) * 0.7, 0.5, 7),
            new THREE.MeshStandardMaterial({ color: 0x5e7d4c, roughness: 0.9, transparent: true, opacity: 0.75 }));
          land.position.set(Math.cos(a) * 14.6, 0.25, Math.sin(a) * 14.6); ancientGroup.add(land); }
        addLabel("CLAIMED: LANDS BEYOND THE ICE WALL ?", 0, 2.6, -14.6, "#ffb3a8");
        addLabel("TERRA INFINITA (CLAIM, UNVERIFIED)", 0, 2.2, 14.6, "#ffb3a8");
      }
    };

    let lastModelId = "", lastGrid = true, lastLabels = true, lastRouteKey = "", lastSeason = "", lastStyle = "";
    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = stateRef.current;
      // model morph
      if (s.model.id !== lastModelId || s.layers.grid !== lastGrid || s.layers.labels !== lastLabels || s.styleMode !== lastStyle) {
        lastModelId = s.model.id; lastGrid = s.layers.grid; lastLabels = s.layers.labels; lastStyle = s.styleMode;
        overlayTex.dispose();
        overlayTex = overlayTexture(s.layers.grid, s.layers.labels, s.model.centerLabel, s.model.edgeLabel, s.styleMode === "parchment");
        overlayMat.map = overlayTex; overlayMat.needsUpdate = true;
        discUniforms.parchmentMix.value = s.styleMode === "parchment" ? 1 : 0;
        square.visible = s.model.shape === "square";
        bowl.visible = s.model.shape === "bowl";
        torus.visible = s.model.shape === "torus";
        const showDisc = s.model.shape !== "bowl" && s.model.shape !== "torus";
        disc.visible = showDisc && s.layers.continents;
        overlay.visible = disc.visible;
        discSide.visible = showDisc; discBottom.visible = showDisc;
        pin.visible = s.model.shape === "disc" || s.model.shape === "square";
      }
      disc.visible = (s.model.shape === "disc" || s.model.shape === "square") && s.layers.continents;
      overlay.visible = disc.visible;
      iceGroup.visible = s.layers.ice && s.model.shape !== "torus" && s.model.shape !== "bowl";
      gate.visible = iceGroup.visible;
      dome.visible = s.layers.dome; ribs.visible = s.layers.dome; atmo.visible = s.layers.dome;
      cloudGroup.visible = s.layers.clouds && s.styleMode === "realistic";
      outerGroup.visible = s.layers.outer && s.model.shape === "disc";
      terrainGroup.visible = s.layers.continents && (s.model.shape === "disc" || s.model.shape === "square");
      pinpointGroup.visible = s.model.shape === "disc" || s.model.shape === "square";
      if ((s.pinpoint?.id ?? null) !== lastPinpointId) {
        lastPinpointId = s.pinpoint?.id ?? null;
        if (activeLabel) { activePin.remove(activeLabel); activeLabel = null; }
        if (s.pinpoint) {
          const pp = project(s.pinpoint.lat, s.pinpoint.lon);
          activePin.position.set(pp.x, 0, pp.z);
          activePin.visible = true;
          activeLabel = textSprite("YOU ARE HERE · " + s.pinpoint.name.toUpperCase(), "#ffc4da", 36);
          activeLabel.scale.set(3.8, 0.7, 1); activeLabel.position.y = 1.45;
          activePin.add(activeLabel);
        } else activePin.visible = false;
      }
      activeRing.scale.setScalar(1 + Math.sin(clock.elapsedTime * 3) * 0.22);
      activeBall.position.y = 0.55 + Math.sin(clock.elapsedTime * 2.4) * 0.07;
      cloudGroup.rotation.y = clock.elapsedTime * 0.008;
      if (s.ancientScene !== lastAncient) { lastAncient = s.ancientScene; buildAncient(s.ancientScene); }
      domeUniforms.uOpacity.value = s.domeOpacity;
      constGroup.visible = s.layers.constellations;
      pathGroup.visible = s.layers.paths;
      routeGroup.visible = s.layers.routes; cityPins.visible = s.layers.routes;

      // sun / moon from time + season
      const sunR = (s.season === "summer" ? 3.5 : s.season === "winter" ? 7.5 : 5.5);
      if (s.season !== lastSeason) {
        lastSeason = s.season;
        pathGroup.remove(sunPath); pathGroup.remove(moonPath);
        sunPath = mkPath(sunR, 3.1 * s.model.sunScale, 0xd9a24e, 0.55);
        moonPath = mkPath(sunR, 2.7 * s.model.sunScale, 0xaFC4e8, 0.38);
        pathGroup.add(sunPath); pathGroup.add(moonPath);
      }
      const ang = ((s.time - 12) / 24) * Math.PI * 2 + Math.PI / 2;
      const sy = 3.1 * s.model.sunScale;
      sun.position.set(Math.cos(ang) * sunR, sy, Math.sin(ang) * sunR);
      const mang = ang + Math.PI * 0.92;
      moon.position.set(Math.cos(mang) * sunR, 2.7 * s.model.sunScale, Math.sin(mang) * sunR);
      sunLight.position.copy(sun.position);
      pool.position.set(sun.position.x, 0.04, sun.position.z);
      poolRing.position.set(sun.position.x, 0.05, sun.position.z);
      const poolScale = s.season === "winter" ? 1.15 : s.season === "summer" ? 0.85 : 1;
      pool.scale.setScalar(poolScale); poolRing.scale.setScalar(poolScale);
      // photographic disc: daylight pool + night lights follow the sun
      discUniforms.sunXZ.value.set(sun.position.x, sun.position.z);
      discUniforms.poolR.value = 4.6 * poolScale;
      // constellations rotate with time
      constGroup.rotation.y = -((s.time / 24) * Math.PI * 2);
      // secret constellation at 11:11 (and 23:11)
      const mins = s.time * 60;
      secret.visible = Math.abs(mins - 671) < 14 || Math.abs(mins - 1391) < 14;
      if (secret.visible) secret.rotation.y = Math.sin(clock.elapsedTime * 0.6) * 0.06;
      // gate glow when camera near edge / zoomed in low
      const gateWorld = new THREE.Vector3(); gate.getWorldPosition(gateWorld);
      const gateDist = camera.position.distanceTo(gateWorld);
      const glow = THREE.MathUtils.clamp((13 - gateDist) / 8, 0, 1);
      (gateArch.material as THREE.MeshStandardMaterial).emissive.setRGB(glow * 0.9, glow * 0.55, glow * 0.1);
      gateLight.intensity = glow * 14;
      pinBall.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.2) * 0.08);
      corona.scale.setScalar(4.6 + Math.sin(clock.elapsedTime * 1.7) * 0.28);
      // route
      const routeKey = s.routeFrom.name + ">" + s.routeTo.name;
      if (routeKey !== lastRouteKey) {
        lastRouteKey = routeKey;
        routeGroup.clear(); cityPins.clear();
        const a = project(s.routeFrom.lat, s.routeFrom.lon), b = project(s.routeTo.lat, s.routeTo.lon);
        const va = new THREE.Vector3(a.x, 0.12, a.z), vb = new THREE.Vector3(b.x, 0.12, b.z);
        const mid = va.clone().add(vb).multiplyScalar(0.5); mid.y = 1.6 + va.distanceTo(vb) * 0.16;
        const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
        routeLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
          new THREE.LineBasicMaterial({ color: 0xe8c87a, transparent: true, opacity: 0.85 }));
        routeGroup.add(routeLine);
        for (const [v, city, col] of [[va, s.routeFrom, "#ffd166"], [vb, s.routeTo, "#7fd4e8"]] as const) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshBasicMaterial({ color: col }));
          dot.position.copy(v); cityPins.add(dot);
          const sp = textSprite(city.name.toUpperCase(), col, 38); sp.scale.set(2.4, 0.45, 1);
          sp.position.copy(v).y += 0.75; cityPins.add(sp);
        }
      }
      // shooting star
      nextMeteor -= dt;
      if (nextMeteor <= 0 && meteorT < 0) { meteorT = 0; meteor.visible = true; meteor.position.set(-18, 15, -14); }
      if (meteorT >= 0) {
        meteorT += dt;
        meteor.position.x += dt * 22; meteor.position.y -= dt * 6.5;
        if (meteorT > 1.6) { meteorT = -1; meteor.visible = false; nextMeteor = 22 + Math.random() * 30; }
      }
      // camera anim
      if (camAnim) {
        camAnim.t += dt / 1.15;
        const k = camAnim.t >= 1 ? 1 : 1 - Math.pow(1 - camAnim.t, 3);
        camera.position.lerpVectors(camAnim.fromP, camAnim.toP, k);
        controls.target.lerpVectors(camAnim.fromT, camAnim.toT, k);
        if (camAnim.t >= 1) camAnim = null;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose(); renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={mountRef} className="absolute inset-0" aria-label="Interactive 3D flat Earth disc under a transparent firmament dome with constellations. Drag to rotate, pinch or scroll to zoom." role="img" />;
}
