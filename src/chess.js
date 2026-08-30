/*
 * chess.js - a small, complete chess rules engine.
 *
 * Provides legal move generation, SAN read/write, FEN read/write and
 * game-end detection. No dependencies; works as a plain <script> (attaches
 * to globalThis.Chess) or via require() in Node.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.Chess = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var FILES = 'abcdefgh';
  var WHITE = 'w';
  var BLACK = 'b';

  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  var KNIGHT_DELTAS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var KING_DIRS = BISHOP_DIRS.concat(ROOK_DIRS);

  // Squares are 0..63 with 0 = a8 and 63 = h1, matching FEN reading order.
  function row(i) { return i >> 3; }
  function col(i) { return i & 7; }
  function sq(r, c) { return r * 8 + c; }
  function onBoard(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

  function algebraic(i) { return FILES[col(i)] + (8 - row(i)); }
  function fromAlgebraic(s) { return sq(8 - Number(s[1]), FILES.indexOf(s[0])); }

  function colorOf(piece) {
    if (!piece) return null;
    return piece === piece.toUpperCase() ? WHITE : BLACK;
  }
  function opposite(c) { return c === WHITE ? BLACK : WHITE; }

  var A8 = 0, H8 = 7, A1 = 56, H1 = 63, E1 = 60, E8 = 4;

  /* ------------------------------------------------------------------ */
  /* Position                                                            */
  /* ------------------------------------------------------------------ */

  function Position(fen) {
    this.load(fen || START_FEN);
  }

  Position.prototype.load = function (fen) {
    var parts = String(fen).trim().split(/\s+/);
    var board = new Array(64).fill(null);
    var rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('Bad FEN: ' + fen);
    for (var r = 0; r < 8; r++) {
      var c = 0;
      for (var k = 0; k < rows[r].length; k++) {
        var ch = rows[r][k];
        if (ch >= '1' && ch <= '8') {
          c += Number(ch);
        } else {
          board[sq(r, c)] = ch;
          c++;
        }
      }
    }
    this.board = board;
    this.turn = parts[1] === BLACK ? BLACK : WHITE;
    var rights = parts[2] || '-';
    this.castling = {
      K: rights.indexOf('K') !== -1,
      Q: rights.indexOf('Q') !== -1,
      k: rights.indexOf('k') !== -1,
      q: rights.indexOf('q') !== -1
    };
    this.ep = parts[3] && parts[3] !== '-' ? fromAlgebraic(parts[3]) : null;
    this.halfmove = parts[4] ? Number(parts[4]) : 0;
    this.fullmove = parts[5] ? Number(parts[5]) : 1;
    return this;
  };

  Position.prototype.clone = function () {
    var p = Object.create(Position.prototype);
    p.board = this.board.slice();
    p.turn = this.turn;
    p.castling = { K: this.castling.K, Q: this.castling.Q, k: this.castling.k, q: this.castling.q };
    p.ep = this.ep;
    p.halfmove = this.halfmove;
    p.fullmove = this.fullmove;
    return p;
  };

  Position.prototype.fen = function () {
    var out = [];
    for (var r = 0; r < 8; r++) {
      var empty = 0, line = '';
      for (var c = 0; c < 8; c++) {
        var piece = this.board[sq(r, c)];
        if (!piece) { empty++; continue; }
        if (empty) { line += empty; empty = 0; }
        line += piece;
      }
      if (empty) line += empty;
      out.push(line);
    }
    var rights = (this.castling.K ? 'K' : '') + (this.castling.Q ? 'Q' : '') +
      (this.castling.k ? 'k' : '') + (this.castling.q ? 'q' : '');
    return out.join('/') + ' ' + this.turn + ' ' + (rights || '-') + ' ' +
      (this.ep === null ? '-' : algebraic(this.ep)) + ' ' + this.halfmove + ' ' + this.fullmove;
  };

  /* Board, turn, castling and ep only - the part that defines a position
   * for repetition and opening-book purposes. */
  Position.prototype.key = function () {
    return this.fen().split(' ').slice(0, 4).join(' ');
  };

  Position.prototype.get = function (square) {
    return this.board[typeof square === 'string' ? fromAlgebraic(square) : square];
  };

  Position.prototype.kingSquare = function (color) {
    var target = color === WHITE ? 'K' : 'k';
    for (var i = 0; i < 64; i++) if (this.board[i] === target) return i;
    return -1;
  };

  Position.prototype.isAttacked = function (square, by) {
    var r = row(square), c = col(square), i, rr, cc, piece;

    // Pawns. A white pawn on (r+1, c±1) attacks (r, c).
    var pawnRow = by === WHITE ? r + 1 : r - 1;
    var pawn = by === WHITE ? 'P' : 'p';
    for (i = -1; i <= 1; i += 2) {
      if (onBoard(pawnRow, c + i) && this.board[sq(pawnRow, c + i)] === pawn) return true;
    }

    var knight = by === WHITE ? 'N' : 'n';
    for (i = 0; i < KNIGHT_DELTAS.length; i++) {
      rr = r + KNIGHT_DELTAS[i][0];
      cc = c + KNIGHT_DELTAS[i][1];
      if (onBoard(rr, cc) && this.board[sq(rr, cc)] === knight) return true;
    }

    var king = by === WHITE ? 'K' : 'k';
    for (i = 0; i < KING_DIRS.length; i++) {
      rr = r + KING_DIRS[i][0];
      cc = c + KING_DIRS[i][1];
      if (onBoard(rr, cc) && this.board[sq(rr, cc)] === king) return true;
    }

    var queen = by === WHITE ? 'Q' : 'q';
    var slides = [
      { dirs: BISHOP_DIRS, piece: by === WHITE ? 'B' : 'b' },
      { dirs: ROOK_DIRS, piece: by === WHITE ? 'R' : 'r' }
    ];
    for (var s = 0; s < slides.length; s++) {
      var dirs = slides[s].dirs;
      for (i = 0; i < dirs.length; i++) {
        rr = r + dirs[i][0];
        cc = c + dirs[i][1];
        while (onBoard(rr, cc)) {
          piece = this.board[sq(rr, cc)];
          if (piece) {
            if (piece === slides[s].piece || piece === queen) return true;
            break;
          }
          rr += dirs[i][0];
          cc += dirs[i][1];
        }
      }
    }
    return false;
  };

  Position.prototype.inCheck = function (color) {
    var c = color || this.turn;
    var king = this.kingSquare(c);
    return king >= 0 && this.isAttacked(king, opposite(c));
  };

  function makeMove(from, to, piece, flags, extra) {
    var m = { from: from, to: to, piece: piece, flags: flags, captured: null, promotion: null };
    if (extra) for (var k in extra) m[k] = extra[k];
    return m;
  }

  Position.prototype.generateMoves = function (options) {
    var opts = options || {};
    var legalOnly = opts.legal !== false;
    var us = this.turn;
    var them = opposite(us);
    var moves = [];
    var self = this;

    function push(m) { moves.push(m); }

    function pushPawn(from, to, flags) {
      var promoRow = us === WHITE ? 0 : 7;
      var captured = self.board[to];
      if (row(to) === promoRow) {
        ['q', 'r', 'b', 'n'].forEach(function (p) {
          push(makeMove(from, to, self.board[from], flags + 'p', { captured: captured, promotion: p }));
        });
      } else {
        push(makeMove(from, to, self.board[from], flags, { captured: captured }));
      }
    }

    for (var i = 0; i < 64; i++) {
      var piece = this.board[i];
      if (!piece || colorOf(piece) !== us) continue;
      var type = piece.toLowerCase();
      var r = row(i), c = col(i), rr, cc, target, d;

      if (type === 'p') {
        var dir = us === WHITE ? -1 : 1;
        var startRow = us === WHITE ? 6 : 1;
        var oneR = r + dir;
        if (onBoard(oneR, c) && !this.board[sq(oneR, c)]) {
          pushPawn(i, sq(oneR, c), 'n');
          var twoR = r + 2 * dir;
          if (r === startRow && !this.board[sq(twoR, c)]) {
            push(makeMove(i, sq(twoR, c), piece, 'b'));
          }
        }
        for (d = -1; d <= 1; d += 2) {
          rr = r + dir;
          cc = c + d;
          if (!onBoard(rr, cc)) continue;
          target = sq(rr, cc);
          if (this.board[target] && colorOf(this.board[target]) === them) {
            pushPawn(i, target, 'c');
          } else if (target === this.ep) {
            push(makeMove(i, target, piece, 'e', { captured: us === WHITE ? 'p' : 'P' }));
          }
        }
        continue;
      }

      if (type === 'n' || type === 'k') {
        var deltas = type === 'n' ? KNIGHT_DELTAS : KING_DIRS;
        for (d = 0; d < deltas.length; d++) {
          rr = r + deltas[d][0];
          cc = c + deltas[d][1];
          if (!onBoard(rr, cc)) continue;
          target = sq(rr, cc);
          var occupant = this.board[target];
          if (occupant && colorOf(occupant) === us) continue;
          push(makeMove(i, target, piece, occupant ? 'c' : 'n', { captured: occupant || null }));
        }
        if (type === 'k') this._addCastling(moves, us);
        continue;
      }

      var dirs = type === 'b' ? BISHOP_DIRS : type === 'r' ? ROOK_DIRS : KING_DIRS;
      for (d = 0; d < dirs.length; d++) {
        rr = r + dirs[d][0];
        cc = c + dirs[d][1];
        while (onBoard(rr, cc)) {
          target = sq(rr, cc);
          var occ = this.board[target];
          if (!occ) {
            push(makeMove(i, target, piece, 'n'));
          } else {
            if (colorOf(occ) === them) push(makeMove(i, target, piece, 'c', { captured: occ }));
            break;
          }
          rr += dirs[d][0];
          cc += dirs[d][1];
        }
      }
    }

    if (!legalOnly) return moves;
    var out = [];
    for (var j = 0; j < moves.length; j++) {
      if (this.isLegal(moves[j])) out.push(moves[j]);
    }
    return out;
  };

  Position.prototype._addCastling = function (moves, us) {
    var them = opposite(us);
    var kingHome = us === WHITE ? E1 : E8;
    if (this.kingSquare(us) !== kingHome) return;
    if (this.isAttacked(kingHome, them)) return;

    var canK = us === WHITE ? this.castling.K : this.castling.k;
    var canQ = us === WHITE ? this.castling.Q : this.castling.q;
    var rookK = us === WHITE ? H1 : H8;
    var rookQ = us === WHITE ? A1 : A8;
    var rook = us === WHITE ? 'R' : 'r';
    var king = us === WHITE ? 'K' : 'k';

    if (canK && this.board[rookK] === rook &&
      !this.board[kingHome + 1] && !this.board[kingHome + 2] &&
      !this.isAttacked(kingHome + 1, them)) {
      moves.push(makeMove(kingHome, kingHome + 2, king, 'k'));
    }
    if (canQ && this.board[rookQ] === rook &&
      !this.board[kingHome - 1] && !this.board[kingHome - 2] && !this.board[kingHome - 3] &&
      !this.isAttacked(kingHome - 1, them)) {
      moves.push(makeMove(kingHome, kingHome - 2, king, 'q'));
    }
  };

  Position.prototype.isLegal = function (move) {
    var next = this.applyRaw(move);
    return !next.inCheck(this.turn);
  };

  /* Applies a move without validating it, returning the resulting position. */
  Position.prototype.applyRaw = function (move) {
    var next = this.clone();
    var us = this.turn;
    var piece = this.board[move.from];

    next.board[move.from] = null;
    next.board[move.to] = move.promotion
      ? (us === WHITE ? move.promotion.toUpperCase() : move.promotion.toLowerCase())
      : piece;

    if (move.flags.indexOf('e') !== -1) {
      next.board[sq(row(move.from), col(move.to))] = null;
    }
    if (move.flags.indexOf('k') !== -1) {
      next.board[move.to + 1] = null;
      next.board[move.to - 1] = us === WHITE ? 'R' : 'r';
    }
    if (move.flags.indexOf('q') !== -1) {
      next.board[move.to - 2] = null;
      next.board[move.to + 1] = us === WHITE ? 'R' : 'r';
    }

    if (piece === 'K') { next.castling.K = false; next.castling.Q = false; }
    if (piece === 'k') { next.castling.k = false; next.castling.q = false; }
    if (move.from === H1 || move.to === H1) next.castling.K = false;
    if (move.from === A1 || move.to === A1) next.castling.Q = false;
    if (move.from === H8 || move.to === H8) next.castling.k = false;
    if (move.from === A8 || move.to === A8) next.castling.q = false;

    next.ep = move.flags.indexOf('b') !== -1
      ? sq((row(move.from) + row(move.to)) / 2, col(move.from))
      : null;

    var isPawn = piece.toLowerCase() === 'p';
    next.halfmove = (isPawn || move.captured) ? 0 : this.halfmove + 1;
    if (us === BLACK) next.fullmove = this.fullmove + 1;
    next.turn = opposite(us);
    return next;
  };

  /* ------------------------------------------------------------------ */
  /* SAN                                                                 */
  /* ------------------------------------------------------------------ */

  Position.prototype.san = function (move, moves) {
    var all = moves || this.generateMoves();
    var text;

    if (move.flags.indexOf('k') !== -1) {
      text = 'O-O';
    } else if (move.flags.indexOf('q') !== -1) {
      text = 'O-O-O';
    } else if (move.piece.toLowerCase() === 'p') {
      var isCapture = move.captured || move.flags.indexOf('e') !== -1;
      text = (isCapture ? FILES[col(move.from)] + 'x' : '') + algebraic(move.to);
      if (move.promotion) text += '=' + move.promotion.toUpperCase();
    } else {
      var rivals = all.filter(function (m) {
        return m !== move && m.piece === move.piece && m.to === move.to && m.from !== move.from;
      });
      var disambiguation = '';
      if (rivals.length) {
        var sameFile = rivals.some(function (m) { return col(m.from) === col(move.from); });
        var sameRank = rivals.some(function (m) { return row(m.from) === row(move.from); });
        if (!sameFile) disambiguation = FILES[col(move.from)];
        else if (!sameRank) disambiguation = String(8 - row(move.from));
        else disambiguation = algebraic(move.from);
      }
      text = move.piece.toUpperCase() + disambiguation + (move.captured ? 'x' : '') + algebraic(move.to);
    }

    var next = this.applyRaw(move);
    if (next.inCheck()) text += next.generateMoves().length ? '+' : '#';
    return text;
  };

  Position.prototype.movesWithSan = function () {
    var all = this.generateMoves();
    var self = this;
    return all.map(function (m) { return { move: m, san: self.san(m, all) }; });
  };

  function normalizeSan(text) {
    return String(text)
      .replace(/e\.p\./gi, '')
      .replace(/0-0-0/g, 'O-O-O')
      .replace(/0-0/g, 'O-O')
      .replace(/[+#!?]/g, '')
      .replace(/\s+/g, '');
  }

  /* Resolves a SAN string against the legal moves of this position. */
  Position.prototype.moveFromSan = function (text) {
    var wanted = normalizeSan(text);
    var candidates = this.movesWithSan();
    for (var i = 0; i < candidates.length; i++) {
      if (normalizeSan(candidates[i].san) === wanted) return candidates[i];
    }
    return null;
  };

  Position.prototype.moveFromSquares = function (from, to, promotion) {
    var f = typeof from === 'string' ? fromAlgebraic(from) : from;
    var t = typeof to === 'string' ? fromAlgebraic(to) : to;
    var candidates = this.movesWithSan();
    for (var i = 0; i < candidates.length; i++) {
      var m = candidates[i].move;
      if (m.from !== f || m.to !== t) continue;
      if (m.promotion && promotion && m.promotion !== promotion) continue;
      if (m.promotion && !promotion && m.promotion !== 'q') continue;
      return candidates[i];
    }
    return null;
  };

  /* ------------------------------------------------------------------ */
  /* Game state                                                          */
  /* ------------------------------------------------------------------ */

  Position.prototype.hasInsufficientMaterial = function () {
    var counts = {}, bishops = [], total = 0;
    for (var i = 0; i < 64; i++) {
      var p = this.board[i];
      if (!p) continue;
      total++;
      var t = p.toLowerCase();
      counts[t] = (counts[t] || 0) + 1;
      if (t === 'b') bishops.push((row(i) + col(i)) % 2);
    }
    if (total === 2) return true;                                   // K vs K
    if (total === 3 && (counts.b === 1 || counts.n === 1)) return true; // K+minor
    if (total === 2 + bishops.length && counts.b === bishops.length) {
      return bishops.every(function (s) { return s === bishops[0]; }); // same-colour bishops
    }
    return false;
  };

  Position.prototype.outcome = function () {
    var moves = this.generateMoves();
    if (!moves.length) {
      return this.inCheck()
        ? { over: true, result: this.turn === WHITE ? '0-1' : '1-0', reason: 'checkmate' }
        : { over: true, result: '1/2-1/2', reason: 'stalemate' };
    }
    if (this.halfmove >= 100) return { over: true, result: '1/2-1/2', reason: 'fifty-move rule' };
    if (this.hasInsufficientMaterial()) {
      return { over: true, result: '1/2-1/2', reason: 'insufficient material' };
    }
    return { over: false };
  };

  /* Walks a list of SAN moves from the start position (or `fen`).
   * Returns { positions, moves, error }. */
  function playLine(sanMoves, fen) {
    var pos = new Position(fen || START_FEN);
    var positions = [pos];
    var played = [];
    for (var i = 0; i < sanMoves.length; i++) {
      var found = pos.moveFromSan(sanMoves[i]);
      if (!found) {
        return {
          positions: positions,
          moves: played,
          error: 'Illegal move "' + sanMoves[i] + '" at ply ' + (i + 1) + ' (' + pos.fen() + ')'
        };
      }
      played.push(found);
      pos = pos.applyRaw(found.move);
      positions.push(pos);
    }
    return { positions: positions, moves: played, error: null };
  }

  return {
    Position: Position,
    playLine: playLine,
    normalizeSan: normalizeSan,
    algebraic: algebraic,
    fromAlgebraic: fromAlgebraic,
    colorOf: colorOf,
    opposite: opposite,
    row: row,
    col: col,
    square: sq,
    WHITE: WHITE,
    BLACK: BLACK,
    START_FEN: START_FEN
  };
});
