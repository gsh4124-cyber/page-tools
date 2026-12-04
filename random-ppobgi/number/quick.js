(() => {
  const byId = id => document.getElementById(id);
  const form = byId('number-quick-form');
  const start = byId('number-quick-start');
  const end = byId('number-quick-end');
  const count = byId('number-quick-count');
  const error = byId('number-quick-error');
  const result = byId('number-quick-result');
  const summary = byId('number-quick-summary');
  const winners = byId('number-quick-winners');
  const exclude = byId('number-quick-exclude');
  const copyStatus = byId('number-quick-copy-status');
  const drawn = new Set();

  function clearResults() {
    drawn.clear();
    result.hidden = true;
    error.hidden = true;
    copyStatus.textContent = '';
  }

  function draw(keepPrevious) {
    if (!form.reportValidity()) return;

    const first = start.valueAsNumber;
    const last = end.valueAsNumber;
    const amount = count.valueAsNumber;
    const size = last - first + 1;
    const remaining = size - (keepPrevious ? drawn.size : 0);
    const message = size < 1 ? '끝 번호는 시작 번호와 같거나 커야 해요.'
      : size > 100000 ? '후보가 10만 개 이하가 되도록 번호 범위를 줄여 주세요.'
      : amount > remaining ? `뽑을 수 있는 번호가 ${remaining}개예요. 뽑을 개수를 줄여 주세요.` : '';
    error.textContent = message;
    error.hidden = !message;
    if (message) return;

    if (!keepPrevious) drawn.clear();
    const pool = [];
    for (let n = first; n <= last; n++) {
      if (!drawn.has(n)) pool.push(n);
    }
    const items = document.createDocumentFragment();
    for (let i = 0; i < amount; i++) {
      const position = window.randomPickerIndex(pool.length);
      const number = pool[position];
      pool[position] = pool[pool.length - 1];
      pool.pop();
      drawn.add(number);
      const item = document.createElement('li');
      item.textContent = String(number);
      items.append(item);
    }
    winners.replaceChildren(items);
    result.hidden = false;
    copyStatus.textContent = '';
    summary.textContent = `당첨 번호 ${amount}개 · 남은 후보 ${pool.length}개`;
    exclude.disabled = pool.length < amount;
  }

  form.addEventListener('input', clearResults);
  form.addEventListener('submit', event => {
    event.preventDefault();
    draw(false);
  });
  byId('number-quick-copy').addEventListener('click', async () => {
    const firstWinner = winners.firstElementChild;
    if (!firstWinner || result.hidden) return;
    const text = Array.from(winners.children, item => item.textContent).join('\n');
    const copied = await window.RandomPickerCopyText(text);
    if (result.hidden || winners.firstElementChild !== firstWinner) return;
    copyStatus.textContent = copied ? '이번 당첨 번호를 한 줄에 하나씩 복사했어요.'
      : '복사하지 못했어요. 당첨 번호를 선택해 직접 복사해 주세요.';
  });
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
