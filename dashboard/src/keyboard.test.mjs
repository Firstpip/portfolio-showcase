// 폰 자판 맞춤 판단 시험 (2026-12-11) — package.json test
import { keyboardOpen, scrollDelta } from './keyboard.mjs';

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  ok ? pass++ : fail++;
  console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : `\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`}`);
};
eq('자판 없음', keyboardOpen(844, { height: 844, scale: 1 }), false);
eq('주소창 접힘 정도의 변화는 자판 아님', keyboardOpen(844, { height: 780, scale: 1 }), false);
eq('자판 뜸(아이폰: 보이는 영역만 줄어듦)', keyboardOpen(844, { height: 508, scale: 1 }), true);
eq('핀치 확대로 줄어든 것은 자판 아님', keyboardOpen(844, { height: 400, scale: 2 }), false);
eq('visualViewport 없는 브라우저', keyboardOpen(844, null), false);
const box = { top: 100, bottom: 500 };
eq('이미 보이면 그대로', scrollDelta({ top: 300, bottom: 340 }, box), 0);
eq('아래에 가려지면 그만큼 올림', scrollDelta({ top: 520, bottom: 560 }, box), 72);
eq('위로 넘치면 내림', scrollDelta({ top: 60, bottom: 100 }, box), -52);
eq('칸이 창보다 크면 칸 위가 보이게', scrollDelta({ top: 200, bottom: 900 }, box), 88);
console.log(`\n${pass} 통과 · ${fail} 실패`); if (fail) process.exit(1);
