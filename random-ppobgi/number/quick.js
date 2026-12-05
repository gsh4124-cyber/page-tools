(() => {
  const byId = id => document.getElementById(id);
  const form = byId('number-quick-form');
  const start = byId('number-quick-start');
  const end = byId('number-quick-end');
  const count = byId('number-quick-count');
  const reserveCount = byId('number-quick-reserve-count');
  const error = byId('number-quick-error');
  const result = byId('number-quick-result');
  const summary = byId('number-quick-summary');
  const winners = byId('number-quick-winners');
  const reserveSection = byId('number-quick-reserve');
  const reserves = byId('number-quick-reserves');
  const exclude = byId('number-quick-exclude');
  const copyStatus = byId('number-quick-copy-status');
  const drawn = new Set();
  let currentRound = null;
  let roundNumber = 0;

  function clearResults() {
    drawn.clear();
    currentRound = null;
    roundNumber = 0;
    result.hidden = true;
    error.hidden = true;
    copyStatus.textContent = '';
  }

  function draw(keepPrevious) {
    if (!form.reportValidity()) return;

    const first = start.valueAsNumber;
    const last = end.valueAsNumber;
    const amount = count.valueAsNumber;
    const backup = reserveCount.value === '' ? 0 : reserveCount.valueAsNumber;
    const total = amount + backup;
    const size = last - first + 1;
    const remaining = size - (keepPrevious ? drawn.size : 0);
    const message = size < 1 ? '끝 번호는 시작 번호와 같거나 커야 해요.'
      : size > 100000 ? '후보가 10만 개 이하가 되도록 번호 범위를 줄여 주세요.'
      : total > 100 ? '당첨과 예비 개수를 합쳐 100개 이하로 줄여 주세요.'
      : total > remaining ? `뽑을 수 있는 번호가 ${remaining}개예요. 당첨 또는 예비 개수를 줄여 주세요.` : '';
    error.textContent = message;
    error.hidden = !message;
    if (message) return;

    if (!keepPrevious) {
      drawn.clear();
      roundNumber = 0;
    }
    const pool = [];
    for (let n = first; n <= last; n++) {
      if (!drawn.has(n)) pool.push(n);
    }
    const mainItems = document.createDocumentFragment();
    const reserveItems = document.createDocumentFragment();
    for (let i = 0; i < total; i++) {
      const position = window.randomPickerIndex(pool.length);
      const number = pool[position];
      pool[position] = pool[pool.length - 1];
      pool.pop();
      drawn.add(number);
      const item = document.createElement('li');
      item.textContent = String(number);
      (i < amount ? mainItems : reserveItems).append(item);
    }
    winners.replaceChildren(mainItems);
    reserves.replaceChildren(reserveItems);
    reserveSection.hidden = backup === 0;
    result.hidden = false;
    copyStatus.textContent = '';
    const reserveSummary = backup ? ` · 예비 ${backup}개` : '';
    summary.textContent = `당첨 번호 ${amount}개${reserveSummary} · 남은 후보 ${pool.length}개`;
    exclude.textContent = backup ? '당첨·예비 빼고 다시 뽑기' : '당첨 번호 빼고 다시 뽑기';
    exclude.disabled = pool.length < total;
    currentRound = {first, last, remaining, left: pool.length, turn: ++roundNumber};
  }

  form.addEventListener('input', clearResults);
  form.addEventListener('submit', event => {
    event.preventDefault();
    draw(false);
  });
  const readNumbers = list => Array.from(list.children, item => item.textContent);

  async function copyResult(includeRecord) {
    const round = currentRound;
    if (!round || result.hidden) return;
    const mainNumbers = readNumbers(winners);
    const text = includeRecord ? [
      `번호 추첨 ${round.turn}회차`,
      `범위 ${round.first}~${round.last} · 이번 회차 후보 ${round.remaining}개`,
      `당첨 ${mainNumbers.length}개: ${mainNumbers.join(', ')}`,
      `예비 순서: ${readNumbers(reserves).map((number, index) => `${index + 1}순위 ${number}`).join(', ') || '없음'}`,
      `남은 후보 ${round.left}개`
    ].join('\n') : mainNumbers.join('\n');
    const copied = await window.RandomPickerCopyText(text);
    if (currentRound !== round || result.hidden) return;
    copyStatus.textContent = copied
      ? (includeRecord ? '이번 회차 추첨 기록을 복사했어요.' : '이번 당첨 번호를 한 줄에 하나씩 복사했어요.')
      : '복사하지 못했어요. 결과 화면에서 필요한 내용을 선택해 복사해 주세요.';
  }
  byId('number-quick-copy').addEventListener('click', () => copyResult(false));
  byId('number-quick-copy-record').addEventListener('click', () => copyResult(true));
  byId('number-draw-example').addEventListener('click', () => {
    form.reset();
    draw(false);
  });
  exclude.addEventListener('click', () => draw(true));
  byId('number-quick-repeat').addEventListener('click', () => draw(false));
  byId('resetBtn').addEventListener('click', () => {
    form.reset();
    clearResults();
  });
})();
