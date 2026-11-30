const canvas = document.getElementById("renderCanvas");
const gl = canvas.getContext("webgl", { antialias: true });

const Mat4 = {
  perspective(fov, aspect, near, far) {
    const f = 1.0 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0, 0, f, 0, 0,
      0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0
    ]);
  },
  lookAt(ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz;
    let len = Math.hypot(zx, zy, zz);
    zx /= len; zy /= len; zz /= len;
    let xx = zz, xy = 0, xz = -zx;
    len = Math.hypot(xx, xy, xz);
    xx /= len; xy /= len; xz /= len;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * ex + xy * ey + xz * ez),
      -(yx * ex + yy * ey + yz * ez),
      -(zx * ex + zy * ey + zz * ez), 1
    ]);
  },
  model(x, y, z, rotY, rotZ, sx, sy, sz) {
    const cy = Math.cos(rotY), sy_ = Math.sin(rotY);
    const cz = Math.cos(rotZ), sz_ = Math.sin(rotZ);
    return new Float32Array([
      (cy * cz) * sx, sz_ * sx, (-sy_ * cz) * sx, 0,
      (-cy * sz_) * sy, cz * sy, (sy_ * sz_) * sy, 0,
      sy_ * sz, 0, cy * sz, 0, x, y, z, 1
    ]);
  }
};

const vsSource = `
  attribute vec3 aPos; attribute vec3 aNorm;
  uniform mat4 uProj, uView, uModel;
  varying vec3 vNorm, vWorldPos;
  void main() {
    vec4 wp = uModel * vec4(aPos, 1.0);
    vWorldPos = wp.xyz;
    vNorm = mat3(uModel) * aNorm;
    gl_Position = uProj * uView * wp;
  }
`;

const fsSource = `
  precision mediump float;
  uniform vec3 uColor, uCamPos, uCarPos, uCarDir;
  uniform int uMatType;
  varying vec3 vNorm, vWorldPos;
  void main() {
    vec3 N = normalize(vNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    vec3 col = uColor;
    if (uMatType == 1) {
      col = uColor * 1.4;
    } else {
      vec3 moon = normalize(vec3(0.35, 0.85, 0.4));
      float diff = max(dot(N, moon), 0.0);
      vec3 toFrag = vWorldPos - (uCarPos + vec3(0.0, 0.8, 0.0));
      float d = length(toFrag);
      float spot = max(dot(normalize(toFrag), normalize(uCarDir)), 0.0);
      float head = smoothstep(0.78, 0.96, spot) * clamp(1.0 - d / 48.0, 0.0, 1.0);
      float spec = pow(max(dot(N, normalize(moon + V)), 0.0), 48.0) * 0.6;
      col = col * (0.3 + 0.55 * diff) + vec3(0.5, 0.8, 1.0) * spec + (col + vec3(0.3)) * head * 1.5;
    }
    float fog = clamp((length(vWorldPos - uCamPos) - 45.0) / 145.0, 0.0, 1.0);
    gl_FragColor = vec4(mix(col, vec3(0.02, 0.03, 0.07), fog), 1.0);
  }
`;

function mkShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}
const prog = gl.createProgram();
gl.attachShader(prog, mkShader(gl.VERTEX_SHADER, vsSource));
gl.attachShader(prog, mkShader(gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(prog);
gl.useProgram(prog);

const aPos = gl.getAttribLocation(prog, "aPos"), aNorm = gl.getAttribLocation(prog, "aNorm");
const uProj = gl.getUniformLocation(prog, "uProj"), uView = gl.getUniformLocation(prog, "uView");
const uModel = gl.getUniformLocation(prog, "uModel"), uColor = gl.getUniformLocation(prog, "uColor");
const uCamPos = gl.getUniformLocation(prog, "uCamPos"), uCarPos = gl.getUniformLocation(prog, "uCarPos");
const uCarDir = gl.getUniformLocation(prog, "uCarDir"), uMatType = gl.getUniformLocation(prog, "uMatType");

const cubeVerts = new Float32Array([
  -0.5,-0.5,0.5,0,0,1, 0.5,-0.5,0.5,0,0,1, 0.5,0.5,0.5,0,0,1, -0.5,-0.5,0.5,0,0,1, 0.5,0.5,0.5,0,0,1, -0.5,0.5,0.5,0,0,1,
  0.5,-0.5,-0.5,0,0,-1, -0.5,-0.5,-0.5,0,0,-1, -0.5,0.5,-0.5,0,0,-1, 0.5,-0.5,-0.5,0,0,-1, -0.5,0.5,-0.5,0,0,-1, 0.5,0.5,-0.5,0,0,-1,
  -0.5,0.5,0.5,0,1,0, 0.5,0.5,0.5,0,1,0, 0.5,0.5,-0.5,0,1,0, -0.5,0.5,0.5,0,1,0, 0.5,0.5,-0.5,0,1,0, -0.5,0.5,-0.5,0,1,0,
  -0.5,-0.5,-0.5,0,-1,0, 0.5,-0.5,-0.5,0,-1,0, 0.5,-0.5,0.5,0,-1,0, -0.5,-0.5,-0.5,0,-1,0, 0.5,-0.5,0.5,0,-1,0, -0.5,-0.5,0.5,0,-1,0,
  0.5,-0.5,0.5,1,0,0, 0.5,-0.5,-0.5,1,0,0, 0.5,0.5,-0.5,1,0,0, 0.5,-0.5,0.5,1,0,0, 0.5,0.5,-0.5,1,0,0, 0.5,0.5,0.5,1,0,0,
  -0.5,-0.5,-0.5,-1,0,0, -0.5,-0.5,0.5,-1,0,0, -0.5,0.5,0.5,-1,0,0, -0.5,-0.5,-0.5,-1,0,0, -0.5,0.5,0.5,-1,0,0, -0.5,0.5,-0.5,-1,0,0
]);
const vbo = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
gl.bufferData(gl.ARRAY_BUFFER, cubeVerts, gl.STATIC_DRAW);
gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
gl.enableVertexAttribArray(aNorm); gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 24, 12);

function drawBox(x, y, z, rY, rZ, sx, sy, sz, col, mat = 0) {
  gl.uniformMatrix4fv(uModel, false, Mat4.model(x, y, z, rY, rZ, sx, sy, sz));
  gl.uniform3fv(uColor, col); gl.uniform1i(uMatType, mat);
  gl.drawArrays(gl.TRIANGLES, 0, 36);
}
const buildings = [], bollards = [];
for (let i = 0; i < 32; i++) {
  const a = (i / 32) * Math.PI * 2, d = 105 + (i % 3) * 24, h = 24 + (i % 5) * 14;
  buildings.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h, cyan: i % 2 === 0 });
  bollards.push({ x: Math.cos(a) * 42, z: Math.sin(a) * 42, cyan: i % 2 === 0 });
}

const gates = [
  { x: 68, z: 0, rot: 0 }, { x: 0, z: -68, rot: Math.PI / 2 },
  { x: -68, z: 0, rot: 0 }, { x: 0, z: 68, rot: Math.PI / 2 }
];
let curGate = 0, lapStart = performance.now(), bestLap = null;

let carX = 0, carZ = 68, vx = 0, vz = 0, heading = Math.PI / 2;
let nitro = 100, driftScore = 0, camX = 0, camZ = 80;
const keys = {};

function resetCar() {
  carX = 0; carZ = 68; vx = 0; vz = 0; heading = Math.PI / 2;
  nitro = 100; driftScore = 0; curGate = 0; lapStart = performance.now();
}
window.addEventListener("keydown", (e) => { keys[e.code] = true; if (e.code === "KeyR") resetCar(); });
window.addEventListener("keyup", (e) => (keys[e.code] = false));
document.getElementById("restartBtn").addEventListener("click", (e) => { e.target.blur(); resetCar(); });

function resize() {
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener("resize", resize); resize();
gl.enable(gl.DEPTH_TEST); gl.clearColor(0.02, 0.03, 0.07, 1.0);

function animate() {
  requestAnimationFrame(animate);
  const fwd = keys["KeyW"] || keys["ArrowUp"], back = keys["KeyS"] || keys["ArrowDown"];
  const left = keys["KeyA"] || keys["ArrowLeft"], right = keys["KeyD"] || keys["ArrowRight"];
  const drift = keys["Space"], boost = (keys["ShiftLeft"] || keys["ShiftRight"]) && nitro > 1 && fwd;

  const dirX = -Math.sin(heading), dirZ = -Math.cos(heading);
  const accel = boost ? 0.055 : 0.033;
  if (fwd) { vx += dirX * accel; vz += dirZ * accel; }
  if (back) { vx -= dirX * 0.022; vz -= dirZ * 0.022; }
  nitro = boost ? Math.max(0, nitro - 0.45) : Math.min(100, nitro + 0.15);

  const speed = Math.hypot(vx, vz);
  if (speed > 0.05) {
    const turn = drift ? 0.054 : 0.037;
    const rev = (vx * dirX + vz * dirZ) >= 0 ? 1 : -1;
    if (left) heading += turn * rev;
    if (right) heading -= turn * rev;
  }

  const rX = Math.cos(heading), rZ = -Math.sin(heading);
  const fVel = (vx * dirX + vz * dirZ) * 0.986;
  const lVel = (vx * rX + vz * rZ) * (drift ? 0.945 : 0.85);
  vx = dirX * fVel + rX * lVel; vz = dirZ * fVel + rZ * lVel;
  carX += vx; carZ += vz;

  const g = gates[curGate];
  if (Math.hypot(carX - g.x, carZ - g.z) < 13) {
    if (curGate === 3) {
      const t = (performance.now() - lapStart) / 1000;
      if (bestLap === null || t < bestLap) {
        bestLap = t;
        document.getElementById("bestLap").textContent = bestLap.toFixed(2) + "s";
      }
      lapStart = performance.now(); nitro = 100;
    }
    curGate = (curGate + 1) % 4;
  }

  const slip = Math.abs(lVel);
  driftScore = (slip > 0.12 && speed > 0.25) ? driftScore + Math.round(slip * 18) : 0;

  camX += (carX - dirX * 10.5 - camX) * 0.13;
  camZ += (carZ - dirZ * 10.5 - camZ) * 0.13;

  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(uProj, false, Mat4.perspective((65 + Math.min(16, speed * 15)) * Math.PI / 180, canvas.width / canvas.height, 0.1, 320));
  gl.uniformMatrix4fv(uView, false, Mat4.lookAt(camX, 5.0, camZ, carX + dirX * 7, 1.2, carZ + dirZ * 7));
  gl.uniform3f(uCamPos, camX, 5.0, camZ); gl.uniform3f(uCarPos, carX, 0.7, carZ); gl.uniform3f(uCarDir, dirX, -0.08, dirZ);

  drawBox(0, -0.05, 0, 0, 0, 500, 0.1, 500, [0.08, 0.09, 0.12], 0);
  for (const b of bollards) {
    drawBox(b.x, 1.3, b.z, 0, 0, 0.7, 2.6, 0.7, b.cyan ? [0, 0.95, 1] : [1, 0.15, 0.55], 1);
  }
  for (const b of buildings) {
    const c = b.cyan ? [0, 0.95, 1] : [1, 0.15, 0.55];
    drawBox(b.x, b.h / 2, b.z, 0, 0, 14, b.h, 14, [0.06, 0.07, 0.11], 0);
    drawBox(b.x, b.h - 2, b.z, 0, 0, 14.4, 0.8, 14.4, c, 1);
  }

  // Active Gold Checkpoint Gate
  const cg = gates[curGate], cos = Math.cos(cg.rot), sin = Math.sin(cg.rot);
  drawBox(cg.x - cos * 10, 3.5, cg.z + sin * 10, cg.rot, 0, 1.2, 7, 1.2, [1, 0.82, 0.15], 1);
  drawBox(cg.x + cos * 10, 3.5, cg.z - sin * 10, cg.rot, 0, 1.2, 7, 1.2, [1, 0.82, 0.15], 1);
  drawBox(cg.x, 7.2, cg.z, cg.rot, 0, 22, 0.8, 1.2, [1, 0.82, 0.15], 1);

  // Sports Car
  const roll = Math.max(-0.14, Math.min(0.14, lVel * 0.18));
  drawBox(carX, 0.65, carZ, heading, roll, 2.1, 0.65, 4.5, [0.85, 0.08, 0.18], 0);
  drawBox(carX + dirX * 0.1, 1.22, carZ + dirZ * 0.1, heading, roll, 1.65, 0.55, 2.0, [0.04, 0.05, 0.08], 0);
  drawBox(carX - dirX * 2.0, 1.28, carZ - dirZ * 2.0, heading, roll, 2.15, 0.1, 0.45, [0, 0.95, 1], 1);
  drawBox(carX + dirX * 2.26, 0.68, carZ + dirZ * 2.26, heading, roll, 1.8, 0.16, 0.1, [0.95, 0.98, 1], 1);
  drawBox(carX - dirX * 2.26, 0.72, carZ - dirZ * 2.26, heading, roll, 1.85, 0.16, 0.1, [1, 0.15, 0.55], 1);
  if (boost) drawBox(carX - dirX * 2.7, 0.45, carZ - dirZ * 2.7, heading, roll, 0.6, 0.35, 1.1, [0, 0.95, 1], 1);

  document.getElementById("speed").textContent = Math.round(speed * 155);
  document.getElementById("lapTime").textContent = ((performance.now() - lapStart) / 1000).toFixed(1);
  document.getElementById("drift").textContent = driftScore;
  document.getElementById("nitro").textContent = Math.round(nitro);
}
animate();
