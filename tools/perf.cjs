// Desempenho local e gratuito (Chrome headless + CDP): LCP, CLS, long tasks (TBT), peso transferido, INP aproximado.
//   node tools/perf.cjs <url> [largura] [altura] [mobile=0|1] [cpuThrottle=1]
const { spawn } = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http");
const [url, W = "1440", H = "900", mobile = "0", cpu = "1"] = process.argv.slice(2);
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
const port = 9800 + Math.floor(Math.random() * 500), dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxperf-"));
const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + dir, "--no-first-run", "--window-size=" + W + "," + H].concat((process.env.NX_FLAGS || "").split(" ").filter(Boolean), ["about:blank"]), { stdio: "ignore" });
const get = (u) => new Promise((ok, no) => http.get(u, (r) => { let d = ""; r.on("data", (c) => (d += c)); r.on("end", () => ok(d)); }).on("error", no));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = JSON.parse(await get("http://127.0.0.1:" + port + "/json")); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl); let id = 0; const pend = new Map(); let bytes = 0, reqs = 0;
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method === "Network.loadingFinished") { bytes += d.params.encodedDataLength || 0; reqs++; } };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: mobile === "1" });
  if (+cpu > 1) await send("Emulation.setCPUThrottlingRate", { rate: +cpu });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__p={lcp:0,cls:0,tbt:0,lt:0,ev:0};new PerformanceObserver(l=>{for(const e of l.getEntries())__p.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput){__p.cls+=e.value;(__p.sh=__p.sh||[]).push([Math.round(e.startTime),+e.value.toFixed(3),(e.sources||[]).map(s=>s.node&&((s.node.id?'#'+s.node.id:'')+'.'+(s.node.className&&s.node.className.baseVal===undefined?String(s.node.className).slice(0,40):'')+s.node.nodeName)).join(',')])}}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries()){__p.lt++;if(e.duration>50)__p.tbt+=e.duration-50}}).observe({type:'longtask',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId){__p.ev=Math.max(__p.ev,e.duration);(__p.evl=__p.evl||[]).push([e.name,Math.round(e.duration),Math.round(e.processingStart-e.startTime),e.target&&e.target.nodeName+'.'+String(e.target.className).slice(0,30)])}}).observe({type:'event',durationThreshold:16,buffered:true});" });
  if (process.env.NX_PROBE) await send("Page.addScriptToEvaluateOnNewDocument", { source: fs.readFileSync(process.env.NX_PROBE, "utf8") });
  if (process.env.NX_BLOCK) await send("Network.setBlockedURLs", { urls: process.env.NX_BLOCK.split(",") });
  if (process.env.NX_LOGGED) await send("Page.addScriptToEvaluateOnNewDocument", { source: "localStorage.setItem('sb-test-auth-token','{}')" });
  if (process.env.NX_CSS) await send("Page.addScriptToEvaluateOnNewDocument", { source: "document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=" + JSON.stringify(process.env.NX_CSS) + ";document.head.appendChild(s)})" });
  await send("Page.navigate", { url }); await sleep(6000);
  // interações: clique em botões e abertura da paleta, para medir INP aproximado
  await send("Runtime.evaluate", { expression: "document.dispatchEvent(new KeyboardEvent('keydown',{key:'k',ctrlKey:true,bubbles:true}));" });
  for (const [x, y] of [[300, 500], [700, 300], [1000, 60]]) { await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); await sleep(400); }
  await sleep(1000);
  if (process.env.NX_PROBE) { const pr = await send("Runtime.evaluate", { expression: "JSON.stringify(__t.filter((x,i,a)=>i==0||x.slice(1).join()!=a[i-1].slice(1).join()))", returnByValue: true }); console.log("PROBE", pr.result.result.value); }
  const r = await send("Runtime.evaluate", { expression: "JSON.stringify(Object.assign({}, __p, {ev2:(__p.evl||[])}, {ttfbDom: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd), load: Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)}))", returnByValue: true });
  const p = JSON.parse(r.result.result.value);
  console.log(JSON.stringify({ shifts: p.sh, events: p.ev2, url, viewport: W + "x" + H, mobile: mobile === "1", cpuThrottle: +cpu, LCP_ms: Math.round(p.lcp), CLS: +p.cls.toFixed(4), TBT_ms: Math.round(p.tbt), longTasks: p.lt, INP_aprox_ms: Math.round(p.ev), DOMContentLoaded_ms: p.ttfbDom, load_ms: p.load, transferKB: Math.round(bytes / 1024), requests: reqs }));
  ws.close(); proc.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} process.exit(0);
})().catch((e) => { console.error(e); proc.kill(); process.exit(1); });
