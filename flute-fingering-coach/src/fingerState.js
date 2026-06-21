import { DETECTABLE_SIX } from "./fingeringData.js";

const FINGER_LANDMARKS = {
  1: { mcp: 5, pip: 6, tip: 8 },
  2: { mcp: 9, pip: 10, tip: 12 },
  3: { mcp: 13, pip: 14, tip: 16 },
};

export class SixFingerClassifier {
  constructor({ windowSize = 5, dropoutTolerance = 6 } = {}) {
    this.windowSize = windowSize;
    this.dropoutTolerance = dropoutTolerance;
    this.histories = createEmptyHistories();
    this.lastStates = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, null]));
    this.lastPerFinger = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, null]));
    this.missingCounts = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, 0]));
  }

  reset() {
    this.histories = createEmptyHistories();
    this.lastStates = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, null]));
    this.lastPerFinger = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, null]));
    this.missingCounts = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, 0]));
  }

  classify(features, calibration) {
    const fingers = {};
    const perFinger = {};
    let knownCount = 0;
    let confidenceTotal = 0;

    for (const id of DETECTABLE_SIX) {
      const feature = features[id];
      const cal = calibration?.fingers?.[id];

      if (!cal?.usable) {
        fingers[id] = null;
        perFinger[id] = {
          state: null,
          feature,
          confidence: 0,
          pending: true,
        };
        continue;
      }

      if (!feature || !Number.isFinite(feature.value)) {
        const inferred = this.inferMissingFinger(id);
        fingers[id] = inferred.state;
        perFinger[id] = inferred;
        if (!inferred.pending) {
          knownCount += 1;
          confidenceTotal += inferred.confidence;
        }
        continue;
      }

      this.missingCounts[id] = 0;
      const rawState = classifyFeature(feature.value, cal, this.lastStates[id]);
      const history = this.histories[id];
      history.push(rawState ? 1 : 0);
      if (history.length > this.windowSize) {
        history.shift();
      }

      const state = majority(history);
      const confidence = estimateConfidence(feature.value, cal, history);

      this.lastStates[id] = state;
      fingers[id] = state;
      perFinger[id] = {
        state,
        rawState,
        feature,
        confidence,
        pending: false,
        inferred: false,
        missingFrames: 0,
      };
      this.lastPerFinger[id] = perFinger[id];
      knownCount += 1;
      confidenceTotal += confidence;
    }

    return {
      fingers,
      perFinger,
      ready: knownCount === DETECTABLE_SIX.length,
      confidence: knownCount ? confidenceTotal / knownCount : 0,
    };
  }

  inferMissingFinger(id) {
    this.missingCounts[id] += 1;
    const lastState = this.lastStates[id];
    const last = this.lastPerFinger[id];

    if (lastState === null || this.missingCounts[id] > this.dropoutTolerance) {
      return {
        state: null,
        feature: null,
        confidence: 0,
        pending: true,
        inferred: false,
        missingFrames: this.missingCounts[id],
      };
    }

    const decay = Math.pow(0.78, this.missingCounts[id]);
    return {
      state: lastState,
      rawState: lastState,
      feature: last?.feature ?? null,
      confidence: clamp((last?.confidence ?? 0.48) * decay, 0.18, 0.62),
      pending: false,
      inferred: true,
      missingFrames: this.missingCounts[id],
    };
  }
}

export function extractSixFeatures(hands) {
  const features = Object.fromEntries(DETECTABLE_SIX.map((id) => [id, null]));

  for (const hand of hands) {
    const prefix = hand.handedness === "Left" ? "L" : "R";

    for (const [suffix, landmarks] of Object.entries(FINGER_LANDMARKS)) {
      const id = `${prefix}${suffix}`;
      if (id in features) {
        features[id] = fingerFeature(hand.landmarks, landmarks);
      }
    }
  }

  return features;
}

export function fingerFeature(landmarks, { mcp, pip, tip }) {
  const mcpPoint = landmarks[mcp];
  const pipPoint = landmarks[pip];
  const tipPoint = landmarks[tip];

  if (!mcpPoint || !pipPoint || !tipPoint) {
    return null;
  }

  const scale = distance(landmarks[5], landmarks[17]) || distance(landmarks[0], landmarks[9]) || 1;
  const curl = angleBetween(subtract(pipPoint, mcpPoint), subtract(tipPoint, pipPoint));
  const tipLift = distanceToLine2D(tipPoint, landmarks[5], landmarks[17]) / scale;
  const extension = distance(tipPoint, mcpPoint) / scale;

  const curlNorm = clamp(curl / Math.PI, 0, 1);
  const liftNorm = clamp(tipLift, 0, 1.4) / 1.4;
  const extensionNorm = clamp(extension, 0, 2) / 2;

  return {
    value: curlNorm * 0.54 + liftNorm * 0.34 + (1 - extensionNorm) * 0.12,
    curl,
    tipLift,
    extension,
    scale,
  };
}

function classifyFeature(value, cal, lastState) {
  const margin = cal.margin ?? Math.max(0.006, Math.abs(cal.upRef - cal.downRef) * 0.16);

  if (cal.downIsHigher) {
    if (lastState === 1) {
      return value > cal.threshold - margin;
    }
    return value > cal.threshold + margin;
  }

  if (lastState === 1) {
    return value < cal.threshold + margin;
  }
  return value < cal.threshold - margin;
}

function estimateConfidence(value, cal, history) {
  const separation = Math.max(0.001, Math.abs(cal.upRef - cal.downRef));
  const thresholdDistance = Math.abs(value - cal.threshold);
  const voteAgreement = Math.max(...countVotes(history)) / Math.max(1, history.length);
  const distanceScore = clamp(thresholdDistance / separation, 0, 1);
  return clamp(0.35 + distanceScore * 0.45 + voteAgreement * 0.2, 0, 0.99);
}

function createEmptyHistories() {
  return Object.fromEntries(DETECTABLE_SIX.map((id) => [id, []]));
}

function majority(history) {
  const [zeros, ones] = countVotes(history);
  return ones >= zeros ? 1 : 0;
}

function countVotes(history) {
  const ones = history.reduce((sum, value) => sum + (value ? 1 : 0), 0);
  return [history.length - ones, ones];
}

function subtract(a, b) {
  return {
    x: a.x - b.x,
    y: a.y - b.y,
    z: (a.z ?? 0) - (b.z ?? 0),
  };
}

function dot(a, b) {
  return a.x * b.x + a.y * b.y + (a.z ?? 0) * (b.z ?? 0);
}

function magnitude(v) {
  return Math.hypot(v.x, v.y, v.z ?? 0);
}

function angleBetween(a, b) {
  const denom = magnitude(a) * magnitude(b);
  if (!denom) {
    return 0;
  }
  return Math.acos(clamp(dot(a, b) / denom, -1, 1));
}

function distance(a, b) {
  if (!a || !b) {
    return 0;
  }
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
}

function distanceToLine2D(point, lineStart, lineEnd) {
  if (!lineStart || !lineEnd) {
    return 0;
  }

  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const denom = Math.hypot(dx, dy);

  if (!denom) {
    return distance(point, lineStart);
  }

  return Math.abs(dy * point.x - dx * point.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x) / denom;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
