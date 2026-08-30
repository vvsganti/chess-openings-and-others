/*
 * app.js - wires the repertoire, the board and the trainer to the DOM.
 */
(function () {
  'use strict';

  var STORE_KEY = 'opening-trainer.v1';
  var OPPONENT_DELAY = 320;
  var WRONG_FLASH = 620;
  var REVEAL_AFTER = 2;      // wrong tries at one position before the answer is shown

  var $ = function (id) { return document.getElementById(id); };

  var ALL_LINES = Openings.allLines();
  var GLOBAL_INDEX = Book.build(ALL_LINES);
  var LINE_BY_ID = {};
  ALL_LINES.forEach(function (line) { LINE_BY_ID[line.id] = line; });

  /* ---------------------------- persistence ------------------------- */

  var store = load();

  function load() {
    var blank = { attempts: 0, correct: 0, completed: [], theme: 'dark' };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return blank;
      var parsed = JSON.parse(raw);
      return {
        attempts: Number(parsed.attempts) || 0,
        correct: Number(parsed.correct) || 0,
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
        theme: parsed.theme === 'light' ? 'light' : 'dark'
      };
    } catch (e) {
      return blank;
    }
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* private mode */ }
  }

  /* ------------------------------- state ---------------------------- */

  var state = {
    mode: 'train',
    openingId: null,
    lineId: null,           // null = drill the whole opening
    playerColor: Chess.WHITE,
    opponentStyle: 'main',
    filter: 'all',
    search: '',
    streak: 0,
    wrongHere: 0,
    busy: false,
    explore: { position: new Chess.Position(), history: [], cursor: 0 }
  };

  var board, trainer, opponentTimer = null, flashTimer = null, toastTimer = null;

  /* ---------------------------- repertoire -------------------------- */

  function matchesSearch(opening, line) {
    if (!state.search) return true;
    var needle = state.search.toLowerCase();
    var hay = [opening.name, opening.eco, opening.family, opening.summary];
    if (line) hay = hay.concat([line.name, line.eco, line.moves.join(' ')]);
    else opening.lines.forEach(function (l) { hay.push(l.name, l.eco); });
    return hay.join(' ').toLowerCase().indexOf(needle) !== -1;
  }

  function visibleOpenings() {
    return Openings.OPENINGS.filter(function (opening) {
      if (state.filter !== 'all' && opening.side !== state.filter) return false;
      return matchesSearch(opening, null);
    });
  }

  function renderRepertoire() {
    var list = $('openingList');
    list.innerHTML = '';
    var openings = visibleOpenings();

    $('repertoireCount').textContent = openings.length + ' openings · ' +
      openings.reduce(function (n, o) { return n + o.lines.length; }, 0) + ' lines';

    if (!openings.length) {
      var note = document.createElement('p');
      note.className = 'empty-note';
      note.textContent = 'Nothing matches “' + state.search + '”.';
      list.appendChild(note);
      return;
    }

    var families = [];
    openings.forEach(function (o) { if (families.indexOf(o.family) === -1) families.push(o.family); });

    families.forEach(function (family) {
      var heading = document.createElement('div');
      heading.className = 'family';
      heading.textContent = family;
      list.appendChild(heading);

      openings.filter(function (o) { return o.family === family; }).forEach(function (opening) {
        list.appendChild(renderOpening(opening));
      });
    });
  }

  function renderOpening(opening) {
    var wrap = document.createElement('div');
    wrap.className = 'opening';
    if (state.openingId === opening.id) wrap.classList.add('is-open');

    var head = document.createElement('button');
    head.className = 'opening__head';
    head.type = 'button';
    head.innerHTML =
      '<span class="opening__caret">&#9654;</span>' +
      '<span class="opening__name"></span>' +
      '<span class="opening__side opening__side--' + opening.side + '" title="Usually studied as ' +
      (opening.side === 'w' ? 'White' : 'Black') + '"></span>';
    head.querySelector('.opening__name').textContent = opening.name;
    head.title = opening.summary;
    head.addEventListener('click', function () {
      if (state.openingId === opening.id) {
        wrap.classList.toggle('is-open');
      } else {
        select(opening.id, null);
      }
    });
    wrap.appendChild(head);

    var lines = document.createElement('div');
    lines.className = 'opening__lines';

    var all = document.createElement('button');
    all.className = 'opening__all';
    all.type = 'button';
    all.textContent = 'All ' + opening.lines.length + ' variations (mixed)';
    if (state.openingId === opening.id && state.lineId === null) all.classList.add('is-active');
    all.addEventListener('click', function () { select(opening.id, null); });
    lines.appendChild(all);

    opening.lines.forEach(function (line, index) {
      var id = opening.id + ':' + index;
      if (!matchesSearch(opening, line) && !matchesSearch(opening, null)) return;

      var button = document.createElement('button');
      button.className = 'variation';
      button.type = 'button';
      if (state.openingId === opening.id && state.lineId === id) button.classList.add('is-active');

      var name = document.createElement('span');
      name.className = 'variation__name';
      name.textContent = line.name;

      var eco = document.createElement('span');
      eco.className = 'variation__eco';
      eco.textContent = line.eco || '';

      button.appendChild(name);
      if (store.completed.indexOf(id) !== -1) {
        var done = document.createElement('span');
        done.className = 'variation__done';
        done.textContent = '✓';
        done.title = 'Completed';
        button.appendChild(done);
      }
      button.appendChild(eco);
      button.title = line.idea || '';
      button.addEventListener('click', function () { select(opening.id, id); });
      lines.appendChild(button);
    });

    wrap.appendChild(lines);
    return wrap;
  }

  /* ---------------------------- selection --------------------------- */

  function select(openingId, lineId) {
    var opening = Openings.byId(openingId);
    if (!opening) return;

    state.openingId = openingId;
    state.lineId = lineId;
    state.playerColor = opening.side;
    // Drilling a whole opening only produces variety if the opponent varies.
    state.opponentStyle = lineId === null ? 'random' : 'main';
    state.streak = 0;
    state.wrongHere = 0;

    if (state.mode !== 'train') setMode('train');
    startDrill();
    renderRepertoire();
  }

  function currentLines() {
    if (!state.openingId) return [];
    if (state.lineId) return ALL_LINES.filter(function (l) { return l.id === state.lineId; });
    return ALL_LINES.filter(function (l) { return l.openingId === state.openingId; });
  }

  function startDrill() {
    clearTimers();
    var lines = currentLines();
    if (!lines.length) return;

    trainer.setOpponentStyle(state.opponentStyle);
    trainer.load(lines, state.playerColor);
    board.setOrientation(state.playerColor);
    board.setMovableColor(state.playerColor);
    board.setHints([]);
    board.setInteractive(true);
    board.render(trainer.position, null, { animate: false });
    state.wrongHere = 0;
    renderAll();
    maybePlayOpponent();
  }

  function maybePlayOpponent() {
    if (state.mode !== 'train') return;
    if (trainer.status === 'complete' || trainer.isPlayerTurn()) return;
    state.busy = true;
    board.setInteractive(false);
    opponentTimer = setTimeout(function () {
      var played = trainer.playOpponent();
      state.busy = false;
      board.setInteractive(true);
      if (played) board.render(trainer.position, played.move);
      // A variation can end on the opponent's move as well as on the player's.
      if (trainer.status === 'complete') recordCompletion();
      renderAll();
      // A book line can require two replies in a row after a take-back.
      maybePlayOpponent();
    }, OPPONENT_DELAY);
  }

  function clearTimers() {
    if (opponentTimer) { clearTimeout(opponentTimer); opponentTimer = null; }
    if (flashTimer) { clearTimeout(flashTimer); flashTimer = null; }
    state.busy = false;
  }

  /* ------------------------------ moves ----------------------------- */

  function onBoardMove(candidate) {
    if (state.mode === 'explore') return exploreMove(candidate);
    if (state.busy || trainer.status === 'complete') return;

    var before = trainer.position;
    var result = trainer.attempt(candidate);

    store.attempts++;
    if (result.ok) {
      store.correct++;
      state.streak++;
      state.wrongHere = 0;
      save();
      board.render(trainer.position, candidate.move);
      if (trainer.status === 'complete') recordCompletion();
      renderAll();
      maybePlayOpponent();
    } else {
      state.streak = 0;
      state.wrongHere++;
      save();
      flashWrong(before, candidate, result.expected);
    }
  }

  /* Plays the rejected move on the board for a moment so the mistake is
   * visible, then rewinds to the real position. */
  function flashWrong(before, candidate, expected) {
    state.busy = true;
    board.setInteractive(false);
    board.render(before.applyRaw(candidate.move), candidate.move);
    board.setHints([{ square: candidate.move.to, kind: 'error' }]);
    renderAll(expected);

    flashTimer = setTimeout(function () {
      board.render(trainer.position, trainer.lastMove, { animate: false });
      board.setHints([]);
      board.setInteractive(true);
      state.busy = false;
      renderAll(expected);
    }, WRONG_FLASH);
  }

  function recordCompletion() {
    trainer.completed.forEach(function (line) {
      if (line && store.completed.indexOf(line.id) === -1) store.completed.push(line.id);
    });
    save();
    renderRepertoire();
  }

  /* ------------------------------ explore --------------------------- */

  function exploreMove(candidate) {
    var ex = state.explore;
    ex.history = ex.history.slice(0, ex.cursor);
    ex.history.push({ san: candidate.san, move: candidate.move, fen: ex.position.fen() });
    ex.position = ex.position.applyRaw(candidate.move);
    ex.cursor = ex.history.length;
    board.render(ex.position, candidate.move);
    renderAll();
  }

  function exploreGoto(cursor) {
    var ex = state.explore;
    ex.cursor = Math.max(0, Math.min(cursor, ex.history.length));
    var pos = new Chess.Position();
    var last = null;
    for (var i = 0; i < ex.cursor; i++) {
      var candidate = pos.moveFromSan(ex.history[i].san);
      if (!candidate) break;
      last = candidate.move;
      pos = pos.applyRaw(candidate.move);
    }
    ex.position = pos;
    board.render(pos, last, { animate: false });
    renderAll();
  }

  function exploreReset() {
    state.explore = { position: new Chess.Position(), history: [], cursor: 0 };
    board.render(state.explore.position, null, { animate: false });
    renderAll();
  }

  /* ------------------------------ render ---------------------------- */

  function renderAll(expected) {
    renderStatus(expected);
    renderLineCard();
    renderMoves();
    renderBook();
    renderPlayers();
    renderStats();
    renderControls();
  }

  function renderStatus(expected) {
    var box = $('status');
    var title = $('statusTitle');
    var detail = $('statusDetail');
    var bar = $('progressBar');

    if (state.mode === 'explore') {
      var entry = Book.lookup(GLOBAL_INDEX, state.explore.position);
      box.dataset.state = entry ? 'playing' : 'idle';
      title.textContent = entry ? 'In book' : 'Out of book';
      detail.textContent = entry
        ? entry.lines.size + ' repertoire line' + (entry.lines.size === 1 ? '' : 's') + ' reach this position.'
        : 'No line in the repertoire reaches this position. Step back to rejoin the book.';
      bar.style.width = '0%';
      return;
    }

    if (!state.openingId) {
      box.dataset.state = 'idle';
      title.textContent = 'Pick an opening';
      detail.textContent = 'Choose a variation on the left to start drilling.';
      bar.style.width = '0%';
      return;
    }

    var target = trainer.target() || 1;
    bar.style.width = Math.min(100, Math.round((trainer.history.length / target) * 100)) + '%';

    if (trainer.status === 'complete') {
      box.dataset.state = 'complete';
      title.textContent = 'Line complete';
      var names = trainer.completed.map(function (l) { return l.name; });
      detail.textContent = names.length
        ? 'You played the ' + names.join(' / ') + ' to the end. Press N for another.'
        : 'End of the book line. Press N to go again.';
      return;
    }

    if (trainer.status === 'wrong') {
      box.dataset.state = 'wrong';
      title.textContent = 'Not the book move';
      detail.textContent = state.wrongHere >= REVEAL_AFTER && expected && expected.length
        ? 'The line goes ' + expected.join(' or ') + '.'
        : 'Take another look — press H for a hint.';
      return;
    }

    if (trainer.message) {
      box.dataset.state = 'hint';
      title.textContent = 'Hint';
      detail.textContent = trainer.message;
      return;
    }

    if (!trainer.isPlayerTurn() || state.busy) {
      box.dataset.state = 'playing';
      title.textContent = 'Opponent to move';
      detail.textContent = 'Playing the book reply…';
      return;
    }

    box.dataset.state = trainer.status === 'correct' ? 'correct' : 'playing';
    title.textContent = trainer.status === 'correct' ? 'Correct' : 'Your move';
    var moveNo = Math.floor(trainer.history.length / 2) + 1;
    detail.textContent = 'Find move ' + moveNo + ' for ' +
      (state.playerColor === Chess.WHITE ? 'White' : 'Black') + '.';
  }

  function renderLineCard() {
    var card = $('lineCard');
    if (state.mode !== 'train' || !state.openingId) { card.hidden = true; return; }
    card.hidden = false;

    var opening = Openings.byId(state.openingId);
    var line = state.lineId ? LINE_BY_ID[state.lineId] : null;

    $('lineName').textContent = line ? opening.name + ' — ' + line.name : opening.name;
    $('lineEco').textContent = line ? line.eco : opening.eco;
    $('lineIdea').textContent = line ? line.idea : opening.summary;

    $('sideWhite').classList.toggle('is-active', state.playerColor === Chess.WHITE);
    $('sideBlack').classList.toggle('is-active', state.playerColor === Chess.BLACK);
    $('oppMain').classList.toggle('is-active', state.opponentStyle === 'main');
    $('oppRandom').classList.toggle('is-active', state.opponentStyle === 'random');
  }

  function renderMoves() {
    var list = $('moveList');
    list.innerHTML = '';

    var history = state.mode === 'explore' ? state.explore.history : trainer.history;
    var cursor = state.mode === 'explore' ? state.explore.cursor : history.length;

    if (!history.length) {
      var note = document.createElement('p');
      note.className = 'moves__empty';
      note.textContent = state.mode === 'explore'
        ? 'Play a move on the board.'
        : 'No moves yet.';
      list.appendChild(note);
      return;
    }

    for (var i = 0; i < history.length; i += 2) {
      var num = document.createElement('li');
      num.className = 'move-list__num';
      num.textContent = (i / 2 + 1) + '.';
      list.appendChild(num);

      for (var j = 0; j < 2; j++) {
        var item = document.createElement('li');
        item.className = 'move-list__move';
        var ply = i + j;
        if (ply < history.length) {
          item.textContent = history[ply].san;
          if (ply === cursor - 1) item.classList.add('is-current');
          if (state.mode === 'explore') {
            item.dataset.ply = ply;
            item.addEventListener('click', function (event) {
              exploreGoto(Number(event.currentTarget.dataset.ply) + 1);
            });
          } else {
            item.classList.add('is-blank');
          }
        } else {
          item.className += ' is-blank';
        }
        list.appendChild(item);
      }
    }
    list.scrollTop = list.scrollHeight;
  }

  function renderBook() {
    var panel = $('bookPanel');
    if (state.mode !== 'explore') { panel.hidden = true; return; }
    panel.hidden = false;

    var listEl = $('bookList');
    var emptyEl = $('bookEmpty');
    listEl.innerHTML = '';

    var entry = Book.lookup(GLOBAL_INDEX, state.explore.position);
    if (!entry || !entry.continuations.length) {
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    entry.continuations.slice(0, 10).forEach(function (cont) {
      var item = document.createElement('li');

      var san = document.createElement('button');
      san.className = 'book-list__san';
      san.type = 'button';
      san.textContent = cont.san;
      san.addEventListener('click', function () {
        var candidate = state.explore.position.moveFromSan(cont.san);
        if (candidate) exploreMove(candidate);
      });

      var names = [];
      cont.lines.forEach(function (id) {
        var line = LINE_BY_ID[id];
        if (!line) return;
        var label = line.openingName;
        if (names.indexOf(label) === -1) names.push(label);
      });

      var text = document.createElement('span');
      text.className = 'book-list__lines';
      text.textContent = names.slice(0, 2).join(', ') + (names.length > 2 ? ' +' + (names.length - 2) : '');

      var weight = document.createElement('span');
      weight.className = 'book-list__weight';
      weight.textContent = cont.weight + (cont.weight === 1 ? ' line' : ' lines');

      item.appendChild(san);
      item.appendChild(text);
      item.appendChild(weight);
      listEl.appendChild(item);
    });
  }

  function renderPlayers() {
    var position = state.mode === 'explore' ? state.explore.position : trainer.position;
    var bottomColor = board.orientation;
    var topColor = Chess.opposite(bottomColor);

    function label(color) { return color === Chess.WHITE ? 'White' : 'Black'; }

    $('topName').textContent = label(topColor);
    $('bottomName').textContent = label(bottomColor);
    $('topDisc').className = 'player__disc' + (topColor === Chess.WHITE ? ' player__disc--light' : '');
    $('bottomDisc').className = 'player__disc' + (bottomColor === Chess.WHITE ? ' player__disc--light' : '');

    var youAre = state.mode === 'train' ? state.playerColor : null;
    $('topTag').textContent = youAre === topColor ? 'you' : (state.mode === 'train' ? 'book' : '');
    $('bottomTag').textContent = youAre === bottomColor ? 'you' : (state.mode === 'train' ? 'book' : '');

    document.querySelector('.player--top').classList.toggle('is-turn', position.turn === topColor);
    document.querySelector('.player--bottom').classList.toggle('is-turn', position.turn === bottomColor);
  }

  function renderStats() {
    $('statAccuracy').textContent = store.attempts
      ? Math.round((store.correct / store.attempts) * 100) + '%'
      : '—';
    $('statStreak').textContent = state.streak;
    $('statLines').textContent = store.completed.length;
  }

  function renderControls() {
    var training = state.mode === 'train' && !!state.openingId;
    $('hintBtn').disabled = !training || trainer.status === 'complete' || !trainer.isPlayerTurn() || state.busy;
    $('nextBtn').disabled = !training;
    $('restartBtn').disabled = state.mode === 'train' ? !training : !state.explore.history.length;
    $('backBtn').disabled = state.mode === 'train'
      ? (!training || !trainer.history.length || state.busy)
      : state.explore.cursor === 0;
  }

  /* ------------------------------- modes ---------------------------- */

  function setMode(mode) {
    clearTimers();
    state.mode = mode;

    document.querySelectorAll('.mode').forEach(function (button) {
      var on = button.dataset.mode === mode;
      button.classList.toggle('is-active', on);
      button.setAttribute('aria-selected', String(on));
    });

    board.setHints([]);
    if (mode === 'explore') {
      board.setMovableColor(null);
      board.setInteractive(true);
      board.render(state.explore.position, null, { animate: false });
    } else {
      board.setMovableColor(state.playerColor);
      board.setOrientation(state.playerColor);
      board.setInteractive(true);
      board.render(trainer.position, trainer.lastMove, { animate: false });
      maybePlayOpponent();
    }
    renderAll();
  }

  /* ------------------------------ actions --------------------------- */

  function doHint() {
    if (state.mode !== 'train' || !state.openingId || state.busy) return;
    var hint = trainer.hint();
    if (!hint) return;
    if (hint.level >= 2 && hint.from !== null) {
      var squares = [{ square: hint.from, kind: 'hint' }];
      if (hint.level >= 3 && hint.to !== null) squares.push({ square: hint.to, kind: 'hint' });
      board.setHints(squares);
    }
    renderAll();
  }

  function doBack() {
    if (state.mode === 'explore') { exploreGoto(state.explore.cursor - 1); return; }
    if (state.busy || !state.openingId) return;
    clearTimers();
    board.setHints([]);
    trainer.takeBack();
    board.render(trainer.position, null, { animate: false });
    state.wrongHere = 0;
    renderAll();
    maybePlayOpponent();
  }

  function doRestart() {
    if (state.mode === 'explore') { exploreReset(); return; }
    if (!state.openingId) return;
    startDrill();
  }

  function doNext() {
    if (state.mode !== 'train' || !state.openingId) return;
    startDrill();
  }

  function doFlip() {
    board.flip();
    renderPlayers();
  }

  function pgn() {
    var history = state.mode === 'explore' ? state.explore.history : trainer.history;
    var out = [];
    for (var i = 0; i < history.length; i++) {
      if (i % 2 === 0) out.push((i / 2 + 1) + '.');
      out.push(history[i].san);
    }
    return out.join(' ');
  }

  function toast(text) {
    var node = $('toast');
    node.textContent = text;
    node.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.hidden = true; }, 1800);
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    store.theme = theme;
    save();
  }

  /* ------------------------------- events --------------------------- */

  function bind() {
    $('openingSearch').addEventListener('input', function (event) {
      state.search = event.target.value.trim();
      renderRepertoire();
    });

    document.querySelectorAll('.filters .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.filter = chip.dataset.filter;
        document.querySelectorAll('.filters .chip').forEach(function (c) {
          c.classList.toggle('is-active', c === chip);
        });
        renderRepertoire();
      });
    });

    document.querySelectorAll('.mode').forEach(function (button) {
      button.addEventListener('click', function () { setMode(button.dataset.mode); });
    });

    $('sideWhite').addEventListener('click', function () { setSide(Chess.WHITE); });
    $('sideBlack').addEventListener('click', function () { setSide(Chess.BLACK); });

    function setSide(color) {
      if (state.playerColor === color) return;
      state.playerColor = color;
      startDrill();
      renderLineCard();
    }

    $('oppMain').addEventListener('click', function () { setStyle('main'); });
    $('oppRandom').addEventListener('click', function () { setStyle('random'); });

    function setStyle(style) {
      if (state.opponentStyle === style) return;
      state.opponentStyle = style;
      trainer.setOpponentStyle(style);
      renderLineCard();
    }

    $('hintBtn').addEventListener('click', doHint);
    $('backBtn').addEventListener('click', doBack);
    $('restartBtn').addEventListener('click', doRestart);
    $('nextBtn').addEventListener('click', doNext);
    $('flipBtn').addEventListener('click', doFlip);

    $('copyPgnBtn').addEventListener('click', function () {
      var text = pgn();
      if (!text) { toast('No moves to copy'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { toast('Moves copied'); },
          function () { toast(text); }
        );
      } else {
        toast(text);
      }
    });

    $('resetStatsBtn').addEventListener('click', function () {
      store.attempts = 0;
      store.correct = 0;
      store.completed = [];
      state.streak = 0;
      save();
      renderStats();
      renderRepertoire();
      toast('Stats cleared');
    });

    $('themeBtn').addEventListener('click', function () {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    $('helpBtn').addEventListener('click', function () { $('helpSheet').hidden = false; });
    $('helpCloseBtn').addEventListener('click', function () { $('helpSheet').hidden = true; });
    $('helpSheet').addEventListener('click', function (event) {
      if (event.target === $('helpSheet')) $('helpSheet').hidden = true;
    });

    document.addEventListener('keydown', function (event) {
      if (event.target.matches('input, textarea')) {
        if (event.key === 'Escape') event.target.blur();
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      switch (event.key) {
        case 'h': case 'H': doHint(); break;
        case 'n': case 'N': doNext(); break;
        case 'r': case 'R': doRestart(); break;
        case 'f': case 'F': doFlip(); break;
        case 'ArrowLeft': event.preventDefault(); doBack(); break;
        case 'ArrowRight':
          event.preventDefault();
          if (state.mode === 'explore') exploreGoto(state.explore.cursor + 1);
          break;
        case 'Escape': $('helpSheet').hidden = true; break;
        case '?': $('helpSheet').hidden = false; break;
        default: return;
      }
    });
  }

  /* -------------------------------- init ---------------------------- */

  function init() {
    applyTheme(store.theme);

    board = new ChessBoard($('board'), {
      orientation: Chess.WHITE,
      onMove: onBoardMove
    });

    trainer = new Trainer({
      onChange: function () { /* rendering is driven explicitly by the app */ }
    });
    trainer.load([], Chess.WHITE);

    bind();
    renderRepertoire();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
