(() => {
  'use strict';

  const form = document.getElementById('team-tool');
  const names = document.getElementById('team-page-names');
  const count = document.getElementById('team-page-count');
  const sizeField = document.getElementById('team-page-size-field');
  const size = document.getElementById('team-page-size');
  const error = document.getElementById('team-page-error');
  const results = document.getElementById('team-page-results');
  const summary = document.getElementById('team-page-summary');
  const groups = document.getElementById('team-page-groups');
  const example = Array.from({length: 12}, (_, index) => '참가자 ' + (index + 1));

  function showTeams(participants, teamCount, label) {
    const teams = window.RandomPickerTeam.splitTeams(participants, teamCount);
    groups.replaceChildren(...teams.map((members, index) => {
      const section = document.createElement('section');
      const heading = document.createElement('h3');
      const list = document.createElement('ul');
      heading.textContent = (index + 1) + '팀 · ' + members.length + '명';
      list.replaceChildren(...members.map(name => {
        const item = document.createElement('li');
        item.textContent = name;
        return item;
      }));
      section.append(heading, list);
      return section;
    }));
    summary.textContent = label + ' · ' + participants.length + '명 → ' + teams.length + '팀';
    results.hidden = false;
    summary.focus();
  }

  function clearError() {
    error.hidden = true;
    names.removeAttribute('aria-invalid');
    size.removeAttribute('aria-invalid');
  }

  function showError(field, message) {
    error.textContent = message;
    error.hidden = false;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
  }

  document.getElementById('team-page-example').addEventListener('click', () => {
    clearError();
    showTeams(example, 3, '예시 결과');
  });
  names.addEventListener('input', clearError);
  size.addEventListener('input', clearError);
  const usingSizeLimit = () => count.value === 'max-size';
  function syncSizeField() {
    sizeField.hidden = !usingSizeLimit();
    clearError();
  }
  count.addEventListener('change', syncSizeField);
  syncSizeField();
  form.addEventListener('submit', event => {
    event.preventDefault();
    const participants = names.value.split(/[\n,]+/).map(name => name.trim()).filter(Boolean);
    clearError();
    if (participants.length < 2) {
      return showError(names, '참가자 이름을 두 명 이상 입력하세요.');
    }
    if (!usingSizeLimit()) {
      return showTeams(participants, Number(count.value), '팀 나누기 결과');
    }
    const maxSize = Number(size.value);
    if (!Number.isSafeInteger(maxSize) || maxSize < 1) {
      return showError(size, '팀당 최대 인원은 1 이상의 정수로 입력하세요.');
    }
    showTeams(participants, Math.ceil(participants.length / maxSize), '팀당 최대 ' + maxSize + '명');
  });
})();
