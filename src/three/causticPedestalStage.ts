import * as THREE from 'three';

export interface CausticPedestalHandle {
  group: THREE.Group;
  update: (params: {
    elapsed: number;
    causticColorHex: string;
    intensity?: number;
    tiltOffsetX?: number;
    tiltOffsetZ?: number;
  }) => void;
  dispose: () => void;
}

export interface MonumentalBackdropHandle {
  mesh: THREE.Mesh;
  updateColor: (textHex: string, opacity?: number) => void;
  dispose: () => void;
}

const CAUSTIC_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const CAUSTIC_FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform vec3 uCausticColor;
uniform vec3 uCoreColor;
uniform vec2 uTiltOffset;
uniform float uIntensity;
varying vec2 vUv;

float causticLayer(vec2 p, float t, float angleOffset) {
  float c = cos(angleOffset);
  float s = sin(angleOffset);
  vec2 q = mat2(c, -s, s, c) * p;
  float w1 = sin(q.x * 5.6 + t * 1.15 + sin(q.y * 4.2 - t * 0.85));
  float w2 = sin(q.y * 6.3 - t * 0.95 + cos(q.x * 4.8 + t * 0.72));
  float w3 = sin((q.x + q.y) * 4.1 + t * 0.65);
  float ridge = abs(w1 + w2 * 0.72 + w3 * 0.45);
  return pow(clamp(1.0 - ridge * 0.62, 0.0, 1.0), 4.2);
}

void main() {
  vec2 centered = (vUv - 0.5) * 2.0;
  float radialDist = length(centered);

  // Taper tightly at the obsidian well rim
  float wellMask = smoothstep(0.98, 0.46, radialDist);
  if (wellMask <= 0.001) discard;

  // Projected rectangular/chamfered refraction footprint shifted by bottle tilt
  vec2 projected = centered - uTiltOffset * 0.24;
  vec2 rectSpace = abs(projected * vec2(1.05, 1.28));
  float rectDist = max(rectSpace.x, rectSpace.y);
  float footprint = smoothstep(0.92, 0.16, rectDist) * 0.82 + smoothstep(0.85, 0.08, radialDist) * 0.35;

  float t = uTime * 0.65;
  float c1 = causticLayer(projected * 2.35, t, 0.25);
  float c2 = causticLayer(projected * 3.15 + vec2(0.42, -0.31), t * 1.12, -0.68);
  float c3 = causticLayer(projected * 1.65 - vec2(0.18, 0.24), t * 0.82, 1.05);

  float filaments = clamp(c1 * 0.62 + c2 * 0.56 + c3 * 0.34, 0.0, 1.35);
  float warmGlow = smoothstep(0.82, 0.05, length(projected)) * 0.28;

  vec3 col = mix(uCausticColor, uCoreColor, clamp(filaments * 0.72, 0.0, 1.0));
  float alpha = clamp((filaments * 1.15 + warmGlow) * footprint * wellMask * uIntensity, 0.0, 1.0);

  gl_FragColor = vec4(col * (0.85 + filaments * 1.15), alpha);
}
`;

function createObsidianStoneTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (cCtx && bCtx) {
    cCtx.fillStyle = '#15171b';
    cCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Deterministic basalt / obsidian stone grain
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 6500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.6 + rand() * 2.1;
      const v = Math.floor(14 + rand() * 26);
      cCtx.fillStyle = `rgba(${v}, ${v + 1}, ${v + 4}, ${0.25 + rand() * 0.45})`;
      cCtx.beginPath();
      cCtx.arc(x, y, r, 0, Math.PI * 2);
      cCtx.fill();

      const bv = Math.floor(105 + rand() * 52);
      bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.45)`;
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Subtle mineral striation bands
    for (let y = 0; y < size; y += 3) {
      const alpha = 0.025 + (Math.sin(y * 0.14) + 1) * 0.015;
      cCtx.fillStyle = y % 6 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
      cCtx.fillRect(0, y, size, 1.5);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1.5);
  map.anisotropy = Math.max(1, maxAnisotropy);
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1.5);
  bumpMap.anisotropy = Math.max(1, maxAnisotropy);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createFloorHaloTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createObsidianCausticPedestal(options: {
  radius?: number;
  height?: number;
  initialColor?: string;
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
}): CausticPedestalHandle {
  const radius = options.radius ?? 0.94;
  const height = options.height ?? 0.16;
  const maxAnisotropy = options.maxAnisotropy ?? 4;
  const isSoftwareGl = Boolean(options.isSoftwareGl);

  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const { map: stoneMap, bumpMap: stoneBump } = createObsidianStoneTextures(maxAnisotropy);
  track(stoneMap);
  track(stoneBump);

  // Sculpted cylindrical matte-stone pedestal with beveled rim & recessed glossy inner well
  const rimWidth = radius * 0.11;
  const innerRadius = radius - rimWidth;
  const wellDepth = height * 0.24;

  const lathePoints = [
    new THREE.Vector2(0, -height),
    new THREE.Vector2(radius * 0.985, -height),
    new THREE.Vector2(radius * 1.015, -height + 0.02),
    new THREE.Vector2(radius * 1.015, -0.014),
    new THREE.Vector2(radius * 0.99, 0.008),
    new THREE.Vector2(innerRadius + 0.015, 0.008),
    new THREE.Vector2(innerRadius, -wellDepth),
    new THREE.Vector2(0, -wellDepth),
  ];

  const stoneGeo = track(new THREE.LatheGeometry(lathePoints, 72));
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#22252b'),
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.012,
      roughness: 0.8,
      metalness: 0.14,
    })
  );
  const stoneMesh = new THREE.Mesh(stoneGeo, stoneMat);
  stoneMesh.receiveShadow = !isSoftwareGl;
  stoneMesh.castShadow = !isSoftwareGl;
  group.add(stoneMesh);

  // Subtle rim highlight ring along top stone inner lip
  const innerLipGeo = track(new THREE.TorusGeometry(innerRadius + 0.006, 0.005, 8, 72));
  innerLipGeo.rotateX(Math.PI / 2);
  const innerLipMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#475569'),
      roughness: 0.38,
      metalness: 0.55,
    })
  );
  const innerLip = new THREE.Mesh(innerLipGeo, innerLipMat);
  innerLip.position.y = 0.006;
  group.add(innerLip);

  // Dark mirror obsidian glass floor inside the recessed well
  const wellMirrorGeo = track(new THREE.CircleGeometry(innerRadius - 0.004, 64));
  wellMirrorGeo.rotateX(-Math.PI / 2);
  const wellMirrorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#060709'),
      metalness: 0.18,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.95,
    })
  );
  const wellMirror = new THREE.Mesh(wellMirrorGeo, wellMirrorMat);
  wellMirror.position.y = -wellDepth + 0.002;
  wellMirror.receiveShadow = !isSoftwareGl;
  group.add(wellMirror);

  // Real-time GLSL liquid caustic projection disk seated directly above the glossy well
  const baseCausticCol = new THREE.Color(options.initialColor || '#d97706');
  const coreCol = baseCausticCol.clone().lerp(new THREE.Color('#fff4d6'), 0.62);

  const causticUniforms = {
    uTime: { value: 0 },
    uCausticColor: { value: baseCausticCol },
    uCoreColor: { value: coreCol },
    uTiltOffset: { value: new THREE.Vector2(0.18, 0.08) },
    uIntensity: { value: 1.05 },
  };

  const causticGeo = track(new THREE.CircleGeometry(innerRadius - 0.008, 64));
  causticGeo.rotateX(-Math.PI / 2);
  const causticMat = track(
    new THREE.ShaderMaterial({
      vertexShader: CAUSTIC_VERTEX_SHADER,
      fragmentShader: CAUSTIC_FRAGMENT_SHADER,
      uniforms: causticUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const causticMesh = new THREE.Mesh(causticGeo, causticMat);
  causticMesh.position.y = -wellDepth + 0.005;
  causticMesh.renderOrder = 1;
  group.add(causticMesh);

  // Soft studio contact grounding beneath the pedestal
  const floorTex = track(createFloorHaloTexture());
  const floorGeo = track(new THREE.PlaneGeometry(radius * 2.9, radius * 2.9));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = track(
    new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    })
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -height - 0.002;
  group.add(floorMesh);

  const _targetColor = new THREE.Color();
  const _whiteMix = new THREE.Color('#fff5dd');

  const update: CausticPedestalHandle['update'] = ({
    elapsed,
    causticColorHex,
    intensity = 1.0,
    tiltOffsetX = 0.16,
    tiltOffsetZ = 0.08,
  }) => {
    causticUniforms.uTime.value = elapsed;
    causticUniforms.uIntensity.value = intensity;
    causticUniforms.uTiltOffset.value.set(tiltOffsetX, tiltOffsetZ);

    _targetColor.set(causticColorHex || '#d97706');
    causticUniforms.uCausticColor.value.lerp(_targetColor, 0.12);
    _targetColor.lerp(_whiteMix, 0.62);
    causticUniforms.uCoreColor.value.lerp(_targetColor, 0.12);
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { group, update, dispose };
}

export function createMonumentalBackdropPlane(options?: {
  text?: string;
  width?: number;
  height?: number;
  textColor?: string;
  opacity?: number;
  maxAnisotropy?: number;
}): MonumentalBackdropHandle {
  const text = (options?.text ?? 'SCENTLAB').toUpperCase();
  const width = options?.width ?? 6.4;
  const height = options?.height ?? 1.65;
  const textColor = options?.textColor ?? '#cfd9e3';
  const opacity = options?.opacity ?? 0.92;
  const maxAnisotropy = options?.maxAnisotropy ?? 4;

  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const drawText = (colorHex: string) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const grad = ctx.createLinearGradient(0, 70, 0, 445);
    grad.addColorStop(0, '#646973');
    grad.addColorStop(0.48, '#95a3b0');
    grad.addColorStop(1, colorHex || '#BBCCD7');

    ctx.fillStyle = grad;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Geometric heavy display face matching SCENTLAB Kanit black aesthetic
    let fontSize = 390;
    const maxW = canvas.width - 48;
    while (fontSize > 160) {
      ctx.font = `900 ${fontSize}px "Kanit", "Arial Black", sans-serif`;
      if (ctx.measureText(text).width <= maxW) break;
      fontSize -= 10;
    }
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 12, maxW);
  };

  drawText(textColor);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;

  const geo = new THREE.PlaneGeometry(width, height);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;

  const updateColor = (newColor: string, newOpacity?: number) => {
    drawText(newColor);
    texture.needsUpdate = true;
    if (typeof newOpacity === 'number') {
      mat.opacity = newOpacity;
    }
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
    texture.dispose();
  };

  return { mesh, updateColor, dispose };
}
