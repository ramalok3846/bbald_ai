// 욕설·비속어 필터.
//   금지어 = 기본 목록 + 관리자가 더한 단어(extraWords), 허용 = 관리자가 푼 단어/문구(allowWords) + 내장 안전 문구.
//
// 예전 방식은 "공백·특수문자를 전부 지운 문장에서 금지어를 찾는" 것이라
//   - 정상 문장이 걸렸다:  "신제품 출시 발표"(→ 출시발표 → 시발), "scunthorpe", "this hit song", "졸라맨", "시발역"
//   - 우회는 통과했다:      "씨이발", "시1발", "씨바", "tlqkf"(한영키), "ｆｕｃｋ"(전각), "병1신"
// 이제는 ① 글자를 정규화(NFKC·소문자·장식 제거)해 후보를 만들고 ② 찾은 위치를 원문으로 되돌려
// 단어 경계를 검사해서 거른다. ("출시 발표"처럼 두 낱말에 걸친 건 안 막고, "시 발"처럼 한 글자씩 띄운 건 막는다.)

const BASE_WORDS = [
  // 욕설 (한글)
  "시발", "씨발", "시팔", "씨팔", "씨바", "씨빠", "씨빨", "씨뱔", "씨파", "시빨", "시뱔", "시파", "씨벌", "시벌", "씨부랄", "시부랄", "씨부럴", "시부럴",
  "ㅅㅂ", "ㅆㅂ", "ㅅㅃ", "ㅆㅃ", "ㅅㅂㄹㅁ",
  "병신", "븅신", "빙신", "ㅂㅅ", "병쉰", "지랄", "ㅈㄹ", "염병", "옘병",
  "좆", "좇같", "존나", "졸라", "ㅈㄴ", "ㅈ같",
  "개새끼", "개새", "개쉐", "새끼야", "쌔끼", "색히", "ㄱㅅㄲ", "ㅅㄲ", "썅", "씹새", "씹할", "씹년", "개년", "쌍년", "쌍놈", "미친놈", "미친년", "미친새끼", "또라이",
  "닥쳐", "꺼져라", "엿먹", "느금", "니애미", "니엄마", "너네엄마", "애미뒤", "패드립", "섹스", "야동", "ㅗ",
  // 비하 표현
  "한남충", "김치녀", "맘충", "틀딱", "일베충",
  "씨8", "시8", "18놈", "18새끼",
  // 영어
  "fuck", "fck", "fuk", "shit", "bitch", "asshole", "dick", "cunt", "bastard", "motherfucker", "whore", "slut",
  // 한영키·로마자 우회 ("시발"을 영문 자판으로 치면 tlqkf)
  "tlqkf", "sibal", "ssibal", "qudtls", "wlfkf", "gaesaekki", "ssibar",
];

// 정상적으로 쓰이는 말이라 걸리면 안 되는 문구 (이 안에 들어 있는 건 건너뜀)
const SAFE_PHRASES = [
  "시발점", "시발역", "시발지", "시발택시", "출시발", "시발하", "시발전",
  "졸라맨", "졸라매", "병신년", "지랄탄", "닥쳐올", "존나", "scunthorpe", "shiitake", "shitake",
].filter((p) => p !== "존나"); // "존나"는 일부러 막는다 (안전 문구에서 제외)

const HANGUL = /[가-힣]/;
const LATIN = /[a-z]/;
const SEP = /[\s​-‏⁠﻿._\-~`'"!@#$%^&*()+=\[\]{}|\\/:;,<>?·ㆍ•…※★☆♡♥]/; // 글자 사이 장식(공백 포함)

const hasHangul = (w) => /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(w);

// 한 글자를 정규화한다 (전각→반각, 소문자). 결과는 0~몇 글자.
function normChar(ch) {
  let n = ch.normalize("NFKC").toLowerCase();
  // 같은 모양 키릴/그리스 글자 → 라틴 (가장 흔한 우회만)
  n = n.replace(/[а]/g, "a").replace(/[е]/g, "e").replace(/[о]/g, "o").replace(/[р]/g, "p").replace(/[с]/g, "c").replace(/[х]/g, "x").replace(/[і]/g, "i");
  return n;
}

// 원문 → 검사용 글자열 + 각 글자가 원문 몇 번째 글자에서 왔는지(map)
function compact(src, { leet }) {
  const chars = [];
  const map = [];
  const LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i", "|": "i" };
  const arr = [...src];
  for (let i = 0; i < arr.length; i++) {
    let n = normChar(arr[i]);
    if (leet && n.length === 1 && LEET[n] && (leet === "all" || true)) n = LEET[n];
    for (const c of n) {
      if (SEP.test(c) && !(leet && LEET[c])) continue;
      chars.push(c);
      map.push(i);
    }
  }
  return { chars, map };
}

// 같은 글자가 3번 이상 이어지면 1개로 (fuuuck → fuck). 2번까지는 그대로 둔다 (ass, ssibal 같은 정상 철자).
function squeeze({ chars, map }) {
  const oc = [], om = [];
  let i = 0;
  while (i < chars.length) {
    let j = i;
    while (j < chars.length && chars[j] === chars[i]) j++;
    const run = j - i;
    if (run >= 3) { oc.push(chars[i]); om.push(map[i]); } else for (let k = i; k < j; k++) { oc.push(chars[k]); om.push(map[k]); }
    i = j;
  }
  return { chars: oc, map: om };
}

// 한글 낱말 사이에 끼워 넣은 숫자·기호·모음 장식 제거 ("병1신", "시1발", "씨ㅣ발")
function stripFillers({ chars, map }) {
  const oc = [], om = [];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const filler = /[0-9ㅣㅡ|]/.test(c);
    if (filler && i > 0 && i < chars.length - 1 && HANGUL.test(chars[i - 1]) && HANGUL.test(chars[i + 1])) continue;
    oc.push(c); om.push(map[i]);
  }
  return { chars: oc, map: om };
}

// "씨이발", "시이이발": ㅣ 모음으로 끝나는 글자(시·씨·지…) 바로 뒤의 "이"를 장식으로 보고 한 번 더 시도
function stripVowelFill({ chars, map }) {
  const oc = [], om = [];
  const endsWithI = (c) => { const code = c.charCodeAt(0) - 0xac00; return code >= 0 && code < 11172 && code % 28 === 0 && Math.floor((code % 588) / 28) === 20; };
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === "이" && i > 0 && endsWithI(chars[i - 1]) && i < chars.length - 1 && HANGUL.test(chars[i + 1])) continue;
    oc.push(chars[i]); om.push(map[i]);
  }
  return { chars: oc, map: om };
}

function variants(src) {
  const base = squeeze(compact(src, { leet: false }));
  const leet = squeeze(compact(src, { leet: true }));
  const fill = squeeze(stripFillers(compact(src, { leet: false })));
  const vowel = stripVowelFill(base);
  return [base, leet, fill, vowel, stripVowelFill(fill)];
}

function normWord(w) {
  return [...String(w || "")].map(normChar).join("").split("").filter((c) => !SEP.test(c)).join("");
}

function wordLists(cfg) {
  const allow = new Set((cfg.allowWords || []).map(normWord).filter(Boolean));
  const orig = new Map(); // 정규화한 글자 → 처음 적힌 모양 (관리자 화면에 보여줄 때 사용)
  for (const w of [...BASE_WORDS, ...(cfg.extraWords || [])]) { const n = normWord(w); if (n && !orig.has(n)) orig.set(n, String(w).trim()); }
  const words = [...orig.keys()].filter((w) => !allow.has(w));
  const safe = [...new Set([...SAFE_PHRASES, ...(cfg.allowWords || [])].map(normWord).filter(Boolean))];
  return { words, safe, orig };
}

// 원문에서 [from, to] 범위가 두 낱말에 걸쳐 있는지: 공백 양옆이 모두 2글자 이상이면 "다른 낱말끼리 우연히 이어진 것"
function spansTwoWords(src, from, to) {
  const arr = [...src];
  const isSp = (c) => /\s/.test(c);
  for (let i = from; i <= to; i++) {
    if (!isSp(arr[i])) continue;
    let l = i - 1, ll = 0; while (l >= 0 && !isSp(arr[l])) { ll++; l--; }
    let r = i + 1, rr = 0; while (r < arr.length && !isSp(arr[r])) { rr++; r++; }
    // 앞/뒤 낱말이 둘 다 2글자 이상이면 별개 낱말
    if (ll >= 2 && rr >= 2) return true;
    // 공백이 여러 칸이면 우회가 아니라 그냥 띄어 쓴 것
    if (isSp(arr[i + 1] ?? "x")) return true;
  }
  return false;
}

// 영어 단어는 더 긴 영어 단어의 일부면 안 걸린다 (scunthorpe, dickens, "this hit"). 어미 s/ing/ed 등은 허용.
function latinBoundaryOk(src, from, to) {
  const arr = [...src];
  const prev = arr[from - 1];
  if (prev && /[a-z]/i.test(normChar(prev))) return false;
  const rest = arr.slice(to + 1).join("");
  const next = arr[to + 1];
  if (next && /[a-z]/i.test(normChar(next))) {
    return /^(s|es|ed|er|ers|ing|in|y|ie|ies)(?![a-z])/i.test(rest);
  }
  return true;
}

// 모든 걸린 위치: [{ word, from, to, idx:Set(원문 위치) }]
function scan(text, cfg) {
  const src = String(text || "");
  if (!src.trim()) return [];
  const { words, safe, orig } = wordLists(cfg);
  const hits = [];
  for (const v of variants(src)) {
    const s = v.chars.join("");
    if (!s) continue;
    // 안전 문구가 차지한 구간
    const safeSpans = [];
    for (const p of safe) { let f = 0; for (;;) { const a = s.indexOf(p, f); if (a < 0) break; safeSpans.push([a, a + p.length]); f = a + 1; } }
    for (const w of words) {
      let f = 0;
      for (;;) {
        const a = s.indexOf(w, f);
        if (a < 0) break;
        f = a + 1;
        const b = a + w.length;
        if (safeSpans.some(([x, y]) => a >= x && b <= y)) continue;
        const from = v.map[a], to = v.map[b - 1];
        if (spansTwoWords(src, from, to)) continue;
        if (LATIN.test(w[0]) && !hasHangul(w) && !latinBoundaryOk(src, from, to)) continue;
        const idx = new Set(); for (let k = a; k < b; k++) idx.add(v.map[k]);
        hits.push({ word: orig.get(w) || w, from, to, idx });
      }
    }
  }
  return hits;
}

// 정규화(공백·장식 제거) — 예전 이름 호환용
export function normalizeForFilter(text) {
  return compact(String(text || ""), { leet: false }).chars.join("");
}

// 걸리는 단어를 돌려준다 (없으면 null)
export function findBadWord(text, filterCfg) {
  if (!filterCfg?.enabled) return null;
  const hits = scan(text, filterCfg);
  return hits.length ? hits[0].word : null;
}

// 원문에서 금지어를 ***로 가린다 (띄어쓰기 우회까지 잡으려고 글자 단위로 대응시켜 가린다).
export function maskBadWords(text, filterCfg) {
  if (!filterCfg?.enabled) return text;
  const src = String(text || "");
  const hits = scan(src, filterCfg);
  if (!hits.length) return src;
  const hide = new Set();
  for (const h of hits) for (const i of h.idx) hide.add(i);
  return [...src].map((ch, i) => (hide.has(i) && !/\s/.test(ch) ? "*" : ch)).join("");
}
