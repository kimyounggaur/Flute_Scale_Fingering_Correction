import { DETECTABLE_SIX, FINGER_LABELS_KO, NOTES } from "./fingeringData.js";
import { isReferenceOnly } from "./compare.js";
import { renderFingeringDiagram } from "./diagram.js";

export const PRIMARY_NOTE_IDS = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5"];

export class CoachUI {
  constructor(handlers) {
    this.handlers = handlers;
    this.lastFeedbackText = "";
    this.lastSelectedNoteId = null;
    this.voiceEnabled = false;
    this.autoNext = true;
    this.els = {
      video: document.getElementById("webcamVideo"),
      canvas: document.getElementById("overlayCanvas"),
      placeholder: document.getElementById("cameraPlaceholder"),
      startCameraBtn: document.getElementById("startCameraBtn"),
      calibrateBtn: document.getElementById("calibrateBtn"),
      swapHandsBtn: document.getElementById("swapHandsBtn"),
      autoNextToggle: document.getElementById("autoNextToggle"),
      voiceToggle: document.getElementById("voiceToggle"),
      cameraStatus: document.getElementById("cameraStatus"),
      trackingStatus: document.getElementById("trackingStatus"),
      calibrationPanel: document.getElementById("calibrationPanel"),
      calibrationTitle: document.getElementById("calibrationTitle"),
      calibrationText: document.getElementById("calibrationText"),
      calibrationProgress: document.getElementById("calibrationProgress"),
      fpsLabel: document.getElementById("fpsLabel"),
      fingerDebugGrid: document.getElementById("fingerDebugGrid"),
      selectedSolfege: document.getElementById("selectedSolfege"),
      selectedNoteId: document.getElementById("selectedNoteId"),
      noteBand: document.getElementById("noteBand"),
      diagramContainer: document.getElementById("diagramContainer"),
      noteComment: document.getElementById("noteComment"),
      noteLimitation: document.getElementById("noteLimitation"),
      noteButtons: document.getElementById("noteButtons"),
      allNoteSelect: document.getElementById("allNoteSelect"),
      feedbackBadge: document.getElementById("feedbackBadge"),
      feedbackText: document.getElementById("feedbackText"),
      holdProgress: document.getElementById("holdProgress"),
      holdLabel: document.getElementById("holdLabel"),
    };

    this.bindEvents();
    this.renderFingerDebug();
    this.renderAllNoteSelect();
  }

  bindEvents() {
    this.els.startCameraBtn.addEventListener("click", () => this.handlers.onStartCamera?.());
    this.els.calibrateBtn.addEventListener("click", () => this.handlers.onCalibration?.());
    this.els.swapHandsBtn.addEventListener("click", () => this.handlers.onSwapHands?.());
    this.els.autoNextToggle.addEventListener("change", (event) => {
      this.autoNext = event.target.checked;
      this.handlers.onToggleAutoNext?.(this.autoNext);
    });
    this.els.voiceToggle.addEventListener("change", (event) => {
      this.voiceEnabled = event.target.checked;
      this.handlers.onToggleVoice?.(this.voiceEnabled);
    });
    this.els.allNoteSelect.addEventListener("change", (event) => {
      this.handlers.onSelectNote?.(event.target.value);
    });
  }

  renderNoteButtons(selectedId) {
    this.els.noteButtons.innerHTML = "";

    for (const id of PRIMARY_NOTE_IDS) {
      const note = NOTES.find((item) => item.id === id);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `note-button${id === selectedId ? " is-active" : ""}`;
      button.dataset.noteId = id;
      button.innerHTML = `${escapeHtml(note.solfege)}<span>${escapeHtml(note.id)}</span>`;
      button.addEventListener("click", () => this.handlers.onSelectNote?.(id));
      this.els.noteButtons.append(button);
    }
  }

  renderAllNoteSelect(selectedId = "C4") {
    this.els.allNoteSelect.innerHTML = "";

    for (const note of NOTES) {
      const option = document.createElement("option");
      option.value = note.id;
      option.textContent = `${note.solfege} ${note.id}`;
      option.selected = note.id === selectedId;
      this.els.allNoteSelect.append(option);
    }
  }

  setSelectedNote(note, comparison, currentState) {
    if (this.lastSelectedNoteId !== note.id) {
      this.els.selectedSolfege.textContent = note.solfege;
      this.els.selectedNoteId.textContent = note.id;
      this.els.noteBand.textContent = note.octaveBand;
      this.els.noteComment.textContent = note.comment;
      this.els.allNoteSelect.value = note.id;
      this.renderNoteButtons(note.id);
      this.updateLimitation(note);
      this.lastSelectedNoteId = note.id;
    }
    renderFingeringDiagram(this.els.diagramContainer, note, comparison, currentState);
  }

  updateLimitation(note) {
    const messages = [];
    if (note.id === "C4" || note.id === "D4") {
      messages.push("MVP 6손가락 판정에서는 C4와 D4의 차이를 구분할 수 없습니다.");
    }
    if (isReferenceOnly(note)) {
      messages.push("이 음은 트릴키/기즈모가 필요해 자동 채점 대신 도식 참고용으로 표시됩니다.");
    }

    this.els.noteLimitation.hidden = messages.length === 0;
    this.els.noteLimitation.textContent = messages.join(" ");
  }

  setCameraState({ cameraReady, cameraLabel, trackingLabel, loading }) {
    this.els.cameraStatus.textContent = cameraLabel;
    this.els.trackingStatus.textContent = trackingLabel;
    this.els.placeholder.classList.toggle("is-hidden", cameraReady);
    this.els.startCameraBtn.disabled = loading;
    this.els.startCameraBtn.textContent = cameraReady ? "카메라 실행 중" : loading ? "준비 중" : "카메라 시작";
  }

  setSwapState(enabled) {
    this.els.swapHandsBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
  }

  setCalibrationStatus(status) {
    this.els.calibrationTitle.textContent = status.title;
    this.els.calibrationText.textContent = status.text;
    this.els.calibrationProgress.style.width = `${Math.round((status.progress ?? 0) * 100)}%`;
  }

  renderFingerDebug(currentState = null, comparison = null) {
    this.els.fingerDebugGrid.innerHTML = "";

    for (const id of DETECTABLE_SIX) {
      const state = currentState?.fingers?.[id];
      const status = comparison?.statuses?.[id] ?? "pending";
      const chip = document.createElement("div");
      chip.className = `finger-chip ${statusClass(status)}`;
      const inferred = currentState?.perFinger?.[id]?.inferred;
      const valueText =
        state === null || state === undefined ? "대기" : `${inferred ? "추정 " : ""}${state ? "누름" : "뗌"}`;
      const confidence = currentState?.perFinger?.[id]?.confidence ?? 0;
      chip.innerHTML = `
        <strong>${escapeHtml(FINGER_LABELS_KO[id])}</strong>
        <span>${valueText} · ${Math.round(confidence * 100)}%</span>
      `;
      this.els.fingerDebugGrid.append(chip);
    }
  }

  updateRuntime({ fps, feedback, holdProgress, currentState, comparison }) {
    this.els.fpsLabel.textContent = `${Math.round(fps || 0)} fps`;
    this.renderFingerDebug(currentState, comparison);
    this.setFeedback(feedback);
    this.setHoldProgress(holdProgress);
  }

  setFeedback(feedback) {
    this.els.feedbackBadge.textContent = feedback.badge;
    this.els.feedbackBadge.className = `feedback-badge ${feedback.kind}`;
    this.els.feedbackText.textContent = feedback.text;

    if (this.voiceEnabled && feedback.text !== this.lastFeedbackText && feedback.kind !== "warn") {
      speak(feedback.text);
    }
    this.lastFeedbackText = feedback.text;
  }

  setHoldProgress(progress) {
    const pct = Math.round((progress || 0) * 100);
    this.els.holdProgress.style.width = `${pct}%`;
    this.els.holdLabel.textContent = `${pct}%`;
  }
}

function statusClass(status) {
  if (status === "ok") return "ok";
  if (status === "caution") return "caution";
  if (status === "press" || status === "lift") return "bad";
  return "pending";
}

function speak(text) {
  if (!("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ko-KR";
  utterance.rate = 1.02;
  window.speechSynthesis.speak(utterance);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
