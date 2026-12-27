(() => {
  'use strict';

  const form = document.getElementById('order-tool');
  const input = document.getElementById('order-participants');
  const feedback = document.getElementById('order-feedback');
  const list = document.getElementById('order-list');

  const byId = id => document.getElementById(id);
  const session = byId('order-session');
  const record = byId('order-record');
  const copied = byId('order-copy-status');
  const history = [];
  let completed = 0;
  let title = '';

  function refresh() {
    const rows = Array.from(list.children);
    const current = rows[completed];
    rows.forEach((row, i) => {
      row.classList.toggle('finished', i < completed);
      if (row === current) row.setAttribute('aria-current', 'step');
      else row.removeAttribute('aria-current');
    });
    feedback.textContent = title + ' · ' + rows.length + '명 중 ' + completed + '명 완료'
      + (current ? ' · 지금 ' + (completed + 1) + '번 ' + current.textContent : ' · 모두 마쳤어요');
    byId('order-done').disabled = !current;
    byId('order-later').disabled = completed + 1 >= rows.length;
    byId('order-undo').disabled = !history.length;
    record.value = [title, ...rows.map((row, i) =>
      (i + 1) + '. [' + (i < completed ? '완료' : (row === current ? '현재' : '대기')) + '] ' + row.textContent
    )].join('\n');
    copied.textContent = '';
  }

  byId('order-done').addEventListener('click', () => {
    history.push('done');
    completed++;
    refresh();
  });
  byId('order-later').addEventListener('click', () => {
    history.push('later');
    list.append(list.children[completed]);
    refresh();
  });
  byId('order-undo').addEventListener('click', () => {
    if (history.pop() === 'done') completed--;
    else list.insertBefore(list.lastElementChild, list.children[completed]);
    refresh();
  });
  byId('order-copy').addEventListener('click', async () => {
    const value = record.value;
    try {
      await navigator.clipboard.writeText(value);
      if (value === record.value) copied.textContent = '진행표를 복사했어요.';
    } catch {
      if (value !== record.value) return;
      record.focus();
      record.select();
      copied.textContent = '선택된 진행표를 직접 복사해 주세요.';
    }
  });

  function clearResult() {
    completed = 0;
    history.length = 0;
    session.hidden = true;
    record.value = '';
    byId('order-export').open = false;
    byId('order-notice').textContent = '';
    input.removeAttribute('aria-invalid');
    list.hidden = true;
    list.replaceChildren();
    feedback.textContent = '';
  }

  function draw(names, label) {
    clearResult();
    if (names.length < 2) {
      feedback.textContent = '참가자를 두 명 이상 입력해 주세요.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const order = window.RandomPickerTeam.shuffleNames(names);
    for (const name of order) {
      const item = document.createElement('li');
      item.textContent = name;
      list.append(item);
    }
    list.hidden = false;
    title = label;
    session.hidden = false;
    if (new Set(names).size < names.length) {
      byId('order-notice').textContent = '같은 이름이 여러 번 들어 있어요. 각 줄을 별도 참가자로 뽑았어요. 동명이인은 번호로 구분해 주세요.';
    }
    refresh();
  }

  input.addEventListener('input', clearResult);
  form.addEventListener('submit', event => {
    event.preventDefault();
    draw(input.value.split(/[\n,]+/).map(name => name.trim()).filter(Boolean), '발표 순서');
  });
  document.getElementById('order-example').addEventListener('click', () => {
    draw(['가람', '나래', '다온'], '예시 순서');
  });
  form.hidden = false;
})();
