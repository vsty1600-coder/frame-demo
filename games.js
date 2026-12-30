(() => {
  const labels = { rocket: 'Ракета', mines: 'Мины' };
  const pretty = new Intl.NumberFormat('ru-RU');

  window.showGames = (root, initial = 'rocket') => {
    const view = document.createElement('section');
    view.className = 'frame-games';
    view.innerHTML = `
      <div class="game-switch" role="group" aria-label="Выбор игры">
        <button type="button" data-game="rocket">Ракета</button>
        <button type="button" data-game="mines">Мины</button>
      </div>
      <div class="game-layout">
        <div class="game-stage">
          <div class="game-rocket-scene" aria-hidden="true">
            <div class="game-stars"></div><div class="game-orbit"></div>
            <div class="game-ship"><i></i></div>
          </div>
          <div class="game-stage-head"><h1></h1><span class="game-factor">×1.00</span></div>
          <div class="game-board" aria-label="Поле мин"></div>
          <p class="game-round-status" aria-live="polite"></p>
        </div>
        <aside class="game-console">
          <p class="game-description"></p>
          <p class="game-balance"></p>
          <form><label>Ставка <input type="number" value="100" min="1" max="1000000000" step="1" required></label>
            <button type="submit" class="game-primary">Начать</button>
          </form>
          <p class="game-error" role="status"></p>
        </aside>
      </div>`;
    root.replaceChildren(view);

    const el = selector => view.querySelector(selector);
    const stage = el('.game-stage');
    const form = el('form');
    const input = el('input');
    const primary = el('.game-primary');
    const board = el('.game-board');
    const status = el('.game-round-status');
    const error = el('.game-error');
    const cells = Array.from({ length: 25 }, (_, index) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.dataset.cell = index;
      board.append(cell);
      return cell;
    });
    let game;
    let snapshot;
    let syncedAt;
    let busy = false;
    let stopped = false;
    let version = 0;
    let fetching = false;
    let animation;

    const put = (node, text) => {
      if (node.textContent !== text) node.textContent = text;
    };
    const controls = () => {
      const active = snapshot?.phase === 'active';
      const mineBet = snapshot?.bet != null;
      const paid = snapshot?.payout != null;
      if (!snapshot) return ['Загрузка…', false, ''];
      if (mineBet && paid && active) return ['Выигрыш получен', false, ''];
      if (active && mineBet) return ['Забрать выигрыш', game === 'rocket' || snapshot.revealed.length > 0, 'cashout'];
      if (active) return ['Раунд идёт', false, ''];
      if (snapshot.phase === 'lobby' && mineBet) return ['Ставка принята', false, ''];
      return [game === 'rocket' ? 'Запустить ракету' : 'Начать раунд', true, 'join'];
    };

    const render = () => {
      const phase = snapshot?.phase ?? 'loading';
      const [label, available, action] = controls();
      stage.dataset.phase = phase;
      primary.disabled = busy || !available;
      input.disabled = busy || action !== 'join';
      put(primary, label);
      put(el('.game-balance'), snapshot ? `Баланс · ${pretty.format(snapshot.balance)} 💰` : '');
      if (game !== 'mines') return;
      const revealed = new Set(snapshot?.revealed || []);
      const mines = new Set(snapshot?.mines || []);
      for (const [index, cell] of cells.entries()) {
        const kind = revealed.has(index) ? 'safe' : mines.has(index) ? 'mine' : '';
        cell.dataset.kind = kind;
        put(cell, kind === 'safe' ? '◆' : kind === 'mine' ? '✺' : '·');
        cell.setAttribute('aria-label', `Клетка ${index + 1}${kind === 'safe' ? ', найдена драгоценность' : kind === 'mine' ? ', мина' : ''}`);
        cell.disabled = busy || phase !== 'active' || Boolean(kind);
      }
    };

    const accept = next => {
      const previous = snapshot?.balance;
      snapshot = next;
      syncedAt = performance.now();
      render();
      if (previous != null && previous !== next.balance) window.refreshBalance?.();
    };

    const update = async () => {
      if (stopped || busy || fetching) return;
      const requestVersion = version;
      fetching = true;
      try {
        const response = await api('/api/game/state', { game });
        if (!stopped && version === requestVersion && !busy) accept(response);
      } catch (err) {
        if (!stopped && version === requestVersion && !snapshot) put(error, err.message);
      } finally {
        fetching = false;
      }
    };

    const send = async (route, params) => {
      if (stopped || busy) return;
      const requestVersion = ++version;
      busy = true;
      put(error, '');
      render();
      try {
        const response = await api(`/api/game/${route}`, { game, ...params });
        if (!stopped && version === requestVersion) accept(response);
        else window.refreshBalance?.();
      } catch (err) {
        if (!stopped && version === requestVersion) put(error, err.message);
      } finally {
        busy = false;
        if (!stopped) {
          render();
          void update();
        }
      }
    };

    function select(next) {
      if (!Object.hasOwn(labels, next)) next = 'rocket';
      if (game === next) return;
      game = next;
      version++;
      snapshot = undefined;
      view.dataset.game = game;
      for (const button of view.querySelectorAll('[data-game]')) {
        button.setAttribute('aria-pressed', String(button.dataset.game === game));
      }
      put(el('h1'), labels[game]);
      put(el('.game-description'), game === 'rocket'
        ? 'Ракета стартует через 10 секунд после ставки. Заберите выигрыш до крушения.'
        : 'На поле спрятаны три мины. Открывайте безопасные клетки и забирайте выигрыш в любой момент после первой находки.');
      put(error, '');
      render();
      void update();
    }

    function animate() {
      if (stopped) return;
      const phase = snapshot?.phase;
      const now = (snapshot?.now || 0) + (performance.now() - (syncedAt || 0)) / 1000;
      const live = game === 'rocket' && phase === 'active';
      const seconds = live ? Math.max(0, now - snapshot.starts) : 0;
      const factor = live ? Math.exp(.105 * seconds) : (snapshot?.multiplier || 100) / 100;
      const stageText = phase === 'lobby'
        ? `Старт через ${Math.max(0, Math.ceil(snapshot.starts - now))} с`
        : phase === 'active'
          ? snapshot.payout != null ? `Получено ${pretty.format(snapshot.payout)} 💰`
            : game === 'rocket' ? `В полёте` : `Открыто безопасных клеток · ${snapshot.revealed.length}`
          : phase === 'ended'
            ? snapshot.payout != null ? `Получено ${pretty.format(snapshot.payout)} 💰`
              : ({ crash: 'Ракета разбилась', mine: 'Открыта мина', expired: 'Время раунда истекло' }[snapshot.result] || 'Раунд завершён')
            : phase === 'idle' ? 'Введите ставку, чтобы начать' : 'Загрузка игры…';
      put(status, stageText);
      put(el('.game-factor'), `×${factor.toFixed(2)}`);
      stage.style.setProperty('--flight', Math.min(seconds / 14, 1));
      animation = requestAnimationFrame(animate);
    }

    view.querySelector('.game-switch').addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button) select(button.dataset.game);
    });
    board.addEventListener('click', event => {
      const cell = event.target.closest('[data-cell]');
      if (cell && !cell.disabled) void send('action', { action: 'reveal', cell: Number(cell.dataset.cell), round: snapshot.round });
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const [, available, action] = controls();
      if (!available) return;
      if (action === 'join') void send('join', { bet: input.valueAsNumber });
      if (action === 'cashout') void send('action', { action, round: snapshot.round });
    });
    const polling = setInterval(update, 700);
    select(initial);
    animate();
    return () => {
      stopped = true;
      clearInterval(polling);
      cancelAnimationFrame(animation);
    };
  };
})();
