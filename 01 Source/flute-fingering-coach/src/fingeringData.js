/**
 * fingeringData.js
 * ---------------------------------------------------------------------------
 * 플룻 운지 교정 웹앱 - 최종 권위 운지 데이터셋 (37음, C4~C7)
 *
 * 출처: 01 Source 운지 차트 (closed-G#, 현대 Boehm C 플룻, B-foot 가정)
 *       backbone 차트(ChatGPT, "Modern Boehm-system C Flute, closed G#",
 *       Woodwind Fingering Guide/flutetunes/Yamaha 교차검증 명시)를 권위 기준으로,
 *       Gemini/Claude 차트 + 독립 전문가 도출 2건 + 음별 적대적 검증(다수결)을
 *       대조하여 재조정함.
 *
 * 표기 규칙:
 *   - 각 손가락 상태: 1 = 누름(closed/down), 0 = 뗌(open/up)
 *   - LP(G#): 본 차트는 '클로즈드 G# 메커니즘'에서 새끼손가락이 거의 항상
 *     눌려 있다는 점과 별개로, 차트 관례상 'G# 레버를 별도로 동작'하는 음
 *     (G#/Ab 계열)에서만 LP=1로 표기한다. 따라서 LP=0은 "G# 레버를 추가로
 *     누르지 않음"을 의미하며, 물리적 새끼손가락 위치와는 다를 수 있다.
 *   - RP(Eb): 오른손 새끼손가락(Eb/D# 키 및 풋 키). 저음 C/C#는 풋 키 동작.
 *
 * !! 경고 (MVP) !!
 *   webcam MVP는 6개 손가락(L1,L2,L3,R1,R2,R3)만 감지한다.
 *   이 때문에 C4 와 D4 는 6지 패턴이 (1,1,1,1,1,1) 로 완전히 동일하다.
 *   엄지(TH)/새끼(LP,RP)/풋키 차이만 있으므로, MVP에서는 음높이/문맥 또는
 *   추가 센서 없이 C4와 D4를 구분할 수 없다. UI에서 반드시 안내할 것.
 *
 * 고음역(C6~C7)은 Woodwind Fingering Guide(wfg.woodwind.org) 기본 차트와 표기를
 * 한 음씩 대조해 전부 일치 확인함(confidence 0.96~0.98). 단 A#6/B6는 트릴키(Dtr/D#tr),
 * C7은 B-풋 기즈모를 쓰므로 9지 손가락 모델로는 완전 표현 불가 → 도식/데이터에 별도 표기.
 * ---------------------------------------------------------------------------
 */

export const FINGER_IDS = ["TH", "L1", "L2", "L3", "LP", "R1", "R2", "R3", "RP"];

export const FINGER_LABELS_KO = {
  TH: "왼손 엄지",
  L1: "왼손 검지",
  L2: "왼손 중지",
  L3: "왼손 약지",
  LP: "왼손 새끼(G#)",
  R1: "오른손 검지",
  R2: "오른손 중지",
  R3: "오른손 약지",
  RP: "오른손 새끼(Eb)",
};

/** webcam MVP에서 실제로 감지 가능한 6개 손가락 부분집합 */
export const DETECTABLE_SIX = ["L1", "L2", "L3", "R1", "R2", "R3"];

/**
 * NOTES: 37음 운지 데이터 (한 줄에 한 음)
 * fingers 값 1=누름, 0=뗌
 */
export const NOTES = [
  { id: "C4",  solfege: "도",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:1, R3:1, RP:1 }, footC:1, footCs:1, thumbBb:false, confidence:0.98, comment:"저음 도. 풋 C/C# 닫힘. MVP 6지가 D4와 동일." },
  { id: "C#4", solfege: "도#", octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:1, R3:1, RP:1 }, footC:0, footCs:1, thumbBb:false, confidence:0.97, comment:"저음 도#. 풋 C# 키로 RP=1." },
  { id: "D4",  solfege: "레",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:1, R3:1, RP:0 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"Eb/풋키 없음, RP=0. MVP 6지가 C4와 동일." },
  { id: "D#4", solfege: "레#", octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:1, R3:1, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"Eb(D#)키 누름, RP=1." },
  { id: "E4",  solfege: "미",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:1, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"R3 개방, Eb 유지." },
  { id: "F4",  solfege: "파",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"표준 F4. Eb 유지." },
  { id: "F#4", solfege: "파#", octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:0, R2:0, R3:1, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"F#은 R3(약지) 링키. Eb 유지." },
  { id: "G4",  solfege: "솔",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"Eb 유지." },
  { id: "G#4", solfege: "솔#", octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:1, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"클로즈드 G#: LP(G# 레버) 추가." },
  { id: "A4",  solfege: "라",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:1, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"Eb 유지." },
  { id: "A#4", solfege: "라#", octaveBand: "저음역", fingers: { TH:1, L1:1, L2:0, L3:0, LP:0, R1:1, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.96, comment:"기본 원앤원(L1+R1). 대체: Bb 엄지레버." },
  { id: "B4",  solfege: "시",  octaveBand: "저음역", fingers: { TH:1, L1:1, L2:0, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"엄지 B. Eb 유지." },
  { id: "C5",  solfege: "도",  octaveBand: "중음역", fingers: { TH:0, L1:1, L2:0, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"엄지 OFF, L1만, Eb 유지." },
  { id: "C#5", solfege: "도#", octaveBand: "중음역", fingers: { TH:0, L1:0, L2:0, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.95, comment:"전체 개방+Eb. 일부 차트는 Eb 없이 운지(RP=0)." },
  { id: "D5",  solfege: "레",  octaveBand: "중음역", fingers: { TH:1, L1:0, L2:1, L3:1, LP:0, R1:1, R2:1, R3:1, RP:0 }, footC:0, footCs:0, thumbBb:false, confidence:0.96, comment:"L1 벤트, 여기엔 Eb 없음(RP=0)." },
  { id: "D#5", solfege: "레#", octaveBand: "중음역", fingers: { TH:1, L1:0, L2:1, L3:1, LP:0, R1:1, R2:1, R3:1, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.96, comment:"L1 벤트, Eb 유지(RP=1)." },
  { id: "E5",  solfege: "미",  octaveBand: "중음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:1, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"E4와 동일. Eb 유지." },
  { id: "F5",  solfege: "파",  octaveBand: "중음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:1, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"F4와 동일. Eb 유지." },
  { id: "F#5", solfege: "파#", octaveBand: "중음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:0, R2:0, R3:1, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"F#은 R3. Eb 유지." },
  { id: "G5",  solfege: "솔",  octaveBand: "중음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"G4와 동일. Eb 유지." },
  { id: "G#5", solfege: "솔#", octaveBand: "중음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:1, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"클로즈드 G#: LP 추가." },
  { id: "A5",  solfege: "라",  octaveBand: "중음역", fingers: { TH:1, L1:1, L2:1, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"A4와 동일. Eb 유지." },
  { id: "A#5", solfege: "라#", octaveBand: "중음역", fingers: { TH:1, L1:1, L2:0, L3:0, LP:0, R1:1, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.96, comment:"기본 원앤원(L1+R1). 대체: Bb 엄지레버." },
  { id: "B5",  solfege: "시",  octaveBand: "중음역", fingers: { TH:1, L1:1, L2:0, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"엄지 B. Eb 유지." },
  { id: "C6",  solfege: "도",  octaveBand: "고음역", fingers: { TH:0, L1:1, L2:0, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"엄지 OFF, L1, Eb. WFG 확인(1--|---Eb): Eb 누름 확정(검증자 RP=0 주장은 오류)." },
  { id: "C#6", solfege: "도#", octaveBand: "고음역", fingers: { TH:0, L1:0, L2:0, L3:0, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"전체 개방+Eb. WFG 확인(---|---Eb)." },
  { id: "D6",  solfege: "레",  octaveBand: "고음역", fingers: { TH:1, L1:0, L2:1, L3:1, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"L1 벤트, 오른손 OFF, Eb. WFG 확인(T -23|---Eb)." },
  { id: "D#6", solfege: "레#", octaveBand: "고음역", fingers: { TH:1, L1:1, L2:1, L3:1, LP:1, R1:1, R2:1, R3:1, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"풀 운지+G#+Eb. WFG 확인(T 123G#|123Eb)." },
  { id: "E6",  solfege: "미",  octaveBand: "고음역", fingers: { TH:1, L1:1, L2:1, L3:0, LP:0, R1:1, R2:1, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"L3 개방 벤트. WFG 확인(T 12-|12-Eb)." },
  { id: "F6",  solfege: "파",  octaveBand: "고음역", fingers: { TH:1, L1:1, L2:0, L3:1, LP:0, R1:1, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"L2 개방 벤트. WFG 확인(T 1-3|1--Eb)." },
  { id: "F#6", solfege: "파#", octaveBand: "고음역", fingers: { TH:1, L1:1, L2:0, L3:1, LP:0, R1:0, R2:0, R3:1, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"L2 벤트, R3. WFG 확인(B 1-3|--3Eb)." },
  { id: "G6",  solfege: "솔",  octaveBand: "고음역", fingers: { TH:0, L1:1, L2:1, L3:1, LP:0, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.98, comment:"엄지 OFF 벤트. WFG 확인(123|---Eb)." },
  { id: "G#6", solfege: "솔#", octaveBand: "고음역", fingers: { TH:0, L1:0, L2:1, L3:1, LP:1, R1:0, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"엄지 OFF, L1 개방, G#. WFG 확인(-23G#|---Eb)." },
  { id: "A6",  solfege: "라",  octaveBand: "고음역", fingers: { TH:1, L1:0, L2:1, L3:0, LP:0, R1:1, R2:0, R3:0, RP:1 }, footC:0, footCs:0, thumbBb:false, confidence:0.97, comment:"엄지+L2+R1+Eb. WFG 확인(T -2-|1--Eb)." },
  { id: "A#6", solfege: "라#", octaveBand: "고음역", fingers: { TH:1, L1:0, L2:0, L3:0, LP:0, R1:1, R2:0, R3:0, RP:0 }, footC:0, footCs:0, thumbBb:false, trillD:1, confidence:0.96, comment:"WFG 확인(T ---|1D--): R1 + D 트릴키(trillD). Eb 없음. 9지 모델 표현 불가→도식에 트릴키 표기." },
  { id: "B6",  solfege: "시",  octaveBand: "고음역", fingers: { TH:1, L1:1, L2:0, L3:1, LP:0, R1:0, R2:0, R3:0, RP:0 }, footC:0, footCs:0, thumbBb:false, trillDs:1, confidence:0.96, comment:"WFG 확인(B 1-3|--D#-): L1+L3 + D# 트릴키(trillDs). Eb 없음. 9지 표현 불가." },
  { id: "C7",  solfege: "도",  octaveBand: "고음역", fingers: { TH:0, L1:1, L2:1, L3:1, LP:1, R1:1, R2:0, R3:0, RP:0 }, footC:0, footCs:0, thumbBb:false, gizmoAlt:1, confidence:0.96, comment:"WFG 확인(123G#|1--): 엄지 OFF, L123+G#+R1. B-풋은 기즈모(gizmoAlt) 추가, C-풋은 그대로." },
];

/**
 * 도식 렌더용 확장 키 목록 (좌→우 순서). 9지 + 엄지터치(B/Bb) + 트릴키 + 풋키 + 기즈모.
 * 01 Source 차트와 동일한 키 구성으로, 시각 검증 페이지가 이 순서로 그린다.
 */
export const RENDER_KEYS = [
  { id: "BbT",  label: "Bb", desc: "엄지 Bb 레버" },
  { id: "T",    label: "T",  desc: "엄지 B" },
  { id: "L1",   label: "1",  desc: "왼손 검지" },
  { id: "L2",   label: "2",  desc: "왼손 중지" },
  { id: "L3",   label: "3",  desc: "왼손 약지" },
  { id: "Gs",   label: "G#", desc: "왼손 새끼 G# 레버" },
  { id: "Dtr",  label: "Dtr",  desc: "D 트릴키 (오른손 검지측)" },
  { id: "Dstr", label: "D#tr", desc: "D# 트릴키" },
  { id: "R1",   label: "4",  desc: "오른손 검지" },
  { id: "R2",   label: "5",  desc: "오른손 중지" },
  { id: "R3",   label: "6",  desc: "오른손 약지" },
  { id: "Eb",   label: "Eb", desc: "오른손 새끼 Eb/D# 키" },
  { id: "Cs",   label: "C#", desc: "풋 조인트 저음 C# 키" },
  { id: "C",    label: "C",  desc: "풋 조인트 저음 C 키" },
  { id: "Gz",   label: "Gz", desc: "B-풋 기즈모(기본 운지)" },
];

/**
 * 도식 렌더용 전체 키 상태(확장 모델). 각 값 1=닫힘(채움)/0=열림.
 * - Eb 는 RP(오른손 새끼)가 눌렸고 풋 C/C#가 아닐 때로 유도.
 * - GzAlt 는 '대체 운지에서만 추가'(기본 운지엔 없음) → 점선 등으로 구분 표시 권장.
 */
export function getFullKeys(note) {
  const f = note.fingers;
  return {
    BbT: note.thumbBb && f.TH ? 1 : 0,
    T: !note.thumbBb && f.TH ? 1 : 0,
    L1: f.L1, L2: f.L2, L3: f.L3,
    Gs: f.LP,
    Dtr: note.trillD || 0,
    Dstr: note.trillDs || 0,
    R1: f.R1, R2: f.R2, R3: f.R3,
    Eb: f.RP && !note.footC && !note.footCs ? 1 : 0,
    Cs: note.footCs || 0,
    C: note.footC || 0,
    Gz: note.gizmo || 0,
    GzAlt: note.gizmoAlt || 0,
  };
}

/** id로 음 객체를 조회. 없으면 undefined */
export function getNote(id) {
  return NOTES.find((n) => n.id === id);
}

/**
 * MVP 6지 벡터 [L1, L2, L3, R1, R2, R3] 반환.
 * note 인자는 NOTES 항목 또는 { fingers } 형태 객체.
 */
export function getSixVector(note) {
  const f = note && note.fingers ? note.fingers : note;
  return [f.L1, f.L2, f.L3, f.R1, f.R2, f.R3];
}

export default { FINGER_IDS, FINGER_LABELS_KO, DETECTABLE_SIX, RENDER_KEYS, NOTES, getNote, getSixVector, getFullKeys };
