/*
 * book.js - turns a set of variations into a position-keyed index.
 *
 * Keying on the position rather than the move sequence means transpositions
 * are handled for free: reach a Najdorf by a different move order and the
 * trainer still knows where you are.
 */
(function (root, factory) {
  'use strict';
  var api = factory(root.Chess || (typeof require === 'function' ? require('./chess.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.Book = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Chess) {
  'use strict';

  /*
   * Returns Map<positionKey, {
   *   continuations: [{ san, move, weight, lines:Set<lineId> }],
   *   lines: Set<lineId>,
   *   endsHere: Set<lineId>
   * }>
   *
   * Continuations are ordered by weight (how many variations run through
   * them) so the first entry is always the main line.
   */
  function build(lines) {
    var index = new Map();

    function entryFor(key) {
      var entry = index.get(key);
      if (!entry) {
        entry = { continuations: [], lines: new Set(), endsHere: new Set() };
        index.set(key, entry);
      }
      return entry;
    }

    lines.forEach(function (line) {
      var pos = new Chess.Position();
      for (var i = 0; i < line.moves.length; i++) {
        var key = pos.key();
        var entry = entryFor(key);
        entry.lines.add(line.id);

        var found = pos.moveFromSan(line.moves[i]);
        if (!found) return; // validated at build time; skip defensively

        var cont = null;
        for (var c = 0; c < entry.continuations.length; c++) {
          if (entry.continuations[c].san === found.san) { cont = entry.continuations[c]; break; }
        }
        if (!cont) {
          cont = { san: found.san, from: found.move.from, to: found.move.to, weight: 0, lines: new Set() };
          entry.continuations.push(cont);
        }
        cont.weight++;
        cont.lines.add(line.id);

        pos = pos.applyRaw(found.move);
      }
      var last = entryFor(pos.key());
      last.lines.add(line.id);
      last.endsHere.add(line.id);
    });

    index.forEach(function (entry) {
      entry.continuations.sort(function (a, b) { return b.weight - a.weight; });
    });

    return index;
  }

  function lookup(index, position) {
    return index.get(position.key()) || null;
  }

  /* Picks the opponent's reply. `style` is 'main' or 'random'; when a set of
   * still-reachable line ids is supplied, only moves inside it are eligible so
   * the drill stays on the variation the player selected. */
  function chooseReply(entry, style, restrictTo) {
    if (!entry || !entry.continuations.length) return null;

    var options = entry.continuations;
    if (restrictTo && restrictTo.size) {
      var filtered = options.filter(function (c) {
        for (var id of c.lines) if (restrictTo.has(id)) return true;
        return false;
      });
      if (filtered.length) options = filtered;
    }

    if (style !== 'random' || options.length === 1) return options[0];

    var total = options.reduce(function (sum, c) { return sum + c.weight; }, 0);
    var roll = Math.random() * total;
    for (var i = 0; i < options.length; i++) {
      roll -= options[i].weight;
      if (roll <= 0) return options[i];
    }
    return options[options.length - 1];
  }

  /* The line ids still consistent with the moves played so far. */
  function narrow(current, continuation) {
    var next = new Set();
    continuation.lines.forEach(function (id) { if (!current || current.has(id)) next.add(id); });
    return next.size ? next : (current || new Set());
  }

  return { build: build, lookup: lookup, chooseReply: chooseReply, narrow: narrow };
});
