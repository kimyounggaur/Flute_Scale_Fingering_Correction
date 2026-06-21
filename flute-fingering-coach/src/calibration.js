import { DETECTABLE_SIX, FINGER_LABELS_KO } from "./fingeringData.js";

export const CALIBRATION_STORAGE_KEY = "fluteFingeringCoach.calibration.v1";

export class CalibrationSession {
  constructor({ durationMs = 2000, onComplete = () => {} } = {}) {
    this.durationMs = durationMs;
    this.onComplete = onComplete;
    this.reset();
  }

  reset() {
    this.active = false;
    this.step = "idle";
    this.startedAt = 0;
    this.downSamples = [];
    this.upSamples = [];
    this.lastStatus = {
      active: false,
      step: "idle",
      progress: 0,
      title: "저장된 기준 없음",
      text: "여섯 손가락의 누름/뗌 기준을 먼저 잡습니다.",
    };
  }

  start(now = performance.now()) {
    this.active = true;
    this.step = "down";
    this.startedAt = now;
    this.downSamples = [];
    this.upSamples = [];
    this.lastStatus = this.makeStatus(0, true);
  }

  addFrame(features, now = performance.now()) {
    if (!this.active) {
      return this.lastStatus;
    }

    const sample = extractSample(features);
    const bucket = this.step === "down" ? this.downSamples : this.upSamples;
    if (sample) {
      bucket.push(sample);
    }

    const elapsed = now - this.startedAt;
    const progress = clamp(elapsed / this.durationMs, 0, 1);
    const hasEnoughSamples = bucket.length >= 12;

    if (elapsed >= this.durationMs && hasEnoughSamples) {
      return this.finishStep(now);
    }

    this.lastStatus = this.makeStatus(progress, Boolean(sample));
    return this.lastStatus;
  }

  getStatus() {
    return this.lastStatus;
  }

  finishStep(now) {
    if (this.step === "down") {
      this.step = "up";
      this.startedAt = now;
      this.lastStatus = this.makeStatus(0, true);
      return this.lastStatus;
    }

    const calibration = buildCalibration(this.downSamples, this.upSamples);
    saveCalibration(calibration);
    this.active = false;
    this.step = "done";
    this.lastStatus = {
      active: false,
      step: "done",
      progress: 1,
      title: "캘리브레이션 완료",
      text: summarizeCalibration(calibration),
      calibration,
    };
    this.onComplete(calibration);
    return this.lastStatus;
  }

  makeStatus(progress, hasFrame) {
    const isDown = this.step === "down";
    return {
      active: true,
      step: this.step,
      progress,
      title: isDown ? "1단계: 모두 누른 모양" : "2단계: 모두 뗀 모양",
      text: hasFrame
        ? isDown
          ? "검지, 중지, 약지를 양손 모두 내려 주세요."
          : "검지, 중지, 약지를 양손 모두 들어 주세요."
        : "양손을 화면 안에 넣어 주세요.",
    };
  }
}

export function loadCalibration() {
  try {
    const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    if (!isValidCalibration(parsed)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function saveCalibration(calibration) {
  localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(calibration));
}

export function clearCalibration() {
  localStorage.removeItem(CALIBRATION_STORAGE_KEY);
}

export function describeCalibration(calibration) {
  if (!calibration) {
    return {
      title: "저장된 기준 없음",
      text: "여섯 손가락의 누름/뗌 기준을 먼저 잡습니다.",
      progress: 0,
    };
  }

  return {
    title: "저장된 기준 사용 중",
    text: summarizeCalibration(calibration),
    progress: 1,
  };
}

function buildCalibration(downSamples, upSamples) {
  const fingers = {};

  for (const id of DETECTABLE_SIX) {
    const downRef = mean(downSamples.map((sample) => sample[id]));
    const upRef = mean(upSamples.map((sample) => sample[id]));
    const separation = Math.abs(downRef - upRef);

    fingers[id] = {
      downRef,
      upRef,
      threshold: (downRef + upRef) / 2,
      downIsHigher: downRef > upRef,
      margin: Math.max(0.006, separation * 0.18),
      separation,
      usable: Number.isFinite(separation) && separation >= 0.006,
    };
  }

  return {
    version: 1,
    createdAt: new Date().toISOString(),
    fingers,
  };
}

function extractSample(features) {
  const sample = {};

  for (const id of DETECTABLE_SIX) {
    const value = features[id]?.value;
    if (!Number.isFinite(value)) {
      return null;
    }
    sample[id] = value;
  }

  return sample;
}

function isValidCalibration(calibration) {
  return (
    calibration?.version === 1 &&
    calibration.fingers &&
    DETECTABLE_SIX.every((id) => Number.isFinite(calibration.fingers[id]?.threshold))
  );
}

function summarizeCalibration(calibration) {
  const usable = DETECTABLE_SIX.filter((id) => calibration.fingers[id]?.usable);
  const weak = DETECTABLE_SIX.filter((id) => !calibration.fingers[id]?.usable);

  if (!weak.length) {
    return `6개 손가락 기준이 저장되었습니다. 평균 분리도 ${averageSeparation(calibration)}.`;
  }

  const labels = weak.map((id) => FINGER_LABELS_KO[id]).join(", ");
  return `기준 저장됨. 재측정 권장: ${labels}`;
}

function averageSeparation(calibration) {
  const avg = mean(DETECTABLE_SIX.map((id) => calibration.fingers[id]?.separation ?? 0));
  return avg.toFixed(3);
}

function mean(values) {
  const finite = values.filter(Number.isFinite);
  if (!finite.length) {
    return 0;
  }
  return finite.reduce((sum, value) => sum + value, 0) / finite.length;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
