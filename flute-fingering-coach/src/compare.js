import { DETECTABLE_SIX, FINGER_LABELS_KO } from "./fingeringData.js";

const PRIORITY = ["L1", "R1", "L2", "R2", "L3", "R3"];
const REFERENCE_ONLY_NOTES = new Set(["A#6", "B6", "C7"]);

export class HoldJudge {
  constructor({ durationMs = 1500 } = {}) {
    this.durationMs = durationMs;
    this.reset();
  }

  reset() {
    this.startedAt = null;
    this.passed = false;
  }

  update(isCorrect, now = performance.now()) {
    if (!isCorrect) {
      this.startedAt = null;
      this.passed = false;
      return { progress: 0, passed: false, justPassed: false };
    }

    if (this.startedAt === null) {
      this.startedAt = now;
    }

    const progress = Math.min(1, (now - this.startedAt) / this.durationMs);
    const justPassed = progress >= 1 && !this.passed;
    this.passed = this.passed || progress >= 1;
    return { progress, passed: this.passed, justPassed };
  }
}

export function compareToTarget(note, currentState) {
  const statuses = {};
  const mismatches = [];
  const pending = [];

  for (const id of DETECTABLE_SIX) {
    const target = note.fingers[id];
    const current = currentState?.fingers?.[id] ?? null;

    if (current === null || current === undefined) {
      statuses[id] = "pending";
      pending.push(id);
      continue;
    }

    if (current === target) {
      statuses[id] = "ok";
      continue;
    }

    const action = target === 1 ? "press" : "lift";
    statuses[id] = action;
    mismatches.push({ id, action, target, current });
  }

  mismatches.sort((a, b) => PRIORITY.indexOf(a.id) - PRIORITY.indexOf(b.id));

  return {
    statuses,
    mismatches,
    pending,
    allKnown: pending.length === 0,
    allOk: pending.length === 0 && mismatches.length === 0,
    gradable: !REFERENCE_ONLY_NOTES.has(note.id),
  };
}

export function buildFeedback({ note, comparison, hasCalibration, cameraReady, handsDetected, hold }) {
  if (!cameraReady) {
    return { kind: "warn", badge: "대기", text: "카메라를 시작해 주세요." };
  }

  if (!hasCalibration) {
    return { kind: "warn", badge: "캘리브레이션", text: "캘리브레이션을 먼저 완료해 주세요." };
  }

  if (!handsDetected) {
    return { kind: "warn", badge: "손 인식", text: "양손을 화면 안에 넣어 주세요." };
  }

  if (!comparison.gradable) {
    return {
      kind: "warn",
      badge: "참고용",
      text: `${note.solfege} ${note.id}는 트릴키/기즈모가 필요해 도식 참고용으로 봐 주세요.`,
    };
  }

  if (!comparison.allKnown) {
    return {
      kind: "warn",
      badge: "판정 보류",
      text: "검지, 중지, 약지가 모두 보이도록 손을 조금 더 펼쳐 주세요.",
    };
  }

  if (comparison.allOk && hold?.passed) {
    return { kind: "ok", badge: "정답", text: "정답! 다음 음으로 이어가도 좋아요." };
  }

  if (comparison.allOk) {
    return { kind: "ok", badge: "유지", text: "정확해요! 자세를 유지하세요." };
  }

  const instructions = comparison.mismatches.slice(0, 2).map(toInstruction);
  return {
    kind: "bad",
    badge: "교정",
    text: instructions.join(" · "),
  };
}

export function isReferenceOnly(note) {
  return REFERENCE_ONLY_NOTES.has(note.id);
}

function toInstruction(item) {
  const label = FINGER_LABELS_KO[item.id];
  return item.action === "press" ? `${label}를 누르세요` : `${label}를 떼세요`;
}
