(() => {
  'use strict';

  const prefix = 'eyebridge-earned-coins:';
  const read = value => {
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= 0 ? number : 0;
  };

  function total() {
    let sum = 0;
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (key?.startsWith(prefix)) sum += read(localStorage.getItem(key));
      }
    } catch {
      // Unavailable storage must not interrupt camera monitoring.
    }
    return sum;
  }

  function startSession(activity) {
    const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
    const key = prefix + activity + ':' + id;
    let recorded = 0;
    return count => {
      count = read(count);
      if (count <= recorded) return;
      try {
        // Each session owns its key, so simultaneous tabs never overwrite each other.
        localStorage.setItem(key, String(count));
        recorded = count;
      } catch {
        // A later snapshot can retry the same total.
      }
    };
  }

  function display(output) {
    const update = () => { output.value = String(total()); };
    addEventListener('pageshow', update);
    addEventListener('storage', event => {
      if (event.key === null || event.key.startsWith(prefix)) update();
    });
    update();
  }

  window.EyebridgeCoins = { startSession, display };
})();

