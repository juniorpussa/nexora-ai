// Captura de tela local (100% gratuita): Chrome headless + DevTools Protocol. Uso:
//   node tools/shot.cjs <url> <saida.png> [largura] [altura] [jsAntes] [esperaMs] [fullpage=0|1] [mobile=0|1]
const { spawn } = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http");
const [url, out, W = "1440", H = "900", pre = "", wait = "2500", full = "0", mobile = "0"] = process.argv.slice(2);
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
const port = 9300 + Math.floor(Math.random() * 500), dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxshot-"));
const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + dir, "--no-first-run", "--hide-scrollbars", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--window-size=" + W + "," + H, "about:blank"], { stdio: "ignore" });
const get = (u) => new Promise((ok, no) => http.get(u, (r) => { let d = ""; r.on("data", (c) => (d += c)); r.on("end", () => ok(d)); }).on("error", no));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = JSON.parse(await get("http://127.0.0.1:" + port + "/json")); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl); let id = 0; const pend = new Map(); const logs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) logs.push(d.params.type + ": " + d.params.args.map((a) => a.value || a.description || "").join(" ")); else if (d.method === "Runtime.exceptionThrown") logs.push("EXC: " + (d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description || d.params.exceptionDetails.text)); };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: mobile === "1" });
  await send("Page.navigate", { url }); await sleep(+wait);
  if (pre) { const r = await send("Runtime.evaluate", { expression: pre, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) logs.push("PRE-EXC: " + JSON.stringify(r.result.exceptionDetails.exception)); await sleep(1500); }
  let clip; if (full === "1") { const m = await send("Page.getLayoutMetrics"); const c = m.result.cssContentSize || m.result.contentSize; clip = { x: 0, y: 0, width: c.width, height: Math.min(c.height, 9000), scale: 1 }; }
  const shot = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip, captureBeyondViewport: true } : {}) });
  fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  const metrics = await send("Runtime.evaluate", { expression: "JSON.stringify({gl: !!document.querySelector('#nxViewerCanvas'), w: document.documentElement.scrollWidth, ov: document.documentElement.scrollWidth > innerWidth})", returnByValue: true });
  console.log(out, metrics.result.result.value, logs.slice(0, 8).join(" | ")); ws.close(); proc.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} process.exit(0);
})().catch((e) => { console.error(e); proc.kill(); process.exit(1); });
