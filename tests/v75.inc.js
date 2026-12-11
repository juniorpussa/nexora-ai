// V7.5 — anti-regressão das causas raiz (executa o CÓDIGO REAL da aplicação em sandbox; não prova qualidade artística)
const v75Sandbox = () => {
  const vm = require("vm"), el = () => ({ style: {}, dataset: {}, appendChild() {}, addEventListener() {}, querySelector: () => el(), insertBefore() {}, setAttribute() {}, value: "" });
  const win = { localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, addEventListener() {} }; win.window = win;
  const doc = { readyState: "complete", getElementById: () => null, createElement: () => el(), body: el(), addEventListener() {}, querySelector: () => null }; win.document = doc;
  const ctx = vm.createContext(Object.assign(win, { document: doc, console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Object, Array, String, Number, Promise, URL, Uint8Array, Float32Array, Error, RegExp, Event: function () {}, navigator: {} }));
  vm.runInContext(v5, ctx); return ctx.NX_V5;
};
section("V7.5 — personagens SEMPRE em vídeo (sem foto estática de pessoa, nem como contingência)");
{
  const sc = grab(html, /const NX_V189_SCENES = \[/, /\n\];/), keys = grab(html, /const NX_V189_STILL_KEYS/, /\n/);
  ok("manifesto legado: nenhuma cena usa 'photo_still' nem 'still:' de atleta", !/photo_still|still: "athlete/.test(sc) && /video_person/.test(sc));
  ok("o legado só gera stills de FUNDO (bg_*), nenhuma chave athlete_*", !/athlete_/.test(keys) && /bg_scene4_bench/.test(keys));
  ok("o ramo legado transforma cena de atleta em trecho de VÍDEO (mkSeg), nunca imagem", /source_type === "video_person"\) \{ return mkSeg\(i\); \}/.test(html) && !/scn\.source_type === "photo_still"/.test(html));
  ok("servidor recusa chaves athlete_* (allowlist sem pessoas)", !/^\s+athlete_[a-z_]+: SPORT_STILL_BASE/m.test(gen));
  ok("o keyframe/foto NÃO é carregado como contingência de vídeo para itens de pessoa", /item\.fallbackBlob && !window\.nxIsPersonItem\(item\)/.test(html));
  const peopleKeys = grab(html, /const NX_PEOPLE_STILL_KEYS/, /\n/), fnSrc = grab(html, /window\.nxIsPersonItem = /, /\n/);
  const w = {}; new Function("window", peopleKeys + "\n" + fnSrc)(w); const isP = w.nxIsPersonItem;
  ok("nxIsPersonItem: ação V5 (b2), demo, atleta e stillKey de atleta são 'pessoa'; produto não", isP({ act: { v5Kind: "b2" } }) && isP({ act: { demo: true } }) && isP({ stillKey: "athlete_b_deadlift", act: {} }) && !isP({ act: { product: true, v5Kind: "bp" } }) && !isP({ act: { b1Product: true, v5Kind: "b1" } }));
  const itemsSrc = grab(v5, /  function items\(/, /\n  function \w+\(/);
  ok("V5 nunca monta imagem: NX_V5.items só emite type:'video' e pula bloco sem clipe", /var base = \{ type: "video"/.test(itemsSrc) && /if \(!urls\[i\]\) return;/.test(itemsSrc) && !/type: "image"/.test(itemsSrc));
  ok("auditoria do manifesto exige ZERO fotos de pessoas (T13)", /photos\.length === 0 && bgs\.length === 3/.test(html));
}
section("V7.5 — produto ancorado na SUPERFÍCIE (nada de altura fixa) e zoom ancorado na base");
{
  let V = null; try { V = v75Sandbox(); } catch (e) { console.log("  (sandbox falhou: " + e.message + ")"); }
  ok("motor carregado (V7.5)", !!V && typeof V.anchorFromRows === "function");
  if (V) {
    const H = 1280, mkRows = (edges) => { const r = []; for (let y = 0; y < H; y++) { let v = 40, n = 0; edges.forEach((e) => { if (y >= e) n++; }); v = n === 0 ? 40 : n === 1 ? 150 : 80; r.push(v + (y % 3)); } return r; };
    const E = [0.54, 0.62, 0.70, 0.78], res = E.map((e) => V.anchorFromRows(mkRows([Math.round(e * H)]), H));
    ok("1 borda: a base acompanha a superfície em 4 alturas (não é constante)", res.every((r) => r.ok && r.mode === "counter") && new Set(res.map((r) => r.base)).size === 4 && res.every((r, i) => Math.abs(r.base - (E[i] + 0.04)) < 0.012), JSON.stringify(res.map((r) => r.base)));
    const P = [[0.56, 0.68], [0.60, 0.74]], pod = P.map(([a, b]) => V.anchorFromRows(mkRows([Math.round(a * H), Math.round(b * H)]), H));
    ok("2 bordas (pódio): a base cai dentro do topo, entre a borda traseira e a frontal", pod.every((r, i) => r.ok && r.mode === "podium" && r.base > P[i][0] && r.base < P[i][1]), JSON.stringify(pod));
    const flat = V.anchorFromRows(new Array(H).fill(90), H), noise = V.anchorFromRows(Array.from({ length: H }, (_, y) => 90 + (y % 2)), H);
    ok("sem borda confiável (liso/ruído): NÃO inventa — usa estúdio controlado com base conhecida", !flat.ok && flat.mode === "studio" && flat.base === V.STUDIO_BASE && !noise.ok && noise.base === V.STUDIO_BASE);
    ok("a base alvo deixa respiro (≥ 11%) para a legenda sob o produto até 72,5%", 0.725 - (0.60 + 0.012) >= 0.11 && /TARGET_BASE = 0\.60/.test(v5));
    const base = 0.60, worst = [[1.0, 1.08], [1.04, 1.15], [1.0, 1.12]].reduce((m, [z0, z1]) => { for (let e = 0; e <= 1.0001; e += 0.1) { const c = V.cameraAt({ z0, z1, pan: 0, anchorY: base, punch: { amt: 0.1, dur: 0.2 } }, e * 0.5, e, 1080, 1920), yb = 0.5 * 1920 + c.panY + (base - 0.5) * 1920 * c.scale; m = Math.max(m, Math.abs(yb - base * 1920)); } return m; }, 0);
    ok("zoom/punch ancorado: a linha de contato fica no mesmo pixel (desvio " + worst.toFixed(4) + " px)", worst < 0.01);
    ok("sem âncora a câmera segue igual (panY=0) — planos sem produto não mudam", V.cameraAt({ z0: 1, z1: 1.1, pan: 0 }, 0, 0.5, 1080, 1920).panY === 0);
    ok("compose usa a detecção (sem altura fixa), registra a âncora e cai em estúdio controlado", /anchorFromRows\(rowsOf\(bg2, W, H\), H\)/.test(v5) && /window\.__nxV5Anchors/.test(v5) && /studioSurface\(\)/.test(v5) && /baseFrac = TARGET_BASE/.test(v5));
    ok("compositor passa canvas.height à câmera e aplica panY (zoom na base)", /cameraAt\(mv, tlv, smoothCurve, canvas\.width, canvas\.height\)/.test(html) && /panY = nxCam\.panY/.test(html));
    const bad = [];
    [10, 15, 20, 30].forEach((sec) => {
      const its = V.items(sec, Array.from({ length: V.blocks(sec).length }, (_, i) => "u" + i), []);
      its.forEach((it, k) => [0.035, 0.07, 0.107].forEach((bh) => {
        const z = V.labelZone(it), r = V.captionPlacement(it, bh), eb = Math.min(bh, r.maxBandH), top = r.center - eb / 2, bot = r.center + eb / 2;
        if (bot > 0.725 + 2e-4 || top < 0.18 - 2e-4) bad.push(sec + "s#" + k + " fora da zona segura " + top.toFixed(3) + "-" + bot.toFixed(3));
        if (it.act.product && (!z || z.produtoInteiro !== true || (top < z.bottom - 1e-6 && bot > z.top + 1e-6))) bad.push(sec + "s#" + k + " legenda sobre o produto inteiro " + top.toFixed(3) + "-" + bot.toFixed(3) + (z ? " zona " + z.top.toFixed(3) + "-" + z.bottom.toFixed(3) : ""));
      }));
      const prod = its.filter((x) => x.act.product);
      ok(sec + " s: " + prod.length + " planos de produto com âncora na base", prod.length > 0 && prod.every((x) => x.v5Move.anchorY === 0.60));
    });
    ok("legendas e CTA: nenhuma sobre o produto inteiro, todas dentro de 18%–72,5% (todos os planos, 4 durações)", bad.length === 0, bad.slice(0, 4).join(" | "));
    const z = V.labelZone({ act: { product: true, v5Kind: "bp" }, v5Move: { z0: 1, z1: 1.15, macro: true, anchorY: 0.6 } });
    ok("a zona protegida cobre da topo da embalagem à sombra de contato (não só o rótulo central)", z.top < 0.30 && z.bottom > 0.60 && z.produtoInteiro === true, JSON.stringify(z));
  }
}
section("V7.5 — zoom + whoosh em TODOS os cortes (código real)");
{
  const V = v75Sandbox(), miss = [];
  [10, 15, 20, 30].forEach((sec) => {
    const its = V.items(sec, Array.from({ length: V.blocks(sec).length }, (_, i) => "u" + i), []), m0 = miss.length;
    its.forEach((it, k) => { const mv = it.v5Move || {}; if (!(mv.punch && mv.punch.amt > 0.015 && mv.punch.dur >= 0.1 && mv.punch.dur <= 0.27)) miss.push(sec + "s#" + k + " sem zoom de entrada"); if (typeof it.act.sfxKind !== "number") miss.push(sec + "s#" + k + " sem whoosh"); });
    ok(sec + " s: " + its.length + " planos, todos com zoom de entrada (0,10–0,27 s) e evento de whoosh", miss.length === m0, miss.slice(m0, m0 + 3).join(" | "));
  });
  ok("o renderizador aplica o punch (cameraAt) e agenda o whoosh por act.sfxKind", /cameraAt\(mv, tlv/.test(html) && /sfxKind/.test(html));
}
