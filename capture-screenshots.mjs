import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const outDir = 'D:\\incidentflow\\docs\\screenshots';
fs.mkdirSync(outDir, { recursive: true });

const userDataDir = 'D:\\chrome-cdp-tmp';
fs.rmSync(userDataDir, { recursive: true, force: true });

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--remote-debugging-port=9229',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1440,900',
    '--disable-gpu',
    'http://localhost:5174',
  ],
  { stdio: 'ignore' }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9229/json/list');
      const pages = await res.json();
      const target = pages.find((p) => p.type === 'page' && p.webSocketDebuggerUrl);
      if (target) return target.webSocketDebuggerUrl;
    } catch {}
    await sleep(300);
  }
  throw new Error('Timed out waiting for Chrome DevTools target');
}

async function main() {
  const wsUrl = await getWsUrl();
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve);
    ws.addEventListener('error', reject);
  });

  let nextId = 1;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });

  const cdp = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalJs = async (expression) => {
    const res = await cdp('Runtime.evaluate', { expression, returnByValue: true });
    return res?.result?.value;
  };

  const saveScreenshot = async (filename) => {
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
    const filePath = path.join(outDir, filename);
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
    console.log('Saved:', filePath);
  };

  await cdp('Page.enable');
  await cdp('Runtime.enable');

  // Wait for INC-1001 to appear
  for (let i = 0; i < 30; i++) {
    const ready = await evalJs(`document.body.innerText.includes('INC-1001')`);
    if (ready) break;
    await sleep(300);
  }
  await sleep(600);
  await saveScreenshot('triage-board.png');

  // Click INC-1001 row to open Detail Drawer
  await evalJs(`
    (() => {
      const rows = Array.from(document.querySelectorAll('tr.clickable-row'));
      const target = rows.find(r => r.innerText.includes('INC-1001'));
      if (target) target.click();
    })()
  `);
  for (let i = 0; i < 20; i++) {
    const ready = await evalJs(`document.body.innerText.includes('Audit Timeline')`);
    if (ready) break;
    await sleep(250);
  }
  await sleep(500);
  await saveScreenshot('incident-drawer.png');

  // Close drawer and switch to Runbooks tab
  await evalJs(`
    (() => {
      const closeBtn = document.querySelector('button[aria-label="Close drawer"]');
      if (closeBtn) closeBtn.click();
      const btns = Array.from(document.querySelectorAll('nav button'));
      const rbBtn = btns.find(b => b.innerText.includes('Runbooks'));
      if (rbBtn) rbBtn.click();
    })()
  `);
  for (let i = 0; i < 20; i++) {
    const ready = await evalJs(`document.body.innerText.includes('Runbook Library')`);
    if (ready) break;
    await sleep(250);
  }
  await sleep(500);
  await saveScreenshot('runbook-manager.png');

  ws.close();
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    chrome.kill();
    setTimeout(() => fs.rmSync(userDataDir, { recursive: true, force: true }), 500);
  });

