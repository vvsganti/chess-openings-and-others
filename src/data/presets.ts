/**
 * Built-in opening library.
 *
 * SAN move lists are copied verbatim from `legacy/src/openings.js` (already
 * engine-validated by the legacy project) — do not retype them from memory.
 * `tools/validate-presets.mjs` re-verifies every line against chess.js.
 */
import type { Opening, PresetLine } from '../types';
import { linesToTree } from '../lib/tree';

export const PRESET_LINES: Record<string, PresetLine[]> = {
  'preset-italian': [
    {
      name: 'Giuoco Piano, Main Line',
      eco: 'C54',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+', 'Bd2', 'Bxd2+', 'Nbxd2', 'd5', 'exd5', 'Nxd5'],
      annotations: {
        4: "Bc4 targets f7, the weakest square in Black's camp.",
        6: 'c3 prepares d4, claiming the full centre.',
        8: 'd4 strikes in the centre at once, challenging Black to react.',
        17: 'White builds the big centre with c3 and d4; Black hits back with ...d5 to free the position.',
      },
    },
    {
      name: 'Giuoco Pianissimo',
      eco: 'C53',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Nbd2', 'Ba7'],
      annotations: {
        8: 'd3 keeps the position closed, delaying the central clash.',
        10: 'Castling first — the plan unfolds slowly with Nb1-d2-f1-g3.',
        12: 'Re1 supports a future e4-e5 push and eyes the open e-file.',
        15: 'The slow modern treatment. White keeps the tension with d3 and manoeuvres Nb1-d2-f1-g3.',
      },
    },
    {
      name: 'Two Knights Defence',
      eco: 'C57',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Na5', 'Bb5+', 'c6', 'dxc6', 'bxc6', 'Be2', 'h6', 'Nf3', 'e4', 'Ne5', 'Bd6'],
      annotations: {
        6: 'Ng5 attacks f7 a second time, provoking a crisis.',
        7: 'd5! is the critical reply, striking back in the centre before White can consolidate.',
        9: 'Na5 chases the bishop away, though the knight lands offside on the rim.',
        19: 'Black gives a pawn for the initiative after 4.Ng5 d5 5.exd5 Na5, chasing the bishop and opening lines.',
      },
    },
    {
      name: 'Evans Gambit',
      eco: 'C52',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4', 'exd4', 'O-O', 'd6'],
      annotations: {
        6: 'The Evans Gambit: a pawn offered to deflect the bishop from c5.',
        8: 'c3 prepares d4 and threatens to trap the bishop on b4.',
        12: 'White delays recapturing the pawn, castling first to keep the initiative rolling.',
        13: 'A pawn to deflect the bishop and build a huge centre with c3 and d4 - romantic chess that still bites.',
      },
    },
    {
      name: 'Hungarian Defence',
      eco: 'C50',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'd6', 'dxe5', 'dxe5', 'Qxd8+', 'Bxd8'],
      annotations: {
        5: '3...Be7 avoids all the sharp tactics but concedes some ambition.',
        6: 'White grabs the full centre unopposed.',
        11: 'Black sidesteps all the sharp lines with 3...Be7, accepting a passive but solid game.',
      },
    },
  ],

  'preset-ruy-lopez': [
    {
      name: 'Closed, Chigorin',
      eco: 'C96',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Na5', 'Bc2', 'c5', 'd4', 'Qc7'],
      annotations: {
        4: '3.Bb5 pressures the knight that defends e5.',
        5: '3...a6 immediately asks the question of the bishop.',
        10: 'Re1 supports the e4 pawn before the coming central tension.',
        16: 'h3 rules out ...Bg4 pins before White commits to d4.',
        21: 'The main highway. White prepares d4 behind c3 and h3; Black expands on the queenside and holds e5.',
      },
    },
    {
      name: 'Berlin Defence',
      eco: 'C67',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6', 'Bxc6', 'dxc6', 'dxe5', 'Nf5', 'Qxd8+', 'Kxd8'],
      annotations: {
        5: '3...Nf6 counterattacks e4 instead of defending e5.',
        6: 'White gambits the e4 pawn temporarily, trusting the resulting structure.',
        10: 'Bxc6 trades the bishop pair for a favourable pawn structure ahead.',
        15: 'The Berlin Wall. Queens come off early and Black accepts a wrecked pawn structure for the bishop pair.',
      },
    },
    {
      name: 'Exchange Variation',
      eco: 'C68',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'f6', 'd4', 'exd4', 'Nxd4', 'c5', 'Ne2', 'Qxd1', 'Rxd1', 'Bd7'],
      annotations: {
        6: 'The Exchange Variation: White trades the bishop for the knight, doubling Black\'s pawns.',
        9: 'f6 supports e5 and prepares Bc8-e6, though it blocks the f6-knight\'s development.',
        15: 'Queens come off, heading into an endgame where White\'s healthy majority matters most.',
        17: 'White trades into a structure where the healthy kingside majority is a real long-term endgame asset.',
      },
    },
    {
      name: 'Marshall Attack',
      eco: 'C89',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'O-O', 'c3', 'd5', 'exd5', 'Nxd5', 'Nxe5', 'Nxe5', 'Rxe5', 'c6'],
      annotations: {
        8: 'Castling completes development just before the Marshall break arrives.',
        15: '15...d5! is the Marshall pawn sacrifice, ripping open the centre for the initiative.',
        16: "White accepts; the coming attack against the king is Black's compensation.",
        21: 'Black burns a pawn for a raging attack on the white king. Theory runs very deep here.',
      },
    },
    {
      name: 'Open Variation',
      eco: 'C80',
      san: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Nxe4', 'd4', 'b5', 'Bb3', 'd5', 'dxe5', 'Be6', 'c3', 'Bc5'],
      annotations: {
        9: '9...Nxe4 grabs the e4 pawn, opening the Open Variation.',
        10: "White strikes back in the centre at once, challenging the knight's outpost.",
        13: 'd5 gains space and gives the knight on e4 a stable home.',
        17: 'Black grabs e4 and plays for piece activity rather than the slow manoeuvring of the Closed lines.',
      },
    },
  ],

  'preset-qgd': [
    {
      name: 'QGD, Tartakower',
      eco: 'D58',
      san: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'b6', 'cxd5', 'Nxd5'],
      annotations: {
        2: '2.c4 offers a pawn Black cannot comfortably hold, fighting for the centre.',
        6: 'Bg5 pins the knight before White commits the kingside knight.',
        11: '11...h6 asks the bishop a question before releasing the central tension.',
        15: 'Black solves the bad-bishop problem with ...b6 and ...Bb7 after releasing the tension.',
      },
    },
    {
      name: 'QGD, Exchange Variation',
      eco: 'D35',
      san: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'cxd5', 'exd5', 'Bg5', 'Be7', 'e3', 'c6', 'Bd3', 'Nbd7', 'Qc2', 'O-O'],
      annotations: {
        6: 'The Exchange Variation clarifies the structure early, aiming for the minority attack.',
        12: 'Bd3 eyes h7 and prepares the eventual b4-b5 pawn storm.',
        14: 'Qc2 lines up behind the bishop, doubling pressure on h7.',
        15: 'The classic minority attack: White pushes b4-b5 to leave Black with a weak c-pawn.',
      },
    },
    {
      name: 'Slav Defence',
      eco: 'D17',
      san: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4', 'O-O', 'Nbd7'],
      annotations: {
        3: "2...c6 defends d5 solidly and keeps the bishop's route to f5 open for later development.",
        7: 'Black grabs the c4 pawn, planning to hold it or return it for development.',
        8: 'a4 stops ...b5 from defending the extra pawn.',
        15: "Supporting d5 with ...c6 keeps the c8-bishop's diagonal open - the Slav's whole point.",
      },
    },
    {
      name: 'Semi-Slav, Meran',
      eco: 'D47',
      san: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'e6', 'e3', 'Nbd7', 'Bd3', 'dxc4', 'Bxc4', 'b5', 'Bd3', 'Bb7'],
      annotations: {
        7: 'Playing both ...c6 and ...e6 is the Semi-Slav hallmark, keeping options flexible.',
        11: 'Black finally captures on c4, timed to meet Bxc4 with ...b5.',
        13: '13...b5 grabs queenside space the instant the bishop commits to c4.',
        15: 'Black plays both ...c6 and ...e6, then unleashes the queenside with ...dxc4 and ...b5.',
      },
    },
  ],

  'preset-sicilian-najdorf': [
    {
      name: 'Najdorf, English Attack',
      eco: 'B90',
      san: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O'],
      annotations: {
        1: '1...c5 fights for the centre asymmetrically, aiming for imbalance.',
        9: "5...a6 rules out Nb5 and Bb5, the key prophylactic point of the Najdorf move order.",
        14: 'f3 shores up e4 and readies queenside castling before the g4-g5 storm.',
        17: '5...a6 controls b5 and prepares ...e5 with tempo. White castles long and storms with g4-g5.',
      },
    },
    {
      name: 'Dragon, Yugoslav Attack',
      eco: 'B77',
      san: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2', 'Nc6', 'Bc4', 'Bd7'],
      annotations: {
        9: '5...g6 heads for the Dragon fianchetto, eyeing the long diagonal.',
        12: 'f3 supports e4 and prepares long castling for the Yugoslav Attack.',
        14: 'Qd2 connects the rooks and prepares to castle queenside, starting the race.',
        17: 'Opposite-side castling and a pure race: Black on the c-file, White down the h-file. Speed is everything.',
      },
    },
    {
      name: 'Sveshnikov',
      eco: 'B33',
      san: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6', 'Bg5', 'a6', 'Na3', 'b5'],
      annotations: {
        9: '5...e5 stakes a claim in the centre while conceding the d5 square.',
        10: 'Ndb5 heads for d6, the only way to justify the knight\'s detour.',
        13: '6...a6 kicks the knight before it can settle on d6.',
        15: 'Black accepts a hole on d5 and a backward d-pawn in exchange for enormous piece activity.',
      },
    },
    {
      name: 'Scheveningen',
      eco: 'B84',
      san: ['e4', 'c5', 'Nf3', 'e6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'd6', 'Be2', 'Be7', 'O-O', 'O-O', 'f4', 'Nc6'],
      annotations: {
        3: '2...e6 keeps the setup flexible, delaying the commitment of the d-pawn.',
        9: '5...d6 completes the small Scheveningen centre with pawns on d6 and e6.',
        14: 'f4 grabs extra kingside space and prepares an eventual e5 or f5 push.',
        15: 'The small centre - pawns on d6 and e6 - flexible, resilient, and ready to break with ...d5 or ...b5.',
      },
    },
  ],

  'preset-french': [
    {
      name: 'Winawer, Poisoned Pawn',
      eco: 'C18',
      san: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4', 'e5', 'c5', 'a3', 'Bxc3+', 'bxc3', 'Ne7', 'Qg4', 'Qc7', 'Qxg7', 'Rg8', 'Qxh7', 'cxd4'],
      annotations: {
        5: '3...Bb4 pins the knight, the defining move of the Winawer.',
        6: 'e5 gains space and fixes the pawn chain, though the c3-knight is now pinned.',
        12: 'Qg4 attacks g7, forcing Black to accept damage or lose castling rights.',
        17: 'Black trades the dark-squared bishop for structural damage, then races on the queenside while White eats kingside pawns.',
      },
    },
    {
      name: 'Advance Variation',
      eco: 'C02',
      san: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5', 'c3', 'Nc6', 'Nf3', 'Qb6', 'a3', 'Nh6', 'b4', 'cxd4', 'cxd4', 'Nf5'],
      annotations: {
        4: '3.e5 locks the centre, defining the pawn chain both sides will fight over.',
        5: '3...c5 attacks the base of the chain immediately.',
        9: 'Qb6 adds pressure to d4, the chain\'s other pressure point.',
        15: 'The pawn chain defines everything: Black chews at its base with ...c5 and ...f6, White defends d4 and plays on the kingside.',
      },
    },
    {
      name: 'Tarrasch Variation',
      eco: 'C09',
      san: ['e4', 'e6', 'd4', 'd5', 'Nd2', 'c5', 'exd5', 'exd5', 'Ngf3', 'Nc6', 'Bb5', 'Bd6', 'dxc5', 'Bxc5', 'O-O', 'Ne7'],
      annotations: {
        4: '3.Nd2 avoids the pin on c3 and keeps the pawn structure intact.',
        6: 'White resolves the tension, leaving Black with an isolated queen pawn.',
        10: 'Bb5 pins the knight before Black can consolidate the centre.',
        15: '3.Nd2 keeps the pawn structure healthy. Black gets an isolated queen pawn with free piece play.',
      },
    },
    {
      name: 'Classical, Steinitz',
      eco: 'C11',
      san: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5', 'Nf3', 'Nc6', 'Be3', 'cxd4', 'Nxd4', 'Bc5'],
      annotations: {
        6: 'e5 gains space and kicks the knight, gaining a tempo for the attack.',
        8: 'f4 reinforces e5 and prepares a kingside pawn storm.',
        9: '5...c5 undermines the base of White\'s chain without delay.',
        15: 'White grabs space with e5 and f4; Black undermines with ...c5 and pressures d4.',
      },
    },
    {
      name: 'Rubinstein Variation',
      eco: 'C10',
      san: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Nd7', 'Nf3', 'Ngf6', 'Nxf6+', 'Nxf6', 'Bd3', 'c5', 'dxc5', 'Bxc5'],
      annotations: {
        5: '3...dxe4 resolves the centre immediately, trading space for simplicity.',
        7: 'Nd7 prepares to recapture on f6 with the knight, avoiding a damaged structure.',
        10: 'The trade on f6 is almost forced, clarifying the position early.',
        15: 'Black resolves the centre immediately, solving the bad-bishop problem at the cost of some space.',
      },
    },
    {
      name: 'Exchange Variation',
      eco: 'C01',
      san: ['e4', 'e6', 'd4', 'd5', 'exd5', 'exd5', 'Nf3', 'Nf6', 'Bd3', 'Bd6', 'O-O', 'O-O', 'Bg5', 'Bg4', 'Nbd2', 'Nbd7'],
      annotations: {
        4: 'The Exchange Variation trades off the tension at once, aiming for a level but rich middlegame.',
        8: 'Bd3 develops toward the kingside, eyeing h7 in symmetrical structures.',
        12: "Bg5 pins the knight, mirroring Black's own developing scheme.",
        15: 'Symmetrical and drawish on the surface - the win goes to whoever creates an imbalance first.',
      },
    },
  ],

  'preset-kings-indian': [
    {
      name: 'Classical, Mar del Plata',
      eco: 'E97',
      san: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5', 'O-O', 'Nc6', 'd5', 'Ne7'],
      annotations: {
        3: "1...Nf6 and ...g6 head for the King's Indian fianchetto setup.",
        11: '6...e5 stakes a claim in the centre, the defining break of the KID.',
        14: 'd5 closes the centre, signalling that both sides will race on opposite wings.',
        15: 'The purest race in chess: Black attacks with ...f5-f4-g5-g4, White with c5 and the c-file.',
      },
    },
    {
      name: 'Samisch Variation',
      eco: 'E81',
      san: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f3', 'O-O', 'Be3', 'e5', 'd5', 'Nh5'],
      annotations: {
        6: 'White claims the full centre with pawns on c4, d4, and e4.',
        8: 'f3 shores up e4 and prepares g4, the hallmark of the Samisch.',
        11: '6...e5 challenges the centre before White can fully mobilise.',
        13: 'f3 shores up e4 and prepares g4 - White can castle either side, so Black must react precisely.',
      },
    },
    {
      name: 'Fianchetto Variation',
      eco: 'E68',
      san: ['d4', 'Nf6', 'c4', 'g6', 'Nf3', 'Bg7', 'g3', 'O-O', 'Bg2', 'd6', 'O-O', 'Nbd7', 'Nc3', 'e5'],
      annotations: {
        4: 'White develops the knight to f3 rather than c3 first, keeping options flexible before committing to g3.',
        6: "White fianchettoes too, aiming to neutralise the g7-bishop's diagonal.",
        9: "5...d6 completes the classic King's Indian pawn skeleton.",
        13: "White's calmest answer. The g2-bishop defends the king, taking much of the sting out of ...f5.",
      },
    },
    {
      name: 'Four Pawns Attack',
      eco: 'E76',
      san: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'f4', 'O-O', 'Nf3', 'c5', 'd5', 'e6'],
      annotations: {
        6: 'White pushes a fourth pawn to e4, building a huge but potentially overextended centre.',
        8: 'f4 grabs a fourth centre pawn, the most ambitious try against the KID.',
        11: 'Black strikes back immediately with ...c5, before the four-pawn centre can consolidate.',
        13: 'White grabs everything; Black strikes at once with ...c5 and ...e6 before the centre stabilises.',
      },
    },
  ],
};

export const PRESET_OPENINGS: Opening[] = [
  {
    id: 'preset-italian',
    name: 'Italian Game',
    color: 'w',
    eco: 'C50-C54',
    description:
      "The oldest way to meet 1...e5: develop the bishop to c4, eye f7, and fight for the centre with c3 and d4.",
    tree: linesToTree(PRESET_LINES['preset-italian']),
    preset: true,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'preset-ruy-lopez',
    name: 'Ruy Lopez',
    color: 'w',
    eco: 'C60-C99',
    description:
      'The Spanish Game. 3.Bb5 pressures the knight that defends e5 and leads to the richest structures in classical chess.',
    tree: linesToTree(PRESET_LINES['preset-ruy-lopez']),
    preset: true,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'preset-qgd',
    name: "Queen's Gambit Declined",
    color: 'w',
    eco: 'D17-D58',
    description:
      "Not really a gambit: 2.c4 offers a pawn Black cannot comfortably hold. These lines cover the main ways Black declines it — Tartakower, Exchange, Slav, and Semi-Slav Meran.",
    tree: linesToTree(PRESET_LINES['preset-qgd']),
    preset: true,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'preset-sicilian-najdorf',
    name: 'Sicilian Defence (Najdorf)',
    color: 'b',
    eco: 'B33-B90',
    description:
      'The most popular and most analysed answer to 1.e4. Black fights for the centre asymmetrically and plays for a win — here via the Najdorf and its sharpest cousins.',
    tree: linesToTree(PRESET_LINES['preset-sicilian-najdorf']),
    preset: true,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'preset-french',
    name: 'French Defence',
    color: 'b',
    eco: 'C00-C19',
    description:
      "Black stakes a claim in the centre with ...e6 and ...d5, accepting a passive light-squared bishop for a rock-solid chain.",
    tree: linesToTree(PRESET_LINES['preset-french']),
    preset: true,
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'preset-kings-indian',
    name: "King's Indian Defence",
    color: 'b',
    eco: 'E60-E99',
    description:
      "Black hands White the centre, castles, and then throws everything at the king with ...f5 and a kingside avalanche.",
    tree: linesToTree(PRESET_LINES['preset-kings-indian']),
    preset: true,
    createdAt: 0,
    updatedAt: 0,
  },
];
