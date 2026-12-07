import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { THREE_SOURCE, type Quad, type RoomConfig } from '../../config';
import { assetUrl } from '../../lib/assets';
import { range } from '../../lib/math';
import type { PacingState } from '../../lib/pacing';
import type { InteriorSource } from './types';

interface Path {
  positions: THREE.CatmullRomCurve3;
  targets: THREE.CatmullRomCurve3;
  screen: THREE.Vector3[];
}

/**
 * Source C: a real 3D interior. Loads public/interior/house.glb (camera waypoints named
 * `cam_<room>`, laptop display named `laptop_screen`) or builds a procedural placeholder:
 * boxes and planes, warm lights, a wooden ceiling and big windows onto glowing mountains.
 * Renders on demand only, so it costs nothing while the scroll is still.
 */
export class ThreeSource implements InteriorSource {
  readonly kind = 'three' as const;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(THREE_SOURCE.fov, 1, 0.05, 200);
  private path: Path | null = null;
  private last: PacingState | null = null;
  private width = 1;
  private height = 1;
  private active = true;

  constructor(
    private readonly rooms: RoomConfig[],
    private readonly modelPath: string | null,
  ) {}

  async mount(stage: HTMLElement) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, THREE_SOURCE.dprCap));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'three-source';
    stage.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.path = this.modelPath ? await this.loadModel(this.modelPath).catch(() => null) : null;
    if (!this.path) this.path = buildProceduralHouse(this.scene);
    this.resize(window.innerWidth, window.innerHeight);
  }

  private async loadModel(path: string): Promise<Path | null> {
    const gltf = await new GLTFLoader().loadAsync(assetUrl(path));
    this.scene.add(gltf.scene);
    this.scene.add(new THREE.HemisphereLight('#9fb4cc', '#2a1a10', 0.6));
    gltf.scene.updateMatrixWorld(true);
    const holds: THREE.Vector3[] = [];
    const targets: THREE.Vector3[] = [];
    for (const room of this.rooms) {
      const cam = gltf.scene.getObjectByName(`cam_${room.id}`);
      if (!cam) return null;
      const pos = cam.getWorldPosition(new THREE.Vector3());
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
      holds.push(pos);
      targets.push(pos.clone().add(dir.multiplyScalar(3)));
    }
    const screenMesh = gltf.scene.getObjectByName(THREE_SOURCE.screenMeshName) as THREE.Mesh | undefined;
    const screen = screenMesh ? meshCorners(screenMesh) : [];
    const start = holds[0].clone().add(holds[0].clone().sub(targets[0]).setY(0).normalize().multiplyScalar(1.6));
    return {
      positions: new THREE.CatmullRomCurve3([start, ...holds], false, 'centripetal'),
      targets: new THREE.CatmullRomCurve3([targets[0], ...targets], false, 'centripetal'),
      screen,
    };
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    // Keep the horizontal framing on portrait screens.
    this.camera.fov = width < height ? THREE_SOURCE.fov * 1.35 : THREE_SOURCE.fov;
    this.camera.updateProjectionMatrix();
    this.renderer?.setSize(width, height, false);
    if (this.renderer) {
      this.renderer.domElement.style.width = `${width}px`;
      this.renderer.domElement.style.height = `${height}px`;
    }
    if (this.last) this.render(this.last);
  }

  render(p: PacingState) {
    this.last = p;
    const path = this.path;
    if (!path || !this.renderer || !this.active) return;
    const n = this.rooms.length;
    const u = Math.min(1, (p.room + p.travelT) / n);
    path.positions.getPoint(u, this.camera.position);
    this.camera.lookAt(path.targets.getPoint(u));
    this.renderer.render(this.scene, this.camera);
  }

  getScreenQuad(): Quad | null {
    const screen = this.path?.screen;
    if (!screen || screen.length !== 4 || this.getLaptopVisibility() <= 0) return null;
    this.camera.updateMatrixWorld();
    const quad = screen.map((v) => {
      const ndc = v.clone().project(this.camera);
      return { x: ((ndc.x + 1) / 2) * this.width, y: ((1 - ndc.y) / 2) * this.height, z: ndc.z };
    });
    if (quad.some((q) => q.z > 1 || q.z < -1)) return null;
    return quad.map(({ x, y }) => ({ x, y })) as Quad;
  }

  getLaptopVisibility() {
    const p = this.last;
    if (!p || p.room !== this.rooms.length - 1) return 0;
    return range(p.travelT, 0.45, 0.85);
  }

  setActive(active: boolean) {
    this.active = active;
    if (active && this.last) this.render(this.last);
  }

  destroy() {
    this.renderer?.domElement.remove();
    this.renderer?.dispose();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => m.dispose());
    });
    this.renderer = null;
  }
}

function meshCorners(mesh: THREE.Mesh): THREE.Vector3[] {
  mesh.geometry.computeBoundingBox();
  const b = mesh.geometry.boundingBox!;
  const z = (b.min.z + b.max.z) / 2;
  return [
    new THREE.Vector3(b.min.x, b.max.y, z),
    new THREE.Vector3(b.max.x, b.max.y, z),
    new THREE.Vector3(b.max.x, b.min.y, z),
    new THREE.Vector3(b.min.x, b.min.y, z),
  ].map((v) => mesh.localToWorld(v));
}

// ───────────────────────────── Procedural placeholder ─────────────────────────────

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

const woodTexture = (repeat: [number, number]) =>
  canvasTexture(
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        const l = 30 + Math.random() * 10;
        g.fillStyle = `hsl(26 42% ${l}%)`;
        g.fillRect(0, i * 64, 512, 64);
        g.strokeStyle = 'rgba(40, 20, 8, 0.25)';
        for (let k = 0; k < 14; k++) {
          g.beginPath();
          const y = i * 64 + Math.random() * 64;
          g.moveTo(0, y);
          g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 2);
          g.stroke();
        }
        g.fillStyle = 'rgba(10, 5, 2, 0.5)';
        g.fillRect(0, i * 64, 512, 2);
      }
    },
    repeat,
  );

const mountainTexture = () =>
  canvasTexture(1024, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#16294a');
    sky.addColorStop(0.5, '#4d6c94');
    sky.addColorStop(0.72, '#e2a17c');
    sky.addColorStop(0.78, '#2b3442');
    sky.addColorStop(1, '#0c1118');
    g.fillStyle = sky;
    g.fillRect(0, 0, 1024, 512);
    const ridge = (base: number, amp: number, color: string, seed: number) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, 512);
      for (let x = 0; x <= 1024; x += 16) g.lineTo(x, base - amp * Math.abs(Math.sin(x / 90 + seed) + 0.5 * Math.sin(x / 37 + seed * 2)));
      g.lineTo(1024, 512);
      g.fill();
    };
    ridge(330, 110, '#c8b3ad', 1);
    ridge(360, 80, '#3a4658', 2.3);
    ridge(400, 40, '#141c26', 4.1);
  });

function buildProceduralHouse(scene: THREE.Scene): Path {
  scene.background = new THREE.Color('#06090d');
  const plaster = new THREE.MeshStandardMaterial({ color: '#d8cdbf', roughness: 0.92 });
  const earth = new THREE.MeshStandardMaterial({ color: '#b08866', roughness: 0.95 });
  const dark = new THREE.MeshStandardMaterial({ color: '#23201d', roughness: 0.7 });
  const floor = new THREE.MeshStandardMaterial({ map: woodTexture([6, 30]), roughness: 0.6 });
  const ceiling = new THREE.MeshStandardMaterial({ map: woodTexture([4, 24]), roughness: 0.8 });
  const view = new THREE.MeshBasicMaterial({ map: mountainTexture() });
  const white = new THREE.MeshStandardMaterial({ color: '#f1ede6', roughness: 0.35 });
  const bronze = new THREE.MeshStandardMaterial({ color: '#6e5a3e', roughness: 0.4, metalness: 0.6 });
  const fabric = new THREE.MeshStandardMaterial({ color: '#4a4640', roughness: 1 });
  const glow = new THREE.MeshBasicMaterial({ color: '#ffd6a0' });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    scene.add(m);
    return m;
  };
  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, rx = 0) => add(new THREE.PlaneGeometry(w, h), mat, x, y, z, ry, rx);
  const light = (x: number, y: number, z: number, intensity: number, color = '#ffb877') => {
    const l = new THREE.PointLight(color, intensity, 0, 2);
    l.position.set(x, y, z);
    scene.add(l);
  };

  // Floor and ceilings along the whole house (z: 0 → −32).
  plane(12, 34, floor, 0, 0, -16, 0, -Math.PI / 2);
  plane(4, 6, ceiling, 0, 3.2, -3, 0, Math.PI / 2);
  plane(12, 12, ceiling, 0, 7, -12, 0, Math.PI / 2);
  plane(8, 8, ceiling, 0, 3.4, -22, 0, Math.PI / 2);
  plane(6, 6, ceiling, 0, 3, -29, 0, Math.PI / 2);

  // Entrance hall
  box(0.2, 3.2, 6, earth, -2.1, 1.6, -3);
  box(0.2, 3.2, 6, plaster, 2.1, 1.6, -3);
  plane(0.6, 2.6, view, -1.99, 1.5, -3.4, Math.PI / 2);
  box(4.4, 3.2, 0.2, dark, 0, 1.6, 0.4);
  box(1.4, 0.45, 0.4, bronze, 1.5, 0.22, -4.2);
  light(0, 2.9, -2.5, 6);

  // Great room: 7 m high, glass wall onto the mountains on the left.
  plane(12, 6.6, view, -5.98, 3.3, -12, Math.PI / 2);
  for (let z = -6.5; z > -18; z -= 2) box(0.12, 7, 0.12, dark, -5.9, 3.5, z);
  box(0.2, 7, 12, earth, 6.1, 3.5, -12);
  box(4, 7, 0.2, plaster, -4, 3.5, -6);
  box(4, 7, 0.2, plaster, 4, 3.5, -6);
  box(4.4, 3.8, 0.2, plaster, 0, 5.1, -6);
  box(4, 7, 0.2, plaster, -4, 3.5, -18);
  box(4, 7, 0.2, plaster, 4, 3.5, -18);
  box(4.4, 3.6, 0.2, plaster, 0, 5.2, -18);
  box(3.2, 0.45, 1, fabric, -2.4, 0.22, -12.5);
  box(3.2, 0.6, 0.25, fabric, -2.4, 0.5, -13);
  box(1.2, 0.3, 0.7, bronze, -2.4, 0.15, -11.1);
  plane(4.6, 3.2, new THREE.MeshStandardMaterial({ color: '#3d3732', roughness: 1 }), -2.4, 0.01, -12, 0, -Math.PI / 2);
  box(0.3, 1.2, 2.2, dark, 5.85, 0.9, -12);
  plane(1.6, 0.7, glow, 5.69, 0.75, -12, -Math.PI / 2);
  light(5, 0.9, -12, 10, '#ff9a4a');
  light(-1, 5.5, -10, 26);
  light(2, 4, -15, 14);

  // Kitchen and dining
  box(0.2, 3.4, 8, earth, -4.1, 1.7, -22);
  box(0.2, 3.4, 8, dark, 4.1, 1.7, -22);
  box(3.2, 0.95, 1.1, dark, 0, 0.47, -21.4);
  box(3.3, 0.05, 1.2, white, 0, 0.97, -21.4);
  box(2.4, 0.06, 1, bronze, 0, 0.75, -24.2);
  for (const x of [-0.8, 0, 0.8]) {
    add(new THREE.SphereGeometry(0.11, 24, 16), glow, x, 2.2, -21.4);
    light(x, 2.05, -21.4, 2.4);
  }
  box(3.5, 3.4, 0.2, plaster, -2.25, 1.7, -26);
  box(3.5, 3.4, 0.2, plaster, 2.25, 1.7, -26);
  box(1, 1.1, 0.2, plaster, 0, 2.85, -26);

  // Study: desk, laptop, window behind it
  box(0.2, 3, 6, earth, -3.1, 1.5, -29);
  box(0.2, 3, 6, earth, 3.1, 1.5, -29);
  box(6.2, 0.7, 0.2, plaster, 0, 0.35, -32.1);
  box(6.2, 0.7, 0.2, plaster, 0, 2.65, -32.1);
  plane(6, 1.6, view, 0, 1.5, -32);
  box(1.9, 0.05, 0.85, new THREE.MeshStandardMaterial({ map: woodTexture([1, 1]), roughness: 0.5 }), 0, 0.75, -30.9);
  for (const [x, z] of [
    [-0.88, -30.55],
    [0.88, -30.55],
    [-0.88, -31.25],
    [0.88, -31.25],
  ])
    box(0.04, 0.73, 0.04, dark, x, 0.365, z);
  box(0.34, 0.012, 0.23, new THREE.MeshStandardMaterial({ color: '#9a9ca0', metalness: 0.8, roughness: 0.3 }), 0, 0.781, -30.86);
  const lid = new THREE.Group();
  lid.position.set(0, 0.787, -30.975);
  lid.rotation.x = -0.24;
  scene.add(lid);
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.006), new THREE.MeshStandardMaterial({ color: '#2b2d31', metalness: 0.7, roughness: 0.4 }));
  lidBack.position.set(0, 0.11, -0.004);
  lid.add(lidBack);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ color: '#e9e5de' }));
  display.position.set(0, 0.112, 0.0001);
  lid.add(display);
  light(0.6, 1.3, -30.6, 1.6);
  light(0, 2.6, -28, 6);
  scene.add(new THREE.HemisphereLight('#8aa0c0', '#2a1a10', 0.45));

  scene.updateMatrixWorld(true);
  const screen = [
    new THREE.Vector3(-0.16, 0.1, 0),
    new THREE.Vector3(0.16, 0.1, 0),
    new THREE.Vector3(0.16, -0.1, 0),
    new THREE.Vector3(-0.16, -0.1, 0),
  ].map((v) => display.localToWorld(v));

  const positions = [
    new THREE.Vector3(0, 1.6, -0.2),
    new THREE.Vector3(0, 1.6, -2.4),
    new THREE.Vector3(2.4, 1.7, -9.2),
    new THREE.Vector3(0.9, 1.65, -19.4),
    new THREE.Vector3(0, 1.12, -30.25),
  ];
  const targets = [
    new THREE.Vector3(0, 1.5, -6),
    new THREE.Vector3(0, 1.45, -8),
    new THREE.Vector3(-4, 2.4, -14),
    new THREE.Vector3(0, 1.0, -24),
    new THREE.Vector3(0, 0.9, -30.98),
  ];
  return {
    positions: new THREE.CatmullRomCurve3(positions, false, 'centripetal'),
    targets: new THREE.CatmullRomCurve3(targets, false, 'centripetal'),
    screen,
  };
}
