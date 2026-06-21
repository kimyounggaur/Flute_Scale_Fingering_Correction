import { DETECTABLE_SIX, getFullKeys, RENDER_KEYS } from "./fingeringData.js";

const KEY_X = {
  BbT: 58,
  T: 104,
  L1: 174,
  L2: 230,
  L3: 286,
  Gs: 342,
  Dtr: 412,
  Dstr: 462,
  R1: 532,
  R2: 588,
  R3: 644,
  Eb: 700,
  Cs: 770,
  C: 826,
  Gz: 884,
};

const DETECTABLE_SET = new Set(DETECTABLE_SIX);

export function renderFingeringDiagram(container, note, comparison, currentState) {
  const fullKeys = getFullKeys(note);
  const keyMarkup = RENDER_KEYS.map((key) =>
    renderKey(key, fullKeys, comparison, currentState)
  ).join("");

  container.innerHTML = `
    <svg viewBox="0 0 940 260" role="img" aria-label="${escapeHtml(note.solfege)} ${escapeHtml(note.id)} 운지 도식">
      <defs>
        <filter id="softShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000000" flood-opacity="0.18"/>
        </filter>
      </defs>
      <rect x="0" y="0" width="940" height="260" rx="8" fill="#fbfaf6"/>
      <line x1="82" y1="92" x2="884" y2="92" stroke="#30343a" stroke-width="8" stroke-linecap="round"/>
      <line x1="116" y1="92" x2="116" y2="126" stroke="#30343a" stroke-width="5" stroke-linecap="round"/>
      <line x1="736" y1="92" x2="736" y2="126" stroke="#30343a" stroke-width="5" stroke-linecap="round"/>
      <text x="24" y="36" fill="#202327" font-size="18" font-weight="800">${escapeHtml(note.solfege)} ${escapeHtml(note.id)}</text>
      <text x="24" y="58" fill="#66706f" font-size="13">${escapeHtml(note.octaveBand)} · 신뢰도 ${Math.round(note.confidence * 100)}%</text>
      <text x="24" y="126" fill="#66706f" font-size="12">표준</text>
      <text x="24" y="178" fill="#66706f" font-size="12">내 손</text>
      ${keyMarkup}
      <g transform="translate(24 222)">
        <circle cx="0" cy="0" r="7" fill="#202327"/>
        <text x="14" y="4" fill="#66706f" font-size="12">누름</text>
        <circle cx="72" cy="0" r="7" fill="#fff" stroke="#202327" stroke-width="2"/>
        <text x="86" y="4" fill="#66706f" font-size="12">뗌</text>
        <circle cx="142" cy="0" r="7" fill="#fff" stroke="#1f8f55" stroke-width="4"/>
        <text x="156" y="4" fill="#66706f" font-size="12">맞음</text>
        <circle cx="212" cy="0" r="7" fill="#fff" stroke="#d89b16" stroke-width="4"/>
        <text x="226" y="4" fill="#66706f" font-size="12">자세</text>
        <circle cx="282" cy="0" r="7" fill="#fff" stroke="#c93535" stroke-width="4"/>
        <text x="296" y="4" fill="#66706f" font-size="12">교정</text>
      </g>
    </svg>
  `;
}

function renderKey(key, fullKeys, comparison, currentState) {
  const x = KEY_X[key.id];
  const y = key.id === "Dtr" || key.id === "Dstr" ? 64 : 92;
  const radius = key.id === "Dtr" || key.id === "Dstr" || key.id === "Gz" ? 15 : 19;
  const isAltGizmo = key.id === "Gz" && fullKeys.GzAlt;
  const closed = Boolean(fullKeys[key.id] || isAltGizmo);
  const isDetectable = DETECTABLE_SET.has(key.id);
  const status = isDetectable ? comparison?.statuses?.[key.id] ?? "pending" : "none";
  const statusColor = colorForStatus(status);
  const strokeWidth = isDetectable ? 5 : 2;
  const dash = isAltGizmo ? 'stroke-dasharray="5 4"' : "";
  const current = currentState?.fingers?.[key.id];
  const currentKnown = current === 0 || current === 1;
  const currentClosed = current === 1;
  const currentY = 162;

  return `
    <g>
      <title>${escapeHtml(key.desc)}: ${closed ? "누름" : "뗌"}</title>
      <circle
        cx="${x}"
        cy="${y}"
        r="${radius}"
        fill="${closed ? "#202327" : "#ffffff"}"
        stroke="${isDetectable ? statusColor : "#202327"}"
        stroke-width="${strokeWidth}"
        ${dash}
        filter="url(#softShadow)"
      />
      <text x="${x}" y="${y + radius + 22}" text-anchor="middle" fill="#202327" font-size="12" font-weight="800">
        ${escapeHtml(key.label)}
      </text>
      ${
        isDetectable
          ? `
        <circle
          cx="${x}"
          cy="${currentY}"
          r="11"
          fill="${currentKnown ? (currentClosed ? "#202327" : "#ffffff") : "#f3f3f3"}"
          stroke="${statusColor}"
          stroke-width="4"
        />
        <text x="${x}" y="${currentY + 31}" text-anchor="middle" fill="#66706f" font-size="11">
          ${currentKnown ? (currentClosed ? "누름" : "뗌") : "대기"}
        </text>
      `
          : ""
      }
    </g>
  `;
}

function colorForStatus(status) {
  if (status === "ok") return "#1f8f55";
  if (status === "caution") return "#d89b16";
  if (status === "press" || status === "lift") return "#c93535";
  if (status === "pending") return "#899099";
  return "#202327";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
