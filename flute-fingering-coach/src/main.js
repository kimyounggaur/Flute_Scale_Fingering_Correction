import { CalibrationSession, describeCalibration, loadCalibration } from "./calibration.js";
import { buildFeedback, compareToTarget, HoldJudge } from "./compare.js";
import { extractSixFeatures, SixFingerClassifier } from "./fingerState.js";
import {
  createHandLandmarker,
  detectHands,
  drawHandOverlay,
  normalizeHands,
  startCamera,
  syncCanvasToVideo,
} from "./handTracking.js";
import { getNote } from "./fingeringData.js";
import { CoachUI, PRIMARY_NOTE_IDS } from "./ui.js";

const state = {
  selectedNote: getNote("C4"),
  cameraReady: false,
  trackerReady: false,
  starting: false,
  landmarker: null,
  calibration: loadCalibration(),
  calibrationSession: null,
  classifier: new SixFingerClassifier(),
  holdJudge: new HoldJudge(),
  lastFrameAt: performance.now(),
  fps: 0,
  swapHandedness: false,
  autoNext: true,
  nextTimer: null,
  currentState: null,
  comparison: null,
};

const ui = new CoachUI({
  onStartCamera: startCameraFlow,
  onCalibration: beginCalibration,
  onSelectNote: selectNote,
  onSwapHands: toggleSwapHands,
  onToggleAutoNext: (enabled) => {
    state.autoNext = enabled;
    if (!enabled) {
      window.clearTimeout(state.nextTimer);
      state.nextTimer = null;
    }
  },
});

state.calibrationSession = new CalibrationSession({
  onComplete: (calibration) => {
    state.calibration = calibration;
    state.classifier.reset();
    state.holdJudge.reset();
  },
});

initialize();

function initialize() {
  state.comparison = compareToTarget(state.selectedNote, state.currentState);
  ui.setSelectedNote(state.selectedNote, state.comparison, state.currentState);
  ui.setCameraState({
    cameraReady: false,
    cameraLabel: "대기",
    trackingLabel: "HandLandmarker 대기",
    loading: false,
  });
  ui.setCalibrationStatus(describeCalibration(state.calibration));
  ui.setSwapState(state.swapHandedness);
  ui.updateRuntime({
    fps: 0,
    feedback: buildFeedback({
      note: state.selectedNote,
      comparison: state.comparison,
      hasCalibration: Boolean(state.calibration),
      cameraReady: false,
      handsDetected: false,
      hold: { progress: 0 },
    }),
    holdProgress: 0,
    currentState: state.currentState,
    comparison: state.comparison,
  });
}

async function startCameraFlow() {
  if (state.cameraReady || state.starting) {
    return;
  }

  state.starting = true;
  ui.setCameraState({
    cameraReady: false,
    cameraLabel: "권한 요청",
    trackingLabel: "모델 로딩",
    loading: true,
  });

  try {
    await startCamera(ui.els.video);
    state.cameraReady = true;
    ui.setCameraState({
      cameraReady: true,
      cameraLabel: "카메라 켜짐",
      trackingLabel: "모델 로딩",
      loading: true,
    });

    state.landmarker = await createHandLandmarker();
    state.trackerReady = true;
    state.starting = false;
    ui.setCameraState({
      cameraReady: true,
      cameraLabel: "카메라 켜짐",
      trackingLabel: "손 추적 중",
      loading: false,
    });
    requestAnimationFrame(loop);
  } catch (error) {
    state.starting = false;
    state.cameraReady = false;
    state.trackerReady = false;
    ui.setCameraState({
      cameraReady: false,
      cameraLabel: "오류",
      trackingLabel: "실패",
      loading: false,
    });
    ui.setFeedback({
      kind: "bad",
      badge: "오류",
      text: error?.message || "카메라를 시작하지 못했습니다.",
    });
  }
}

async function beginCalibration() {
  if (!state.cameraReady) {
    await startCameraFlow();
  }

  if (!state.cameraReady || !state.trackerReady) {
    return;
  }

  window.clearTimeout(state.nextTimer);
  state.nextTimer = null;
  state.classifier.reset();
  state.holdJudge.reset();
  state.calibrationSession.start();
  ui.setCalibrationStatus(state.calibrationSession.getStatus());
}

function selectNote(id) {
  const note = getNote(id);
  if (!note) {
    return;
  }

  window.clearTimeout(state.nextTimer);
  state.nextTimer = null;
  state.selectedNote = note;
  state.holdJudge.reset();
  state.comparison = compareToTarget(state.selectedNote, state.currentState);
  ui.setSelectedNote(state.selectedNote, state.comparison, state.currentState);
}

function toggleSwapHands() {
  state.swapHandedness = !state.swapHandedness;
  state.classifier.reset();
  state.holdJudge.reset();
  ui.setSwapState(state.swapHandedness);
}

function loop(now) {
  if (!state.cameraReady || !state.trackerReady) {
    return;
  }

  syncCanvasToVideo(ui.els.video, ui.els.canvas);

  const result = detectHands(state.landmarker, ui.els.video, now);
  const hands = normalizeHands(result, { swapHandedness: state.swapHandedness });
  const features = extractSixFeatures(hands);

  if (state.calibrationSession.active) {
    ui.setCalibrationStatus(state.calibrationSession.addFrame(features, now));
  } else {
    ui.setCalibrationStatus(describeCalibration(state.calibration));
  }

  state.currentState = state.classifier.classify(features, state.calibration);
  state.comparison = compareToTarget(state.selectedNote, state.currentState);

  const hold = state.holdJudge.update(
    state.comparison.gradable && state.comparison.allOk && state.currentState.ready,
    now
  );

  if (hold.justPassed && state.autoNext) {
    scheduleNextNote();
  }

  drawHandOverlay(ui.els.canvas, hands, state.comparison);
  updateFps(now);

  const feedback = buildFeedback({
    note: state.selectedNote,
    comparison: state.comparison,
    hasCalibration: Boolean(state.calibration),
    cameraReady: state.cameraReady,
    handsDetected: hands.length >= 2,
    hold,
  });

  ui.setSelectedNote(state.selectedNote, state.comparison, state.currentState);
  ui.updateRuntime({
    fps: state.fps,
    feedback,
    holdProgress: hold.progress,
    currentState: state.currentState,
    comparison: state.comparison,
  });

  requestAnimationFrame(loop);
}

function updateFps(now) {
  const delta = Math.max(1, now - state.lastFrameAt);
  const instant = 1000 / delta;
  state.fps = state.fps ? state.fps * 0.85 + instant * 0.15 : instant;
  state.lastFrameAt = now;
}

function scheduleNextNote() {
  if (state.nextTimer) {
    return;
  }

  state.nextTimer = window.setTimeout(() => {
    state.nextTimer = null;
    const index = PRIMARY_NOTE_IDS.indexOf(state.selectedNote.id);
    const nextId = PRIMARY_NOTE_IDS[(index + 1) % PRIMARY_NOTE_IDS.length] ?? PRIMARY_NOTE_IDS[0];
    selectNote(nextId);
  }, 900);
}
