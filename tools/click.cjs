// Clique real (Input.dispatchMouseEvent) em um seletor e verificação gratuita do resultado. Uso:
//   node tools/click.cjs <url> <seletor> <expressaoJS> [largura] [altura] [esperaMs] [saida.png] [mobile=0|1]
const { spawn } = require("node:child_process");
const fs = require("node:fs"), os = require("node:os"), path = require("node:path"), http = require("node:http");
const [url, sel, check, W = "1440", H = "900", wait = "5000", out = "", mobile = "0"] = process.argv.slice(2);
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((p) => fs.existsSync(p));
const port = 10300 + Math.floor(Math.random() * 500), dir = fs.mkdtempSync(path.join(os.tmpdir(), "nxclick-"));
const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + dir, "--no-first-run", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--window-size=" + W + "," + H, "about:blank"], { stdio: "ignore" });
const get = (u) => new Promise((ok, no) => http.get(u, (r) => { let d = ""; r.on("data", (c) => (d += c)); r.on("end", () => ok(d)); }).on("error", no));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let tabs; for (let i = 0; i < 40; i++) { try { tabs = JSON.parse(await get("http://127.0.0.1:" + port + "/json")); if (tabs.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl); let id = 0; const pend = new Map(); const logs = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } else if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) logs.push(d.params.type + ": " + d.params.args.map((a) => a.value || a.description || "").join(" ").slice(0, 200)); else if (d.method === "Runtime.exceptionThrown") logs.push("EXC: " + (d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description || d.params.exceptionDetails.text).slice(0, 200)); };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); return r.result.result ? r.result.result.value : JSON.stringify(r.result); };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: +W, height: +H, deviceScaleFactor: 1, mobile: mobile === "1" });
  if (process.env.NX_LOGGED) await send("Page.addScriptToEvaluateOnNewDocument", { source: "localStorage.setItem('sb-test-auth-token','{}')" });
  await send("Page.navigate", { url }); await sleep(+wait);
  const pos = JSON.parse(await ev("(()=>{const e=document.querySelector(" + JSON.stringify(sel) + ");if(!e)return JSON.stringify(null);e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;const t=document.elementFromPoint(x,y);return JSON.stringify({x,y,hit:t?t.tagName+'#'+t.id+'.'+String(t.className).slice(0,30):null,ok:!!t&&(t===e||e.contains(t))})})()"));
  console.log("alvo:", JSON.stringify(pos));
  if (pos) { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: pos.x, y: pos.y, button: "left", clickCount: 1 }); await sleep(1500); }
  console.log("resultado:", await ev(check));
  if (out) { const shot = await send("Page.captureScreenshot", { format: "png" }); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, Buffer.from(shot.result.data, "base64")); }
  if (logs.length) console.log("console:", logs.slice(0, 5).join(" | "));
  ws.close(); proc.kill(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} process.exit(0);
})().catch((e) => { console.error(e); proc.kill(); process.exit(1); });
