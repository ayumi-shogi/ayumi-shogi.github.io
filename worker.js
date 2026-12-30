// Runs the engine off the main thread.
let x, mem; const enc = new TextEncoder(), dec = new TextDecoder();
const put = s => { const b = enc.encode(s); new Uint8Array(mem.buffer).set(b, x.buf()); return b.length; };
const read = n => JSON.parse(dec.decode(new Uint8Array(mem.buffer, x.buf(), n)));
onmessage = async ({ data: d }) => {
  try {
    if (d.t === 'init') {
      const mod = d.mod || await WebAssembly.compile(d.bytes); let cur = 0;
      const inst = await WebAssembly.instantiate(mod, { env: { now: () => performance.now(), info: (p, l) => postMessage({ t: 'info', id: self.cur, r: JSON.parse(dec.decode(new Uint8Array(mem.buffer, p, l))) }) } });
      x = inst.exports; mem = x.memory; if (!x.init(d.tt || 16)) throw new Error('memory'); x.seed(Math.floor(Math.random() * 4e9)); postMessage({ t: 'ready', mod }); return;
    }
    self.cur = d.id; if (d.t === 'new') { x.newgame(); postMessage({ t: 'r', id: d.id, r: null }); return; }
    if (d.fresh) x.newgame();
    if (!x.setpos(put(d.pos)) && !(d.alt && x.setpos(put(d.alt)))) { postMessage({ t: 'r', id: d.id, r: null }); return; }
    let r; if (d.t === 'level') r = read(x.level(d.lv)); else if (d.t === 'go') r = read(x.go(d.nodes || 0, d.ms || 0, d.depth || 0, d.multi || 1, d.info ? 1 : 0)); else if (d.t === 'mate') r = read(x.mate(d.nodes || 100000));
    postMessage({ t: 'r', id: d.id, r });
  } catch (e) { postMessage({ t: 'err', id: d.id, m: String(e && e.message || e) }); }
};
