/* The STITCHES test's stand-in for the rooms it is freed by (STITCHES in
   index.html, "freeing it"): a climb of five rooms, each giving a piece
   (`piece: n`), and two rooms apart, the second the one that frees it
   (`frees: 'stitches'`). One module, both calls, as a module may. It names
   nothing; its bosses only stand there, so a fight is had by the test. */
const room = (name, extra) => Object.assign({ name, tag: 'stand-in', bg: '#06070a', grid: '#141822', grid2: '#1e2433',
  wall: '#475569', glow: 'rgba(226,232,240,0.12)', accent: '#e2e8f0', music: 'void', pool: [['grunt', 1]] }, extra);
const still = (name, col) => ({ name, col, r: 40, sides: 7, hpMul: 0.5, spd: 40,
  ai(e, dt) { steer(e, 0, 0, 1, dt); } });
VR.rooms({
  rooms: [0, 1, 2, 3, 4].map(n => room('CLIMB ' + n, { boss: 'xsb', piece: n })),
  bosses: { xsb: still('THE KEEPER OF A PIECE', '#f1f5f9') }
});
VR.apart({
  title: 'the stand-ins',
  rooms: [room('ANOTHER ROOM', { boss: 'xob' }), room('ITS ROOM', { boss: 'xfb', frees: 'stitches' })],
  bosses: { xob: still('ANOTHER STAND-IN', '#e2e8f0'), xfb: still('THE ONE WHO HOLDS IT', '#e7e0d0') },
  ev(name) { globalThis.__stEvs = (globalThis.__stEvs || '') + name[0]; }
});
