import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { PLACES, type Place } from "./data";
import { Compass, Dices, Moon, Pause, Play, Sun, X } from "lucide-react";

const D2R = Math.PI / 180;
function altAz(lat: number, hourAngleDeg: number, decDeg: number) {
  const phi = lat * D2R, H = hourAngleDeg * D2R, dec = decDeg * D2R;
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
  const alt = Math.asin(THREE.MathUtils.clamp(sinAlt, -1, 1)) / D2R;
  let az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / D2R + 180;
  az = ((az % 360) + 360) % 360;
  return { alt, az };
}
function dirFromAltAz(alt: number, az: number, r: number) {
  const a = alt * D2R, z = az * D2R;
  return new THREE.Vector3(Math.sin(z) * Math.cos(a) * r, Math.sin(a) * r, -Math.cos(z) * Math.cos(a) * r);
}
const fmtTime = (t: number) => `${String(Math.floor(t)).padStart(2, "0")}:${String(Math.floor((t % 1) * 60)).padStart(2, "0")}`;
const compassName = (deg: number) => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((deg % 360) + 360) % 360 / 45) % 8];

// Constellations in real RA(hours)/Dec(deg), simplified stick figures
const SKY_CON: { name: string; pts: [number, number][]; lines: [number, number][] }[] = [
 { name: "URSA MAJOR", pts: [[11.06,61.75],[11.03,56.38],[11.9,53.69],[12.26,57.03],[12.9,55.96],[13.4,54.93],[13.79,49.31]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3]] },
 { name: "CASSIOPEIA", pts: [[0.15,59.15],[0.68,56.54],[0.95,60.72],[1.43,60.24],[1.91,63.67]], lines: [[0,1],[1,2],[2,3],[3,4]] },
 { name: "ORION", pts: [[5.92,7.41],[5.42,6.35],[5.68,-1.94],[5.6,-1.2],[5.53,-0.3],[5.59,-9.67],[5.24,-8.2]], lines: [[0,2],[1,4],[2,3],[3,4],[2,5],[4,6],[0,1]] },
 { name: "CYGNUS", pts: [[20.69,45.28],[20.37,40.26],[19.51,27.96],[19.75,45.13],[21.21,30.23]], lines: [[0,1],[1,2],[3,1],[1,4]] },
 { name: "LEO", pts: [[10.14,11.97],[10.33,19.84],[10.28,23.77],[11.24,20.52],[11.82,14.57],[11.24,15.43]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]] },
 { name: "SOUTHERN CROSS", pts: [[12.44,-63.1],[12.25,-57.11],[12.79,-59.69],[11.85,-59.87]], lines: [[0,1],[2,3]] },
 { name: "SCORPIUS", pts: [[16.09,-19.81],[16.0,-22.62],[16.35,-25.59],[16.49,-26.43],[16.86,-34.29],[17.56,-37.1],[17.62,-43.0]], lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6]] },
 { name: "TAURUS", pts: [[4.6,16.51],[4.33,15.63],[5.44,28.61],[5.63,21.14],[3.79,24.12]], lines: [[0,1],[0,2],[0,3],[1,4]] },
];

function seeded(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
function glowTex(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.4)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
// Procedural photographic detail texture: fbm value noise + grain.
// Mostly luminance variation so vertex/biome colours show through textured.
function detailTexture(tintA: string, tintB: string, size = 512, streets = false): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#b8b8b8"; g.fillRect(0, 0, size, size);
  let seed = 987654;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let oct = 0; oct < 6; oct++) {
    const cells = 4 * Math.pow(2, oct);
    const layer = document.createElement("canvas"); layer.width = layer.height = cells;
    const lg = layer.getContext("2d")!;
    const img = lg.createImageData(cells, cells);
    for (let i = 0; i < cells * cells; i++) {
      const v = 90 + Math.floor(rnd() * 165);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
    }
    lg.putImageData(img, 0, 0);
    g.globalAlpha = 0.30 / (oct * 0.5 + 1);
    g.globalCompositeOperation = oct % 2 ? "overlay" : "soft-light";
    g.imageSmoothingEnabled = true;
    g.drawImage(layer, 0, 0, size, size);
  }
  g.globalCompositeOperation = "source-over";
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rnd() > 0.5 ? tintA : tintB;
    g.globalAlpha = 0.05 + rnd() * 0.16;
    const w = 1 + rnd() * 3;
    g.fillRect(rnd() * size, rnd() * size, w, w * (0.4 + rnd()));
  }
  g.globalAlpha = 1;
  if (streets) {
    // city block: asphalt streets with lane markings around the tile edges
    g.fillStyle = "#3c3f45"; g.fillRect(0, 0, size, 64); g.fillRect(0, 0, 64, size);
    g.fillStyle = "#45484f"; g.fillRect(0, 58, size, 6); g.fillRect(58, 0, 6, size);
    g.fillStyle = "#d8d2b8";
    for (let x = 8; x < size; x += 42) g.fillRect(x, 30, 22, 3.5);
    for (let y = 8; y < size; y += 42) g.fillRect(30, y, 3.5, 22);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() > 0.5 ? "#2e3036" : "#55585f";
      g.globalAlpha = 0.10 + rnd() * 0.2;
      g.fillRect(rnd() * size, rnd() * 64, 1.6, 1.6);
      g.fillRect(rnd() * 64, rnd() * size, 1.6, 1.6);
    }
    g.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
function puffTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d")!;
  let seed = 31337; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 46; i++) {
    const x = 34 + rnd() * 188, y = 44 + rnd() * 44, r = 13 + rnd() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.16)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return new THREE.CanvasTexture(c);
}
function labelSprite(text: string, color = "#ffe9a8", scale = 26): THREE.Sprite {
  const c = document.createElement("canvas"); c.width = 640; c.height = 96;
  const g = c.getContext("2d")!;
  g.font = "600 44px Georgia"; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "rgba(0,0,0,0.95)"; g.shadowBlur = 10; g.fillStyle = color;
  g.fillText(text, 320, 48);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(scale, scale * 0.15, 1);
  return sp;
}

export function GroundView({ place, season, onExit, onRandom, onPick }: {
  place: Place; season: "summer" | "equinox" | "winter";
  onExit: () => void; onRandom: () => void; onPick: (id: string) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(() => {
    const now = new Date();
    return ((now.getUTCHours() + now.getUTCMinutes() / 60 + place.tz) % 24 + 24) % 24;
  });
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(60);
  const [yaw, setYaw] = useState(place.lat < 0 ? 180 : 0);
  const [pitch, setPitch] = useState(26);
  const [showDome, setShowDome] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const stateRef = useRef({ time, yaw, pitch, showDome, season });
  stateRef.current = { time, yaw, pitch, showDome, season };

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTime(t => (t + (0.1 * speed) / 3600) % 24), 100);
    return () => clearInterval(id);
  }, [playing, speed]);

  const dec = season === "summer" ? 23.44 : season === "winter" ? -23.44 : 0;
  const sun = altAz(place.lat, 15 * (time - 12), dec);
  const moon = altAz(place.lat, 15 * (time - 12) + 155, -dec * 0.7 + 5);
  const polarisAlt = place.lat; // altitude of north celestial pole = latitude
  const isDay = sun.alt > 2, isNight = sun.alt < -6;

  useEffect(() => {
    const mount = mountRef.current; if (!mount) return;
    const rand = seeded(place.id.split("").reduce((a, ch) => a + ch.charCodeAt(0) * 31, 7));
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.10;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none;cursor:grab";
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a1428, place.type === "city" ? 55 : 80, 400);
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
    const eyeY = place.type === "mountain" ? 3.2 : place.type === "bluff" ? 14 : 1.8;
    camera.position.set(0, eyeY, 0);

    const ambient = new THREE.AmbientLight(0x8899bb, 0.7); scene.add(ambient);
    const hemi = new THREE.HemisphereLight(0xa8c4e0, 0x3a3a32, 0.45); scene.add(hemi);
    const sunLight = new THREE.DirectionalLight(0xfff2d8, 1.6); scene.add(sunLight);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -95; sunLight.shadow.camera.right = 95;
    sunLight.shadow.camera.top = 95; sunLight.shadow.camera.bottom = -95;
    sunLight.shadow.camera.near = 10; sunLight.shadow.camera.far = 320;
    sunLight.shadow.bias = -0.0006; sunLight.shadow.radius = 4;
    scene.add(sunLight.target);
    const moonLight = new THREE.DirectionalLight(0xaFC4e8, 0.25); scene.add(moonLight);

    // --- Sky dome shader ---
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x1a3a6b) },
      horizonColor: { value: new THREE.Color(0x8fb8d8) },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      sunColor: { value: new THREE.Color(0xffd9a0) },
      sunGlow: { value: 0.6 },
    };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms,
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunGlow;
        varying vec3 vDir;
        void main(){ float h = clamp(vDir.y, -0.08, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(max(h,0.0), 0.30));
          float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
          col += sunColor * (pow(s, 1400.0) * 2.6 + pow(s, 160.0) * 0.85 + pow(s, 8.0) * 0.30) * sunGlow;
          col = mix(col, horizonColor * 1.04, smoothstep(0.16, -0.02, vDir.y) * 0.55);
          float dith = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
          col += (dith - 0.5) / 255.0;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(sky);

    // --- Celestial sphere (stars + constellations), pole tilted by latitude ---
    const phi = place.lat * D2R;
    const poleDir = new THREE.Vector3(0, Math.sin(phi), -Math.cos(phi));
    const basis = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(1, 0, 0), poleDir.clone(),
      new THREE.Vector3(0, Math.cos(phi), Math.sin(phi)));
    const celOrient = new THREE.Group();
    celOrient.quaternion.setFromRotationMatrix(basis);
    const celSpin = new THREE.Group(); celOrient.add(celSpin); scene.add(celOrient);
    const R = 400;
    const eqPos = (raH: number, decDeg: number, r = R) => {
      const ra = raH * 15 * D2R, d = decDeg * D2R;
      return new THREE.Vector3(Math.cos(d) * Math.sin(ra) * r, Math.sin(d) * r, Math.cos(d) * Math.cos(ra) * r);
    };
    const starMat = new THREE.PointsMaterial({ size: 2.1, map: glowTex(), transparent: true, depthWrite: false, color: 0xdceaff, opacity: 0, sizeAttenuation: false });
    {
      const n = 3200, pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const ra = rand() * 24, d = Math.asin(2 * rand() - 1) / D2R;
        const p = eqPos(ra, d); pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      }
      // Milky Way band along a great circle
      for (let i = 0; i < 900; i++) {
        const a = rand() * Math.PI * 2, spread = (rand() - 0.5) * 0.16;
        const p = new THREE.Vector3(Math.cos(a), spread, Math.sin(a)).normalize().multiplyScalar(R);
        const idx = (3200 + i) * 3; // appended below via larger array
        void idx; void p;
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      celSpin.add(new THREE.Points(geo, starMat));
      const mwN = 1400, mwPos = new Float32Array(mwN * 3);
      const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0.4, 0.5));
      for (let i = 0; i < mwN; i++) {
        const a = rand() * Math.PI * 2, spread = (rand() + rand() - 1) * 0.09;
        const p = new THREE.Vector3(Math.cos(a), spread, Math.sin(a)).normalize().multiplyScalar(R).applyQuaternion(tilt);
        mwPos[i * 3] = p.x; mwPos[i * 3 + 1] = p.y; mwPos[i * 3 + 2] = p.z;
      }
      const mwGeo = new THREE.BufferGeometry(); mwGeo.setAttribute("position", new THREE.BufferAttribute(mwPos, 3));
      const mwMat = new THREE.PointsMaterial({ size: 2.6, map: glowTex(), transparent: true, depthWrite: false, color: 0xbdd2f2, opacity: 0, sizeAttenuation: false });
      mwMat.name = "milkyway";
      celSpin.add(new THREE.Points(mwGeo, mwMat));
      (celSpin as unknown as { userData: Record<string, unknown> }).userData.mwMat = mwMat;
    }
    const conMats: THREE.Material[] = [];
    for (const con of SKY_CON) {
      const pts = con.pts.map(([ra, d]) => eqPos(ra, d));
      for (const [a, b] of con.lines) {
        const pa = pts[a], pb = pts[b]; if (!pa || !pb) continue;
        const mat = new THREE.LineBasicMaterial({ color: 0x9fd8f0, transparent: true, opacity: 0 });
        conMats.push(mat);
        celSpin.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([pa, pb]), mat));
      }
      for (const p of pts) {
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
        conMats.push(mat);
        const star = new THREE.Mesh(new THREE.SphereGeometry(2.3, 8, 8), mat);
        star.position.copy(p); celSpin.add(star);
      }
      const mid = pts.reduce((acc, p) => acc.add(p), new THREE.Vector3()).normalize().multiplyScalar(R * 0.99);
      const label = labelSprite(con.name, "rgba(255,233,168,0.9)", 54);
      label.position.copy(mid).y += 14;
      (label.material as THREE.SpriteMaterial).opacity = 0;
      conMats.push(label.material as THREE.Material);
      celSpin.add(label);
    }
    // Polaris marker (fixed near pole)
    const polarisGroup = new THREE.Group(); scene.add(polarisGroup);
    const polarisPos = poleDir.clone().multiplyScalar(R);
    const polarisStar = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0 }));
    polarisStar.position.copy(polarisPos); polarisGroup.add(polarisStar);
    const polarisHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe9a8, transparent: true, opacity: 0, depthWrite: false }));
    polarisHalo.scale.set(40, 40, 1); polarisHalo.position.copy(polarisPos); polarisGroup.add(polarisHalo);
    const polarisLabel = labelSprite("★ POLARIS · NORTH STAR", "#ffe9a8", 78);
    polarisLabel.position.copy(polarisPos).y += 18;
    (polarisLabel.material as THREE.SpriteMaterial).opacity = 0;
    polarisGroup.add(polarisLabel);
    // pointer line from horizon north up to Polaris
    const northHorizon = new THREE.Vector3(0, 0, -R);
    const poleLineMat = new THREE.LineDashedMaterial({ color: 0xd4a94e, transparent: true, opacity: 0, dashSize: 6, gapSize: 5 });
    const poleLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([northHorizon, polarisPos]), poleLineMat);
    poleLine.computeLineDistances(); polarisGroup.add(poleLine);

    // Firmament dome (the model overlay)
    const domeGroup = new THREE.Group(); scene.add(domeGroup);
    const domeMesh = new THREE.Mesh(new THREE.SphereGeometry(415, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: 0x8ecae6, transparent: true, opacity: 0.045, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
    domeMesh.renderOrder = 8; domeGroup.add(domeMesh);
    for (const el of [15, 35, 55, 75]) {
      const r = 415 * Math.cos(el * D2R), y = 415 * Math.sin(el * D2R);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.35, 6, 96),
        new THREE.MeshBasicMaterial({ color: 0xc9a95c, transparent: true, opacity: 0.10 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = y; domeGroup.add(ring);
    }
    const domeLabel = labelSprite("FIRMAMENT DOME (MODEL)", "#8ecae6", 60);
    domeLabel.position.set(0, 330, -240); domeGroup.add(domeLabel);

    // Sun & moon bodies
    const sunGroup = new THREE.Group(); scene.add(sunGroup);
    const sunBall = new THREE.Mesh(new THREE.SphereGeometry(7.5, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    sunGroup.add(sunBall);
    const sunGlowSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffb347, transparent: true, opacity: 0.85, depthWrite: false }));
    sunGlowSp.scale.set(78, 78, 1); sunGroup.add(sunGlowSp);
    const moonGroup = new THREE.Group(); scene.add(moonGroup);
    const moonCanvas = document.createElement("canvas"); moonCanvas.width = 256; moonCanvas.height = 128;
    { const g = moonCanvas.getContext("2d")!; g.fillStyle = "#dfe5ee"; g.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 90; i++) { const x = (i * 67) % 256, y = (i * 43) % 128, r = 3 + ((i * 29) % 15);
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = `rgba(120,132,152,${0.18 + ((i * 7) % 10) / 40})`; g.fill(); } }
    const moonTex = new THREE.CanvasTexture(moonCanvas); moonTex.colorSpace = THREE.SRGBColorSpace;
    moonGroup.add(new THREE.Mesh(new THREE.SphereGeometry(9, 20, 16),
      new THREE.MeshStandardMaterial({ map: moonTex, bumpMap: moonTex, bumpScale: 0.5, roughness: 0.95, emissive: 0x1c2638 })));
    const moonGlowSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xaFC4e8, transparent: true, opacity: 0.5, depthWrite: false }));
    moonGlowSp.scale.set(48, 48, 1); moonGroup.add(moonGlowSp);

    // Drifting clouds
    const cloudGroup = new THREE.Group(); scene.add(cloudGroup);
    const puff = puffTexture();
    for (let i = 0; i < 30; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
      const a = rand() * Math.PI * 2, r = 180 + rand() * 190;
      sp.position.set(Math.cos(a) * r, 70 + rand() * 90, Math.sin(a) * r);
      sp.scale.set(110 + rand() * 150, 34 + rand() * 42, 1);
      cloudGroup.add(sp);
    }

    // ---------- Terrain ----------
    const world = new THREE.Group(); scene.add(world);
    const noise2 = (x: number, z: number) =>
      Math.sin(x * 0.045 + z * 0.03) * 1.6 + Math.sin(x * 0.013 - z * 0.021) * 3.2 + Math.sin((x + z) * 0.09) * 0.7;
    const profile = (x: number, z: number): number => {
      const d = Math.hypot(x, z);
      switch (place.type) {
        case "mountain": return Math.max(0, (d - 26) * 0.16) + noise2(x, z) * Math.min(1, d / 40) * 2.2 - 0.4;
        case "desert": return Math.sin(x * 0.05 + Math.sin(z * 0.03) * 2.2) * 2.6 + Math.max(0, (d - 60) * 0.05) + noise2(x, z) * 0.5 - 1.2;
        case "coast": return x < -14 ? -2.6 : (x + 14) * 0.14 + noise2(x, z) * 0.5 - 0.6;
        case "field": return noise2(x, z) * 0.55 + Math.max(0, (d - 80) * 0.04) - 0.8;
        case "forest": return noise2(x, z) * 0.9 + Math.max(0, (d - 70) * 0.08) - 0.8;
        case "bluff": return z < -16 ? 11 + noise2(x, z) * 1.1 : z > 26 ? -7.5 : 11 - (z + 16) * 0.42 + noise2(x, z) * 0.4;
        case "city": return -0.05;
      }
    };
    const groundColors: Record<Place["type"], [string, string, string]> = {
      field: ["#77803e", "#b39a52", "#556b34"], mountain: ["#55534c", "#747165", "#dfe7ec"],
      desert: ["#b98d58", "#d2a96e", "#9a7040"], coast: ["#c9b489", "#7d8a5c", "#556b46"],
      forest: ["#2a4230", "#3a5638", "#1f3320"], city: ["#8b8e94", "#9a9da2", "#7c7f85"],
      bluff: ["#46623a", "#5f7c48", "#2f4a2a"],
    };
    const groundTex = place.type === "city"
      ? detailTexture("#2e3036", "#55585f", 512, true)
      : detailTexture(
          place.type === "desert" ? "#8a6238" : place.type === "mountain" ? "#3c3a34" : "#2c3a22",
          place.type === "desert" ? "#e8c890" : place.type === "mountain" ? "#c8ccd0" : "#8a9a5e");
    groundTex.repeat.set(place.type === "city" ? 15 : 30, place.type === "city" ? 15 : 30);
    {
      const geo = new THREE.CircleGeometry(230, 110, 0, Math.PI * 2);
      geo.rotateX(-Math.PI / 2);
      const posAttr = geo.getAttribute("position");
      const colors = new Float32Array(posAttr.count * 3);
      const [c1, c2, c3] = groundColors[place.type].map(h => new THREE.Color(h));
      // add inner detail rings by using a plane instead for displacement density
      const plane = new THREE.PlaneGeometry(460, 460, 120, 120);
      plane.rotateX(-Math.PI / 2);
      const pp = plane.getAttribute("position");
      const pc = new Float32Array(pp.count * 3);
      for (let i = 0; i < pp.count; i++) {
        const x = pp.getX(i), z = pp.getZ(i);
        const y = profile(x, z);
        pp.setY(i, y);
        const t = THREE.MathUtils.clamp(0.5 + y * 0.06 + noise2(x * 2.1, z * 2.1) * 0.08, 0, 1);
        const col = t < 0.5 ? c1!.clone().lerp(c2!, t * 2) : c2!.clone().lerp(c3!, (t - 0.5) * 2);
        if (place.type === "mountain" && y > 13) col.lerp(new THREE.Color(0xf2f6fa), Math.min(1, (y - 13) / 9));
        if (place.type === "coast" && x < -10) col.set(0xcbb586);
        pc[i * 3] = col.r; pc[i * 3 + 1] = col.g; pc[i * 3 + 2] = col.b;
      }
      plane.setAttribute("color", new THREE.BufferAttribute(pc, 3));
      plane.computeVertexNormals();
      const ground = new THREE.Mesh(plane, new THREE.MeshStandardMaterial({
        map: groundTex, vertexColors: true, roughness: 0.97,
        bumpMap: groundTex, bumpScale: 0.7 }));
      ground.receiveShadow = true;
      world.add(ground);
      void geo; void posAttr; void colors;
    }
    const mat = (color: number, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough });
    const treeSpots: { x: number; z: number; s: number; pine: boolean }[] = [];
    const addTree = (x: number, z: number, s: number, pine = true) => { treeSpots.push({ x, z, s, pine }); };
    const scatterTrees = (n: number, rMin: number, rMax: number, pine: boolean, sMin = 0.9, sMax = 1.9) => {
      for (let i = 0; i < n; i++) {
        const a = rand() * Math.PI * 2, r = rMin + rand() * (rMax - rMin);
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (place.type === "coast" && x < -6) continue;
        if (place.type === "bluff" && z > 8) continue;
        addTree(x, z, sMin + rand() * (sMax - sMin), pine);
      }
    };
    const buildTrees = () => {
      if (!treeSpots.length) return;
      const foliageTex = detailTexture("#1e3320", "#5e7d44", 256);
      foliageTex.repeat.set(2, 2);
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 });
      const pineMat = new THREE.MeshStandardMaterial({ map: foliageTex, color: 0x9db894, roughness: 1, flatShading: true });
      const leafMat = new THREE.MeshStandardMaterial({ map: foliageTex, color: 0xb4c498, roughness: 1, flatShading: true });
      const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.22, 1.7, 7), trunkMat, treeSpots.length);
      const pines = treeSpots.filter(t => t.pine), leafs = treeSpots.filter(t => !t.pine);
      const coneGeo = new THREE.ConeGeometry(1.35, 3.4, 9, 3);
      { const cp = coneGeo.getAttribute("position");
        for (let i = 0; i < cp.count; i++) {
          const n = 1 + Math.sin(i * 11.3) * 0.17;
          cp.setX(i, cp.getX(i) * n); cp.setZ(i, cp.getZ(i) * (1 + Math.cos(i * 8.1) * 0.17));
        }
        coneGeo.computeVertexNormals(); }
      const pineMesh = new THREE.InstancedMesh(coneGeo, pineMat, Math.max(1, pines.length * 2));
      const blobGeo = new THREE.IcosahedronGeometry(1.55, 2);
      { const bp = blobGeo.getAttribute("position");
        for (let i = 0; i < bp.count; i++) {
          const n = 1 + Math.sin(i * 7.9) * 0.15;
          bp.setXYZ(i, bp.getX(i) * n, bp.getY(i) * (1 + Math.cos(i * 5.3) * 0.12), bp.getZ(i) * n);
        }
        blobGeo.computeVertexNormals(); }
      const leafMesh = new THREE.InstancedMesh(blobGeo, leafMat, Math.max(1, leafs.length * 3));
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(),
        v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
      treeSpots.forEach((t, i) => {
        const y = profile(t.x, t.z);
        e.set(0, rand() * Math.PI * 2, 0); q.setFromEuler(e);
        sc.set(t.s, t.s, t.s); v.set(t.x, y + 0.85 * t.s, t.z);
        m4.compose(v, q, sc); trunks.setMatrixAt(i, m4);
      });
      let pi = 0;
      for (const t of pines) {
        const y = profile(t.x, t.z);
        for (let layer = 0; layer < 2; layer++) {
          e.set((rand() - 0.5) * 0.06, rand() * Math.PI * 2, (rand() - 0.5) * 0.06); q.setFromEuler(e);
          const ls = t.s * (1 - layer * 0.34);
          sc.set(ls, t.s * (1 - layer * 0.18), ls);
          v.set(t.x, y + (2.6 + layer * 1.7) * t.s, t.z);
          m4.compose(v, q, sc); pineMesh.setMatrixAt(pi, m4);
          col.setHSL(0.31 + rand() * 0.045, 0.32 + rand() * 0.2, 0.30 + rand() * 0.13);
          pineMesh.setColorAt(pi, col); pi++;
        }
      }
      pineMesh.count = pi;
      let li = 0;
      for (const t of leafs) {
        const y = profile(t.x, t.z);
        for (let blob = 0; blob < 3; blob++) {
          e.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6); q.setFromEuler(e);
          const bs = t.s * (blob === 0 ? 1 : 0.66);
          sc.set(bs, bs * 0.86, bs);
          v.set(t.x + (blob === 0 ? 0 : (rand() - 0.5) * 2.1 * t.s),
                y + (3.1 + (blob === 0 ? 0.55 : 0)) * t.s,
                t.z + (blob === 0 ? 0 : (rand() - 0.5) * 2.1 * t.s));
          m4.compose(v, q, sc); leafMesh.setMatrixAt(li, m4);
          col.setHSL(0.26 + rand() * 0.06, 0.36 + rand() * 0.22, 0.32 + rand() * 0.14);
          leafMesh.setColorAt(li, col); li++;
        }
      }
      leafMesh.count = li;
      for (const mesh of [trunks, pineMesh, leafMesh]) {
        mesh.castShadow = true; mesh.receiveShadow = true; world.add(mesh);
      }
    };

    let water: THREE.Mesh | null = null;
    const buildingMats: THREE.MeshStandardMaterial[] = [];

    if (place.type === "field") {
      // wheat: instanced golden spikes
      const wheat = new THREE.InstancedMesh(new THREE.ConeGeometry(0.055, 1.2, 5),
        new THREE.MeshStandardMaterial({ color: place.id === "ireland-field" ? 0x6b9a44 : 0xd8b458, roughness: 0.9 }), 2600);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
      for (let i = 0; i < 2600; i++) {
        const a = rand() * Math.PI * 2, r = 3.5 + Math.pow(rand(), 0.6) * 85;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        e.set((rand() - 0.5) * 0.24, rand() * Math.PI, (rand() - 0.5) * 0.24); q.setFromEuler(e);
        const s = 0.8 + rand() * 0.7; sc.set(s, s, s);
        v.set(x, profile(x, z) + 0.55 * s, z);
        m4.compose(v, q, sc); wheat.setMatrixAt(i, m4);
        wheat.setColorAt(i, new THREE.Color().setHSL(0.11 + rand() * 0.03, 0.5, 0.42 + rand() * 0.2));
      }
      world.add(wheat);
      for (let i = 0; i < 7; i++) { // hay bales
        const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.3, 12), mat(0xbfa35e));
        const x = -18 + rand() * 40, z = -26 + rand() * 44;
        bale.rotation.z = Math.PI / 2; bale.rotation.y = rand() * Math.PI;
        bale.position.set(x, profile(x, z) + 0.85, z); world.add(bale);
      }
      // fence line + barn + lone tree
      for (let i = 0; i < 16; i++) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), mat(0x6b5136));
        const x = -30 + i * 2.1, z = 17 + Math.sin(i * 0.4) * 0.8;
        post.position.set(x, profile(x, z) + 0.55, z); world.add(post);
      }
      const barn = new THREE.Group();
      const barnBody = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 5.4), mat(0x7d3a32));
      barnBody.position.y = 2.1; barn.add(barnBody);
      const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.4, 4), mat(0x5c4632));
      barnRoof.position.y = 5.4; barnRoof.rotation.y = Math.PI / 4; barnRoof.scale.set(1.15, 1, 0.9); barn.add(barnRoof);
      barn.position.set(-26, profile(-26, -30), -30); barn.rotation.y = 0.5; world.add(barn);
      addTree(19, -24, 1.45, false); scatterTrees(14, 55, 130, false, 1.4, 2.4);
    } else if (place.type === "mountain") {
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * Math.PI * 2 + rand() * 0.3;
        const r = 95 + rand() * 85, h = 42 + rand() * 48, rad = 30 + rand() * 26;
        const peakGeo = new THREE.ConeGeometry(rad, h, 13, 6);
        const pp = peakGeo.getAttribute("position");
        const pc = new Float32Array(pp.count * 3);
        const rock = new THREE.Color(0x4e4c48), snow = new THREE.Color(0xe8eef2), scree = new THREE.Color(0x6e675c);
        for (let j = 0; j < pp.count; j++) {
          const y = pp.getY(j);
          pp.setX(j, pp.getX(j) * (1 + noise2(j * 1.7, i * 9) * 0.09));
          pp.setZ(j, pp.getZ(j) * (1 + noise2(i * 7, j * 1.3) * 0.09));
          const t = (y + h / 2) / h;
          const col = t > 0.62 ? scree.clone().lerp(snow, (t - 0.62) / 0.38) : rock.clone().lerp(scree, t);
          pc[j * 3] = col.r; pc[j * 3 + 1] = col.g; pc[j * 3 + 2] = col.b;
        }
        peakGeo.setAttribute("color", new THREE.BufferAttribute(pc, 3));
        peakGeo.computeVertexNormals();
        const peak = new THREE.Mesh(peakGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
        peak.position.set(Math.cos(a) * r, h / 2 - 3, Math.sin(a) * r);
        world.add(peak);
      }
      scatterTrees(120, 14, 78, true, 0.8, 1.7);
      for (let i = 0; i < 40; i++) { // boulders
        const a = rand() * Math.PI * 2, r = 5 + rand() * 45;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + rand() * 1.1), mat(0x5d5a54));
        rock.position.set(x, profile(x, z) + 0.3, z); rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        world.add(rock);
      }
    } else if (place.type === "desert") {
      for (let i = 0; i < 6; i++) { // mesas
        const a = rand() * Math.PI * 2, r = 95 + rand() * 80;
        const mesa = new THREE.Mesh(new THREE.CylinderGeometry(16 + rand() * 18, 24 + rand() * 22, 15 + rand() * 16, 8),
          mat(place.id === "grandcanyon" ? 0x96604a : 0xa87e56));
        mesa.position.set(Math.cos(a) * r, 5, Math.sin(a) * r); world.add(mesa);
      }
      if (place.id !== "sahara") {
        for (let i = 0; i < 26; i++) { // cacti
          const a = rand() * Math.PI * 2, r = 7 + rand() * 55;
          const x = Math.cos(a) * r, z = Math.sin(a) * r, y = profile(x, z);
          const cactus = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.6, 8), mat(0x3a6440));
          trunk.position.y = 1.3; cactus.add(trunk);
          for (const side of [-1, 1]) {
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.1, 7), mat(0x3a6440));
            arm.position.set(side * 0.45, 1.55, 0); cactus.add(arm);
            const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 7), mat(0x3f7040));
            elbow.rotation.z = Math.PI / 2; elbow.position.set(side * 0.28, 1.05, 0); cactus.add(elbow);
          }
          cactus.position.set(x, y, z); cactus.scale.setScalar(0.8 + rand() * 0.9);
          world.add(cactus);
        }
      }
      for (let i = 0; i < 60; i++) { // dry shrubs / rocks
        const a = rand() * Math.PI * 2, r = 4 + rand() * 70;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.35 + rand() * 0.5, 7, 6), mat(0x6e6a48));
        shrub.position.set(x, profile(x, z) + 0.3, z); shrub.scale.y = 0.6; world.add(shrub);
      }
    } else if (place.type === "coast" || place.type === "bluff") {
      const isBluff = place.type === "bluff";
      const waterNorm = detailTexture("#7d94a8", "#d8e8f2", 512);
      waterNorm.repeat.set(26, 26);
      water = new THREE.Mesh(new THREE.PlaneGeometry(320, 460),
        new THREE.MeshStandardMaterial({ color: place.id === "antarctic-coast" ? 0x1e4a66 : 0x143c5c,
          roughness: 0.10, metalness: 0.05, transparent: true, opacity: 0.96,
          normalMap: waterNorm, normalScale: new THREE.Vector2(0.55, 0.55) }));
      (world as unknown as { userData: Record<string, unknown> }).userData.waterNorm = waterNorm;
      water.rotation.x = -Math.PI / 2;
      if (isBluff) { water.position.set(0, -6.4, 92); water.scale.set(1.6, 0.32, 1); }
      else water.position.set(-118, -1.15, 0);
      world.add(water);
      if (!isBluff) {
        for (let i = 0; i < 34; i++) { // shoreline rocks
          const x = -13 + rand() * 9, z = -90 + rand() * 180;
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + rand() * 1.6), mat(0x5c5a54));
          rock.position.set(x, profile(x, z) + 0.3, z); rock.rotation.set(rand() * 3, rand() * 3, rand() * 3);
          world.add(rock);
        }
        scatterTrees(36, 26, 120, true, 1, 2);
        if (place.id === "iceland" || place.id === "bigsur") { // sea stacks
          for (const [x, z, h] of [[-46, -34, 15], [-58, 22, 19], [-40, 52, 11]] as const) {
            const stack = new THREE.Mesh(new THREE.ConeGeometry(5.5, h, 7), mat(0x3c3a38));
            stack.position.set(x, h / 2 - 2.5, z); world.add(stack);
          }
        }
        if (place.id === "capetown") { // Table Mountain
          const table = new THREE.Mesh(new THREE.CylinderGeometry(46, 58, 30, 9), mat(0x6b6258));
          table.position.set(120, 12, -30); table.scale.z = 0.55; world.add(table);
        }
        if (place.id === "antarctic-coast") { // Erebus + icebergs
          const erebus = new THREE.Mesh(new THREE.ConeGeometry(52, 44, 10), mat(0xdbe6ec));
          erebus.position.set(130, 18, -60); world.add(erebus);
          for (let i = 0; i < 12; i++) {
            const berg = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + rand() * 5), mat(0xcfe2ec));
            berg.position.set(-40 - rand() * 110, -0.5, -110 + rand() * 220);
            berg.scale.y = 0.55; world.add(berg);
          }
        }
      } else {
        scatterTrees(90, 12, 130, false, 1, 2.1);
        // Sugar Loaf across the river + bridge + town below
        const sugar = new THREE.Mesh(new THREE.ConeGeometry(17, 24, 8), mat(0x46623a));
        sugar.position.set(-38, 2, 96); world.add(sugar);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 78), mat(0x8a8f96, 0.5));
        bridge.position.set(16, 1.5, 58); world.add(bridge);
        for (const z of [34, 58, 82]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 9, 2.2), mat(0x6b7076));
          pier.position.set(16, -2.6, z); world.add(pier);
        }
        for (let i = 0; i < 42; i++) { // town rooftops below bluff
          const x = -55 + rand() * 110, z = 12 + rand() * 16;
          const house = new THREE.Mesh(new THREE.BoxGeometry(2.6 + rand() * 2, 1.8 + rand() * 1.6, 2.4 + rand() * 2),
            mat([0xc4b498, 0xa89880, 0xb8a888, 0x9a8a76][i % 4]!));
          house.position.set(x, profile(x, z) + 1, z); world.add(house);
        }
      }
    } else if (place.type === "forest") {
      scatterTrees(260, 9, 150, true, 1.5, 3.1);
      scatterTrees(40, 16, 90, false, 1.2, 2.2);
      for (let i = 0; i < 50; i++) { // ferns
        const a = rand() * Math.PI * 2, r = 3 + rand() * 40;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const fern = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.7, 7), mat(0x38683a));
        fern.position.set(x, profile(x, z) + 0.3, z); world.add(fern);
      }
    } else if (place.type === "city") {
      // building facade texture: concrete panels, mullioned windows, lit rooms
      const bc = document.createElement("canvas"); bc.width = 256; bc.height = 512;
      const bg = bc.getContext("2d")!;
      bg.fillStyle = "#8d9299"; bg.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 5200; i++) {
        bg.fillStyle = rand() > 0.5 ? "rgba(52,56,62,0.16)" : "rgba(210,214,220,0.13)";
        bg.fillRect(rand() * 256, rand() * 512, 1.8, 1.8);
      }
      for (let row = 0; row < 26; row++) {
        bg.fillStyle = "rgba(40,44,50,0.35)"; bg.fillRect(0, row * 19.7, 256, 1.4);
        for (let col = 0; col < 10; col++) {
          const x = 9 + col * 25, y = 6 + row * 19.7;
          bg.fillStyle = "#565b62"; bg.fillRect(x - 2, y - 2, 18, 15);
          const lit = rand() > 0.46;
          const warm = rand() > 0.3;
          bg.fillStyle = lit ? (warm ? "#e8c98a" : "#b9d4e2") : (rand() > 0.5 ? "#2c343e" : "#39424c");
          bg.fillRect(x, y, 14, 11);
          bg.fillStyle = "rgba(255,255,255,0.20)"; bg.fillRect(x, y, 14, 3);
          bg.fillStyle = "rgba(30,34,40,0.55)"; bg.fillRect(x + 6.4, y, 1.2, 11);
          if (rand() > 0.86) { bg.fillStyle = "#6b7076"; bg.fillRect(x + 2, y + 12, 7, 4); } // AC unit
        }
      }
      const bTex = new THREE.CanvasTexture(bc); bTex.colorSpace = THREE.SRGBColorSpace; bTex.anisotropy = 8;
      const mkBuildingMat = (tint: number) => {
        const m = new THREE.MeshStandardMaterial({ map: bTex, color: tint, roughness: 0.82,
          emissive: 0xffc98a, emissiveMap: bTex, emissiveIntensity: 0.10 });
        buildingMats.push(m); return m;
      };
      const mats = [mkBuildingMat(0xc9ccd0), mkBuildingMat(0xaeb4ba), mkBuildingMat(0xd2c9b8), mkBuildingMat(0x9aa4ae)];
      const roofMat = new THREE.MeshStandardMaterial({ map: detailTexture("#2c2e33", "#55585f", 256), color: 0x8a8d92, roughness: 0.95 });
      for (let gx = -8; gx <= 8; gx++) for (let gz = -8; gz <= 8; gz++) {
        const x = gx * 15.5 + (rand() - 0.5) * 3, z = gz * 15.5 + (rand() - 0.5) * 3;
        const d = Math.hypot(x, z);
        if (d < 28) continue; // the plaza you're standing in
        if (place.id === "sydney" && z > 34) continue; // harbour
        const h = Math.max(7, (42 - d * 0.17) * (0.45 + rand() * 0.9));
        const w = 6.5 + rand() * 4.5;
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [mats[i4(rand)]!, mats[i4(rand)]!, roofMat, roofMat, mats[i4(rand)]!, mats[i4(rand)]!]);
        b.position.set(x, h / 2, z); b.rotation.y = (rand() - 0.5) * 0.08;
        b.castShadow = true; b.receiveShadow = true;
        world.add(b);
        if (rand() > 0.82) { // rooftop beacon
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4444 }));
          beacon.position.set(x, h + 0.4, z); world.add(beacon);
        }
      }
      function i4(r: () => number) { return Math.floor(r() * 4); }
      // streetlights
      const lampN = 220, lampPos = new Float32Array(lampN * 3);
      for (let i = 0; i < lampN; i++) {
        const a = rand() * Math.PI * 2, r = 9 + rand() * 105;
        lampPos[i * 3] = Math.cos(a) * r; lampPos[i * 3 + 1] = 3.4; lampPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const lampGeo = new THREE.BufferGeometry(); lampGeo.setAttribute("position", new THREE.BufferAttribute(lampPos, 3));
      const lampMat = new THREE.PointsMaterial({ size: 5, map: glowTex(), transparent: true, depthWrite: false, color: 0xffc766, opacity: 0.4, sizeAttenuation: false });
      lampMat.name = "lamps";
      world.add(new THREE.Points(lampGeo, lampMat));
      (world as unknown as { userData: Record<string, unknown> }).userData.lampMat = lampMat;
      if (place.id === "london") { // clock tower silhouette
        const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 42, 5), mats[2]!);
        tower.position.set(-30, 21, -38); world.add(tower);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(3.6, 11, 4), mat(0x3a4a42));
        spire.position.set(-30, 47.5, -38); spire.rotation.y = Math.PI / 4; world.add(spire);
        const clockFace = new THREE.Mesh(new THREE.CircleGeometry(2.1, 20), new THREE.MeshBasicMaterial({ color: 0xfff2d8 }));
        clockFace.position.set(-30, 38, -35.4); world.add(clockFace);
      }
      if (place.id === "tokyo") { // neon signs
        for (let i = 0; i < 14; i++) {
          const a = rand() * Math.PI * 2, r = 20 + rand() * 45;
          const sign = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3 + rand() * 5, 1.6),
            new THREE.MeshBasicMaterial({ color: [0xd84a7e, 0x2aa8c0, 0xd9b458, 0x6bc46b][i % 4] }));
          sign.position.set(Math.cos(a) * r, 5 + rand() * 9, Math.sin(a) * r);
          sign.rotation.y = a; world.add(sign);
        }
      }
      if (place.id === "sydney") { // harbour + opera shells
        const sydneyNorm = detailTexture("#7d94a8", "#d8e8f2", 512);
        sydneyNorm.repeat.set(22, 12);
        water = new THREE.Mesh(new THREE.PlaneGeometry(340, 180),
          new THREE.MeshStandardMaterial({ color: 0x143c5c, roughness: 0.10, metalness: 0.05,
            normalMap: sydneyNorm, normalScale: new THREE.Vector2(0.55, 0.55) }));
        (world as unknown as { userData: Record<string, unknown> }).userData.waterNorm = sydneyNorm;
        water.rotation.x = -Math.PI / 2; water.position.set(0, -0.4, 118); world.add(water);
        for (let i = 0; i < 5; i++) {
          const shell = new THREE.Mesh(new THREE.SphereGeometry(6.5 - i * 0.8, 14, 10, 0, Math.PI),
            mat(0xf0ead8, 0.55));
          shell.position.set(-24 + i * 8.5, 0, 52 + (i % 2) * 5);
          shell.scale.set(0.72, 1.25, 1); shell.rotation.z = -0.32;
          world.add(shell);
        }
      }
      if (place.id === "nyc" || place.id === "chicago") { // landmark spire tower
        const tower = new THREE.Mesh(new THREE.BoxGeometry(9, 62, 9), mats[1]!);
        tower.position.set(30, 31, -44); world.add(tower);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.5, 16, 6), mat(0xc8ccd4, 0.4));
        spire.position.set(30, 70, -44); world.add(spire);
      }
      scatterTrees(18, 12, 40, false, 0.9, 1.4); // plaza trees
    }

    buildTrees();

    // Compass markers on horizon
    for (const [txt, az] of [["N", 0], ["E", 90], ["S", 180], ["W", 270]] as const) {
      const p = dirFromAltAz(2.2, az, 205);
      const sp = labelSprite(txt, az === 0 ? "#ffd166" : "#a8b2cc", 17);
      sp.position.copy(p); scene.add(sp);
    }

    // Drag to look
    let dragging = false, lastX = 0, lastY = 0;
    const el = renderer.domElement;
    const onDown = (ev: PointerEvent) => { dragging = true; lastX = ev.clientX; lastY = ev.clientY; el.setPointerCapture(ev.pointerId); };
    const onMove = (ev: PointerEvent) => {
      if (!dragging) return;
      const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
      lastX = ev.clientX; lastY = ev.clientY;
      setYaw(y => ((y + dx * 0.16) % 360 + 360) % 360);
      setPitch(p => THREE.MathUtils.clamp(p + dy * 0.14, -12, 86));
    };
    const onUp = () => { dragging = false; };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    const resize = () => {
      const w = mount.clientWidth || 600, h = mount.clientHeight || 480;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(mount);

    const clock = new THREE.Clock();
    let raf = 0;
    const cDay = { top: new THREE.Color(0x2c5c9c), hor: new THREE.Color(0xc3d5e2) };
    const cDusk = { top: new THREE.Color(0x2a3560), hor: new THREE.Color(0xc97e4e) };
    const cNight = { top: new THREE.Color(0x030612), hor: new THREE.Color(0x0d1626) };
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const s = stateRef.current;
      const decNow = s.season === "summer" ? 23.44 : s.season === "winter" ? -23.44 : 0;
      const sunNow = altAz(place.lat, 15 * (s.time - 12), decNow);
      const moonNow = altAz(place.lat, 15 * (s.time - 12) + 155, -decNow * 0.7 + 5);
      const sunPos = dirFromAltAz(sunNow.alt, sunNow.az, 395);
      sunGroup.position.copy(sunPos);
      sunGroup.visible = sunNow.alt > -4;
      moonGroup.position.copy(dirFromAltAz(moonNow.alt, moonNow.az, 390));
      moonGroup.visible = moonNow.alt > -3;
      sunLight.position.copy(sunPos.clone().normalize().multiplyScalar(120));
      sunLight.intensity = THREE.MathUtils.clamp((sunNow.alt + 4) / 26, 0, 1) * 2.1;
      sunLight.color.set(sunNow.alt < 12 ? 0xffb36b : 0xfff2d8);
      moonLight.position.copy(moonGroup.position.clone().normalize().multiplyScalar(100));
      moonLight.intensity = moonNow.alt > 0 && sunNow.alt < 0 ? 0.4 : 0.06;
      // sky colors by sun altitude
      const dayK = THREE.MathUtils.clamp((sunNow.alt - 2) / 22, 0, 1);
      const duskK = THREE.MathUtils.clamp(1 - Math.abs(sunNow.alt + 1) / 9, 0, 1);
      const top = cNight.top.clone().lerp(cDay.top, dayK).lerp(cDusk.top, duskK * 0.45);
      const hor = cNight.hor.clone().lerp(cDay.hor, dayK).lerp(cDusk.hor, duskK * 0.8);
      skyUniforms.topColor.value.copy(top);
      skyUniforms.horizonColor.value.copy(hor);
      skyUniforms.sunDir.value.copy(sunPos.clone().normalize());
      skyUniforms.sunGlow.value = THREE.MathUtils.clamp(1.15 - Math.abs(sunNow.alt) / 38, 0.12, 1.1);
      (scene.fog as THREE.Fog).color.copy(hor);
      ambient.intensity = 0.36 + dayK * 0.72;
      ambient.color.set(dayK > 0.4 ? 0xbdd2ea : 0x7787b8);
      // stars fade in at night
      const starK = THREE.MathUtils.clamp((-sunNow.alt - 1) / 11, 0, 1);
      starMat.opacity = starK * 0.82;
      const mwMat = (celSpin as unknown as { userData: Record<string, THREE.PointsMaterial> }).userData.mwMat;
      if (mwMat) mwMat.opacity = starK * 0.26;
      for (const m of conMats) (m as THREE.LineBasicMaterial).opacity = Math.min(0.72, starK * 0.85);
      const polK = place.lat > 2 ? starK : 0;
      (polarisStar.material as THREE.MeshBasicMaterial).opacity = polK;
      (polarisHalo.material as THREE.SpriteMaterial).opacity = polK * 0.8;
      (polarisLabel.material as THREE.SpriteMaterial).opacity = polK;
      poleLineMat.opacity = polK * 0.4;
      // celestial rotation: LST approx from local time + longitude
      const lst = ((s.time * 1.0028 + place.lon / 15 + 6.5) % 24 + 24) % 24;
      celSpin.rotation.y = -lst * 15 * D2R;
      domeGroup.visible = s.showDome;
      cloudGroup.rotation.y = clock.elapsedTime * 0.004;
      for (const sp of cloudGroup.children) {
        const m = (sp as THREE.Sprite).material as THREE.SpriteMaterial;
        m.opacity = 0.14 + dayK * 0.5;
        m.color.set(duskK > 0.4 ? 0xffc9a0 : dayK > 0.3 ? 0xffffff : 0x8a9cc4);
      }
      if (water) {
        const wn = (world as unknown as { userData: Record<string, THREE.CanvasTexture> }).userData.waterNorm;
        if (wn) { wn.offset.x = clock.elapsedTime * 0.008; wn.offset.y = clock.elapsedTime * 0.005; }
      }
      const nightK = 1 - dayK;
      for (const m of buildingMats) m.emissiveIntensity = 0.08 + nightK * 0.62;
      const lampMat = (world as unknown as { userData: Record<string, THREE.PointsMaterial> }).userData.lampMat;
      if (lampMat) lampMat.opacity = 0.15 + nightK * 0.8;
      // camera from yaw/pitch
      const look = dirFromAltAz(s.pitch, s.yaw, 10);
      camera.lookAt(camera.position.clone().add(look));
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.id]);

  const lookBtn = (label: string, y: number, p: number) => (
    <button type="button" aria-label={`Look ${label}`} onClick={() => { setYaw(y); setPitch(p); }}
      className="min-h-9 rounded-full border border-[var(--border)] bg-black/55 px-3 py-1.5 text-xs font-bold text-[var(--text)] backdrop-blur">
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#050914] text-[var(--text)]" role="dialog" aria-label={`Ground view at ${place.name}`}>
      <div ref={mountRef} className="absolute inset-0" aria-label={`3D ground view standing at ${place.name}. Drag to look around.`} role="img" />
      {/* Top-left place card */}
      <div className="pointer-events-none absolute left-0 top-0 max-w-[52vw] p-3 pt-safe md:max-w-[430px]">
        <div className="rounded-2xl border border-[var(--border)] bg-black/55 p-3.5 backdrop-blur">
          <p className="text-[10px] font-bold tracking-[0.24em] text-[var(--accent)]">GROUND VIEW · PINPOINT</p>
          <h2 className="serif mt-0.5 text-lg font-bold leading-tight md:text-2xl">{place.name}</h2>
          <p className="text-xs text-[var(--cyan)]">{place.region} · {Math.abs(place.lat).toFixed(2)}°{place.lat >= 0 ? "N" : "S"}, {Math.abs(place.lon).toFixed(2)}°{place.lon >= 0 ? "E" : "W"} · elev {place.elevation}</p>
          <p className="mt-1.5 hidden text-[13px] leading-snug text-[#d8deee] sm:block">{place.blurb}</p>
        </div>
      </div>
      {/* Top-right clock / compass */}
      <div className="absolute right-0 top-0 p-3 pt-safe">
        <div className="max-w-[47vw] rounded-2xl border border-[var(--border)] bg-black/55 px-3 py-2.5 text-right backdrop-blur md:max-w-none">
          <div className="flex items-center justify-end gap-1.5 text-lg font-bold tabular-nums">
            {isDay ? <Sun size={17} className="text-amber-300" /> : <Moon size={17} className="text-slate-200" />}
            {fmtTime(time)}
          </div>
          <div className="text-[11px] text-[var(--dim)]">simulated local time · {speed === 1 ? "real-time" : `${speed}× speed`}</div>
          <div className="mt-1 flex items-center justify-end gap-1.5 text-sm font-bold">
            <Compass size={15} className="text-[var(--accent)]" />
            Facing {compassName(yaw)} {Math.round(yaw)}° · tilt {Math.round(pitch)}°
          </div>
          <div className="text-[11px] leading-relaxed text-[var(--dim)]">
            Sun alt {sun.alt.toFixed(0)}° az {sun.az.toFixed(0)}° · Moon alt {moon.alt.toFixed(0)}°<br />
            {place.lat > 2
              ? <>Polaris alt {polarisAlt.toFixed(1)}° due north {isNight ? "(visible ★)" : "(daylight-hidden)"}</>
              : place.lat < -2
                ? <>Polaris below horizon here — Southern Cross rules</>
                : <>Polaris on the northern horizon (equator)</>}
          </div>
        </div>
      </div>
      {/* Bottom controls */}
      <div className="absolute bottom-0 left-0 right-0 pb-safe">
        <div className="space-y-2 px-3 pb-3">
          {showNotes && (
            <div className="grid gap-2 md:grid-cols-2">
              <div className="rounded-2xl border border-amber-500/40 bg-[#14100a]/90 p-3.5 text-[13px] leading-relaxed backdrop-blur">
                <p className="text-[11px] font-bold tracking-wider text-amber-300">FLAT-MODEL READING OF THIS SKY</p>
                <p className="mt-1">You're standing on the disc under the firmament dome (gold rings). The sun is a small lamp circling ~3,000 miles up; its spotlight pool is your daytime. Stars are fixed to the rotating dome, Polaris over the disc's centre — which is why it always sits due north at a height set by your distance from the centre. Southern skies need a second pole or light-bending in this model.</p>
              </div>
              <div className="rounded-2xl border border-cyan-400/40 bg-[#08141f]/90 p-3.5 text-[13px] leading-relaxed backdrop-blur">
                <p className="text-[11px] font-bold tracking-wider text-[var(--cyan)]">MAINSTREAM READING OF THIS SKY</p>
                <p className="mt-1">You're on a sphere tilted 23.4°, rotating once a day. Polaris altitude equals your latitude ({Math.abs(place.lat).toFixed(1)}° here) because Earth's axis points at it; south of the equator it sinks below the horizon and stars wheel around the south celestial pole instead. Sun/moon positions above are computed from your latitude, the season and local time.</p>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Look directions">
            {lookBtn("↑ Look up", yaw, 72)}
            {lookBtn("Horizon", yaw, 6)}
            {place.lat > 2 && lookBtn("★ Polaris", 0, Math.max(6, Math.min(80, polarisAlt)))}
            {lookBtn("North", 0, 24)}{lookBtn("East", 90, 24)}{lookBtn("South", 180, 24)}{lookBtn("West", 270, 24)}
            <span className="ml-1 hidden text-[11px] text-[var(--dim)] md:inline">Drag the view to look around</span>
            <label className="ml-auto flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-black/55 px-3 py-1.5 text-xs font-bold backdrop-blur">
              <input type="checkbox" checked={showDome} onChange={e => setShowDome(e.target.checked)} aria-label="Show firmament dome" />
              Firmament dome
            </label>
            <button type="button" aria-label="Toggle sky notes" aria-pressed={showNotes} onClick={() => setShowNotes(v => !v)}
              className="min-h-9 rounded-full border border-[var(--border)] bg-black/55 px-3 py-1.5 text-xs font-bold backdrop-blur">
              Sky notes
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] bg-black/60 px-3 py-2 backdrop-blur">
            <button type="button" aria-label={playing ? "Pause ground time" : "Play ground time"} onClick={() => setPlaying(p => !p)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
              {playing ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <input aria-label="Ground view time of day" type="range" min={0} max={23.99} step={0.01} value={time}
              onChange={e => setTime(Number(e.target.value))} className="min-w-[110px] flex-1" />
            <span className="w-12 shrink-0 text-right text-sm font-bold tabular-nums">{fmtTime(time)}</span>
            <select aria-label="Time speed" value={speed} onChange={e => setSpeed(Number(e.target.value))}
              className="min-h-10 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold">
              <option value={1}>Real-time 1×</option>
              <option value={60}>60×</option>
              <option value={360}>360×</option>
              <option value={1440}>1440×</option>
            </select>
            <select aria-label="Choose a place to stand" value={place.id} onChange={e => onPick(e.target.value)}
              className="min-h-10 max-w-[170px] shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold">
              {PLACES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <button type="button" aria-label="Drop me somewhere random" onClick={onRandom}
              className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--cyan)] px-3.5 text-xs font-bold text-[#04222e]">
              <Dices size={15} /> Drop me somewhere
            </button>
            <button type="button" aria-label="Exit ground view" onClick={onExit}
              className="flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-red-400/60 px-3.5 text-xs font-bold text-red-200">
              <X size={15} /> Exit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
