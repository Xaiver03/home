import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

function texture(paint) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  paint(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function paper(bg, ink, heading, caption, details) {
  return texture((c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, 768, 512);
    c.fillStyle = c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(24, 24, 720, 464);
    c.font = 'bold 80px serif';
    c.fillText(heading, 64, 170);
    c.font = '36px monospace';
    c.fillText(caption, 64, 254);
    details(c);
  });
}

export function createDesk(host, choose, motion, onLoss) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const canvas = renderer.domElement;
  host.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 80);
  const group = (x, z, angle) => {
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = angle;
    scene.add(g);
    return g;
  };
  const book = group(-1.62, 1, 0.14);
  const ticket = group(1.94, 1.5, -0.16);
  const laptop = group(0.94, -0.91, -0.1);
  const letter = group(-3, -0.72, 0.27);
  const lamp = group(-2.48, -1.88, 0);
  const objects = [book, ticket, laptop, letter, lamp];
  function mesh(parent, geometry, color, x, y, z) {
    const material = color.isTexture
      ? new T.MeshStandardMaterial({ map: color })
      : new T.MeshStandardMaterial({ color, roughness: 0.62 });
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (g, w, h, d, color, x, y, z, r = 0.025) =>
    mesh(g, new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z);
  const cylinder = (g, a, b, h, color, x, y, z) =>
    mesh(g, new T.CylinderGeometry(a, b, h, 48), color, x, y, z);
  function face(g, w, h, map, x, y, z) {
    const m = mesh(g, new T.PlaneGeometry(w, h), map, x, y, z);
    m.rotation.x = -Math.PI / 2;
    m.castShadow = false;
    return m;
  }
  const gold = 0xc38a4d;
  const green = 0x12423d;
  const cream = 0xffebc7;
  const wood = texture((c) => {
    c.fillStyle = '#85452d';
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 1600; i++) {
      c.strokeStyle = i % 2 ? '#2a0d0424' : '#ffc58e20';
      c.beginPath();
      const y = Math.random() * 512;
      c.moveTo(0, y);
      c.bezierCurveTo(280, y + Math.sin(y) * 13, 510, y - 8, 768, y + 5);
      c.stroke();
    }
  });
  box(scene, 8, 0.42, 5, 0x613622, 0, -0.22, 0, 0.15);
  face(scene, 7.87, 4.87, wood, 0, 0, 0);
  box(scene, 5.85, 0.03, 4.12, green, 0.36, 0.022, 0.05, 0.014);
  for (const x of [-3.55, 3.55])
    for (const z of [-2, 2]) {
      cylinder(scene, 0.18, 0.12, 0.72, 0x48261c, x, -0.73, z);
      cylinder(scene, 0.125, 0.125, 0.14, gold, x, -1.1, z);
    }
  // Open journal with two separately pitched leaves and a ribbon.
  box(book, 2.98, 0.1, 1.93, 0x883324, 0, 0.1, 0);
  for (const side of [-1, 1]) {
    const leaf = new T.Group();
    book.add(leaf);
    leaf.rotation.z = side * 0.055;
    box(leaf, 1.4, 0.12, 1.8, cream, side * 0.71, 0.2, 0);
    const page = texture((c) => {
      c.fillStyle = '#fff4d5';
      c.fillRect(0, 0, 768, 512);
      c.fillStyle = '#3b3532';
      c.font = 'bold 76px serif';
      c.fillText(side < 0 ? '文学社' : '工商管理', 95, 110);
      for (let i = 0; i < 12; i++) c.fillRect(96, 156 + i * 24, i % 4 === 3 ? 350 : 560, 5);
      c.fillStyle = '#af3726';
      c.fillRect(590, 405, 70, 45);
    });
    face(leaf, 1.39, 1.79, page, side * 0.71, 0.262, 0);
  }
  box(book, 0.09, 0.02, 1.35, 0xc6371d, 0, 0.27, 0.51);
  const stub = paper('#ffdbac', '#80361d', '上海  →  广州', '2024    SUMMER', (c) => {
    for (let i = 0; i < 93; i++) c.fillRect(66 + i * 5, 337, (i % 3) + 1, 95);
    c.fillRect(608, 305, 95, 95);
  });
  box(ticket, 2.25, 0.04, 1.03, cream, 0, 0.07, 0);
  face(ticket, 2.24, 1.02, stub, 0, 0.093, 0);
  box(letter, 1.54, 0.07, 0.88, cream, 0, 0.08, 0);
  face(
    letter,
    1.53,
    0.87,
    texture((c) => {
      c.fillStyle = '#ecdcc4';
      c.fillRect(0, 0, 768, 512);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(384, 320);
      c.lineTo(768, 0);
      c.fillStyle = '#fff4df';
      c.fill();
      c.fillStyle = '#ae3824';
      c.beginPath();
      c.arc(384, 293, 65, 0, Math.PI * 2);
      c.fill();
    }),
    0,
    0.12,
    0,
  );
  const metal = 0x96a6a9;
  box(laptop, 3.18, 0.13, 1.93, metal, 0, 0.115, 0, 0.06);
  face(
    laptop,
    2.95,
    1.66,
    texture((c) => {
      c.fillStyle = '#afb6b6';
      c.fillRect(0, 0, 768, 512);
      c.fillStyle = '#233138';
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 13; i++) c.fillRect(i * 59 + 3, 60 * j, 52, 51);
      c.strokeRect(251, 324, 266, 171);
    }),
    0,
    0.183,
    0,
  );
  const lid = box(laptop, 3.18, 2.02, 0.12, 0x192328, 0, 1.16, -1.12, 0.055);
  lid.rotation.x = -0.18;
  const screen = face(
    lid,
    3,
    1.81,
    paper('#102730', '#9debd3', '> AI _', '07 / 2025', (c) => {
      for (let i = 0; i < 4; i++) c.fillRect(65, 315 + i * 30, 450 - i * 71, 8);
    }),
    0,
    0,
    0.062,
  );
  screen.rotation.x = 0;
  screen.material.emissiveMap = screen.material.map;
  screen.material.emissive.set(0xffffff);
  // Articulated brass reading lamp.
  cylinder(lamp, 0.51, 0.59, 0.13, green, 0, 0.1, 0);
  cylinder(lamp, 0.43, 0.49, 0.06, gold, 0, 0.19, 0);
  const arm = (a, b) => {
    const delta = b.clone().sub(a);
    const mid = a.clone().lerp(b, 0.5);
    const rod = cylinder(lamp, 0.05, 0.05, delta.length(), gold, mid.x, mid.y, mid.z);
    rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    mesh(lamp, new T.SphereGeometry(0.115), gold, b.x, b.y, b.z);
  };
  const elbow = new T.Vector3(-0.58, 1.68, 0);
  arm(new T.Vector3(0, 0.2, 0), elbow);
  arm(elbow, new T.Vector3(0.78, 2.94, 0.55));
  cylinder(lamp, 0.28, 0.78, 0.7, green, 0.78, 2.54, 0.55);
  cylinder(lamp, 0.79, 0.79, 0.055, gold, 0.78, 2.19, 0.55);
  const bulb = cylinder(lamp, 0.74, 0.61, 0.09, cream, 0.78, 2.14, 0.55);
  bulb.material.emissive.set(0xffcb7a);
  const light = new T.PointLight(0xffc57e, 12, 9);
  light.position.set(0.78, 1.98, 0.55);
  lamp.add(light);
  scene.add(new T.HemisphereLight(0xfff5e9, 0x887c99, 1.6));
  const sun = new T.DirectionalLight(0xffe6bf, 1.8);
  sun.position.set(-4, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const glowMap = texture((c) => {
    const gradient = c.createRadialGradient(384, 256, 0, 384, 256, 256);
    gradient.addColorStop(0, '#fff6bd');
    gradient.addColorStop(0.32, '#ffb13988');
    gradient.addColorStop(1, '#ffac2800');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 768, 512);
  });
  const glow = new T.Sprite(
    new T.SpriteMaterial({ map: glowMap, blending: T.AdditiveBlending, depthWrite: false }),
  );
  glow.position.set(0.78, 2.04, 0.77);
  glow.scale.set(4, 2.7, 1);
  lamp.add(glow);

  // Scroll in either direction to move the same points between screen and paper.
  const letters = texture((c) => {
    c.fillStyle = 'white';
    c.font = 'bold 173px Georgia,serif';
    c.fillText('Litopia', 32, 300);
  });
  const pixels = letters.image.getContext('2d').getImageData(0, 0, 768, 512).data;
  letters.dispose();
  const targets = [];
  for (let row = 0; row < 512; row += 6) {
    for (let col = 0; col < 768; col += 6) {
      if (pixels[(row * 768 + col) * 4 + 3] > 128) targets.push([col / 768, row / 512]);
    }
  }
  const positions = new T.BufferAttribute(new Float32Array(targets.length * 3), 3);
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute('position', positions),
    new T.PointsMaterial({ color: 0xffdf83, size: 0.025, transparent: true, depthWrite: false }),
  );
  dust.frustumCulled = false;
  scene.add(dust);
  function writeInLight(t) {
    dust.visible = t > 0.48 && t < 0.94 && !motion.matches;
    if (!dust.visible) return;
    dust.material.opacity = Math.min(1, (t - 0.48) * 18, (0.94 - t) * 12);
    targets.forEach(([u, v], i) => {
      const k = T.MathUtils.smoothstep(t, 0.48 + u * 0.09, 0.67 + u * 0.09);
      const arc = Math.sin(Math.PI * k);
      positions.setXYZ(
        i,
        0.05 + u * 2.6 - 3.06 * k + arc * 0.32 * Math.sin(i),
        2.35 - v * 1.85 + 0.93 * arc + arc * 0.36 * Math.cos(i),
        -1.82 + k * (2.48 + v * 0.35),
      );
    });
    positions.needsUpdate = true;
  }
  const mug = group(3.1, -0.68, 0);
  cylinder(mug, 0.42, 0.35, 0.83, cream, 0, 0.45, 0);
  cylinder(mug, 0.38, 0.38, 0.018, 0x341c14, 0, 0.87, 0);
  mesh(mug, new T.TorusGeometry(0.25, 0.07, 12, 32), cream, 0.44, 0.5, 0);
  // Render only while the camera, light or selected object is moving.
  let active = 0,
    hover = -1,
    progress = 0,
    phase = 0,
    frame = 0,
    x = 0,
    y = 0,
    dx = 0,
    dy = 0;
  function draw() {
    frame = 0;
    const ease = motion.matches ? 1 : 0.14;
    phase += (progress - phase) * ease;
    dx += (x - dx) * ease;
    dy += (y - dy) * ease;
    let pending = Math.abs(progress - phase) + Math.abs(dx - x) + Math.abs(dy - y);
    objects.forEach((g, i) => {
      const target = i === hover ? 0.52 : i === active ? 0.29 : 0;
      g.position.y += (target - g.position.y) * ease;
      pending += Math.abs(target - g.position.y);
      g.rotation.x = i === hover ? -0.065 : 0;
    });
    camera.position.set(4.6 - 8 * phase + dx, 10 + dy, 10);
    camera.lookAt(0, 0.52, 0);
    light.position.x = 0.78 + dx * 0.65;
    light.position.z = 0.55 + dy * 0.65;
    glow.material.opacity = active === 4 ? 0.94 : 0.53;
    writeInLight(phase);
    renderer.render(scene, camera);
    if (pending > 0.002) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    const scale = Math.max(9.65 / w, 7.55 / h) / 2;
    Object.assign(camera, {
      left: -w * scale,
      right: w * scale,
      top: h * scale,
      bottom: -h * scale,
    });
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(w, h, false);
    request();
  }
  const ray = new T.Raycaster();
  function pick(event) {
    const r = canvas.getBoundingClientRect();
    const point = new T.Vector2(
      (2 * (event.clientX - r.left)) / r.width - 1,
      1 - (2 * (event.clientY - r.top)) / r.height,
    );
    ray.setFromCamera(point, camera);
    let hit = ray.intersectObjects(objects)[0]?.object;
    while (hit && hit.parent !== scene) hit = hit.parent;
    return { point, i: objects.indexOf(hit) };
  }
  canvas.onpointermove = (e) => {
    if (e.pointerType === 'touch' || motion.matches) return;
    const { point, i } = pick(e);
    x = point.x;
    y = point.y;
    hover = i;
    canvas.style.cursor = i < 0 ? 'default' : 'pointer';
    request();
  };
  canvas.onpointerleave = () => {
    x = y = 0;
    hover = -1;
    request();
  };
  canvas.onclick = (e) => {
    const { i } = pick(e);
    if (i >= 0) choose(i);
  };
  canvas.addEventListener('webglcontextlost', onLoss);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    focus(i, t) {
      if (active === i && progress === t) return;
      active = i;
      progress = t;
      request();
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', onLoss);
      scene.traverse((m) => {
        m.geometry?.dispose();
        m.material?.map?.dispose();
        m.material?.dispose();
      });
      sun.shadow.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
