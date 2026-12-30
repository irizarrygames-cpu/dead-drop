'use strict';
/* The Deep: thirty-two caverns that look nothing like each other. Every one has its own name, shape, stone and the
   things that fill it, and a cave never uses the same one twice.
   layout: how it is built. tint: the colour of its stone (null = the sandbox's own). thing: what fills it.
   green: how much grows there. ice: slippery, with snow on the flats. */
(function (root) {
const T = (name, layout, tint, thing, green, extra) => Object.assign({ name, layout, tint, thing, green }, extra);
const START = T('Glow Lake', 'half', null, 'none', 1);
/* these have a lake you can dive in, so a drowned wall or a side cave can go in them */
const WET = [
  T('Frozen Cathedral', 'cathedral', [0.8, 0.9, 1.1], 'icicles', 0.08, { ice: true }),
  T('Crystal Hall', 'columns', [0.56, 0.38, 0.98], 'crystals', 0.3),
  T('Mushroom Forest', 'terraces', [0.34, 0.58, 0.36], 'mushrooms', 1.3),
  T('Drowned Ruins', 'flooded', [0.42, 0.56, 0.54], 'ruins', 0.7),
  T('Coral Grotto', 'flooded', [0.95, 0.46, 0.52], 'coral', 0.5),
  T('Bone Lake', 'half', [0.86, 0.8, 0.66], 'bones', 0.15),
  T('Root Garden', 'arches', [0.56, 0.37, 0.2], 'roots', 1.2),
  T('Flower Meadow', 'low', [0.6, 0.7, 0.28], 'flowers', 1.6),
  T('Golden Hall', 'cathedral', [1.1, 0.76, 0.2], 'ruins', 0.25),
  T('Midnight Pool', 'half', [0.14, 0.18, 0.44], 'eggs', 0.35),
  T('Red Canyon', 'terraces', [0.9, 0.3, 0.16], 'spires', 0.2),
  T('Moss Arches', 'arches', [0.22, 0.52, 0.24], 'roots', 1.5),
  T('Bamboo Spring', 'columns', [0.62, 0.74, 0.42], 'bamboo', 0.9),
  T('Salt Caves', 'columns', [1.0, 0.96, 0.94], 'salt', 0.05),
  T('Jelly Lagoon', 'flooded', [0.36, 0.34, 0.9], 'eggs', 0.5),
  T('Old Mine', 'low', [0.6, 0.44, 0.24], 'mine', 0.25),
  T('Spider Nest', 'low', [0.34, 0.3, 0.38], 'webs', 0.1),
  T('Sunset Steps', 'terraces', [1.1, 0.56, 0.26], 'flowers', 0.8),
  T('Emerald Deep', 'cathedral', [0.1, 0.74, 0.46], 'crystals', 0.45, { gem: [0.3, 1, 0.6] }),
  T('Ice Shelf', 'half', [0.46, 0.86, 0.98], 'icicles', 0.1, { ice: true })
];
/* no dry way round: stepping stones over lava or spikes, islands, or a river cutting the floor in two */
const WILD = [
  T('Lava Forge', 'lava', [0.36, 0.18, 0.18], 'obsidian', 0),
  T('Magma Halls', 'lava', [0.24, 0.2, 0.22], 'crystals', 0, { gem: [1, 0.36, 0.16] }),
  T('Ash Crossing', 'lava', [0.5, 0.47, 0.47], 'bones', 0),
  T('Obsidian Bridge', 'lava', [0.3, 0.16, 0.4], 'obsidian', 0),
  T('Spike Pit', 'chasm', [0.56, 0.45, 0.38], 'spires', 0.15),
  T('Bone Chasm', 'chasm', [0.8, 0.74, 0.62], 'bones', 0.05),
  T('Web Abyss', 'chasm', [0.26, 0.2, 0.36], 'webs', 0.05),
  T('Stepping Isles', 'islands', [0.24, 0.74, 0.7], 'flowers', 1),
  T('Fungus Isles', 'islands', [0.62, 0.3, 0.7], 'mushrooms', 0.7),
  T('Lantern River', 'river', [0.82, 0.54, 0.28], 'mine', 0.4),
  T('Rose River', 'river', [0.88, 0.46, 0.68], 'crystals', 0.6, { gem: [1, 0.55, 0.75] })
];
const Themes = { START, WET, WILD, ALL: [START, ...WET, ...WILD] };
if (typeof module !== 'undefined' && module.exports) module.exports = Themes; else root.DeepThemes = Themes;
})(this);
