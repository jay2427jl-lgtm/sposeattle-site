const SCENE_URL = "/assets/hero/scene.spz";
const MEDIAPIPE_VERSION = "0.10.21";
const FACE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

const BASE_POSITION = { x: -3.865, y: 1.51, z: 3.218 };
const BASE_TARGET = { x: 0.745, y: 1.68, z: 0.404 };

const hero = document.querySelector("[data-hero-scene]");
if (hero) {
  boot(hero).catch(function () {
    hero.classList.add("is-fallback");
  });
}

function boot(root) {
  const canvas = root.querySelector("#hero-canvas");
  const status = root.querySelector("[data-hero-status]");
  const trackBtn = root.querySelector("[data-hero-track]");
  const tiltBtn = root.querySelector("[data-hero-tilt]");
  const consent = root.querySelector("[data-hero-consent]");
  const consentStart = root.querySelector("[data-hero-consent-start]");
  const consentCancel = root.querySelector("[data-hero-consent-cancel]");
  const video = root.querySelector("#hero-track-video");

  if (!canvas || shouldUseFallback()) {
    root.classList.add("is-fallback");
    setStatus(status, "");
    hideControls(root);
    return Promise.resolve();
  }

  const state = {
    root: root,
    canvas: canvas,
    status: status,
    trackBtn: trackBtn,
    tiltBtn: tiltBtn,
    consent: consent,
    video: video,
    renderer: null,
    scene: null,
    camera: null,
    spark: null,
    running: false,
    visible: true,
    pointer: { x: 0, y: 0 },
    tilt: { x: 0, y: 0 },
    head: { x: 0, y: 0, active: false },
    current: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    tiltOrigin: null,
    tracking: false,
    landmarker: null,
    stream: null,
    lastVideoTime: -1,
  };

  bindUi(state);
  return startScene(state);
}

function shouldUseFallback() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  if (navigator.connection && navigator.connection.saveData) return true;
  if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory > 0 && navigator.deviceMemory < 4) {
    return true;
  }
  if (typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency < 4) {
    return true;
  }
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) return true;
  } catch (err) {
    return true;
  }
  return false;
}

function hideControls(root) {
  root.querySelectorAll("[data-hero-controls]").forEach(function (el) {
    el.hidden = true;
  });
}

function setStatus(el, text) {
  if (el) el.textContent = text || "";
}

function bindUi(state) {
  window.addEventListener(
    "pointermove",
    function (event) {
      if (event.pointerType === "touch") return;
      const rect = state.root.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      state.pointer.x = clamp(x, -1, 1);
      state.pointer.y = clamp(y, -1, 1);
    },
    { passive: true }
  );

  if (state.tiltBtn) {
    const needsPermission =
      typeof DeviceOrientationEvent !== "undefined" &&
      typeof DeviceOrientationEvent.requestPermission === "function";
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const touchDevice = coarse || navigator.maxTouchPoints > 0;
    if (touchDevice) {
      state.tiltBtn.hidden = false;
      state.tiltBtn.addEventListener("click", function () {
        enableTilt(state);
      });
    } else {
      state.tiltBtn.hidden = true;
    }
  }

  if (state.trackBtn && state.consent) {
    state.trackBtn.addEventListener("click", function () {
      if (state.tracking) {
        stopTracking(state);
        return;
      }
      state.consent.hidden = false;
      state.trackBtn.setAttribute("aria-expanded", "true");
    });
  }

  const start = state.root.querySelector("[data-hero-consent-start]");
  const cancel = state.root.querySelector("[data-hero-consent-cancel]");
  if (start) {
    start.addEventListener("click", function () {
      startTracking(state);
    });
  }
  if (cancel) {
    cancel.addEventListener("click", function () {
      state.consent.hidden = true;
      if (state.trackBtn) state.trackBtn.setAttribute("aria-expanded", "false");
    });
  }

  document.addEventListener("visibilitychange", function () {
    state.visible = document.visibilityState === "visible";
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        state.visible = entries[0] && entries[0].isIntersecting && document.visibilityState === "visible";
      },
      { threshold: 0.05 }
    );
    observer.observe(state.root);
  }
}

async function startScene(state) {
  setStatus(state.status, "Loading 3D view");
  const THREE = await import("three");
  const { SparkRenderer, SplatMesh } = await import("@sparkjsdev/spark");

  const renderer = new THREE.WebGLRenderer({
    canvas: state.canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x0e1c2f, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.25 : 1.6));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 80);
  camera.position.set(BASE_POSITION.x, BASE_POSITION.y, BASE_POSITION.z);
  camera.lookAt(BASE_TARGET.x, BASE_TARGET.y, BASE_TARGET.z);

  const spark = new SparkRenderer({ renderer: renderer });
  scene.add(spark);

  const splat = new SplatMesh({ url: SCENE_URL });
  // SuperSplat / 3DGS captures are typically Y-down; flip upright for Three.js.
  splat.quaternion.set(1, 0, 0, 0);
  scene.add(splat);

  state.renderer = renderer;
  state.scene = scene;
  state.camera = camera;
  state.spark = spark;

  resize(state);
  window.addEventListener("resize", function () {
    resize(state);
  });

  if (splat.initialized) {
    await splat.initialized;
  }

  state.root.classList.add("is-live");
  state.canvas.hidden = false;
  setStatus(state.status, "");
  state.running = true;
  renderer.setAnimationLoop(function () {
    frame(state);
  });
}

function resize(state) {
  if (!state.renderer || !state.camera) return;
  const width = state.root.clientWidth || window.innerWidth;
  const height = state.root.clientHeight || window.innerHeight;
  state.camera.aspect = width / Math.max(height, 1);
  state.camera.updateProjectionMatrix();
  state.renderer.setSize(width, height, false);
}

function frame(state) {
  if (!state.running || !state.visible) return;

  let x = state.pointer.x;
  let y = state.pointer.y;
  if (state.head.active) {
    x = state.head.x;
    y = state.head.y;
  } else if (Math.abs(state.tilt.x) + Math.abs(state.tilt.y) > 0.001) {
    x = state.tilt.x;
    y = state.tilt.y;
  }

  state.target.x = x;
  state.target.y = y;
  state.current.x += (state.target.x - state.current.x) * 0.065;
  state.current.y += (state.target.y - state.current.y) * 0.065;

  const cam = state.camera;
  cam.position.set(
    BASE_POSITION.x + state.current.x * 0.42,
    BASE_POSITION.y + state.current.y * -0.22,
    BASE_POSITION.z + Math.abs(state.current.x) * 0.05
  );
  cam.lookAt(
    BASE_TARGET.x + state.current.x * 0.12,
    BASE_TARGET.y + state.current.y * -0.07,
    BASE_TARGET.z
  );
  state.renderer.render(state.scene, cam);

  if (state.tracking) detectHead(state);
}

async function enableTilt(state) {
  try {
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      const result = await DeviceOrientationEvent.requestPermission();
      if (result !== "granted") {
        setStatus(state.status, "Tilt access was not granted.");
        return;
      }
    }
    window.addEventListener("deviceorientation", function (event) {
      onTilt(state, event);
    });
    if (state.tiltBtn) {
      state.tiltBtn.hidden = true;
    }
    setStatus(state.status, "");
  } catch (err) {
    setStatus(state.status, "Tilt is unavailable on this device.");
  }
}

function onTilt(state, event) {
  if (event.beta == null || event.gamma == null) return;
  if (!state.tiltOrigin) {
    state.tiltOrigin = { beta: event.beta, gamma: event.gamma };
  }
  const gamma = clamp((event.gamma - state.tiltOrigin.gamma) / 18, -1, 1);
  const beta = clamp((event.beta - state.tiltOrigin.beta) / 18, -1, 1);
  state.tilt.x = gamma;
  state.tilt.y = beta;
}

async function startTracking(state) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    setStatus(state.status, "Camera access is unavailable in this browser.");
    return;
  }

  setStatus(state.status, "Starting camera on this device");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
    });
    state.stream = stream;
    state.video.srcObject = stream;
    state.video.hidden = false;
    await state.video.play();

    const vision = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MEDIAPIPE_VERSION + "/vision_bundle.mjs"
    );
    const files = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" + MEDIAPIPE_VERSION + "/wasm"
    );
    const options = {
      baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
      runningMode: "VIDEO",
      numFaces: 1,
    };
    try {
      state.landmarker = await vision.FaceLandmarker.createFromOptions(files, options);
    } catch (gpuError) {
      options.baseOptions.delegate = "CPU";
      state.landmarker = await vision.FaceLandmarker.createFromOptions(files, options);
    }

    state.tracking = true;
    state.head.active = true;
    state.consent.hidden = true;
    if (state.trackBtn) {
      state.trackBtn.textContent = "Stop head tracking";
      state.trackBtn.setAttribute("aria-pressed", "true");
      state.trackBtn.setAttribute("aria-expanded", "false");
    }
    setStatus(state.status, "Head tracking is on. Video stays on this device.");
  } catch (err) {
    stopTracking(state);
    setStatus(state.status, "Camera permission is needed for head tracking.");
  }
}

function detectHead(state) {
  if (!state.landmarker || !state.video || state.video.readyState < 2) return;
  if (state.video.currentTime === state.lastVideoTime) return;
  state.lastVideoTime = state.video.currentTime;
  const result = state.landmarker.detectForVideo(state.video, performance.now());
  const face = result && result.faceLandmarks && result.faceLandmarks[0];
  if (!face || !face[1]) {
    state.head.active = true;
    return;
  }
  const nose = face[1];
  state.head.x = clamp((0.5 - nose.x) * 2.1, -1, 1);
  state.head.y = clamp((nose.y - 0.5) * 2.1, -1, 1);
  state.head.active = true;
}

function stopTracking(state) {
  state.tracking = false;
  state.head.active = false;
  state.head.x = 0;
  state.head.y = 0;
  if (state.landmarker && state.landmarker.close) {
    try {
      state.landmarker.close();
    } catch (err) {}
  }
  state.landmarker = null;
  if (state.stream) {
    state.stream.getTracks().forEach(function (track) {
      track.stop();
    });
  }
  state.stream = null;
  if (state.video) {
    state.video.srcObject = null;
    state.video.hidden = true;
  }
  if (state.consent) state.consent.hidden = true;
  if (state.trackBtn) {
    state.trackBtn.textContent = "Try head tracking";
    state.trackBtn.setAttribute("aria-pressed", "false");
    state.trackBtn.setAttribute("aria-expanded", "false");
  }
  setStatus(state.status, "");
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
