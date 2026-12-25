// The approved drawing menu (owner, 2026-12-25: all 59 kept). Copied from
// the gallery: docs/superpowers/specs/reference/drawings-gallery.html.
// The night run picks a subject drawing for each card, or "none"; the app
// gives "none" (and any value it does not know) a general backdrop.
const item = o => Object.freeze(o);
export const MENU = Object.freeze([
  item({ id: "digits", name: "Digits", group: "ai", fits: "Numbers, results, benchmarks" }),
  item({ id: "network", name: "Network", group: "ai", fits: "Models, training, how AI works" }),
  item({ id: "signal", name: "Signal", group: "ai", fits: "Tests, detection, measurement" }),
  item({ id: "circuit", name: "Circuit", group: "ai", fits: "Chips, hardware, computing history" }),
  item({ id: "tokens", name: "Tokens", group: "ai", fits: "Chatbots, language models, text" }),
  item({ id: "pixels", name: "Pixels", group: "ai", fits: "Image AI, vision, cameras" }),
  item({ id: "orbits", name: "Orbits", group: "science", fits: "Space, astronomy, gravity" }),
  item({ id: "helix", name: "Helix", group: "science", fits: "Biology, genes, medicine" }),
  item({ id: "waves", name: "Waves", group: "science", fits: "Physics, quantum, light and sound" }),
  item({ id: "molecule", name: "Molecule", group: "science", fits: "Chemistry, materials" }),
  item({ id: "cells", name: "Cells", group: "science", fits: "Cells, microbes, the body up close" }),
  item({ id: "prism", name: "Prism", group: "science", fits: "Light, color, how we measure the sky" }),
  item({ id: "growth", name: "Growth", group: "money", fits: "Compounding, returns, doubling" }),
  item({ id: "fork", name: "Fork", group: "money", fits: "Choices, trade-offs, costs" }),
  item({ id: "candles", name: "Candles", group: "money", fits: "Markets, prices, crashes" }),
  item({ id: "stacks", name: "Stacks", group: "money", fits: "Saving, budgets, splitting money" }),
  item({ id: "pie", name: "Pie", group: "money", fits: "Shares, spending, where money goes" }),
  item({ id: "exchange", name: "Exchange", group: "money", fits: "Currencies, trade, money history" }),
  item({ id: "soft", name: "Soft", group: "mind", fits: "Feelings, behavior, any mind card" }),
  item({ id: "neurons", name: "Neurons", group: "mind", fits: "Learning, memory, the brain" }),
  item({ id: "bubbles", name: "Bubbles", group: "mind", fits: "Conversation, communication" }),
  item({ id: "circles", name: "Circles", group: "mind", fits: "Relationships, groups, social life" }),
  item({ id: "maze", name: "Maze", group: "mind", fits: "Decisions, choices, problem solving" }),
  item({ id: "illusion", name: "Illusion", group: "mind", fits: "Perception, biases, how the brain is fooled" }),
  item({ id: "letter", name: "Letter", group: "business", fits: "Ideas with a name or acronym" }),
  item({ id: "flow", name: "Flow", group: "business", fits: "Processes, operations, queues" }),
  item({ id: "bottleneck", name: "Bottleneck", group: "business", fits: "Constraints, limits, capacity" }),
  item({ id: "tree", name: "Tree", group: "business", fits: "Teams, management, structure" }),
  item({ id: "balance", name: "Balance", group: "business", fits: "Trade-offs, two sides, deals" }),
  item({ id: "gears", name: "Gears", group: "business", fits: "Systems, rules, parts working together" }),
  item({ id: "stamp", name: "Stamp", group: "history", fits: "Origins, a dated event" }),
  item({ id: "timeline", name: "Timeline", group: "history", fits: "A year in context: it marks the card's own year" }),
  item({ id: "engraving", name: "Engraving", group: "history", fits: "Money history, old institutions" }),
  item({ id: "map", name: "Map", group: "history", fits: "Trade routes, voyages, exploration" }),
  item({ id: "column", name: "Column", group: "history", fits: "Ancient times, law, government" }),
  item({ id: "painted", name: "Painted", group: "culture", fits: "Art, painting, museums" }),
  item({ id: "stage", name: "Stage", group: "culture", fits: "Theatre, film, performance" }),
  item({ id: "notes", name: "Notes", group: "culture", fits: "Music, sound, rhythm" }),
  item({ id: "leaves", name: "Leaves", group: "nature", fits: "Plants, trees, forests" }),
  item({ id: "ocean", name: "Ocean", group: "nature", fits: "Oceans, water, weather" }),
  item({ id: "mountains", name: "Mountains", group: "nature", fits: "Mountains, geology, landscapes" }),
  item({ id: "pulse", name: "Pulse", group: "health", fits: "Heart, fitness, vital signs" }),
  item({ id: "sleep", name: "Sleep", group: "health", fits: "Sleep, rest, body clocks" }),
  item({ id: "plate", name: "Plate", group: "health", fits: "Food, nutrition, diets" }),
  item({ id: "crowd", name: "Crowd", group: "society", fits: "Population, surveys, groups of people" }),
  item({ id: "ballot", name: "Ballot", group: "society", fits: "Votes, elections, democracy" }),
  item({ id: "city", name: "City", group: "society", fits: "Cities, housing, how places are built" }),
  item({ id: "orbs", name: "Orbs", group: "general", fits: "General backdrop" }),
  item({ id: "coil", name: "Coil", group: "general", fits: "General backdrop" }),
  item({ id: "folds", name: "Folds", group: "general", fits: "General backdrop" }),
  item({ id: "topo", name: "Topo", group: "general", fits: "General backdrop" }),
  item({ id: "halftone", name: "Halftone", group: "general", fits: "General backdrop" }),
  item({ id: "moire", name: "Moiré", group: "general", fits: "General backdrop" }),
  item({ id: "chrome", name: "Chrome", group: "general", fits: "General backdrop" }),
  item({ id: "bands", name: "Bands", group: "general", fits: "General backdrop" }),
  item({ id: "glass", name: "Glass", group: "general", fits: "General backdrop" }),
  item({ id: "ribbon", name: "Ribbon", group: "general", fits: "General backdrop" }),
  item({ id: "cubes", name: "Cubes", group: "general", fits: "General backdrop" }),
  item({ id: "dunes", name: "Dunes", group: "general", fits: "General backdrop" }),
]);

export const GENERAL_IDS = Object.freeze(MENU.filter(m => m.group === 'general').map(m => m.id));
export const SUBJECT_IDS = Object.freeze(MENU.filter(m => m.group !== 'general').map(m => m.id));
export const HISTORY_IDS = Object.freeze(MENU.filter(m => m.group === 'history').map(m => m.id));

const SUBJECTS = new Set(SUBJECT_IDS);
export const isDrawingValue = v => v === 'none' || (typeof v === 'string' && SUBJECTS.has(v));
export const subjectOrNone = v => (typeof v === 'string' && SUBJECTS.has(v) ? v : 'none');
