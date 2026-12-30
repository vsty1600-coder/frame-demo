(() => {
  const key = 'frame-pages-demo-v1';
  const fresh = () => ({balance: 100000, owned: [], stock: {}, history: [], rounds: {}});
  let state;
  try { state = JSON.parse(localStorage.getItem(key)) || fresh(); }
  catch { state = fresh(); }
  const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
  const gifts = window.FRAME_GIFTS.gifts.map(gift => ({
    ...gift, price: Math.max(5000, Math.ceil(gift.price * 5000 / 15)), upgrade_price: 10000
  }));
  const snapshot = () => structuredClone({
    ...state, rounds: undefined, profile: {id: 'Демо', first_name: 'Игрок', preview: true},
    numbers: [], subscription: {id: 'base', transfer_limit: 0}, plans: []
  });
  function debit(amount) {
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > state.balance)
      throw Error('Проверьте ставку и баланс');
    state.balance -= amount;
  }
  function game(route, {game, bet, action, cell, round}) {
    const now = Date.now() / 1000;
    let entry = state.rounds[game];
    const phase = () => !entry ? 'idle' : entry.result || now >= entry.ends ? 'ended' : now < entry.starts ? 'lobby' : 'active';
    if (route === 'join') {
      if (!['idle', 'ended'].includes(phase())) throw Error('Раунд уже идёт');
      debit(bet);
      const starts = now + (game === 'rocket' ? 10 : 0);
      const crash = 1.12 + Math.random() * 4;
      const mines = new Set();
      while (mines.size < 3) mines.add(Math.floor(Math.random() * 25));
      entry = state.rounds[game] = {round: Date.now(), starts, bet, revealed: [], mines: [...mines],
        ends: starts + (game === 'rocket' ? Math.log(crash) / .105 : 300), crash};
    }
    const multiplier = () => game === 'rocket' ? Math.min(entry.crash, Math.exp(.105 * Math.max(0, now - entry.starts))) :
      entry.revealed.reduce((factor, _, index) => factor * (25 - index) / (22 - index), 1);
    if (route === 'action') {
      if (phase() !== 'active' || entry.round !== round) throw Error('Раунд завершён');
      if (action === 'reveal' && game === 'mines' && Number.isInteger(cell) && cell >= 0 && cell < 25) {
        if (entry.mines.includes(cell)) entry.result = 'mine';
        else if (!entry.revealed.includes(cell)) entry.revealed.push(cell);
      }
      if ((action === 'cashout' && (game === 'rocket' || entry.revealed.length)) || entry.revealed.length === 22) {
        entry.payout = Math.floor(entry.bet * multiplier());
        state.balance += entry.payout;
        entry.result = 'paid';
      }
    }
    if (entry && phase() === 'ended' && !entry.logged) {
      entry.logged = true;
      state.history.unshift({game: game === 'rocket' ? 'Ракета' : 'Мины',
        description: entry.payout ? 'Получено ' + entry.payout + ' 💰' : 'Раунд завершён'});
      state.history.length = Math.min(12, state.history.length);
    }
    if (route !== 'state' || entry?.logged) save();
    return {now, phase: phase(), balance: state.balance, players: entry ? 1 : 0,
      ...entry && {round: entry.round, starts: entry.starts, bet: entry.bet, revealed: entry.revealed,
        payout: entry.payout, multiplier: Math.floor(multiplier() * 100),
        result: entry.result || (game === 'rocket' ? 'crash' : 'expired'),
        mines: phase() === 'ended' ? entry.mines : []}};
  }
  window.frameDemoApi = async (path, data = {}) => {
    if (path === '/api/catalog') return {gifts};
    if (path === '/api/auth' || path === '/api/state') return snapshot();
    if (path.startsWith('/api/game/')) return game(path.split('/').pop(), data);
    if (path === '/api/gifts/buy') {
      const gift = gifts.find(g => g.id === data.id);
      if (!gift || state.stock[gift.id] === 0) throw Error('Подарок недоступен');
      debit(gift.price);
      state.stock[gift.id] = (state.stock[gift.id] ?? 100) - 1;
      state.owned.push({id: gift.id, key: crypto.randomUUID()});
    } else if (path === '/api/gifts/upgrade') {
      const item = state.owned.find(o => o.key === data.key);
      const gift = gifts.find(g => g.id === item?.id);
      if (!gift?.models.length || item.model) throw Error('Улучшение недоступно');
      debit(gift.upgrade_price);
      item.model = gift.models[Math.floor(Math.random() * gift.models.length)];
      item.background = 'Туманность';
    } else throw Error('Эта функция доступна в полной версии FRAME');
    save();
    return snapshot();
  };
})();
