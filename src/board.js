/*
 * board.js - interactive chessboard rendering.
 *
 * Pieces live in their own absolutely-positioned layer so that a move is a
 * CSS transform transition rather than a re-render, and drag-and-drop can
 * pick an element up without disturbing the grid.
 */
(function (root, factory) {
  'use strict';
  root.ChessBoard = factory(root.Chess);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Chess) {
  'use strict';

  var GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  var NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
  var DRAG_THRESHOLD = 4;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function Board(container, options) {
    var opts = options || {};
    this.root = container;
    this.orientation = opts.orientation || Chess.WHITE;
    this.onMove = opts.onMove || function () {};
    this.onSelect = opts.onSelect || function () {};
    this.showLegal = opts.showLegal !== false;
    this.interactive = true;
    this.position = new Chess.Position();
    this.movableColor = null;   // null = both, 'w'/'b' = that side only
    this.selected = null;
    this.legalTargets = [];
    this.pieces = new Map();    // square -> element
    this.nextId = 1;
    this.pendingPromotion = null;
    this._build();
    this.render(this.position, null, { animate: false });
  }

  Board.prototype._build = function () {
    this.root.classList.add('board');
    this.root.innerHTML = '';

    this.squaresLayer = el('div', 'board__squares');
    this.markerLayer = el('div', 'board__markers');
    this.pieceLayer = el('div', 'board__pieces');
    this.promotionLayer = el('div', 'board__promotion');
    this.promotionLayer.hidden = true;

    this.squareNodes = [];
    for (var i = 0; i < 64; i++) {
      var square = el('div', 'square ' + ((Chess.row(i) + Chess.col(i)) % 2 ? 'square--dark' : 'square--light'));
      square.dataset.square = i;
      this.squareNodes.push(square);
      this.squaresLayer.appendChild(square);
    }

    this.root.appendChild(this.squaresLayer);
    this.root.appendChild(this.markerLayer);
    this.root.appendChild(this.pieceLayer);
    this.root.appendChild(this.promotionLayer);

    this._layoutSquares();
    this._bindPointer();
  };

  /* Squares are laid out explicitly rather than by grid order so flipping the
   * board never has to rebuild the DOM. */
  Board.prototype._layoutSquares = function () {
    for (var i = 0; i < 64; i++) {
      var p = this._percent(i);
      var node = this.squareNodes[i];
      node.style.left = p.left + '%';
      node.style.top = p.top + '%';
      node.textContent = '';

      var showFile = this.orientation === Chess.WHITE ? Chess.row(i) === 7 : Chess.row(i) === 0;
      var showRank = this.orientation === Chess.WHITE ? Chess.col(i) === 0 : Chess.col(i) === 7;
      if (showFile) node.appendChild(el('span', 'square__file', 'abcdefgh'[Chess.col(i)]));
      if (showRank) node.appendChild(el('span', 'square__rank', String(8 - Chess.row(i))));
    }
  };

  Board.prototype._percent = function (square) {
    var r = Chess.row(square), c = Chess.col(square);
    if (this.orientation === Chess.BLACK) { r = 7 - r; c = 7 - c; }
    return { left: c * 12.5, top: r * 12.5 };
  };

  Board.prototype._squareFromPoint = function (clientX, clientY) {
    var rect = this.root.getBoundingClientRect();
    var c = Math.floor(((clientX - rect.left) / rect.width) * 8);
    var r = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (r < 0 || r > 7 || c < 0 || c > 7) return null;
    if (this.orientation === Chess.BLACK) { r = 7 - r; c = 7 - c; }
    return Chess.square(r, c);
  };

  Board.prototype.setOrientation = function (color) {
    this.orientation = color;
    this.root.dataset.orientation = color;
    this._layoutSquares();
    this.pieces.forEach(function (node, square) { this._placePiece(node, square); }, this);
    this._renderMarkers();
  };

  Board.prototype.flip = function () {
    this.setOrientation(this.orientation === Chess.WHITE ? Chess.BLACK : Chess.WHITE);
  };

  Board.prototype.setInteractive = function (value) {
    this.interactive = !!value;
    this.root.classList.toggle('board--locked', !value);
    if (!value) this.clearSelection();
  };

  Board.prototype.setMovableColor = function (color) {
    this.movableColor = color;
  };

  Board.prototype._placePiece = function (node, square) {
    var p = this._percent(square);
    node.style.transform = 'translate(' + p.left * 8 + '%, ' + p.top * 8 + '%)';
  };

  Board.prototype._createPiece = function (piece, square) {
    var color = Chess.colorOf(piece);
    var type = piece.toLowerCase();
    var node = el('div', 'piece piece--' + color + ' piece--' + NAMES[type]);
    node.dataset.piece = piece;
    node.textContent = GLYPHS[type];
    node.setAttribute('aria-label', (color === Chess.WHITE ? 'White' : 'Black') + ' ' + NAMES[type]);
    this._placePiece(node, square);
    this.pieceLayer.appendChild(node);
    return node;
  };

  /*
   * Renders `position`. When `lastMove` describes how we got here from the
   * previously rendered position the affected pieces are moved in place so the
   * transition animates; otherwise the layer is rebuilt.
   */
  Board.prototype.render = function (position, lastMove, options) {
    var opts = options || {};
    var animate = opts.animate !== false;
    this.position = position;
    this.lastMove = lastMove || null;

    if (animate && lastMove && this.pieces.has(lastMove.from)) {
      this._applyMoveToLayer(lastMove);
      if (!this._layerMatches(position)) this._rebuild(position);
    } else {
      this._rebuild(position);
    }

    this.clearSelection();
    this._renderMarkers();
  };

  Board.prototype._applyMoveToLayer = function (move) {
    var moving = this.pieces.get(move.from);
    this.pieces.delete(move.from);

    var captured = this.pieces.get(move.to);
    if (captured) this._removeNode(captured);

    if (move.flags && move.flags.indexOf('e') !== -1) {
      var epSquare = Chess.square(Chess.row(move.from), Chess.col(move.to));
      var epPawn = this.pieces.get(epSquare);
      if (epPawn) { this._removeNode(epPawn); this.pieces.delete(epSquare); }
    }
    if (move.flags && move.flags.indexOf('k') !== -1) this._shiftPiece(move.to + 1, move.to - 1);
    if (move.flags && move.flags.indexOf('q') !== -1) this._shiftPiece(move.to - 2, move.to + 1);

    if (move.promotion) {
      this._removeNode(moving);
      var promoted = this.position.board[move.to];
      moving = this._createPiece(promoted, move.from);
      // force layout so the transform below animates from the origin square
      void moving.offsetWidth;
    }

    this.pieces.set(move.to, moving);
    this._placePiece(moving, move.to);
  };

  Board.prototype._shiftPiece = function (from, to) {
    var node = this.pieces.get(from);
    if (!node) return;
    this.pieces.delete(from);
    this.pieces.set(to, node);
    this._placePiece(node, to);
  };

  Board.prototype._removeNode = function (node) {
    node.classList.add('piece--captured');
    var layer = this.pieceLayer;
    setTimeout(function () { if (node.parentNode === layer) layer.removeChild(node); }, 180);
  };

  Board.prototype._layerMatches = function (position) {
    if (this.pieces.size !== position.board.filter(Boolean).length) return false;
    var ok = true;
    this.pieces.forEach(function (node, square) {
      if (position.board[square] !== node.dataset.piece) ok = false;
    });
    return ok;
  };

  Board.prototype._rebuild = function (position) {
    this.pieceLayer.innerHTML = '';
    this.pieces = new Map();
    for (var i = 0; i < 64; i++) {
      var piece = position.board[i];
      if (piece) this.pieces.set(i, this._createPiece(piece, i));
    }
  };

  Board.prototype._renderMarkers = function () {
    this.markerLayer.innerHTML = '';
    var self = this;

    function mark(square, className) {
      var node = el('div', 'marker ' + className);
      var p = self._percent(square);
      node.style.left = p.left + '%';
      node.style.top = p.top + '%';
      self.markerLayer.appendChild(node);
      return node;
    }

    if (this.lastMove) {
      mark(this.lastMove.from, 'marker--last');
      mark(this.lastMove.to, 'marker--last');
    }
    (this.hints || []).forEach(function (h) { mark(h.square, 'marker--' + h.kind); });

    if (this.position.inCheck()) {
      var king = this.position.kingSquare(this.position.turn);
      if (king >= 0) mark(king, 'marker--check');
    }

    if (this.selected !== null) {
      mark(this.selected, 'marker--selected');
      if (this.showLegal) {
        this.legalTargets.forEach(function (t) {
          mark(t.move.to, self.position.board[t.move.to] || t.move.flags.indexOf('e') !== -1
            ? 'marker--capture' : 'marker--target');
        });
      }
    }
  };

  /* Squares to highlight outside of normal play, e.g. a hint or a mistake. */
  Board.prototype.setHints = function (hints) {
    this.hints = hints || [];
    this._renderMarkers();
  };

  Board.prototype.clearSelection = function () {
    this.selected = null;
    this.legalTargets = [];
  };

  Board.prototype._canMoveFrom = function (square) {
    var piece = this.position.board[square];
    if (!piece) return false;
    var color = Chess.colorOf(piece);
    if (color !== this.position.turn) return false;
    return !this.movableColor || this.movableColor === color;
  };

  Board.prototype._select = function (square) {
    this.selected = square;
    var all = this.position.movesWithSan();
    this.legalTargets = all.filter(function (c) { return c.move.from === square; });
    this._renderMarkers();
    this.onSelect(square, this.legalTargets);
  };

  Board.prototype._attempt = function (from, to) {
    var candidates = this.legalTargets.filter(function (c) { return c.move.to === to; });
    if (!candidates.length) return false;

    if (candidates.length > 1 && candidates[0].move.promotion) {
      this._askPromotion(from, to, candidates);
      return true;
    }
    this.clearSelection();
    this._renderMarkers();
    this.onMove(candidates[0]);
    return true;
  };

  Board.prototype._askPromotion = function (from, to, candidates) {
    var self = this;
    var color = Chess.colorOf(this.position.board[from]);
    this.promotionLayer.innerHTML = '';
    this.promotionLayer.hidden = false;

    var panel = el('div', 'promotion__panel');
    var p = this._percent(to);
    panel.style.left = p.left + '%';
    var openDown = this.orientation === Chess.WHITE ? color === Chess.WHITE : color === Chess.BLACK;
    panel.style.top = openDown ? '0%' : 'auto';
    panel.style.bottom = openDown ? 'auto' : '0%';

    ['q', 'r', 'b', 'n'].forEach(function (type) {
      var option = candidates.filter(function (c) { return c.move.promotion === type; })[0];
      if (!option) return;
      var button = el('button', 'promotion__option piece--' + color, GLYPHS[type]);
      button.type = 'button';
      button.title = 'Promote to ' + NAMES[type];
      button.addEventListener('click', function () {
        self.promotionLayer.hidden = true;
        self.clearSelection();
        self._renderMarkers();
        self.onMove(option);
      });
      panel.appendChild(button);
    });

    var cancel = el('div', 'promotion__backdrop');
    cancel.addEventListener('click', function () {
      self.promotionLayer.hidden = true;
      self.clearSelection();
      self._renderMarkers();
    });
    this.promotionLayer.appendChild(cancel);
    this.promotionLayer.appendChild(panel);
  };

  Board.prototype._bindPointer = function () {
    var self = this;
    var drag = null;

    this.root.addEventListener('pointerdown', function (event) {
      if (!self.interactive || event.button !== 0) return;
      if (!self.promotionLayer.hidden) return;
      var square = self._squareFromPoint(event.clientX, event.clientY);
      if (square === null) return;

      // Completing a click-to-move.
      if (self.selected !== null && self.selected !== square) {
        if (self._attempt(self.selected, square)) { event.preventDefault(); return; }
      }
      if (self.selected === square) { self.clearSelection(); self._renderMarkers(); return; }
      if (!self._canMoveFrom(square)) { self.clearSelection(); self._renderMarkers(); return; }

      event.preventDefault();
      self._select(square);

      var node = self.pieces.get(square);
      if (!node) return;
      drag = { square: square, node: node, startX: event.clientX, startY: event.clientY, active: false };
      self.root.setPointerCapture(event.pointerId);
    });

    this.root.addEventListener('pointermove', function (event) {
      if (!drag) return;
      var dx = event.clientX - drag.startX;
      var dy = event.clientY - drag.startY;
      if (!drag.active && Math.abs(dx) + Math.abs(dy) < DRAG_THRESHOLD) return;

      if (!drag.active) {
        drag.active = true;
        drag.node.classList.add('piece--dragging');
      }
      var rect = self.root.getBoundingClientRect();
      var p = self._percent(drag.square);
      var offsetX = (dx / rect.width) * 800;
      var offsetY = (dy / rect.height) * 800;
      drag.node.style.transform = 'translate(' + (p.left * 8 + offsetX) + '%, ' + (p.top * 8 + offsetY) + '%)';
    });

    function endDrag(event) {
      if (!drag) return;
      var current = drag;
      drag = null;
      try { self.root.releasePointerCapture(event.pointerId); } catch (e) { /* already released */ }
      if (!current.active) return;

      current.node.classList.remove('piece--dragging');
      var target = self._squareFromPoint(event.clientX, event.clientY);
      if (target === null || target === current.square || !self._attempt(current.square, target)) {
        self._placePiece(current.node, current.square);
      }
    }

    this.root.addEventListener('pointerup', endDrag);
    this.root.addEventListener('pointercancel', endDrag);
    this.root.addEventListener('contextmenu', function (event) {
      if (self.selected !== null) { event.preventDefault(); self.clearSelection(); self._renderMarkers(); }
    });
  };

  return Board;
});
