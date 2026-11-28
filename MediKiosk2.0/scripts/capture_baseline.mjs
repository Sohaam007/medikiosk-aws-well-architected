import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9222;
const BASE_URL = "http://127.0.0.1:5173";
const OUT_DIR = path.resolve("docs/qa/baseline");

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

async function main() {
  console.log("Starting Chrome with debugging port...");
  const chromeProcess = spawn(CHROME_PATH, [
    `--remote-debugging-port=${PORT}`,
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    `--user-data-dir=${path.resolve(".local/chrome-qa-profile")}`,
    "about:blank"
  ]);

  // wait for chrome port
  let wsUrl = null;
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 500));
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) {
        const data = await res.json();
        wsUrl = data.webSocketDebuggerUrl;
        break;
      }
    } catch (e) {}
  }

  if (!wsUrl) {
    console.error("Failed to connect to Chrome debugging port");
    chromeProcess.kill();
    process.exit(1);
  }

  console.log("Connected to Chrome via WebSocket:", wsUrl);
  const ws = new WebSocket(wsUrl);

  let id = 1;
  const callbacks = new Map();
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && callbacks.has(msg.id)) {
      const cb = callbacks.get(msg.id);
      callbacks.delete(msg.id);
      cb(msg);
    }
  };

  await new Promise(r => ws.onopen = r);

  function send(method, params = {}) {
    return new Promise((resolve) => {
      const reqId = id++;
      callbacks.set(reqId, resolve);
      ws.send(JSON.stringify({ id: reqId, method, params }));
    });
  }

  // Create a new target/page
  const target = await send("Target.createTarget", { url: BASE_URL });
  const targetId = target.result.targetId;

  // Attach to target
  const session = await send("Target.attachToTarget", { targetId, flatten: true });
  const sessionId = session.result.sessionId;

  function sendSession(method, params = {}) {
    return new Promise((resolve) => {
      const reqId = id++;
      callbacks.set(reqId, resolve);
      ws.send(JSON.stringify({ id: reqId, sessionId, method, params }));
    });
  }

  await sendSession("Page.enable");
  await sendSession("DOM.enable");
  await sendSession("Runtime.enable");
  await sendSession("Log.enable");

  const consoleLogs = [];
  const networkErrors = [];

  // Listen to events
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.sessionId === sessionId) {
      if (msg.method === "Runtime.consoleAPICalled") {
        consoleLogs.push({ type: msg.params.type, args: msg.params.args.map(a => a.value || a.description) });
      }
      if (msg.method === "Log.entryAdded") {
        consoleLogs.push({ level: msg.params.entry.level, text: msg.params.entry.text });
      }
    }
  });

  await sendSession("Page.navigate", { url: BASE_URL });
  await new Promise(r => setTimeout(r, 2000));

  async function screenshot(name) {
    const res = await sendSession("Page.captureScreenshot", { format: "png" });
    const buffer = Buffer.from(res.result.data, "base64");
    fs.writeFileSync(path.join(OUT_DIR, name), buffer);
    console.log(`Saved screenshot: ${name} (${buffer.length} bytes)`);
  }

  async function evaluate(expression) {
    const res = await sendSession("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    return res.result?.result?.value;
  }

  console.log("Capturing Landing view...");
  await screenshot("01_landing.png");

  console.log("Navigating to Kiosk Intake...");
  await evaluate(`document.querySelector('button[aria-current="page"]')?.parentElement?.querySelectorAll('button')[1]?.click() || document.querySelectorAll('nav button')[2]?.click()`);
  await new Promise(r => setTimeout(r, 1500));
  await screenshot("02_kiosk_intake.png");

  console.log("Navigating to Clinician Console...");
  await evaluate(`document.querySelectorAll('nav button')[3]?.click()`);
  await new Promise(r => setTimeout(r, 1500));
  await screenshot("03_clinician_queue.png");

  console.log("Navigating to 3D Heart Viewer...");
  await evaluate(`document.querySelectorAll('nav button')[4]?.click()`);
  await new Promise(r => setTimeout(r, 2000));
  await screenshot("04_heart_viewer.png");

  console.log("Navigating to Multi-Disease Screening...");
  await evaluate(`document.querySelectorAll('nav button')[5]?.click()`);
  await new Promise(r => setTimeout(r, 1500));
  await screenshot("05_multidisease_screening.png");

  console.log("Navigating to Community Campaigns...");
  await evaluate(`document.querySelectorAll('nav button')[6]?.click()`);
  await new Promise(r => setTimeout(r, 1500));
  await screenshot("06_community_campaigns.png");

  console.log("Opening AI Health Assistant...");
  await evaluate(`document.querySelector('button[aria-label="Open AI Health Assistant"]')?.click() || document.querySelector('button[aria-label*="Assistant"]')?.click()`);
  await new Promise(r => setTimeout(r, 1500));
  await screenshot("07_assistant_drawer.png");

  // Save log summary
  fs.writeFileSync(
    path.join(OUT_DIR, "console_network_summary.json"),
    JSON.stringify({ consoleLogs, networkErrors }, null, 2)
  );
  console.log(`Saved console logs: ${consoleLogs.length} entries`);

  ws.close();
  chromeProcess.kill();
  console.log("Recon complete.");
}

main().catch(err => {
  console.error("Error during recon:", err);
  process.exit(1);
});
