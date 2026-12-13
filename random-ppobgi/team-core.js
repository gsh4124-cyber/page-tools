(() => {
  'use strict';

  function randomIndex(max) {
    const range = 0x100000000;
    const limit = range - (range % max);
    const draw = new Uint32Array(1);
    do {
      crypto.getRandomValues(draw);
    } while (draw[0] >= limit);
    return draw[0] % max;
  }

  function shuffleNames(names, pickIndex = randomIndex) {
    const shuffled = [...names];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = pickIndex(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function splitTeams(names, requestedCount, pickIndex = randomIndex) {
    if (names.length < 2) return [];

    const count = Math.min(Math.max(2, requestedCount), names.length);
    const shuffled = shuffleNames(names, pickIndex);
    const teams = Array.from({length: count}, () => []);
    shuffled.forEach((name, index) => teams[index % count].push(name));
    return teams;
  }

  window.RandomPickerTeam = Object.freeze({splitTeams, shuffleNames});
})();
