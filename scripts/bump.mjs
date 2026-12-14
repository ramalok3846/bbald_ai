// 버전 올리기: node scripts/bump.mjs [patch|minor|major|X.Y.Z]   (기본 patch, X.Y.Z 는 그 버전으로 바로 지정)
// - src/version.js, package.json 의 버전을 올리고
// - public/*.html 의 캐시 갱신용 ?v=... 값도 새 버전으로 맞춘다 (브라우저가 새 파일을 받게).
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vfile = join(root, "src/version.js");
const src = readFileSync(vfile, "utf8");
const m = /APP_VERSION = "(\d+)\.(\d+)\.(\d+)"/.exec(src);
if (!m) { console.error("src/version.js 에서 버전을 찾지 못했어요"); process.exit(1); }
let [maj, min, pat] = m.slice(1).map(Number);
const kind = process.argv[2] || "patch";
if (/^\d+\.\d+\.\d+$/.test(kind)) [maj, min, pat] = kind.split(".").map(Number);
else if (kind === "major") { maj++; min = 0; pat = 0; } else if (kind === "minor") { min++; pat = 0; } else pat++;
const next = `${maj}.${min}.${pat}`;

writeFileSync(vfile, src.replace(/APP_VERSION = "[^"]+"/, `APP_VERSION = "${next}"`));

const pkgFile = join(root, "package.json");
const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
pkg.version = next;
writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + "\n");

// package-lock.json 의 앱 버전도 같이 맞춘다
try {
  const lockFile = join(root, "package-lock.json");
  const lock = JSON.parse(readFileSync(lockFile, "utf8"));
  lock.version = next;
  if (lock.packages && lock.packages[""]) lock.packages[""].version = next;
  writeFileSync(lockFile, JSON.stringify(lock, null, 2) + "\n");
} catch {}

const pub = join(root, "public");
for (const f of readdirSync(pub).filter((x) => x.endsWith(".html"))) {
  const p = join(pub, f);
  const t = readFileSync(p, "utf8");
  const u = t.replace(/\?v=[0-9][0-9.]*/g, `?v=${next}`);
  if (u !== t) writeFileSync(p, u);
}
console.log(`버전 ${m[1]}.${m[2]}.${m[3]} → ${next}`);
