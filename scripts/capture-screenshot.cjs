const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = 9333;
const TEMP_USER_DATA = path.join(os.tmpdir(), 'rendora_profile_' + Math.random().toString(36).slice(2));

async function run() {
  const browserProc = spawn(EDGE_PATH, [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${TEMP_USER_DATA}`,
    '--window-size=1600,1000',
    '--hide-scrollbars',
    'about:blank',
  ]);

  try {
    let targets = null;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 200));
      try {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
        if (res.ok) {
          targets = await res.json();
          if (targets && targets.length > 0) break;
        }
      } catch (e) {}
    }

    if (!targets || targets.length === 0) {
      throw new Error('Failed to find CDP target in browser');
    }

    const target = targets.find((t) => t.type === 'page') || targets[0];
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let msgId = 1;
    function sendCommand(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = msgId++;
        const handler = (evt) => {
          const data = JSON.parse(evt.data);
          if (data.id === id) {
            ws.removeEventListener('message', handler);
            if (data.error) reject(new Error(data.error.message));
            else resolve(data.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await sendCommand('Page.enable');
    await sendCommand('Runtime.enable');

    console.log('Navigating to http://localhost:4173/ ...');
    await sendCommand('Page.navigate', { url: 'http://localhost:4173/' });

    // Wait 3.5 seconds for initial render
    await new Promise((r) => setTimeout(r, 3500));

    // 1. Select the Header in layer tree to activate Inspector and selection box
    console.log('Selecting Header node in layer tree...');
    await sendCommand('Runtime.evaluate', {
      expression: `
        (function() {
          const rows = Array.from(document.querySelectorAll('div.cursor-pointer'));
          const headerRow = rows.find(el => el.textContent.includes('Header') && !el.textContent.includes('BODY'));
          if (headerRow) {
            headerRow.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          }
        })()
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));

    // Capture preview-hero.png
    console.log('Capturing preview-hero.png...');
    let res = await sendCommand('Page.captureScreenshot', { format: 'png' });
    const outDir = path.resolve(__dirname, '..', 'docs', 'images');
    if (!fs.existsSync(outDir)) {
      fs.mkdirSync(outDir, { recursive: true });
    }
    fs.writeFileSync(path.join(outDir, 'preview-hero.png'), Buffer.from(res.data, 'base64'));

    // 2. Open Code Drawer to show two-way editing
    console.log('Opening code drawer...');
    await sendCommand('Runtime.evaluate', {
      expression: `
        (function() {
          const btn = document.querySelector('button[title*="代码查看器"]');
          if (btn) btn.click();
        })()
      `,
    });

    await new Promise((r) => setTimeout(r, 1200));

    console.log('Capturing preview-code.png...');
    res = await sendCommand('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(outDir, 'preview-code.png'), Buffer.from(res.data, 'base64'));

    // 3. Open Responsive Auto-Fixer Modal
    console.log('Opening responsive fixer modal...');
    await sendCommand('Runtime.evaluate', {
      expression: `
        (function() {
          // Close code drawer first
          const codeBtn = document.querySelector('button[title*="代码查看器"]');
          if (codeBtn) codeBtn.click();
          // Open Responsive Diagnostics
          const respBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('响应式诊断'));
          if (respBtn) respBtn.click();
        })()
      `,
    });

    await new Promise((r) => setTimeout(r, 1000));

    console.log('Capturing preview-responsive.png...');
    res = await sendCommand('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(outDir, 'preview-responsive.png'), Buffer.from(res.data, 'base64'));

    console.log('All screenshots captured successfully!');
    ws.close();
  } finally {
    browserProc.kill();
    try {
      fs.rmSync(TEMP_USER_DATA, { recursive: true, force: true });
    } catch (e) {}
  }
}

run().catch((err) => {
  console.error('Screenshot script failed:', err);
  process.exit(1);
});
