// 비속어 필터 단위 테스트: node test/filter.mjs  (막혀야 하는 것 / 통과해야 하는 것 / 가리기)
import { findBadWord, maskBadWords } from "../src/filter.js";
let pass = 0, fail = 0;
const cfg = { enabled: true, action: "block", extraWords: [], allowWords: [] };
const must = ["시발", "씨발", "시 발", "시.발", "시1발", "씨이발", "시이발", "씨빨", "씨바", "씨팔놈", "tlqkf", "sibal", "ㅅㅂ", "ㅂㅅ", "병1신", "병 신", "븅신", "지랄", "ㅈㄹ", "존나 웃겨", "좆같네", "개새끼", "개 새 끼", "미친놈", "미친새끼", "닥쳐", "느금마", "fuck", "f u c k", "f*ck", "fuuuck", "FUCK you", "sh1t", "b1tch", "ｆｕｃｋ", "bitching", "한남충", "김치녀", "씨8", "18놈", "너 진짜 시발 뭐냐", "ㅋㅋ 시.발 ㅋㅋ"];
const okay = ["신제품 출시 발표", "출시발표 내일", "시발점 역", "이번 시발역은", "졸라맨 그려줘", "허리띠를 졸라매다", "scunthorpe", "this hit song", "passion", "assistant", "classic", "cockpit", "Dickens", "한국어", "안녕하세요", "오늘 날씨 어때", "병신년 새해", "닥쳐올 미래", "대개 새로운 방법", "강아지 새끼 고양이", "시바견 사진", "shiitake mushroom", "10 20", "고양이가 귀여워", "맛있는 점심 추천해줘", "2018년에 있었던 일"];
for (const t of must) { if (findBadWord(t, cfg)) pass++; else { fail++; console.log("❌ 막혀야 함:", JSON.stringify(t)); } }
for (const t of okay) { const b = findBadWord(t, cfg); if (!b) pass++; else { fail++; console.log("❌ 통과해야 함:", JSON.stringify(t), "→", b); } }
// 끄면 아무것도 안 막음
if (!findBadWord("시발", { ...cfg, enabled: false })) pass++; else { fail++; console.log("❌ 꺼짐"); }
// 허용 단어
if (!findBadWord("졸라 좋아", { ...cfg, allowWords: ["졸라"] })) pass++; else { fail++; console.log("❌ 허용 단어"); }
// 추가 금지어
if (findBadWord("바나나킥 줘", { ...cfg, extraWords: ["바나나킥"] })) pass++; else { fail++; console.log("❌ 추가 금지어"); }
// 가리기
const eq = (a, b, n) => { if (a === b) pass++; else { fail++; console.log("❌ 가리기", n, JSON.stringify(a), "≠", JSON.stringify(b)); } };
eq(maskBadWords("이 시발 뭐야", cfg), "이 ** 뭐야", "기본");
eq(maskBadWords("시 발 놈", cfg), "* * 놈", "띄어쓰기");
eq(maskBadWords("신제품 출시 발표", cfg), "신제품 출시 발표", "정상 문장은 그대로");
eq(maskBadWords("fuck this", cfg), "**** this", "영어");
eq(maskBadWords("안녕하세요", cfg), "안녕하세요", "깨끗한 글");
console.log(`필터 테스트 통과 ${pass} / 실패 ${fail}`);
process.exit(fail ? 1 : 0);
