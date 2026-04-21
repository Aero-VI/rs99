const SKILLS = [
  ["Attack", 99, "13,034,431 XP"],
  ["Strength", 97, "11,845,230 XP"],
  ["Defence", 95, "9,723,011 XP"],
  ["Magic", 92, "7,801,140 XP"],
  ["Ranged", 90, "6,844,210 XP"],
  ["Crafting", 88, "5,505,900 XP"],
  ["Mining", 84, "3,920,120 XP"],
  ["Woodcutting", 82, "3,110,045 XP"]
];

const QUESTS = [
  ["Siege of Glassmere", "Active"],
  ["Ember Monastery", "Ready to turn in"],
  ["Cartographer's Wake", "Tracked"],
  ["The Last Lodestone", "Not started"]
];

const INVENTORY = [
  ["Potion", "linear-gradient(135deg, #53d1ff, #124d82)", "3"],
  ["Rune", "linear-gradient(135deg, #f7dd98, #9a6722)", "142"],
  ["Shield", "linear-gradient(135deg, #cdd6e3, #4b6078)", ""],
  ["Fish", "linear-gradient(135deg, #9feeff, #32788c)", "8"],
  ["Map", "linear-gradient(135deg, #ffdc8f, #87612c)", ""],
  ["Herb", "linear-gradient(135deg, #adf5a8, #487936)", "12"],
  ["Key", "linear-gradient(135deg, #fff1ae, #9b7e2f)", ""],
  ["Coin", "linear-gradient(135deg, #ffe68a, #d28d0d)", "12k"],
  ["Torch", "linear-gradient(135deg, #ffbf85, #9d3d1f)", ""],
  ["Gem", "linear-gradient(135deg, #f2b6ff, #6e2f8f)", "2"],
  ["Bow", "linear-gradient(135deg, #d7bc92, #715228)", ""],
  ["Feather", "linear-gradient(135deg, #f8f9ff, #7a89aa)", "50"]
];

const GEAR = [
  ["Helm", "Skyforged Hood"],
  ["Cape", "Aurora Drape"],
  ["Amulet", "Talisman of Dawn"],
  ["Weapon", "Runeglass Sabre"],
  ["Body", "Pathfinder Cuirass"],
  ["Off-hand", "Drakeguard Kite"],
  ["Legs", "Ranger's Weave"],
  ["Boots", "Basin Striders"]
];

const CHAT_SEED = [
  ["System", "Welcome to rs99. Click terrain to move through the basin."],
  ["Mira", "The lodestone hums louder near the watchtower."],
  ["Fen", "Try the world map if you get turned around."]
];

const canvas = document.getElementById("renderCanvas");
const labelLayer = document.getElementById("labelLayer");
const minimap = document.getElementById("minimap");
const worldMap = document.getElementById("worldMap");
const contextMenu = document.getElementById("contextMenu");
const worldMapModal = document.getElementById("worldMapModal");
const clickHint = document.getElementById("clickHint");
const chatLog = document.getElementById("chatLog");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");

const engine = new BABYLON.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.035, 0.078, 0.11, 1);
scene.fogMode = BABYLON.Scene.FOGMODE_EXP;
scene.fogDensity = 0.018;
scene.fogColor = new BABYLON.Color3(0.06, 0.15, 0.18);

const camera = new BABYLON.ArcRotateCamera(
  "camera",
  -Math.PI / 4,
  1.08,
  46,
  new BABYLON.Vector3(0, 0, 0),
  scene
);
camera.lowerRadiusLimit = 30;
camera.upperRadiusLimit = 62;
camera.wheelDeltaPercentage = 0.01;
camera.panningSensibility = 0;
camera.attachControl(canvas, true);

const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0.4, 1, 0.1), scene);
hemi.intensity = 0.95;
const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.65, -1, 0.4), scene);
sun.position = new BABYLON.Vector3(25, 40, -12);
sun.intensity = 1.65;

const shadowGenerator = new BABYLON.ShadowGenerator(1024, sun);
shadowGenerator.useBlurExponentialShadowMap = true;
shadowGenerator.blurKernel = 24;

const sky = BABYLON.MeshBuilder.CreateSphere("sky", { diameter: 260, sideOrientation: BABYLON.Mesh.BACKSIDE }, scene);
const skyMat = new BABYLON.StandardMaterial("skyMat", scene);
skyMat.disableLighting = true;
skyMat.emissiveColor = new BABYLON.Color3(0.16, 0.29, 0.37);
skyMat.alpha = 1;
sky.material = skyMat;

const ground = BABYLON.MeshBuilder.CreateGround("ground", { width: 96, height: 96, subdivisions: 48 }, scene);
ground.receiveShadows = true;
const groundMat = new BABYLON.StandardMaterial("groundMat", scene);
groundMat.specularColor = new BABYLON.Color3(0.07, 0.11, 0.14);
const groundTexture = new BABYLON.DynamicTexture("groundTexture", { width: 1024, height: 1024 }, scene, false);
drawGroundTexture(groundTexture);
groundMat.diffuseTexture = groundTexture;
groundMat.bumpTexture = groundTexture;
ground.material = groundMat;

const water = BABYLON.MeshBuilder.CreateGround("water", { width: 20, height: 16 }, scene);
water.position.set(-22, 0.05, 20);
const waterMat = new BABYLON.StandardMaterial("waterMat", scene);
waterMat.alpha = 0.88;
waterMat.diffuseColor = new BABYLON.Color3(0.1, 0.28, 0.33);
waterMat.emissiveColor = new BABYLON.Color3(0.02, 0.1, 0.12);
waterMat.specularColor = new BABYLON.Color3(0.4, 0.7, 0.8);
water.material = waterMat;

const actors = [];
const labels = new Map();

const player = createHumanoid({
  id: "player",
  name: "Aero Adventurer",
  subtitle: "You",
  type: "player",
  color: new BABYLON.Color3(0.92, 0.76, 0.46),
  position: new BABYLON.Vector3(0, 0, 0)
});
player.speed = 8;
player.target = player.root.position.clone();

[
  { id: "npc-mira", name: "Mira", subtitle: "Quest Guide", pos: new BABYLON.Vector3(12, 0, -10), color: new BABYLON.Color3(0.44, 0.84, 1) },
  { id: "npc-fen", name: "Fen", subtitle: "Ranger", pos: new BABYLON.Vector3(-18, 0, 6), color: new BABYLON.Color3(0.6, 0.91, 0.72) },
  { id: "npc-broker", name: "Trade Broker", subtitle: "Merchant", pos: new BABYLON.Vector3(8, 0, 16), color: new BABYLON.Color3(0.92, 0.64, 0.44) }
].forEach((npc) => {
  const actor = createHumanoid({
    id: npc.id,
    name: npc.name,
    subtitle: npc.subtitle,
    type: "npc",
    color: npc.color,
    position: npc.pos
  });
  actor.patrolCenter = npc.pos.clone();
  actor.patrolAngle = Math.random() * Math.PI * 2;
});

buildEnvironment();
populateUi();
seedChat();

let pulseTime = 0;
let hoveredActor = null;
let destinationPulse = null;

scene.onPointerMove = () => {
  const pick = scene.pick(scene.pointerX, scene.pointerY, (mesh) => mesh.metadata?.actorId);
  hoveredActor = pick?.pickedMesh?.metadata?.actorRef || null;
  canvas.style.cursor = hoveredActor ? "pointer" : "default";
};

scene.onPointerObservable.add((pointerInfo) => {
  if (pointerInfo.type !== BABYLON.PointerEventTypes.POINTERDOWN) {
    return;
  }

  if (pointerInfo.event.button === 2) {
    pointerInfo.event.preventDefault();
    const contextData = getContextData(pointerInfo.event);
    showContextMenu(contextData, pointerInfo.event.clientX, pointerInfo.event.clientY);
    return;
  }

  hideContextMenu();
  const pick = scene.pick(scene.pointerX, scene.pointerY, (mesh) => mesh === ground || mesh.metadata?.walkable);
  if (pick?.hit && pick.pickedPoint) {
    movePlayerTo(pick.pickedPoint);
  }
});

canvas.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("click", (event) => {
  if (!contextMenu.contains(event.target)) {
    hideContextMenu();
  }
});

document.querySelectorAll(".tab-button").forEach((button) => {
  button.addEventListener("click", () => switchTab(button.dataset.tab));
});

document.getElementById("mapToggle").addEventListener("click", () => {
  worldMapModal.classList.remove("hidden");
  drawWorldMap();
});

document.getElementById("closeMap").addEventListener("click", () => {
  worldMapModal.classList.add("hidden");
});

worldMapModal.addEventListener("click", (event) => {
  if (event.target === worldMapModal) {
    worldMapModal.classList.add("hidden");
  }
});

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) {
    return;
  }
  appendChat("You", text);
  chatInput.value = "";
});

scene.onBeforeRenderObservable.add(() => {
  const dt = engine.getDeltaTime() / 1000;
  pulseTime += dt;
  updateMovement(dt);
  updatePatrols(dt);
  updateLabels();
  updateMinimap();
  updateDestinationPulse(dt);
});

engine.runRenderLoop(() => scene.render());
window.addEventListener("resize", () => engine.resize());

function drawGroundTexture(texture) {
  const ctx = texture.getContext();
  ctx.fillStyle = "#2f5437";
  ctx.fillRect(0, 0, 1024, 1024);

  for (let x = 0; x < 1024; x += 64) {
    for (let y = 0; y < 1024; y += 64) {
      const hue = 96 + Math.floor(Math.random() * 18);
      const light = 20 + Math.floor(Math.random() * 10);
      ctx.fillStyle = `hsl(${hue}, 30%, ${light}%)`;
      ctx.fillRect(x, y, 64, 64);
    }
  }

  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  for (let i = 0; i <= 16; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 64, 0);
    ctx.lineTo(i * 64, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * 64);
    ctx.lineTo(1024, i * 64);
    ctx.stroke();
  }

  texture.update();
}

function createHumanoid({ id, name, subtitle, type, color, position }) {
  const root = new BABYLON.TransformNode(`${id}-root`, scene);
  root.position.copyFrom(position);

  const body = BABYLON.MeshBuilder.CreateCapsule(`${id}-body`, { height: 2.4, radius: 0.42 }, scene);
  body.parent = root;
  body.position.y = 1.2;
  body.metadata = { actorId: id };

  const head = BABYLON.MeshBuilder.CreateSphere(`${id}-head`, { diameter: 0.72 }, scene);
  head.parent = root;
  head.position.y = 2.65;
  head.metadata = { actorId: id };

  const mat = new BABYLON.StandardMaterial(`${id}-mat`, scene);
  mat.diffuseColor = color;
  mat.emissiveColor = color.scale(0.1);
  mat.specularColor = new BABYLON.Color3(0.18, 0.18, 0.18);
  body.material = mat;
  head.material = mat;

  shadowGenerator.addShadowCaster(body);
  shadowGenerator.addShadowCaster(head);

  const actor = { id, name, subtitle, type, root, body, head, speed: 2.4, target: position.clone() };
  body.metadata.actorRef = actor;
  head.metadata.actorRef = actor;
  actors.push(actor);

  const label = document.createElement("div");
  label.className = "nameplate";
  label.innerHTML = `<div class="label-main ${type}">${name}</div><div class="label-sub">${subtitle}</div>`;
  labelLayer.appendChild(label);
  labels.set(id, label);

  return actor;
}

function buildEnvironment() {
  addBuilding(new BABYLON.Vector3(-9, 0, -18), new BABYLON.Color3(0.53, 0.56, 0.63));
  addBuilding(new BABYLON.Vector3(18, 0, 10), new BABYLON.Color3(0.44, 0.36, 0.31));
  addWatchtower(new BABYLON.Vector3(20, 0, -18));

  [
    new BABYLON.Vector3(-15, 0, -4),
    new BABYLON.Vector3(-26, 0, 14),
    new BABYLON.Vector3(26, 0, 18),
    new BABYLON.Vector3(10, 0, 28),
    new BABYLON.Vector3(30, 0, -6),
    new BABYLON.Vector3(-5, 0, 24)
  ].forEach(addTree);

  [
    new BABYLON.Vector3(-12, 0, 14),
    new BABYLON.Vector3(13, 0, -24),
    new BABYLON.Vector3(4, 0, -8)
  ].forEach(addRock);

  const path = BABYLON.MeshBuilder.CreateGround("path", { width: 48, height: 8 }, scene);
  path.rotation.y = -0.55;
  path.position.set(2, 0.02, 3);
  const pathMat = new BABYLON.StandardMaterial("pathMat", scene);
  pathMat.diffuseColor = new BABYLON.Color3(0.42, 0.33, 0.24);
  pathMat.specularColor = BABYLON.Color3.Black();
  path.material = pathMat;
}

function addTree(position) {
  const trunk = BABYLON.MeshBuilder.CreateCylinder(`trunk-${position.x}`, { diameter: 0.8, height: 3.2 }, scene);
  trunk.position = position.add(new BABYLON.Vector3(0, 1.6, 0));
  const trunkMat = new BABYLON.StandardMaterial(`trunkMat-${position.x}`, scene);
  trunkMat.diffuseColor = new BABYLON.Color3(0.35, 0.24, 0.15);
  trunk.material = trunkMat;

  const crown = BABYLON.MeshBuilder.CreateSphere(`crown-${position.x}`, { diameter: 3.6 }, scene);
  crown.position = position.add(new BABYLON.Vector3(0, 4.4, 0));
  crown.scaling.y = 0.88;
  const crownMat = new BABYLON.StandardMaterial(`crownMat-${position.x}`, scene);
  crownMat.diffuseColor = new BABYLON.Color3(0.25, 0.45, 0.29);
  crownMat.emissiveColor = new BABYLON.Color3(0.03, 0.08, 0.04);
  crown.material = crownMat;

  shadowGenerator.addShadowCaster(trunk);
  shadowGenerator.addShadowCaster(crown);
}

function addRock(position) {
  const rock = BABYLON.MeshBuilder.CreatePolyhedron(`rock-${position.x}`, { type: 1, size: 2.2 }, scene);
  rock.position = position.add(new BABYLON.Vector3(0, 1.1, 0));
  rock.rotation = new BABYLON.Vector3(0.2, 0.4, 0.1);
  const mat = new BABYLON.StandardMaterial(`rockMat-${position.x}`, scene);
  mat.diffuseColor = new BABYLON.Color3(0.4, 0.45, 0.48);
  mat.specularColor = new BABYLON.Color3(0.12, 0.12, 0.12);
  rock.material = mat;
  shadowGenerator.addShadowCaster(rock);
}

function addBuilding(position, color) {
  const base = BABYLON.MeshBuilder.CreateBox(`building-${position.x}`, { width: 6, depth: 6, height: 4.4 }, scene);
  base.position = position.add(new BABYLON.Vector3(0, 2.2, 0));
  const roof = BABYLON.MeshBuilder.CreateCylinder(`roof-${position.x}`, { diameterTop: 0, diameterBottom: 7.5, height: 2.8, tessellation: 4 }, scene);
  roof.position = position.add(new BABYLON.Vector3(0, 5.8, 0));
  roof.rotation.y = Math.PI / 4;
  const mat = new BABYLON.StandardMaterial(`buildingMat-${position.x}`, scene);
  mat.diffuseColor = color;
  base.material = mat;
  const roofMat = new BABYLON.StandardMaterial(`roofMat-${position.x}`, scene);
  roofMat.diffuseColor = new BABYLON.Color3(0.27, 0.16, 0.14);
  roof.material = roofMat;
  shadowGenerator.addShadowCaster(base);
  shadowGenerator.addShadowCaster(roof);
}

function addWatchtower(position) {
  const tower = BABYLON.MeshBuilder.CreateCylinder("tower", { diameter: 3.8, height: 10 }, scene);
  tower.position = position.add(new BABYLON.Vector3(0, 5, 0));
  const cap = BABYLON.MeshBuilder.CreateCylinder("tower-cap", { diameterTop: 0, diameterBottom: 5.8, height: 3 }, scene);
  cap.position = position.add(new BABYLON.Vector3(0, 11.5, 0));
  const mat = new BABYLON.StandardMaterial("towerMat", scene);
  mat.diffuseColor = new BABYLON.Color3(0.49, 0.49, 0.54);
  tower.material = mat;
  const capMat = new BABYLON.StandardMaterial("capMat", scene);
  capMat.diffuseColor = new BABYLON.Color3(0.32, 0.18, 0.16);
  cap.material = capMat;
  shadowGenerator.addShadowCaster(tower);
  shadowGenerator.addShadowCaster(cap);
}

function movePlayerTo(point) {
  const clamped = new BABYLON.Vector3(
    BABYLON.Scalar.Clamp(point.x, -44, 44),
    0,
    BABYLON.Scalar.Clamp(point.z, -44, 44)
  );
  player.target = clamped;
  clickHint.textContent = `Walking to ${clamped.x.toFixed(1)}, ${clamped.z.toFixed(1)}`;
  appendChat("System", `Walking to ${Math.round(clamped.x)}, ${Math.round(clamped.z)}.`);
  createDestinationPulse(clamped);
}

function updateMovement(dt) {
  const delta = player.target.subtract(player.root.position);
  const distance = delta.length();
  if (distance < 0.12) {
    return;
  }

  const step = Math.min(distance, player.speed * dt);
  const direction = delta.normalize();
  player.root.position.addInPlace(direction.scale(step));
  player.root.rotation.y = Math.atan2(direction.x, direction.z);
  camera.target = BABYLON.Vector3.Lerp(camera.target, player.root.position.clone(), 0.08);
}

function updatePatrols(dt) {
  actors.filter((actor) => actor.type === "npc").forEach((actor, index) => {
    actor.patrolAngle += dt * (0.2 + index * 0.03);
    const offset = new BABYLON.Vector3(Math.cos(actor.patrolAngle) * 1.8, 0, Math.sin(actor.patrolAngle) * 1.8);
    const desired = actor.patrolCenter.add(offset);
    actor.root.position = BABYLON.Vector3.Lerp(actor.root.position, desired, 0.02);
    actor.root.rotation.y = actor.patrolAngle + Math.PI / 2;
  });
}

function updateLabels() {
  actors.forEach((actor) => {
    const label = labels.get(actor.id);
    const pos = actor.root.position.add(new BABYLON.Vector3(0, 3.8, 0));
    const projected = BABYLON.Vector3.Project(
      pos,
      BABYLON.Matrix.Identity(),
      scene.getTransformMatrix(),
      camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight())
    );
    const visible = projected.z > 0 && projected.z < 1;
    label.style.display = visible ? "grid" : "none";
    label.style.left = `${projected.x}px`;
    label.style.top = `${projected.y}px`;
    if (hoveredActor?.id === actor.id) {
      label.style.borderColor = "rgba(225, 184, 108, 0.8)";
    } else {
      label.style.borderColor = "rgba(255, 255, 255, 0.1)";
    }
  });
}

function createDestinationPulse(point) {
  if (!destinationPulse) {
    destinationPulse = BABYLON.MeshBuilder.CreateTorus("destination", { diameter: 2.4, thickness: 0.08 }, scene);
    const mat = new BABYLON.StandardMaterial("destinationMat", scene);
    mat.emissiveColor = new BABYLON.Color3(0.88, 0.74, 0.42);
    mat.diffuseColor = new BABYLON.Color3(0.88, 0.74, 0.42);
    destinationPulse.material = mat;
  }
  destinationPulse.position = point.add(new BABYLON.Vector3(0, 0.16, 0));
  destinationPulse.rotation.x = Math.PI / 2;
  destinationPulse.isVisible = true;
}

function updateDestinationPulse(dt) {
  if (!destinationPulse || !destinationPulse.isVisible) {
    return;
  }

  destinationPulse.rotation.z += dt;
  const distance = BABYLON.Vector3.Distance(player.root.position, destinationPulse.position);
  const wave = 1 + Math.sin(pulseTime * 5) * 0.08;
  destinationPulse.scaling.set(wave, wave, 1);
  if (distance < 1.2) {
    destinationPulse.isVisible = false;
    clickHint.textContent = "Destination reached.";
  }
}

function updateMinimap() {
  const ctx = minimap.getContext("2d");
  const { width, height } = minimap;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0d251c";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i += 1) {
    const p = (i / 5) * width;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(width, p);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(59, 115, 87, 0.9)";
  ctx.fillRect(12, 12, width - 24, height - 24);
  ctx.fillStyle = "rgba(58, 116, 132, 0.95)";
  ctx.fillRect(20, 128, 62, 42);

  actors.forEach((actor) => {
    const x = width / 2 + actor.root.position.x * 2;
    const y = height / 2 + actor.root.position.z * 2;
    ctx.beginPath();
    ctx.arc(x, y, actor.type === "player" ? 5 : 4, 0, Math.PI * 2);
    ctx.fillStyle = actor.type === "player" ? "#ffe49d" : "#93dbff";
    ctx.fill();
  });

  ctx.strokeStyle = "rgba(255, 236, 179, 0.9)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, width - 20, height - 20);
}

function drawWorldMap() {
  const ctx = worldMap.getContext("2d");
  const { width, height } = worldMap;
  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#244637");
  gradient.addColorStop(1, "#0b1820");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const landmarks = [
    ["Whiterune Basin", 460, 290],
    ["Ember Monastery", 700, 190],
    ["Glassmere", 210, 160],
    ["Shiverfen", 760, 440],
    ["Lodestone Rise", 520, 110]
  ];

  ctx.fillStyle = "rgba(51, 124, 140, 0.9)";
  ctx.beginPath();
  ctx.ellipse(200, 380, 150, 70, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, (height / 8) * i);
    ctx.lineTo(width, (height / 8) * i);
    ctx.stroke();
  }

  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(210, 179, 108, 0.8)";
  ctx.beginPath();
  ctx.moveTo(120, 480);
  ctx.lineTo(280, 380);
  ctx.lineTo(460, 290);
  ctx.lineTo(630, 220);
  ctx.lineTo(810, 140);
  ctx.stroke();

  landmarks.forEach(([name, x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe49d";
    ctx.fill();
    ctx.fillStyle = "#edf5ff";
    ctx.font = '600 18px "Trebuchet MS", sans-serif';
    ctx.fillText(name, x + 16, y + 6);
  });

  const playerX = 460 + player.root.position.x * 8;
  const playerY = 290 + player.root.position.z * 6;
  ctx.beginPath();
  ctx.arc(playerX, playerY, 11, 0, Math.PI * 2);
  ctx.fillStyle = "#83dcff";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function getContextData(event) {
  const pick = scene.pick(scene.pointerX, scene.pointerY, (mesh) => mesh === ground || mesh.metadata?.actorId);
  if (pick?.pickedMesh?.metadata?.actorRef) {
    const actor = pick.pickedMesh.metadata.actorRef;
    return {
      title: actor.name,
      actions: actor.type === "npc"
        ? [
            ["Talk-to", () => appendChat(actor.name, `Greetings, traveler. ${actor.subtitle}.`)],
            ["Follow", () => appendChat("System", `You begin following ${actor.name}.`)],
            ["Examine", () => appendChat("System", `${actor.name}: ${actor.subtitle}.`)]
          ]
        : [
            ["Wave", () => appendChat("System", "You strike a heroic pose.")],
            ["Examine", () => appendChat("System", "A seasoned adventurer ready for trouble.")]
          ]
    };
  }

  if (event.target.closest(".inventory-slot")) {
    const slot = event.target.closest(".inventory-slot");
    const item = slot.dataset.item;
    return {
      title: item,
      actions: [
        ["Use", () => appendChat("System", `You ready ${item}.`)],
        ["Examine", () => appendChat("System", `${item}: polished and adventure-ready.`)]
      ]
    };
  }

  return {
    title: "Ground",
    actions: [
      ["Walk here", () => {
        const pickPoint = scene.pick(scene.pointerX, scene.pointerY, (mesh) => mesh === ground);
        if (pickPoint?.pickedPoint) {
          movePlayerTo(pickPoint.pickedPoint);
        }
      }],
      ["Look north", () => appendChat("System", "Snow peaks glimmer beyond the ridge.")],
      ["Examine", () => appendChat("System", "Ancient flagstones cut through the basin.")]
    ]
  };
}

function showContextMenu(data, x, y) {
  contextMenu.innerHTML = "";
  data.actions.forEach(([label, handler]) => {
    const button = document.createElement("button");
    button.className = "context-item";
    button.type = "button";
    button.textContent = `${label} ${data.title}`;
    button.addEventListener("click", () => {
      handler();
      hideContextMenu();
    });
    contextMenu.appendChild(button);
  });
  contextMenu.style.left = `${Math.min(x, window.innerWidth - 220)}px`;
  contextMenu.style.top = `${Math.min(y, window.innerHeight - 220)}px`;
  contextMenu.classList.remove("hidden");
}

function hideContextMenu() {
  contextMenu.classList.add("hidden");
}

function switchTab(tab) {
  document.querySelectorAll(".tab-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.dataset.panel === tab);
  });
}

function populateUi() {
  const skillGrid = document.getElementById("skillGrid");
  SKILLS.forEach(([name, level, xp]) => {
    const item = document.createElement("div");
    item.className = "skill-item";
    item.innerHTML = `<div class="skill-name">${name}</div><div class="skill-meta"><span>Level ${level}</span><span>${xp}</span></div>`;
    skillGrid.appendChild(item);
  });

  const questList = document.getElementById("questList");
  QUESTS.forEach(([name, state]) => {
    const item = document.createElement("div");
    item.className = "quest-item";
    item.innerHTML = `<div class="skill-name">${name}</div><div class="quest-state">${state}</div>`;
    questList.appendChild(item);
  });

  const inventoryGrid = document.getElementById("inventoryGrid");
  INVENTORY.forEach(([item, gradient, count]) => {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "inventory-slot";
    slot.dataset.item = item;
    slot.innerHTML = `<div class="inventory-icon" style="background:${gradient}">${item.slice(0, 1)}</div>${count ? `<div class="inventory-count">${count}</div>` : ""}`;
    slot.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      showContextMenu(getContextData(event), event.clientX, event.clientY);
    });
    slot.addEventListener("click", () => appendChat("System", `${item} selected.`));
    inventoryGrid.appendChild(slot);
  });

  const gearLayout = document.getElementById("gearLayout");
  GEAR.forEach(([slotName, itemName]) => {
    const slot = document.createElement("div");
    slot.className = "gear-slot";
    slot.innerHTML = `<div class="slot-name">${slotName}</div><div class="slot-sub">${itemName}</div>`;
    gearLayout.appendChild(slot);
  });
}

function seedChat() {
  CHAT_SEED.forEach(([speaker, text]) => appendChat(speaker, text));
}

function appendChat(speaker, text) {
  const row = document.createElement("div");
  row.className = "chat-entry";
  row.innerHTML = `<span class="chat-speaker">${speaker}:</span> ${text}`;
  chatLog.appendChild(row);
  chatLog.scrollTop = chatLog.scrollHeight;
}
