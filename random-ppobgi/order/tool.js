(() => {
  'use strict';

  const form = document.getElementById('order-tool');
  const input = document.getElementById('order-participants');
  const feedback = document.getElementById('order-feedback');
  const list = document.getElementById('order-list');

  function clearResult() {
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
    feedback.textContent = label + ' · ' + order.length + '명';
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
