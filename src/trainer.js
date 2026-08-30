/*
 * trainer.js - drives a drill session over a set of book variations.
 *
 * The trainer owns the game state and decides whether a played move is in
 * book; it knows nothing about the DOM. Callers subscribe with onChange and
 * re-render from the snapshot in `state`.
 */
(function (root, factory) {
  'use strict';
  root.Trainer = factory(root.Chess, root.Book);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Chess, Book) {
  'use strict';

  function Trainer(options) {
    var opts = options || {};
    this.onChange = opts.onChange || function () {};
    this.opponentStyle = opts.opponentStyle || 'main';
    this.lines = [];
    this.index = new Map();
    this.playerColor = Chess.WHITE;
    this.reset();
  }

  /* Loads a set of variations and starts a fresh drill. */
  Trainer.prototype.load = function (lines, playerColor) {
    this.lines = lines || [];
    this.index = Book.build(this.lines);
    this.playerColor = playerColor || Chess.WHITE;
    this.reset();
    return this;
  };

  Trainer.prototype.reset = function () {
    this.position = new Chess.Position();
    this.history = [];
    this.activeLines = new Set(this.lines.map(function (l) { return l.id; }));
    this.status = 'playing';
    this.message = null;
    this.hintLevel = 0;
    this.lastMove = null;
    this.wrongMove = null;
    this.completed = [];
    this._emit();
    return this;
  };

  Trainer.prototype.setOpponentStyle = function (style) {
    this.opponentStyle = style;
  };

  Trainer.prototype._emit = function () { this.onChange(this); };

  Trainer.prototype.isPlayerTurn = function () {
    return this.position.turn === this.playerColor;
  };

  Trainer.prototype.entry = function () {
    return Book.lookup(this.index, this.position);
  };

  /* Book continuations still consistent with the variation being drilled. */
  Trainer.prototype.expected = function () {
    var entry = this.entry();
    if (!entry) return [];
    var active = this.activeLines;
    var filtered = entry.continuations.filter(function (c) {
      for (var id of c.lines) if (active.has(id)) return true;
      return false;
    });
    return filtered.length ? filtered : [];
  };

  Trainer.prototype._apply = function (candidate, continuation) {
    this.history.push({
      san: candidate.san,
      move: candidate.move,
      fen: this.position.fen(),
      color: this.position.turn
    });
    this.position = this.position.applyRaw(candidate.move);
    this.lastMove = candidate.move;
    if (continuation) this.activeLines = Book.narrow(this.activeLines, continuation);
    this.hintLevel = 0;
    this.wrongMove = null;
  };

  Trainer.prototype._checkComplete = function () {
    if (this.expected().length) return false;
    var entry = this.entry();
    var active = this.activeLines;
    var finished = [];
    if (entry) entry.endsHere.forEach(function (id) { if (active.has(id)) finished.push(id); });
    if (!finished.length) active.forEach(function (id) { finished.push(id); });

    var byId = {};
    this.lines.forEach(function (l) { byId[l.id] = l; });
    this.completed = finished.map(function (id) { return byId[id]; }).filter(Boolean);
    this.status = 'complete';
    return true;
  };

  /* Plays the opponent's book reply. Returns the move played, or null. */
  Trainer.prototype.playOpponent = function () {
    if (this.status === 'complete' || this.isPlayerTurn()) return null;
    var entry = this.entry();
    var continuation = Book.chooseReply(entry, this.opponentStyle, this.activeLines);
    if (!continuation) { this._checkComplete(); this._emit(); return null; }

    var candidate = this.position.moveFromSan(continuation.san);
    if (!candidate) { this._checkComplete(); this._emit(); return null; }

    this._apply(candidate, continuation);
    this.status = 'playing';
    this.message = null;
    this._checkComplete();
    this._emit();
    return candidate;
  };

  /*
   * Offers the player's move. Returns:
   *   { ok: true,  candidate }              - in book, applied
   *   { ok: false, expected: [san, ...] }   - not in book, nothing applied
   */
  Trainer.prototype.attempt = function (candidate) {
    if (!this.isPlayerTurn() || this.status === 'complete') return { ok: false, expected: [] };

    var expected = this.expected();
    if (!expected.length) { this._checkComplete(); this._emit(); return { ok: false, expected: [] }; }

    var match = null;
    for (var i = 0; i < expected.length; i++) {
      if (Chess.normalizeSan(expected[i].san) === Chess.normalizeSan(candidate.san)) {
        match = expected[i];
        break;
      }
    }

    if (!match) {
      this.status = 'wrong';
      this.wrongMove = candidate;
      this.message = 'Not in this line.';
      this._emit();
      return { ok: false, expected: expected.map(function (c) { return c.san; }) };
    }

    this._apply(candidate, match);
    this.status = 'correct';
    this.message = null;
    this._checkComplete();
    this._emit();
    return { ok: true, candidate: candidate };
  };

  /* Progressive hints: piece -> origin square -> full move. */
  Trainer.prototype.hint = function () {
    var expected = this.expected();
    if (!expected.length) return null;
    this.hintLevel = Math.min(this.hintLevel + 1, 3);

    var best = expected[0];
    var candidate = this.position.moveFromSan(best.san);
    var text;
    if (this.hintLevel === 1) {
      var piece = candidate ? candidate.move.piece.toLowerCase() : 'p';
      var names = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
      text = 'Move a ' + names[piece] + '.';
    } else if (this.hintLevel === 2) {
      text = candidate ? 'The piece on ' + Chess.algebraic(candidate.move.from) + ' moves.' : best.san;
    } else {
      text = 'Play ' + best.san + '.';
    }

    this.message = text;
    this._emit();
    return {
      level: this.hintLevel,
      text: text,
      san: best.san,
      from: candidate ? candidate.move.from : null,
      to: candidate ? candidate.move.to : null
    };
  };

  /* Steps back one full move (the player's move plus the reply before it). */
  Trainer.prototype.takeBack = function () {
    if (!this.history.length) return false;
    var target = this.history.length - 1;
    while (target > 0 && this.history[target].color !== this.playerColor) target--;

    var kept = this.history.slice(0, target);
    var sans = kept.map(function (h) { return h.san; });
    this._replay(sans);
    return true;
  };

  Trainer.prototype._replay = function (sans) {
    this.position = new Chess.Position();
    this.history = [];
    this.activeLines = new Set(this.lines.map(function (l) { return l.id; }));
    this.lastMove = null;
    for (var i = 0; i < sans.length; i++) {
      var candidate = this.position.moveFromSan(sans[i]);
      if (!candidate) break;
      var entry = this.entry();
      var continuation = null;
      if (entry) {
        for (var c = 0; c < entry.continuations.length; c++) {
          if (entry.continuations[c].san === candidate.san) { continuation = entry.continuations[c]; break; }
        }
      }
      this._apply(candidate, continuation);
    }
    this.status = 'playing';
    this.message = null;
    this.wrongMove = null;
    this.hintLevel = 0;
    this.completed = [];
    this._emit();
  };

  /* Total plies of the longest variation still in play - used for progress. */
  Trainer.prototype.target = function () {
    var active = this.activeLines;
    var longest = 0;
    this.lines.forEach(function (line) {
      if (active.has(line.id) && line.moves.length > longest) longest = line.moves.length;
    });
    return longest || 0;
  };

  Trainer.prototype.activeLineList = function () {
    var active = this.activeLines;
    return this.lines.filter(function (l) { return active.has(l.id); });
  };

  return Trainer;
});
