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
