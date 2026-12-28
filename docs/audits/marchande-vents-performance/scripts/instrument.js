/**
 * Init script, serialised into the page by Playwright: it must stand alone. Counts what WebGL is
 * asked to draw and times each animation frame. With `virtual`, the clock only moves when
 * `__perf.step()` says so (or `__perf.run(true)`), so that two builds show the same instants.
 *
 * Two experiments: `split` times the GPU pass by pass (shadow, scene, post) in place of the whole
 * frame; `preserve: false` asks for a context that does not keep its drawing buffer. With
 * `multiDraw: false` the context lacks WEBGL_multi_draw, as some phones do.
 */
export function instrument({ virtual, split = false, preserve = true, multiDraw = true }) {
  const realNow = performance.now.bind(performance);
  const realRaf = window.requestAnimationFrame.bind(window);
  let now = 1000;
  let running = false;
  let queue = new Map();
  let ids = 0;
  let gl = null;
  let timer = null;
  let frames = null;
  let current = null;
  let size = [0, 0];
  let open = null;
  let timed = null;
  if (!preserve) {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return getContext.call(this, type, options && { ...options, preserveDrawingBuffer: false });
    };
  }
  const pending = [];
  const live = { textures: 0, buffers: 0, programs: 0, vertexArrays: 0, renderbuffers: 0 };

  const fresh = () => ({
    // Ranges listed by multi-draw calls, each of which `calls` counts once.
    subDraws: 0,
    calls: { scene: 0, shadow: 0, post: 0 },
    tris: { scene: 0, shadow: 0, post: 0 },
  });
  const count = (mode, vertices, instances, arrays) => {
    if (!current) return;
    const [w, h] = size;
    const pass =
      w === h && (w === 1024 || w === 2048)
        ? "shadow"
        : arrays && vertices === 3
          ? "post"
          : "scene";
    if (split && timer && pass !== timed) {
      if (timed) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        pending.push({ query: open, frame: current, pass: timed });
      }
      open = gl.createQuery();
      gl.beginQuery(timer.TIME_ELAPSED_EXT, open);
      timed = pass;
    }
    current.calls[pass]++;
    if (mode === 4) current.tris[pass] += (vertices / 3) * instances;
  };

  const proto = WebGL2RenderingContext.prototype;
  const wrap = (name, before) => {
    const own = proto[name];
    proto[name] = function (...args) {
      // The wrapped call's own context is the only handle there is on the app's.
      // eslint-disable-next-line @typescript-eslint/no-this-alias
      gl ??= this;
      before(...args);
      return own.apply(this, args);
    };
  };
  wrap("viewport", (x, y, w, h) => (size = [w, h]));
  wrap("drawArrays", (mode, first, n) => count(mode, n, 1, true));
  wrap("drawElements", (mode, n) => count(mode, n, 1, false));
  wrap("drawArraysInstanced", (mode, first, n, k) => count(mode, n, k, true));
  wrap("drawElementsInstanced", (mode, n, type, offset, k) => count(mode, n, k, false));
  wrap("drawRangeElements", (mode, start, end, n) => count(mode, n, 1, false));
  for (const [kind, key] of [
    ["Texture", "textures"],
    ["Buffer", "buffers"],
    ["Program", "programs"],
    ["VertexArray", "vertexArrays"],
    ["Renderbuffer", "renderbuffers"],
  ]) {
    wrap(`create${kind}`, () => live[key]++);
    wrap(`delete${kind}`, (object) => object && live[key]--);
  }
  // Batched draws go through an extension: one call each, however many ranges it lists.
  const getExtension = proto.getExtension;
  const wrapped = new WeakSet();
  proto.getExtension = function (name) {
    if (!multiDraw && name === "WEBGL_multi_draw") return null;
    const ext = getExtension.call(this, name);
    if (ext && name === "WEBGL_multi_draw" && !wrapped.has(ext)) {
      wrapped.add(ext);
      const sum = (list, offset, n) => {
        let total = 0;
        for (let i = 0; i < n; i++) total += list[offset + i];
        return total;
      };
      const elements = ext.multiDrawElementsWEBGL.bind(ext);
      ext.multiDrawElementsWEBGL = (mode, counts, co, type, starts, so, n) => {
        count(mode, sum(counts, co, n), 1, false);
        if (current) current.subDraws += n;
        return elements(mode, counts, co, type, starts, so, n);
      };
      const arrays = ext.multiDrawArraysWEBGL.bind(ext);
      ext.multiDrawArraysWEBGL = (mode, firsts, fo, counts, co, n) => {
        count(mode, sum(counts, co, n), 1, false);
        if (current) current.subDraws += n;
        return arrays(mode, firsts, fo, counts, co, n);
      };
    }
    return ext;
  };

  const collect = () => {
    if (!gl || !timer) return;
    while (pending.length) {
      const { query, frame, pass } = pending[0];
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) break;
      if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) {
        const ms = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        if (pass) (frame.passes ??= {})[pass] = (frame.passes[pass] ?? 0) + ms;
        else frame.gpu = ms;
      }
      gl.deleteQuery(query);
      pending.shift();
    }
  };

  const tick = (stamp) => {
    const due = queue;
    queue = new Map();
    for (const callback of due.values()) {
      let query = null;
      if (frames && gl) {
        timer ??= gl.getExtension("EXT_disjoint_timer_query_webgl2");
        if (timer && !split) {
          query = gl.createQuery();
          gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
        }
      }
      current = fresh();
      const drawn = current;
      const before = realNow();
      callback(stamp);
      const cpu = realNow() - before;
      // The same object the queries of a split frame write to.
      const frame = Object.assign(drawn, { at: stamp, cpu, gpu: null });
      current = null;
      if (timed) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        pending.push({ query: open, frame, pass: timed });
        timed = null;
      }
      const drew = frame.calls.scene + frame.calls.post > 0;
      if (query) {
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        if (drew) pending.push({ query, frame });
        else gl.deleteQuery(query);
      }
      if (frames && drew) frames.push(frame);
    }
    collect();
  };

  window.requestAnimationFrame = (callback) => {
    queue.set(++ids, callback);
    return ids;
  };
  window.cancelAnimationFrame = (id) => queue.delete(id);
  if (virtual) performance.now = () => now;
  const loop = (stamp) => {
    if (!virtual) tick(stamp);
    else {
      if (running) now += 1000 / 60;
      tick(now);
    }
    realRaf(loop);
  };
  realRaf(loop);

  window.__perf = {
    start() {
      frames = [];
    },
    async stop() {
      for (let i = 0; i < 30 && pending.length; i++)
        await new Promise((done) => realRaf(() => done()));
      const out = frames;
      frames = null;
      return out;
    },
    /** Moves the virtual clock by `seconds`, `hz` pictures a second. */
    step(seconds, hz = 60) {
      for (let i = 0; i < Math.round(seconds * hz); i++) {
        now += 1000 / hz;
        tick(now);
      }
    },
    /** Lets time pass with no frame at all, as for a tab left in the background. */
    skip(seconds) {
      now += seconds * 1000;
    },
    run(on) {
      running = on;
    },
    memory: () => ({ ...live }),
    environment() {
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        renderer: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        gpuTimer: Boolean(gl.getExtension("EXT_disjoint_timer_query_webgl2")),
        userAgent: navigator.userAgent,
        cores: navigator.hardwareConcurrency,
        devicePixelRatio,
      };
    },
  };
}
