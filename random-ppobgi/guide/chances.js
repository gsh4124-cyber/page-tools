(() => {
  const participants = document.getElementById('chance-n');
  const draws = document.getElementById('chance-k');
  const result = document.getElementById('chance-result');
  const percent = value => value.toLocaleString('ko-KR', {style: 'percent', maximumFractionDigits: 4});
  function compare() {
    const n = participants.valueAsNumber;
    const k = draws.valueAsNumber;
    if (!participants.validity.valid || !draws.validity.valid || k > n) {
      result.textContent = '인원은 1~1,000,000명, 횟수는 인원 이하의 양의 정수로 입력하세요.';
      return;
    }
    const withReplacement = -Math.expm1(k * Math.log1p(-1 / n));
    result.textContent = '당첨자 제외  ' + percent(k / n) +
      '\n전체에서 다시 뽑기  ' + percent(withReplacement) +
      '\n한 번 이상 받을 확률 차이  ' + (100 * Math.max(0, k / n - withReplacement)).toLocaleString('ko-KR', {maximumFractionDigits: 4}) + '%p';
  }
  for (const field of [participants, draws]) field.addEventListener('input', compare);
  compare();
})();
