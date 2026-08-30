/*
 * openings.js - the trainer's repertoire book.
 *
 * Each opening groups a handful of named variations. `side` is the colour the
 * opening is normally studied from and only sets the default in the UI - any
 * opening can be drilled from either side. Moves are plain SAN; every line is
 * verified against the engine by tools/validate-openings.cjs.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.Openings = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var OPENINGS = [
    /* ---------------------------- 1.e4 e5 ---------------------------- */
    {
      id: 'italian',
      name: 'Italian Game',
      eco: 'C50-C54',
      side: 'w',
      family: 'King\'s Pawn',
      summary: 'The oldest way to meet 1...e5: develop the bishop to c4, eye f7, and fight for the centre with c3 and d4.',
      lines: [
        {
          name: 'Giuoco Piano, Main Line',
          eco: 'C54',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', 'd5', 'exd5', 'Nxd5'],
          idea: 'White builds the big centre with c3 and d4; Black hits back with ...d5 to free the position.'
        },
        {
          name: 'Giuoco Pianissimo',
          eco: 'C53',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Nbd2', 'Ba7'],
          idea: 'The slow modern treatment. White keeps the tension with d3 and manoeuvres Nb1-d2-f1-g3.'
        },
        {
          name: 'Two Knights Defence',
          eco: 'C57',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Be2', 'h6', 'Nf3', 'e4', 'Ne5', 'Bd6'],
          idea: 'Black gives a pawn for the initiative after 4.Ng5 d5 5.exd5 Na5, chasing the bishop and opening lines.'
        },
        {
          name: 'Evans Gambit',
          eco: 'C52',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4', 'exd4', 'O-O', 'd6'],
          idea: 'A pawn to deflect the bishop and build a huge centre with c3 and d4 - romantic chess that still bites.'
        },
        {
          name: 'Hungarian Defence',
          eco: 'C50',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'd6', 'dxe5', 'dxe5', 'Qxd8+', 'Bxd8'],
          idea: 'Black sidesteps all the sharp lines with 3...Be7, accepting a passive but solid game.'
        }
      ]
    },
    {
      id: 'ruy-lopez',
      name: 'Ruy Lopez',
      eco: 'C60-C99',
      side: 'w',
      family: 'King\'s Pawn',
      summary: 'The Spanish Game. 3.Bb5 pressures the knight that defends e5 and leads to the richest structures in classical chess.',
      lines: [
        {
          name: 'Closed, Chigorin',
          eco: 'C96',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Na5', 'Bc2', 'c5', 'd4', 'Qc7'],
          idea: 'The main highway. White prepares d4 behind c3 and h3; Black expands on the queenside and holds e5.'
        },
        {
          name: 'Berlin Defence',
          eco: 'C67',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'],
          idea: 'The Berlin Wall. Queens come off early and Black accepts a wrecked pawn structure for the bishop pair.'
        },
        {
          name: 'Exchange Variation',
          eco: 'C68',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'f6', 'd4', 'exd4', 'Nxd4', 'c5', 'Ne2', 'Qxd1', 'Rxd1', 'Bd7'],
          idea: 'White trades into a structure where the healthy kingside majority is a real long-term endgame asset.'
        },
        {
          name: 'Marshall Attack',
          eco: 'C89',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5', 'exd5', 'Nxd5', 'Nxe5', 'Nxe5', 'Rxe5', 'c6'],
          idea: 'Black burns a pawn for a raging attack on the white king. Theory runs very deep here.'
        },
        {
          name: 'Open Variation',
          eco: 'C80',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Nxe4', 'd4', 'b5', 'Bb3', 'd5', 'dxe5', 'Be6', 'c3', 'Bc5'],
          idea: 'Black grabs e4 and plays for piece activity rather than the slow manoeuvring of the Closed lines.'
        }
      ]
    },
    {
      id: 'scotch',
      name: 'Scotch Game',
      eco: 'C44-C45',
      side: 'w',
      family: 'King\'s Pawn',
      summary: 'An immediate 3.d4 blows the centre open before Black is ready to hold it, trading theory for early activity.',
      lines: [
        {
          name: 'Classical Variation',
          eco: 'C45',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Be3', 'Qf6', 'c3', 'Nge7', 'Bc4', 'Ne5', 'Be2', 'Qg6'],
          idea: 'Black pins the knight on d4 with ...Bc5 and ...Qf6; White unravels with c3 and Be3.'
        },
        {
          name: 'Mieses Variation',
          eco: 'C45',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Nf6', 'Nxc6', 'bxc6', 'e5', 'Qe7', 'Qe2', 'Nd5', 'c4', 'Ba6', 'b3', 'O-O-O'],
          idea: 'The critical modern try. White gains space with e5 but Black gets the bishop pair and open lines.'
        },
        {
          name: 'Scotch Gambit',
          eco: 'C44',
          moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4', 'Nf6', 'e5', 'd5', 'Bb5', 'Ne4', 'Nxd4', 'Bd7'],
          idea: 'Instead of recapturing, White develops with tempo and plays for a fast attack against f7.'
        }
      ]
    },
    {
      id: 'vienna',
      name: 'Vienna Game',
      eco: 'C25-C29',
      side: 'w',
      family: 'King\'s Pawn',
      summary: 'A King\'s Gambit with an extra developing move: 2.Nc3 first, then f4 when it hurts most.',
      lines: [
        {
          name: 'Vienna Gambit',
          eco: 'C29',
          moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4', 'Nf3', 'Be7', 'd4', 'O-O', 'Bd3', 'f5', 'exf6', 'Bxf6'],
          idea: 'White opens the f-file and gets a strong centre; Black must find ...d5 immediately or be steamrolled.'
        },
        {
          name: 'Max Lange / Bishop Setup',
          eco: 'C26',
          moves: ['e4', 'e5', 'Nc3', 'Nf6', 'Bc4', 'Nxe4', 'Qh5', 'Nd6', 'Bb3', 'Nc6', 'Nb5', 'g6', 'Qf3', 'f5', 'Qd5', 'Qe7'],
          idea: 'A trappy sideline: the greedy 3...Nxe4 runs into 4.Qh5 with pressure on e5 and f7.'
        }
      ]
    },
    {
      id: 'kings-gambit',
      name: "King's Gambit",
      eco: 'C30-C39',
      side: 'w',
      family: 'King\'s Pawn',
      summary: 'The great romantic gambit: a pawn for the centre, the f-file and a head start in development.',
      lines: [
        {
          name: 'Kieseritzky Gambit',
          eco: 'C39',
          moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5', 'Nf6', 'd4', 'd6', 'Nd3', 'Nxe4', 'Bxf4', 'Bg7'],
          idea: 'White sacrifices to rip open the kingside; Black returns material to complete development.'
        },
        {
          name: 'Falkbeer Counter-Gambit',
          eco: 'C31',
          moves: ['e4', 'e5', 'f4', 'd5', 'exd5', 'e4', 'd3', 'Nf6', 'dxe4', 'Nxe4', 'Nf3', 'Bc5', 'Qe2', 'Bf5'],
          idea: 'Black declines by counter-gambiting in the centre, exploiting the weakened e1-h4 diagonal.'
        }
      ]
    },
    {
      id: 'petrov',
      name: "Petrov Defence",
      eco: 'C42-C43',
      side: 'b',
      family: 'King\'s Pawn',
      summary: 'The Russian Game. Instead of defending e5, Black counter-attacks e4 - the classical drawing weapon.',
      lines: [
        {
          name: 'Classical Attack',
          eco: 'C42',
          moves: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nf3', 'Nxe4', 'd4', 'd5', 'Bd3', 'Be7', 'O-O', 'Nc6', 'c4', 'Nb4'],
          idea: 'Remember the move order: 3...d6 first. Grabbing on e4 at once loses material to Qe2.'
        },
        {
          name: 'Steinitz Attack',
          eco: 'C43',
          moves: ['e4', 'e5', 'Nf3', 'Nf6', 'd4', 'Nxe4', 'Bd3', 'd5', 'Nxe5', 'Nd7', 'Nxd7', 'Bxd7', 'O-O', 'Bd6'],
          idea: 'White avoids the symmetry with 3.d4, heading for an open game with a slight space edge.'
        }
      ]
    },
    {
      id: 'philidor',
      name: 'Philidor Defence',
      eco: 'C41',
      side: 'b',
      family: 'King\'s Pawn',
      summary: 'Solid and compact: Black props up e5 with ...d6 and aims for a Hanham setup with knights on d7 and f6.',
      lines: [
        {
          name: 'Hanham Variation',
          eco: 'C41',
          moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Nf6', 'Nc3', 'Nbd7', 'Bc4', 'Be7', 'O-O', 'O-O', 'Re1', 'c6', 'a4', 'exd4'],
          idea: 'A cramped but resilient fortress. Watch the f7 square while the knight sits on d7.'
        },
        {
          name: 'Lion / Modern Move Order',
          eco: 'C41',
          moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'e5', 'Nf3', 'Nbd7', 'Bc4', 'Be7', 'O-O', 'O-O', 'Re1', 'c6'],
          idea: 'Reaching the same structure via a Pirc move order, dodging White\'s sharpest anti-Philidor tries.'
        }
      ]
    },

    /* ------------------------- 1.e4 sidelines ------------------------ */
    {
      id: 'sicilian',
      name: 'Sicilian Defence',
      eco: 'B20-B99',
      side: 'b',
      family: 'Semi-Open',
      summary: 'The most popular and most analysed answer to 1.e4. Black fights for the centre asymmetrically and plays for a win.',
      lines: [
        {
          name: 'Najdorf, English Attack',
          eco: 'B90',
          moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O'],
          idea: '5...a6 controls b5 and prepares ...e5 with tempo. White castles long and storms with g4-g5.'
        },
        {
          name: 'Dragon, Yugoslav Attack',
          eco: 'B77',
          moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7'],
          idea: 'Opposite-side castling and a pure race: Black on the c-file, White down the h-file. Speed is everything.'
        },
        {
          name: 'Accelerated Dragon, Maroczy Bind',
          eco: 'B36',
          moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6', 'c4', 'Nf6', 'Nc3', 'd6', 'Be2', 'Nxd4', 'Qxd4', 'Bg7'],
          idea: 'By delaying ...d6, Black hopes for ...d5 in one go. White clamps down with the c4/e4 bind.'
        },
        {
          name: 'Sveshnikov',
          eco: 'B33',
          moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5'],
          idea: 'Black accepts a hole on d5 and a backward d-pawn in exchange for enormous piece activity.'
        },
        {
          name: 'Scheveningen',
          eco: 'B84',
          moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'd6', 'Be2', 'Be7', 'O-O', 'O-O', 'f4', 'Nc6'],
          idea: 'The small centre - pawns on d6 and e6 - flexible, resilient, and ready to break with ...d5 or ...b5.'
        },
        {
          name: 'Taimanov',
          eco: 'B48',
          moves: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nc6', 'Nc3', 'Qc7', 'Be3', 'a6', 'Qd2', 'Nf6', 'O-O-O', 'Bb4'],
          idea: 'Flexible development with ...Qc7 and ...a6, keeping the option of ...d5 in a single move.'
        },
        {
          name: 'Alapin Variation',
          eco: 'B22',
          moves: ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3', 'Nc6', 'cxd4', 'd6', 'Bc4', 'Nb6', 'Bb5', 'dxe5'],
          idea: 'White builds a big pawn centre instead of entering Open Sicilian theory. Black hits it immediately.'
        },
        {
          name: 'Closed Sicilian',
          eco: 'B25',
          moves: ['e4', 'c5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'f4', 'e6', 'Nf3', 'Nge7', 'O-O', 'O-O'],
          idea: 'A slow manoeuvring game. White plays for f4-f5 on the kingside; Black expands with ...b5 on the other wing.'
        }
      ]
    },
    {
      id: 'french',
      name: 'French Defence',
      eco: 'C00-C19',
      side: 'b',
      family: 'Semi-Open',
      summary: 'Black stakes a claim in the centre with ...e6 and ...d5, accepting a passive light-squared bishop for a rock-solid chain.',
      lines: [
        {
          name: 'Winawer, Poisoned Pawn',
          eco: 'C18',
          moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7', 'Qg4', 'Qc7', 'Qxg7', 'Rg8', 'Qxh7', 'cxd4'],
          idea: 'Black trades the dark-squared bishop for structural damage, then races on the queenside while White eats kingside pawns.'
        },
        {
          name: 'Advance Variation',
          eco: 'C02',
          moves: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'a3', 'Nh6', 'b4', 'cxd4', 'cxd4', 'Nf5'],
          idea: 'The pawn chain defines everything: Black chews at its base with ...c5 and ...f6, White defends d4 and plays on the kingside.'
        },
        {
          name: 'Tarrasch Variation',
          eco: 'C09',
          moves: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5', 'exd5', 'exd5', 'Ngf3', 'Nc6', 'Bb5', 'Bd6', 'dxc5', 'Bxc5', 'O-O', 'Ne7'],
          idea: '3.Nd2 keeps the pawn structure healthy. Black gets an isolated queen pawn with free piece play.'
        },
        {
          name: 'Classical, Steinitz',
          eco: 'C11',
          moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5', 'Nf3', 'Nc6', 'Be3', 'cxd4', 'Nxd4', 'Bc5'],
          idea: 'White grabs space with e5 and f4; Black undermines with ...c5 and pressures d4.'
        },
        {
          name: 'Rubinstein Variation',
          eco: 'C10',
          moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Nf3', 'Ngf6', 'Nxf6+', 'Nxf6', 'Bd3', 'c5', 'dxc5', 'Bxc5'],
          idea: 'Black resolves the centre immediately, solving the bad-bishop problem at the cost of some space.'
        },
        {
          name: 'Exchange Variation',
          eco: 'C01',
          moves: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Nf3', 'Nf6', 'Bd3', 'Bd6', 'O-O', 'O-O', 'Bg5', 'Bg4', 'Nbd2', 'Nbd7'],
          idea: 'Symmetrical and drawish on the surface - the win goes to whoever creates an imbalance first.'
        }
      ]
    },
    {
      id: 'caro-kann',
      name: 'Caro-Kann Defence',
      eco: 'B10-B19',
      side: 'b',
      family: 'Semi-Open',
      summary: 'Like the French but the light-squared bishop gets out first. Famously hard to crack, and strong in the endgame.',
      lines: [
        {
          name: 'Classical Variation',
          eco: 'B19',
          moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6', 'Nf3', 'Nd7', 'h5', 'Bh7', 'Bd3', 'Bxd3', 'Qxd3', 'e6'],
          idea: 'The main line. Black develops the bishop outside the chain, then builds a compact fortress.'
        },
        {
          name: 'Advance Variation',
          eco: 'B12',
          moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6', 'Be2', 'c5', 'Be3', 'Qb6', 'Nc3', 'Nc6'],
          idea: 'A French structure where Black already solved the bad bishop - the reason many players prefer the Caro.'
        },
        {
          name: 'Panov-Botvinnik Attack',
          eco: 'B13',
          moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'c4', 'Nf6', 'Nc3', 'e6', 'Nf3', 'Bb4', 'cxd5', 'Nxd5'],
          idea: 'White transposes to an isolated-queen-pawn middlegame with active pieces and open lines.'
        },
        {
          name: 'Exchange Variation',
          eco: 'B13',
          moves: ['e4', 'c6', 'd4', 'd5', 'exd5', 'cxd5', 'Bd3', 'Nc6', 'c3', 'Nf6', 'Bf4', 'Bg4', 'Qb3', 'Qd7'],
          idea: 'A quiet symmetrical structure. White plays the minority attack; Black seeks piece activity.'
        },
        {
          name: 'Karpov Variation',
          eco: 'B17',
          moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Nf3', 'Ngf6', 'Nxf6+', 'Nxf6', 'Bd3', 'Bg4', 'c3', 'e6'],
          idea: '4...Nd7 prepares ...Ngf6 without letting the structure be shattered by Nxf6+.'
        }
      ]
    },
    {
      id: 'scandinavian',
      name: 'Scandinavian Defence',
      eco: 'B01',
      side: 'b',
      family: 'Semi-Open',
      summary: 'Black challenges the centre on move one. Easy to learn, hard to refute, and it dodges most of White\'s preparation.',
      lines: [
        {
          name: 'Main Line, 3...Qa5',
          eco: 'B01',
          moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'c6', 'Bc4', 'Bf5', 'Bd2', 'e6', 'Qe2', 'Bb4'],
          idea: 'The queen sits safely on a5 behind ...c6; Black finishes development and plays a small-centre game.'
        },
        {
          name: 'Modern, 3...Qd6',
          eco: 'B01',
          moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qd6', 'd4', 'Nf6', 'Nf3', 'c6', 'Ne5', 'Nbd7', 'f4', 'Nb6'],
          idea: 'The queen eyes the d-file and stays out of the way of ...Bf5 and ...e6.'
        },
        {
          name: 'Modern Variation, 2...Nf6',
          eco: 'B01',
          moves: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Nxd5', 'c4', 'Nb6', 'Nf3', 'g6', 'Nc3', 'Bg7', 'Be3', 'O-O'],
          idea: 'Black recaptures with the knight instead, accepting a space deficit for rapid piece play.'
        }
      ]
    },
    {
      id: 'pirc-modern',
      name: 'Pirc & Modern',
      eco: 'B06-B09',
      side: 'b',
      family: 'Semi-Open',
      summary: 'Hypermodern defences: let White build the centre, fianchetto, and then tear it down with ...c5 or ...e5.',
      lines: [
        {
          name: 'Pirc, Classical',
          eco: 'B08',
          moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'Nf3', 'Bg7', 'Be2', 'O-O', 'O-O', 'c6', 'a4', 'Nbd7'],
          idea: 'Black completes the setup and prepares ...e5 or ...b5 depending on how White commits.'
        },
        {
          name: 'Pirc, Austrian Attack',
          eco: 'B09',
          moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6', 'f4', 'Bg7', 'Nf3', 'O-O', 'Bd3', 'Na6', 'O-O', 'c5'],
          idea: 'White\'s most aggressive try: four centre pawns and a kingside pawn storm. Black must counter fast.'
        },
        {
          name: 'Modern Defence',
          eco: 'B06',
          moves: ['e4', 'g6', 'd4', 'Bg7', 'Nc3', 'd6', 'f4', 'a6', 'Nf3', 'b5', 'Bd3', 'Nd7', 'O-O', 'Bb7'],
          idea: 'Black delays ...Nf6 entirely, keeping maximum flexibility and expanding on the queenside.'
        }
      ]
    },
    {
      id: 'alekhine',
      name: "Alekhine's Defence",
      eco: 'B02-B05',
      side: 'b',
      family: 'Semi-Open',
      summary: 'Provocation as strategy: 1...Nf6 invites White to chase the knight and over-extend in the centre.',
      lines: [
        {
          name: 'Modern Variation',
          eco: 'B04',
          moves: ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'd6', 'Nf3', 'Bg4', 'Be2', 'e6', 'O-O', 'Be7', 'c4', 'Nb6', 'exd6', 'cxd6'],
          idea: 'Black targets the loose e5/d4 pawns with pieces, aiming to prove them weak rather than strong.'
        },
        {
          name: 'Four Pawns Attack',
          eco: 'B03',
          moves: ['e4', 'Nf6', 'e5', 'Nd5', 'd4', 'd6', 'c4', 'Nb6', 'f4', 'dxe5', 'fxe5', 'Nc6', 'Be3', 'Bf5'],
          idea: 'White takes the invitation literally. Every pawn advanced is a pawn that can become a target.'
        }
      ]
    },

    /* ---------------------------- 1.d4 ------------------------------- */
    {
      id: 'queens-gambit',
      name: "Queen's Gambit",
      eco: 'D06-D69',
      side: 'w',
      family: 'Queen\'s Pawn',
      summary: 'Not really a gambit: 2.c4 offers a pawn Black cannot comfortably hold, in return for the ideal centre.',
      lines: [
        {
          name: 'QGD, Tartakower',
          eco: 'D58',
          moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'cxd5', 'Nxd5'],
          idea: 'Black solves the bad-bishop problem with ...b6 and ...Bb7 after releasing the tension.'
        },
        {
          name: "Queen's Gambit Accepted",
          eco: 'D27',
          moves: ['d4', 'd5', 'c4', 'dxc4', 'Nf3', 'Nf6', 'e3', 'e6', 'Bxc4', 'c5', 'O-O', 'a6', 'dxc5', 'Qxd1', 'Rxd1', 'Bxc5'],
          idea: 'Black gives up the centre for development and queenside expansion with ...a6 and ...b5.'
        },
        {
          name: 'Slav Defence',
          eco: 'D17',
          moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4', 'O-O', 'Nbd7'],
          idea: 'Supporting d5 with ...c6 keeps the c8-bishop\'s diagonal open - the Slav\'s whole point.'
        },
        {
          name: 'Semi-Slav, Meran',
          eco: 'D47',
          moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5', 'Bd3', 'Bb7'],
          idea: 'Black plays both ...c6 and ...e6, then unleashes the queenside with ...dxc4 and ...b5.'
        },
        {
          name: 'QGD, Exchange Variation',
          eco: 'D35',
          moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'Be7', 'e3', 'c6', 'Bd3', 'Nbd7', 'Qc2', 'O-O'],
          idea: 'The classic minority attack: White pushes b4-b5 to leave Black with a weak c-pawn.'
        }
      ]
    },
    {
      id: 'kings-indian',
      name: "King's Indian Defence",
      eco: 'E60-E99',
      side: 'b',
      family: 'Indian',
      summary: 'Black hands White the centre, castles, and then throws everything at the king with ...f5 and a kingside avalanche.',
      lines: [
        {
          name: 'Classical, Mar del Plata',
          eco: 'E97',
          moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
          idea: 'The purest race in chess: Black attacks with ...f5-f4-g5-g4, White with c5 and the c-file.'
        },
        {
          name: 'Samisch Variation',
          eco: 'E81',
          moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5', 'd5', 'Nh5'],
          idea: 'f3 shores up e4 and prepares g4 - White can castle either side, so Black must react precisely.'
        },
        {
          name: 'Fianchetto Variation',
          eco: 'E68',
          moves: ['d4', 'Nf6', 'c4', 'g6', 'Nf3', 'Bg7', 'g3', 'O-O', 'Bg2', 'd6', 'O-O', 'Nbd7', 'Nc3', 'e5'],
          idea: 'White\'s calmest answer. The g2-bishop defends the king, taking much of the sting out of ...f5.'
        },
        {
          name: 'Four Pawns Attack',
          eco: 'E76',
          moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4', 'O-O', 'Nf3', 'c5', 'd5', 'e6'],
          idea: 'White grabs everything; Black strikes at once with ...c5 and ...e6 before the centre stabilises.'
        }
      ]
    },
    {
      id: 'nimzo-indian',
      name: 'Nimzo-Indian Defence',
      eco: 'E20-E59',
      side: 'b',
      family: 'Indian',
      summary: 'The most respected answer to 1.d4: pin the c3-knight, trade bishop for knight, and play against the doubled pawns.',
      lines: [
        {
          name: 'Rubinstein Variation',
          eco: 'E49',
          moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'O-O', 'Bd3', 'd5', 'Nf3', 'c5', 'O-O', 'Nc6', 'a3', 'Bxc3', 'bxc3', 'dxc4', 'Bxc4', 'Qc7'],
          idea: 'A classic structural battle: White has the bishop pair and a big centre, Black the better pawns.'
        },
        {
          name: 'Classical (Capablanca)',
          eco: 'E32',
          moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2', 'O-O', 'a3', 'Bxc3+', 'Qxc3', 'b6', 'Bg5', 'Bb7', 'Nf3', 'd6'],
          idea: '4.Qc2 avoids the doubled pawns entirely, at the cost of time and central control.'
        }
      ]
    },
    {
      id: 'queens-indian',
      name: "Queen's Indian Defence",
      eco: 'E12-E19',
      side: 'b',
      family: 'Indian',
      summary: 'When White avoids the Nimzo with 3.Nf3, Black fianchettoes and fights for e4 with pieces.',
      lines: [
        {
          name: 'Main Line, 4.g3 Ba6',
          eco: 'E15',
          moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6', 'g3', 'Ba6', 'b3', 'Bb4+', 'Bd2', 'Be7', 'Bg2', 'c6', 'Bc3', 'd5'],
          idea: '...Ba6 hits c4 directly, forcing White to spend a move before completing the fianchetto.'
        }
      ]
    },
    {
      id: 'grunfeld',
      name: 'Grünfeld Defence',
      eco: 'D70-D99',
      side: 'b',
      family: 'Indian',
      summary: 'Black lets White build a huge pawn centre, then attacks it with pieces from a distance. Dynamic and demanding.',
      lines: [
        {
          name: 'Exchange Variation',
          eco: 'D85',
          moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7', 'Nf3', 'c5', 'Rb1', 'O-O', 'Be2', 'cxd4', 'cxd4', 'Qa5+'],
          idea: 'The g7-bishop and ...c5 pound d4. If the centre falls, Black is better; if it holds, White is winning.'
        },
        {
          name: 'Russian System',
          eco: 'D97',
          moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'Nf3', 'Bg7', 'Qb3', 'dxc4', 'Qxc4', 'O-O', 'e4', 'a6', 'Be2', 'b5'],
          idea: 'White recaptures on c4 with the queen and builds the centre; Black gains queenside space with ...a6 and ...b5.'
        }
      ]
    },
    {
      id: 'benoni',
      name: 'Benoni & Benko',
      eco: 'A56-A79',
      side: 'b',
      family: 'Indian',
      summary: 'Unbalanced from the start: Black takes a queenside majority and long diagonals in return for less space.',
      lines: [
        {
          name: 'Modern Benoni',
          eco: 'A70',
          moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'e6', 'Nc3', 'exd5', 'cxd5', 'd6', 'e4', 'g6', 'Nf3', 'Bg7', 'Be2', 'O-O'],
          idea: 'The ...b5 and ...c4 pawn breaks plus the g7-bishop give Black real winning chances - and real risk.'
        },
        {
          name: 'Benko Gambit',
          eco: 'A58',
          moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6', 'Bxa6', 'Nc3', 'd6', 'e4', 'Bxf1', 'Kxf1', 'g6'],
          idea: 'A pawn for permanent pressure on the a- and b-files. One of the soundest gambits ever played.'
        }
      ]
    },
    {
      id: 'dutch',
      name: 'Dutch Defence',
      eco: 'A80-A99',
      side: 'b',
      family: 'Queen\'s Pawn',
      summary: '1...f5 grabs e4 and declares kingside intentions immediately, at the cost of loosening the king.',
      lines: [
        {
          name: 'Leningrad Dutch',
          eco: 'A87',
          moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'g6', 'Nf3', 'Bg7', 'O-O', 'O-O', 'c4', 'd6', 'Nc3', 'Qe8'],
          idea: 'A King\'s Indian with the f-pawn already advanced. ...Qe8 prepares ...e5 and swings the queen to h5.'
        },
        {
          name: 'Stonewall Dutch',
          eco: 'A90',
          moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'e6', 'Nf3', 'd5', 'O-O', 'Bd6', 'c4', 'c6', 'b3', 'Qe7'],
          idea: 'The c6-d5-e6-f5 wall gives Black an unshakeable grip on e4 - and a permanently weak e5 square.'
        }
      ]
    },
    {
      id: 'london',
      name: 'London System',
      eco: 'D02',
      side: 'w',
      family: 'Queen\'s Pawn',
      summary: 'A setup, not a theory dump: d4, Bf4, e3, Nf3, c3, Bd3, Nbd2 against almost anything.',
      lines: [
        {
          name: 'vs ...d5 Setup',
          eco: 'D02',
          moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'e6', 'Nf3', 'c5', 'c3', 'Nc6', 'Nbd2', 'Bd6', 'Bg3', 'O-O', 'Bd3', 'b6'],
          idea: 'Trade the dark-squared bishops or keep them - either way White has a safe king and an easy plan of Ne5.'
        },
        {
          name: 'vs King\'s Indian Setup',
          eco: 'A48',
          moves: ['d4', 'Nf6', 'Bf4', 'g6', 'e3', 'Bg7', 'Nf3', 'O-O', 'Be2', 'd6', 'h3', 'Nbd7', 'O-O', 'Re8'],
          idea: 'h3 gives the bishop a retreat square before Black plays ...Nh5. Then c4 or e4 at leisure.'
        }
      ]
    },
    {
      id: 'trompowsky',
      name: 'Trompowsky Attack',
      eco: 'A45',
      side: 'w',
      family: 'Queen\'s Pawn',
      summary: '2.Bg5 on move two, before Black can pick a defence. Low theory, high practical value.',
      lines: [
        {
          name: 'Main Line, 2...Ne4',
          eco: 'A45',
          moves: ['d4', 'Nf6', 'Bg5', 'Ne4', 'Bf4', 'c5', 'f3', 'Qa5+', 'c3', 'Nf6', 'd5', 'Qb6', 'Bc1', 'e6', 'c4', 'exd5'],
          idea: 'White spends moves retreating but ends with a big centre; Black\'s queen sortie costs time too.'
        },
        {
          name: '2...e6 Variation',
          eco: 'A45',
          moves: ['d4', 'Nf6', 'Bg5', 'e6', 'e4', 'h6', 'Bxf6', 'Qxf6', 'Nf3', 'd6', 'Nc3', 'Nd7', 'Qd2', 'g5'],
          idea: 'White grabs the bishop pair and the full centre; Black gets dark-square play and the two bishops later.'
        }
      ]
    },
    {
      id: 'catalan',
      name: 'Catalan Opening',
      eco: 'E01-E09',
      side: 'w',
      family: 'Queen\'s Pawn',
      summary: 'A Queen\'s Gambit with the bishop on g2. Long-term pressure down the long diagonal, almost risk-free.',
      lines: [
        {
          name: 'Open Catalan',
          eco: 'E05',
          moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'd5', 'g3', 'Be7', 'Bg2', 'O-O', 'O-O', 'dxc4', 'Qc2', 'a6', 'Qxc4', 'b5'],
          idea: 'Black holds the c4 pawn temporarily; White regains it and keeps a lasting bind on the light squares.'
        },
        {
          name: 'Closed Catalan',
          eco: 'E08',
          moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'd5', 'g3', 'Be7', 'Bg2', 'O-O', 'O-O', 'Nbd7', 'Qc2', 'c6', 'Nbd2', 'b6'],
          idea: 'Black keeps the tension with ...c6. White prepares e4 and squeezes; Black waits for ...c5 or ...e5.'
        }
      ]
    },

    /* ---------------------------- Flank ------------------------------ */
    {
      id: 'english',
      name: 'English Opening',
      eco: 'A10-A39',
      side: 'w',
      family: 'Flank',
      summary: '1.c4 controls d5 from the wing and can transpose almost anywhere. Flexible, positional, and very safe.',
      lines: [
        {
          name: 'Symmetrical Variation',
          eco: 'A34',
          moves: ['c4', 'c5', 'Nf3', 'Nf6', 'Nc3', 'Nc6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nc7', 'O-O', 'e5', 'd3', 'Be7'],
          idea: 'Symmetry breaks with ...d5. The g2-bishop and pressure on the long diagonal are White\'s trumps.'
        },
        {
          name: 'Reversed Sicilian',
          eco: 'A29',
          moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'd5', 'cxd5', 'Nxd5', 'Bg2', 'Nb6', 'O-O', 'Be7'],
          idea: 'A Dragon Sicilian with colours reversed and an extra tempo - White plays for a small, durable edge.'
        },
        {
          name: 'Botvinnik System',
          eco: 'A26',
          moves: ['c4', 'e5', 'Nc3', 'Nc6', 'g3', 'g6', 'Bg2', 'Bg7', 'd3', 'd6', 'e4', 'Nge7', 'Nge2', 'O-O'],
          idea: 'The e4/c4/d3 pawn triangle. White clamps d5 and plays f4 or b4 depending on Black\'s setup.'
        }
      ]
    },
    {
      id: 'reti-kia',
      name: 'Réti & King\'s Indian Attack',
      eco: 'A04-A09',
      side: 'w',
      family: 'Flank',
      summary: 'Hypermodern White systems: develop first, choose a pawn structure once Black has committed.',
      lines: [
        {
          name: 'Réti Opening',
          eco: 'A09',
          moves: ['Nf3', 'd5', 'c4', 'e6', 'g3', 'Nf6', 'Bg2', 'Be7', 'O-O', 'O-O', 'b3', 'c5', 'Bb2', 'Nc6'],
          idea: 'Double fianchetto pressure against Black\'s centre, with d4 or e4 held in reserve.'
        },
        {
          name: "King's Indian Attack",
          eco: 'A07',
          moves: ['Nf3', 'd5', 'g3', 'Nf6', 'Bg2', 'e6', 'O-O', 'Be7', 'd3', 'O-O', 'Nbd2', 'c5', 'e4', 'Nc6', 'Re1', 'b5'],
          idea: 'A King\'s Indian with an extra tempo. The plan is fixed: e4, e5, Nf1-g3, and a kingside attack.'
        }
      ]
    }
  ];

  /* Flattens the book into one record per variation. */
  function allLines(openings) {
    var out = [];
    (openings || OPENINGS).forEach(function (opening) {
      opening.lines.forEach(function (line, index) {
        out.push({
          id: opening.id + ':' + index,
          openingId: opening.id,
          openingName: opening.name,
          family: opening.family,
          side: opening.side,
          name: line.name,
          eco: line.eco || opening.eco,
          moves: line.moves,
          idea: line.idea || ''
        });
      });
    });
    return out;
  }

  function byId(id) {
    for (var i = 0; i < OPENINGS.length; i++) if (OPENINGS[i].id === id) return OPENINGS[i];
    return null;
  }

  return { OPENINGS: OPENINGS, allLines: allLines, byId: byId };
});
