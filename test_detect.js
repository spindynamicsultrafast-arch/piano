// 마이크 음 검출기 자가 점검: node test_detect.js
const fs = require('fs'), assert = require('assert');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const detect = new Function(html.match(/\/\*detect-start\*\/([\s\S]*?)\/\*detect-end\*\//)[1] + 'return detect;')();

const SR = 48000, N = 2048;
// 피아노 비슷한 음: 기본음 + 배음 3개 (2배음을 기본음보다 세게 해서 옥타브 오검출 유도)
const tone = (f, noise = 0) => Float32Array.from({ length: N }, (_, i) => {
  const p = 2 * Math.PI * f * i / SR;
  return 0.3 * Math.sin(p) + 0.35 * Math.sin(2 * p + 1) + 0.15 * Math.sin(3 * p + 2) + 0.1 * Math.sin(4 * p)
    + noise * (Math.random() - 0.5);
});
const midi = f => Math.round(69 + 12 * Math.log2(f / 440));

for (let m = 48; m <= 84; m++) {               // 건반 전 범위 C3~C6
  const f = 440 * 2 ** ((m - 69) / 12);
  for (const noise of [0, 0.1]) {
    const got = detect(tone(f, noise), SR);
    assert(got && midi(got) === m, `midi ${m} noise ${noise}: got ${got && midi(got)}`);
  }
}
assert.strictEqual(detect(Float32Array.from({ length: N }, () => Math.random() - 0.5), SR), null, '잡음은 null');
console.log('detect OK: C3~C6 37음 x 2, 잡음 거부');

// 곡 목록 점검: 박자 합계가 예상과 같고 모든 음이 건반 범위(C3~C6) 안인지
const songSrc = html.match(/\/\*songs-start\*\/([\s\S]*?)\/\*songs-end\*\//)[1];
const SONG_DATA = new Function(songSrc + 'return SONG_DATA;')();
const beatsOf = s => s.trim().split(/\s+/).filter(t => t !== '|').reduce((a, t) => a + +(t.split(':')[1] ?? 1), 0);
const EXPECT = { '비야 비야 (솔·미 노래)': 16, '달빛 아래': 64, '종달새': 16, '성자의 행진': 64, '맥도날드 아저씨 농장': 64,
  '핫 크로스 번': 16, '비행기': 32, '작은 별': 48, '나비야': 64, '똑같아요': 48, '주먹 쥐고': 16,
  '자고 있니 (프레르 자크)': 32, '런던 다리': 32, '뻐꾸기': 36, '노를 저어라': 24, '열 꼬마 인디언': 32,
  '거미가 줄을 타고': 48.5, '양키 두들': 16, '생일 축하합니다': 24, '클레멘타인': 24, '오 수재너': 65, '징글벨': 64,
  '크리스마스를 축하해요': 24, '기쁘다 구주 오셨네': 76, '고요한 밤 거룩한 밤': 72, '환희의 송가': 64 };
const parseSong = new Function(songSrc + 'return SONGS;')();
assert.strictEqual(SONG_DATA.length, Object.keys(EXPECT).length, '곡 수');
for (const [name, , s] of SONG_DATA) {
  assert.strictEqual(beatsOf(s), EXPECT[name], `${name}: 박자 ${beatsOf(s)} != ${EXPECT[name]}`);
  for (const n of parseSong[name]) assert(n.m >= 48 && n.m <= 84 && n.d > 0, `${name}: 범위 밖 음 ${n.m}`);
}
console.log(`songs OK: ${SONG_DATA.length}곡 박자·음역 확인`);

// 계이름 입력 변환 점검
const fromSolfege = new Function(songSrc + 'return fromSolfege;')();
assert.strictEqual(fromSolfege('도도솔솔 라라솔-'), 'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2');
assert.strictEqual(fromSolfege("솔,/ 도'# 쉼- 미/-"), "G3:0.5 C#5:1 R:2 E4:1.5", '옥타브·반박·쉼표');
assert.strictEqual(fromSolfege('abc 123'), '', '계이름 없으면 빈 문자열');
assert.strictEqual(fromSolfege("솔':0.75 솔':0.25 미#:1.5"), "G5:0.75 G5:0.25 E#4:1.5", '박자 숫자 지정');
console.log('solfege OK');
