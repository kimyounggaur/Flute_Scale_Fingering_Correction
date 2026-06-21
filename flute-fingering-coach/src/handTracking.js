import {
  FilesetResolver,
  HandLandmarker,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs";

const VISION_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const HAND_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

const HAND_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

const TIP_TO_FINGER = {
  8: "1",
  12: "2",
  16: "3",
};

const STATUS_COLORS = {
  ok: "#1f8f55",
  caution: "#d89b16",
  press: "#c93535",
  lift: "#c93535",
  pending: "#899099",
  unknown: "#f1c453",
};

export async function createHandLandmarker() {
  const vision = await FilesetResolver.forVisionTasks(VISION_WASM_URL);

  const options = {
    baseOptions: {
      modelAssetPath: HAND_MODEL_URL,
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 2,
    minHandDetectionConfidence: 0.55,
    minHandPresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
  };

  try {
    return await HandLandmarker.createFromOptions(vision, options);
  } catch {
    return HandLandmarker.createFromOptions(vision, {
      ...options,
      baseOptions: { modelAssetPath: HAND_MODEL_URL },
    });
  }
}

export async function startCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("이 브라우저는 카메라 접근을 지원하지 않습니다.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      facingMode: "user",
    },
  });

  video.srcObject = stream;
  await waitForVideo(video);
  await video.play();
  return stream;
}

export function stopCamera(video) {
  const stream = video.srcObject;
  if (stream) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
  }
  video.srcObject = null;
}

export function syncCanvasToVideo(video, canvas) {
  const width = video.videoWidth || canvas.clientWidth || 1280;
  const height = video.videoHeight || canvas.clientHeight || 720;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}

export function detectHands(landmarker, video, timestamp = performance.now()) {
  if (!landmarker || !video.videoWidth || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    return null;
  }

  return landmarker.detectForVideo(video, timestamp);
}

export function normalizeHands(result, { swapHandedness = false } = {}) {
  const landmarks = result?.landmarks ?? [];
  const worldLandmarks = result?.worldLandmarks ?? [];
  const handednesses = result?.handednesses ?? [];

  return landmarks.map((points, index) => {
    const handedness = handednesses[index]?.[0] ?? {};
    const rawName = handedness.categoryName === "Right" ? "Right" : "Left";
    const side = swapHandedness ? oppositeHand(rawName) : rawName;

    return {
      landmarks: points,
      worldLandmarks: worldLandmarks[index] ?? null,
      handedness: side,
      rawHandedness: rawName,
      score: handedness.score ?? 0,
      label: side === "Left" ? "왼손" : "오른손",
    };
  });
}

export function drawHandOverlay(canvas, hands, comparison) {
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  for (const hand of hands) {
    drawConnections(ctx, hand.landmarks, width, height);
    drawLandmarks(ctx, hand, width, height, comparison);
    drawHandLabel(ctx, hand, width, height);
  }
}

function drawConnections(ctx, landmarks, width, height) {
  ctx.save();
  ctx.lineWidth = Math.max(2, width * 0.003);
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";

  for (const [a, b] of HAND_CONNECTIONS) {
    const pa = toCanvasPoint(landmarks[a], width, height);
    const pb = toCanvasPoint(landmarks[b], width, height);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLandmarks(ctx, hand, width, height, comparison) {
  const prefix = hand.handedness === "Left" ? "L" : "R";

  for (const [index, point] of hand.landmarks.entries()) {
    const canvasPoint = toCanvasPoint(point, width, height);
    const fingerSuffix = TIP_TO_FINGER[index];
    const fingerId = fingerSuffix ? `${prefix}${fingerSuffix}` : null;
    const status = fingerId ? comparison?.statuses?.[fingerId] ?? "unknown" : "unknown";
    const radius = fingerId ? Math.max(7, width * 0.009) : Math.max(3, width * 0.0042);

    ctx.save();
    ctx.beginPath();
    ctx.arc(canvasPoint.x, canvasPoint.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = fingerId ? STATUS_COLORS[status] ?? STATUS_COLORS.unknown : "rgba(255,255,255,0.82)";
    ctx.strokeStyle = "rgba(20, 24, 28, 0.72)";
    ctx.lineWidth = fingerId ? 3 : 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawHandLabel(ctx, hand, width, height) {
  const wrist = toCanvasPoint(hand.landmarks[0], width, height);
  const text = `${hand.label} ${Math.round(hand.score * 100)}%`;
  const paddingX = 8;
  const paddingY = 5;

  ctx.save();
  ctx.font = `${Math.max(14, width * 0.018)}px "Segoe UI", sans-serif`;
  const metrics = ctx.measureText(text);
  const boxWidth = metrics.width + paddingX * 2;
  const boxHeight = 28;
  const x = clamp(wrist.x - boxWidth / 2, 8, width - boxWidth - 8);
  const y = clamp(wrist.y + 16, 8, height - boxHeight - 8);

  ctx.fillStyle = "rgba(20, 24, 28, 0.78)";
  roundRect(ctx, x, y, boxWidth, boxHeight, 7);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillText(text, x + paddingX, y + boxHeight - paddingY - 2);
  ctx.restore();
}

function toCanvasPoint(point, width, height) {
  return {
    x: (1 - point.x) * width,
    y: point.y * height,
  };
}

function waitForVideo(video) {
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA && video.videoWidth) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("카메라 메타데이터를 불러오지 못했습니다."));
    }, 10000);

    const onLoaded = () => {
      cleanup();
      resolve();
    };

    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener("loadedmetadata", onLoaded);
    };

    video.addEventListener("loadedmetadata", onLoaded, { once: true });
  });
}

function oppositeHand(side) {
  return side === "Left" ? "Right" : "Left";
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
