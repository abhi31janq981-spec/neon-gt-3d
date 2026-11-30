const canvas = document.getElementById("renderCanvas");
const engine = new BABYLON.Engine(canvas, true);

function createScene() {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.02, 0.03, 0.07, 1.0);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0075;
  scene.fogColor = new BABYLON.Color3(0.02, 0.03, 0.07);

  // PBR Environment & Neon Glow Bloom
  const envTex = BABYLON.CubeTexture.CreateFromPrefilteredData(
    "https://babylonjs.com",
    scene
  );
  scene.environmentTexture = envTex;
  scene.environmentIntensity = 0.7;

  const glow = new BABYLON.GlowLayer("glow", scene);
  glow.intensity = 0.85;

  // Lighting
  const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
  hemi.intensity = 0.45;
  hemi.diffuse = new BABYLON.Color3(0.4, 0.6, 1.0);

  const dirLight = new BABYLON.DirectionalLight("dir", new BABYLON.Vector3(-0.5, -1, -0.4), scene);
  dirLight.intensity = 0.9;

  // PBR Wet Asphalt Ground
  const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 600, height: 600 }, scene);
  const roadMat = new BABYLON.PBRMaterial("roadMat", scene);
  roadMat.albedoColor = new BABYLON.Color3(0.06, 0.07, 0.09);
  roadMat.metallic = 0.25;
  roadMat.roughness = 0.22;
  ground.material = roadMat;

  // Glowing Neon Materials
  const cyanMat = new BABYLON.StandardMaterial("cyanMat", scene);
  cyanMat.emissiveColor = new BABYLON.Color3(0.0, 0.95, 1.0);

  const pinkMat = new BABYLON.StandardMaterial("pinkMat", scene);
  pinkMat.emissiveColor = new BABYLON.Color3(1.0, 0.12, 0.55);

  const goldMat = new BABYLON.StandardMaterial("goldMat", scene);
  goldMat.emissiveColor = new BABYLON.Color3(1.0, 0.82, 0.15);

  const buildingMat = new BABYLON.PBRMaterial("bMat", scene);
  buildingMat.albedoColor = new BABYLON.Color3(0.05, 0.06, 0.1);
  buildingMat.metallic = 0.6;
  buildingMat.roughness = 0.35;

  for (let i = 0; i < 32; i++) {
    const angle = (i / 32) * Math.PI * 2;
    const isCyan = i % 2 === 0;

    // Inner Drift Track Markers
    const post = BABYLON.MeshBuilder.CreateCylinder("post" + i, { height: 2.6, diameter: 0.7 }, scene);
    post.position.set(Math.cos(angle) * 42, 1.3, Math.sin(angle) * 42);
    post.material = isCyan ? cyanMat : pinkMat;

    // Outer Cyberpunk Skyscrapers
    const dist = 105 + (i % 3) * 24;
    const h = 24 + (i % 5) * 14;
    const tower = BABYLON.MeshBuilder.CreateBox("tower" + i, { width: 14, height: h, depth: 14 }, scene);
    tower.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist);
    tower.material = buildingMat;

    const neonBand = BABYLON.MeshBuilder.CreateBox("band" + i, { width: 14.4, height: 0.8, depth: 14.4 }, scene);
    neonBand.position.set(Math.cos(angle) * dist, h - 2, Math.sin(angle) * dist);
    neonBand.material = isCyan ? cyanMat : pinkMat;
  }

  // 4 Neon Checkpoint Gates Around the Circuit
  const gateCoords = [
    { x: 68, z: 0, rot: 0 },
    { x: 0, z: -68, rot: Math.PI / 2 },
    { x: -68, z: 0, rot: 0 },
    { x: 0, z: 68, rot: Math.PI / 2 }
  ];
  let currentGate = 0;

  const gateLeft = BABYLON.MeshBuilder.CreateBox("gL", { width: 1.2, height: 7, depth: 1.2 }, scene);
  const gateRight = BABYLON.MeshBuilder.CreateBox("gR", { width: 1.2, height: 7, depth: 1.2 }, scene);
  const gateTop = BABYLON.MeshBuilder.CreateBox("gT", { width: 22, height: 0.8, depth: 1.2 }, scene);
  gateLeft.material = goldMat;
  gateRight.material = goldMat;
  gateTop.material = goldMat;

  function placeGate(idx) {
    const g = gateCoords[idx];
    const cos = Math.cos(g.rot);
    const sin = Math.sin(g.rot);
    gateLeft.position.set(g.x - cos * 10, 3.5, g.z + sin * 10);
    gateRight.position.set(g.x + cos * 10, 3.5, g.z - sin * 10);
    gateTop.position.set(g.x, 7.2, g.z);
    gateTop.rotation.y = g.rot;
  }
  placeGate(currentGate);

  // Detailed PBR Metallic Sports Car
  const carRoot = new BABYLON.TransformNode("carRoot", scene);
  carRoot.position.set(0, 0, 68);

  const carPaint = new BABYLON.PBRMaterial("carPaint", scene);
  carPaint.albedoColor = new BABYLON.Color3(0.85, 0.08, 0.18);
  carPaint.metallic = 0.85;
  carPaint.roughness = 0.18;

  const glassMat = new BABYLON.PBRMaterial("glassMat", scene);
  glassMat.albedoColor = new BABYLON.Color3(0.02, 0.03, 0.05);
  glassMat.metallic = 0.9;
  glassMat.roughness = 0.08;

  const body = BABYLON.MeshBuilder.CreateBox("body", { width: 2.1, height: 0.65, depth: 4.5 }, scene);
  body.position.y = 0.65;
  body.material = carPaint;
  body.parent = carRoot;

  const hood = BABYLON.MeshBuilder.CreateBox("hood", { width: 1.9, height: 0.25, depth: 1.5 }, scene);
  hood.position.set(0, 0.98, 1.2);
  hood.material = carPaint;
  hood.parent = carRoot;

  const cabin = BABYLON.MeshBuilder.CreateBox("cabin", { width: 1.65, height: 0.55, depth: 2.0 }, scene);
  cabin.position.set(0, 1.22, -0.25);
  cabin.material = glassMat;
  cabin.parent = carRoot;

  const wing = BABYLON.MeshBuilder.CreateBox("wing", { width: 2.15, height: 0.1, depth: 0.45 }, scene);
  wing.position.set(0, 1.28, -2.05);
  wing.material = cyanMat;
  wing.parent = carRoot;
  const headMat = new BABYLON.StandardMaterial("headMat", scene);
  headMat.emissiveColor = new BABYLON.Color3(0.95, 0.98, 1.0);
  const headLights = BABYLON.MeshBuilder.CreateBox("hl", { width: 1.8, height: 0.16, depth: 0.1 }, scene);
  headLights.position.set(0, 0.68, 2.26);
  headLights.material = headMat;
  headLights.parent = carRoot;

  const tailLights = BABYLON.MeshBuilder.CreateBox("tl", { width: 1.85, height: 0.16, depth: 0.1 }, scene);
  tailLights.position.set(0, 0.72, -2.26);
  tailLights.material = pinkMat;
  tailLights.parent = carRoot;

  // 4 Spinning Wheels
  const wheelMat = new BABYLON.PBRMaterial("wheelMat", scene);
  wheelMat.albedoColor = new BABYLON.Color3(0.08, 0.08, 0.09);
  wheelMat.roughness = 0.6;

  const wheels = [];
  const wheelCoords = [
    [-1.08, 0.42, 1.35],
    [1.08, 0.42, 1.35],
    [-1.08, 0.42, -1.35],
    [1.08, 0.42, -1.35]
  ];
  wheelCoords.forEach(([wx, wy, wz], idx) => {
    const w = BABYLON.MeshBuilder.CreateCylinder("w" + idx, { height: 0.34, diameter: 0.84 }, scene);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, wy, wz);
    w.material = wheelMat;
    w.parent = carRoot;
    wheels.push(w);
  });

  // Smooth Chase Camera
  const camera = new BABYLON.FollowCamera("chaseCam", new BABYLON.Vector3(0, 6, 56), scene);
  camera.lockedTarget = carRoot;
  camera.radius = 10.5;
  camera.heightOffset = 3.6;
  camera.rotationOffset = 180;
  camera.cameraAcceleration = 0.08;
  camera.maxCameraSpeed = 25;

  // Physics, Lap Timer & Controls
  let vx = 0, vz = 0, heading = Math.PI / 2;
  let nitro = 100, driftScore = 0;
  let lapStart = performance.now(), bestLap = null;
  const keys = {};

  function resetCar() {
    carRoot.position.set(0, 0, 68);
    vx = 0; vz = 0; heading = Math.PI / 2;
    driftScore = 0; nitro = 100;
    currentGate = 0;
    placeGate(0);
    lapStart = performance.now();
  }

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "KeyR") resetCar();
  });
  window.addEventListener("keyup", (e) => (keys[e.code] = false));
  document.getElementById("restartBtn").addEventListener("click", (e) => {
    e.target.blur();
    resetCar();
  });

  // Main 60 FPS Loop
  scene.onBeforeRenderObservable.add(() => {
    const forward = keys["KeyW"] || keys["ArrowUp"];
    const backward = keys["KeyS"] || keys["ArrowDown"];
    const left = keys["KeyA"] || keys["ArrowLeft"];
    const right = keys["KeyD"] || keys["ArrowRight"];
    const handbrake = keys["Space"];
    const boosting = (keys["ShiftLeft"] || keys["ShiftRight"]) && nitro > 1 && forward;

    const dirX = Math.sin(heading);
    const dirZ = Math.cos(heading);
    const accel = boosting ? 0.055 : 0.032;

    if (forward) { vx += dirX * accel; vz += dirZ * accel; }
    if (backward) { vx -= dirX * 0.022; vz -= dirZ * 0.022; }
    nitro = boosting ? Math.max(0, nitro - 0.45) : Math.min(100, nitro + 0.15);

    const speed = Math.hypot(vx, vz);
    if (speed > 0.05) {
      const turnRate = handbrake ? 0.052 : 0.036;
      const rev = (vx * dirX + vz * dirZ) >= 0 ? 1 : -1;
      if (left) heading -= turnRate * rev;
      if (right) heading += turnRate * rev;
    }

    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);
    const forwardVel = vx * dirX + vz * dirZ;
    const lateralVel = vx * rightX + vz * rightZ;

    const newForward = forwardVel * 0.986;
    const newLateral = lateralVel * (handbrake ? 0.945 : 0.85);

    vx = dirX * newForward + rightX * newLateral;
    vz = dirZ * newForward + rightZ * newLateral;

    carRoot.position.x += vx;
    carRoot.position.z += vz;
    carRoot.rotation.y = heading;
    body.rotation.z = BABYLON.Scalar.Clamp(newLateral * 0.16, -0.14, 0.14);

    wheels.forEach((w, idx) => {
      w.rotation.x += forwardVel * 0.45;
      if (idx < 2) w.rotation.y = left ? -0.35 : right ? 0.35 : 0;
    });

    // Checkpoint & Lap Detection
    const target = gateCoords[currentGate];
    const distToGate = Math.hypot(carRoot.position.x - target.x, carRoot.position.z - target.z);
    if (distToGate < 13) {
      if (currentGate === 3) {
        const finishedTime = (performance.now() - lapStart) / 1000;
        if (bestLap === null || finishedTime < bestLap) {
          bestLap = finishedTime;
          document.getElementById("bestLap").textContent = bestLap.toFixed(2) + "s";
        }
        lapStart = performance.now();
        nitro = 100;
      }
      currentGate = (currentGate + 1) % 4;
      placeGate(currentGate);
    }

    // Drift Score
    const slip = Math.abs(newLateral);
    if (slip > 0.12 && speed > 0.25) {
      driftScore += Math.round(slip * 18);
    } else if (driftScore > 0) {
      driftScore = 0;
    }

    const elapsed = ((performance.now() - lapStart) / 1000).toFixed(1);
    document.getElementById("speed").textContent = Math.round(speed * 155);
    document.getElementById("lapTime").textContent = elapsed;
    document.getElementById("drift").textContent = driftScore;
    document.getElementById("nitro").textContent = Math.round(nitro);
  });

  return scene;
}

const scene = createScene();
engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());
