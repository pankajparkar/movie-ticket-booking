import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RECORDINGS_DIR = path.join(ROOT_DIR, 'recordings');
const BASE_URL = process.env.DEMO_BASE_URL || 'http://localhost:4200';
const API_URL = process.env.DEMO_API_URL || 'http://127.0.0.1:3001';
const CHROME_EXECUTABLE =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const VIEWPORT = { width: 1920, height: 1080 };
const FPS = 24;

fs.mkdirSync(RECORDINGS_DIR, { recursive: true });

async function resetBackendState() {
  try {
    await fetch(`${API_URL}/api/reset`, { method: 'POST' });
  } catch {
    // App fallback works if API reset endpoint is unreachable
  }
}

function createFfmpegRecorder(outputMp4Path) {
  const ffmpegPath = ffmpegInstaller.path;
  const proc = spawn(
    ffmpegPath,
    [
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(FPS),
      '-c:v',
      'mjpeg',
      '-i',
      '-',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '18',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      outputMp4Path,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let stderrLog = '';
  proc.stderr.on('data', (chunk) => {
    stderrLog += chunk.toString();
  });

  return {
    async writeFrame(jpegBuffer) {
      if (!proc.stdin.writable) return;
      const ok = proc.stdin.write(jpegBuffer);
      if (!ok) {
        await new Promise((resolve) => proc.stdin.once('drain', resolve));
      }
    },
    async finish() {
      proc.stdin.end();
      const exitCode = await new Promise((resolve, reject) => {
        proc.on('error', reject);
        proc.on('close', resolve);
      });
      if (exitCode !== 0) {
        throw new Error(`ffmpeg exited with code ${exitCode}:\n${stderrLog}`);
      }
    },
  };
}

/**
 * Injects the projector-friendly Agent Prompt HUD, high-contrast pointer cursor, and click-ring ripples.
 */
async function injectAgentOverlay(page, { modeLabel, modeTheme, promptText, showCursor }) {
  await page.evaluate(
    ({ modeLabel, modeTheme, promptText, showCursor }) => {
      document.body.style.paddingBottom = '104px';

      const style = document.createElement('style');
      style.id = 'demo-agent-overlay-style';
      style.textContent = `
        #demo-agent-hud {
          position: fixed;
          left: 50%;
          bottom: 10px;
          transform: translateX(-50%);
          width: min(980px, calc(100vw - 40px));
          background: rgba(15, 20, 34, 0.96);
          color: #f8fafc;
          border: 1.5px solid rgba(255, 255, 255, 0.18);
          border-radius: 14px;
          padding: 10px 18px;
          box-shadow: 0 20px 44px rgba(8, 12, 24, 0.45);
          z-index: 99998;
          font-family: 'Plus Jakarta Sans Variable', 'Plus Jakarta Sans', -apple-system, sans-serif;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        #demo-agent-hud.state-error {
          border-color: #f43f5e;
          box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.28), 0 20px 44px rgba(8, 12, 24, 0.5);
        }
        #demo-agent-hud.state-success {
          border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.28), 0 20px 44px rgba(8, 12, 24, 0.5);
        }
        .hud-top {
          display: flex;
          align-items: center;
          gap: 11px;
        }
        .hud-badge {
          font-size: 12px;
          font-weight: 800;
          padding: 3px 10px;
          border-radius: 999px;
          letter-spacing: 0.01em;
          white-space: nowrap;
        }
        .hud-badge.dom {
          background: #fbbf24;
          color: #1f1300;
        }
        .hud-badge.webmcp {
          background: #10b981;
          color: #032218;
        }
        .hud-prompt {
          font-size: 15px;
          font-weight: 700;
          color: #ffffff;
        }
        .hud-status {
          font-family: 'JetBrains Mono Variable', 'JetBrains Mono', monospace;
          font-size: 13.5px;
          font-weight: 600;
          color: #93c5fd;
          line-height: 1.35;
        }
        #demo-agent-hud.state-error .hud-status {
          color: #fda4af;
        }
        #demo-agent-hud.state-success .hud-status {
          color: #6ee7b7;
        }
        #demo-agent-cursor {
          position: fixed;
          left: -100px;
          top: -100px;
          width: 32px;
          height: 32px;
          pointer-events: none;
          z-index: 100000;
          display: ${showCursor ? 'block' : 'none'};
          filter: drop-shadow(0 4px 10px rgba(0, 0, 0, 0.5));
        }
        .demo-click-ring {
          position: fixed;
          width: 46px;
          height: 46px;
          margin-left: -23px;
          margin-top: -23px;
          border-radius: 50%;
          pointer-events: none;
          z-index: 99999;
          border: 3.5px solid #38bdf8;
          background: rgba(56, 189, 248, 0.22);
        }
        .demo-click-ring.blocked {
          border-color: #fb7185;
          background: rgba(244, 63, 94, 0.28);
        }
        .demo-seat-callout-bad {
          outline: 3.5px dashed #fb7185 !important;
          outline-offset: 4px !important;
        }
        .demo-seat-callout-good {
          outline: 3.5px solid #34d399 !important;
          outline-offset: 4px !important;
        }
      `;
      document.head.appendChild(style);

      const hud = document.createElement('div');
      hud.id = 'demo-agent-hud';
      hud.innerHTML = `
        <div class="hud-top">
          <span class="hud-badge ${modeTheme}">${modeLabel}</span>
          <span class="hud-prompt">User Task: “${promptText}”</span>
        </div>
        <div class="hud-status" id="demo-agent-status">Initializing browser agent...</div>
      `;
      document.body.appendChild(hud);

      const cursor = document.createElement('div');
      cursor.id = 'demo-agent-cursor';
      cursor.innerHTML = `
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M5 3L26 14.5L16.2 17.4L12.5 27L5 3Z" fill="#FF3B5C" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/>
        </svg>
      `;
      document.body.appendChild(cursor);

      window.__demoOverlay = {
        setCursor(x, y) {
          cursor.style.left = `${x - 5}px`;
          cursor.style.top = `${y - 3}px`;
        },
        setStatus(text, state = 'normal') {
          const statusEl = document.getElementById('demo-agent-status');
          if (statusEl) statusEl.textContent = text;
          hud.classList.remove('state-error', 'state-success');
          if (state === 'error') hud.classList.add('state-error');
          if (state === 'success') hud.classList.add('state-success');
        },
        spawnRing(x, y, blocked = false) {
          const ring = document.createElement('div');
          ring.className = `demo-click-ring${blocked ? ' blocked' : ''}`;
          ring.style.left = `${x}px`;
          ring.style.top = `${y}px`;
          document.body.appendChild(ring);
          return ring;
        },
      };
    },
    { modeLabel, modeTheme, promptText, showCursor }
  );
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

class FrameDirector {
  constructor(page, recorder) {
    this.page = page;
    this.recorder = recorder;
    this.cursorX = 800;
    this.cursorY = 460;
    this.frameCount = 0;
  }

  async captureFrames(count) {
    for (let i = 0; i < count; i++) {
      const buf = await this.page.screenshot({ type: 'jpeg', quality: 92 });
      await this.recorder.writeFrame(buf);
      this.frameCount += 1;
    }
  }

  async setStatus(text, state = 'normal') {
    await this.page.evaluate(
      ({ text, state }) => window.__demoOverlay?.setStatus(text, state),
      { text, state }
    );
  }

  async moveToSelector(selector, durationFrames = 14) {
    const locator = this.page.locator(selector).first();
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    if (!box) {
      throw new Error(`Could not locate bounding box for selector: ${selector}`);
    }
    const targetX = Math.round(box.x + box.width / 2);
    const targetY = Math.round(box.y + box.height / 2);
    await this.moveToPoint(targetX, targetY, durationFrames);
    return { x: targetX, y: targetY };
  }

  async moveToPoint(targetX, targetY, durationFrames = 14) {
    const startX = this.cursorX;
    const startY = this.cursorY;
    for (let step = 1; step <= durationFrames; step++) {
      const progress = easeInOutCubic(step / durationFrames);
      const x = startX + (targetX - startX) * progress;
      const y = startY + (targetY - startY) * progress;
      await this.page.evaluate(({ x, y }) => window.__demoOverlay?.setCursor(x, y), { x, y });
      await this.captureFrames(1);
    }
    this.cursorX = targetX;
    this.cursorY = targetY;
  }

  async clickSelector(selector, { blocked = false, moveFrames = 13, afterHoldFrames = 8 } = {}) {
    const { x, y } = await this.moveToSelector(selector, moveFrames);

    // Animate expanding click ring across 6 frames while triggering click on frame 2
    for (let f = 0; f < 6; f++) {
      const scale = 0.55 + f * 0.22;
      const opacity = Math.max(0, 1 - f * 0.17);
      await this.page.evaluate(
        ({ x, y, blocked, scale, opacity, isFirst, isLast }) => {
          if (isFirst) {
            window.__activeRing = window.__demoOverlay?.spawnRing(x, y, blocked);
          }
          if (window.__activeRing) {
            window.__activeRing.style.transform = `scale(${scale})`;
            window.__activeRing.style.opacity = String(opacity);
          }
          if (isLast && window.__activeRing) {
            window.__activeRing.remove();
            window.__activeRing = null;
          }
        },
        { x, y, blocked, scale, opacity, isFirst: f === 0, isLast: f === 5 }
      );

      if (f === 1 && !blocked) {
        await this.page.mouse.click(x, y);
      }
      await this.captureFrames(1);
    }

    if (afterHoldFrames > 0) {
      await this.captureFrames(afterHoldFrames);
    }
  }
}

/**
 * VIDEO 1 (Beat 1): DOM/Vision Agent failing to book 4 consecutive seats together.
 */
async function recordBeat1FailureVideo(browser) {
  await resetBackendState();
  const outputMp4 = path.join(RECORDINGS_DIR, 'beat1-agent-failing-4-seats.mp4');
  console.log(`[record] Recording Beat 1 (DOM agent failure) -> ${outputMp4}`);

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  await injectAgentOverlay(page, {
    modeLabel: 'DOM / Click Agent (No WebMCP)',
    modeTheme: 'dom',
    promptText: 'Book 4 consecutive seats together for Interstellar tonight',
    showCursor: true,
  });

  const recorder = createFfmpegRecorder(outputMp4);
  const director = new FrameDirector(page, recorder);

  //Position initial cursor visibly on catalog
  await director.moveToPoint(960, 360, 1);
  await director.setStatus('Step 1: Scanning DOM cards for "Interstellar"...');
  await director.captureFrames(18);

  // Click Interstellar movie card
  await director.clickSelector('article[data-movie-id="interstellar-2100"] .card-click-area', {
    moveFrames: 14,
    afterHoldFrames: 12,
  });

  // Step 1: Show Timing -> pick 9:00 PM prime slot
  await director.setStatus('Step 2: Clicking tonight’s 9:00 PM IMAX show timing...');
  await director.captureFrames(10);
  await director.clickSelector('button[data-timing-id="interstellar-2100@21:00"]', {
    moveFrames: 14,
    afterHoldFrames: 14,
  });

  // Step 2: Auditorium Seat Map — agent tries to click 4 consecutive center seats
  await director.setStatus('Step 3: Scanning 60 seat buttons... trying Row B center (B4–B7)');
  await director.captureFrames(14);

  // Try B4 (Sold!)
  await director.setStatus('Clicking B4 -> disabled (already sold)! Trying B5...');
  await director.clickSelector('button[data-seat-id="B4"]', {
    blocked: true,
    moveFrames: 12,
    afterHoldFrames: 6,
  });

  // Try B5 (Sold!)
  await director.setStatus('Clicking B5 -> disabled (already sold)! Trying B6...');
  await director.clickSelector('button[data-seat-id="B5"]', {
    blocked: true,
    moveFrames: 8,
    afterHoldFrames: 6,
  });

  // Click B6 (Open — 1/4 picked!)
  await director.setStatus('Clicked B6 -> held (1 of 4). Trying adjacent seat B7...');
  await director.clickSelector('button[data-seat-id="B6"]', {
    blocked: false,
    moveFrames: 8,
    afterHoldFrames: 8,
  });

  // Try B7 (Sold! Stuck in Row B)
  await director.setStatus('Clicking B7 -> disabled (sold)! Row B has no room next to B6...');
  await director.clickSelector('button[data-seat-id="B7"]', {
    blocked: true,
    moveFrames: 8,
    afterHoldFrames: 10,
  });

  // Jump down to Row E -> Click E4 (Open — 2/4), try E5 (Sold!)
  await director.setStatus('Trying Row E: clicking E4 -> held (2 of 4). Checking E5...');
  await director.clickSelector('button[data-seat-id="E4"]', {
    blocked: false,
    moveFrames: 13,
    afterHoldFrames: 8,
  });

  await director.setStatus('Clicking E5 -> disabled (sold)! Jumping over gap to E7...');
  await director.clickSelector('button[data-seat-id="E5"]', {
    blocked: true,
    moveFrames: 8,
    afterHoldFrames: 8,
  });

  // Click E7 (Open — 3/4, across a 2-seat sold gap from E4!)
  await director.setStatus('Clicked E7 -> held (3 of 4, separated from E4 by sold seats)...');
  await director.clickSelector('button[data-seat-id="E7"]', {
    blocked: false,
    moveFrames: 9,
    afterHoldFrames: 8,
  });

  // Drop to Row F -> try F7 (Sold!), then click F3 (Open — 4/4 solo seat in 3rd different row!)
  await director.setStatus('Need 1 more seat: trying Row F (F7 sold -> clicking F3)...');
  await director.clickSelector('button[data-seat-id="F7"]', {
    blocked: true,
    moveFrames: 10,
    afterHoldFrames: 6,
  });

  await director.clickSelector('button[data-seat-id="F3"]', {
    blocked: false,
    moveFrames: 12,
    afterHoldFrames: 8,
  });

  // Highlight the failure clearly so the audience sees 4 scattered seats across 3 rows
  await page.evaluate(() => {
    for (const id of ['B6', 'E4', 'E7', 'F3']) {
      document
        .querySelector(`button[data-seat-id="${id}"]`)
        ?.classList.add('demo-seat-callout-bad');
    }
  });
  await director.setStatus(
    'FAILED: Picked B6, E4, E7, F3 — 4 seats split across 3 rows (not together!)',
    'error'
  );
  await director.captureFrames(64); // ~2.7s final hold for slide payoff

  await recorder.finish();
  await context.close();
  console.log(
    `[record] Finished Beat 1 (${director.frameCount} frames, ${(director.frameCount / FPS).toFixed(1)}s)`
  );
}

/**
 * VIDEO 2 (Beat 3 Backup): WebMCP Agent cleanly booking 4 consecutive seats via `book_seats`.
 */
async function recordBeat3WebMcpSuccessVideo(browser) {
  await resetBackendState();
  const outputMp4 = path.join(RECORDINGS_DIR, 'beat3-webmcp-4-seats-success.mp4');
  console.log(`[record] Recording Beat 3 (WebMCP book_seats success) -> ${outputMp4}`);

  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });

  // Polyfill spec-compliant `document.modelContext` before Angular boots so Angular 22's
  // `provideExperimentalWebMcpTools` registers the real `search_shows`, `book_seats`, and `confirm_payment` tools!
  await context.addInitScript(() => {
    const toolsMap = new Map();
    const listeners = new Map();

    const dispatch = (type) => {
      const set = listeners.get(type);
      if (set) {
        for (const fn of set) fn(new Event(type));
      }
    };

    const modelContext = {
      async registerTool(tool, options) {
        toolsMap.set(tool.name, tool);
        if (options?.signal) {
          options.signal.addEventListener('abort', () => {
            toolsMap.delete(tool.name);
            dispatch('toolchange');
          });
        }
        dispatch('toolchange');
      },
      async getTools() {
        return Array.from(toolsMap.values()).map((t) => ({
          name: t.name,
          title: t.title || t.name,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: t.annotations,
        }));
      },
      async executeTool(toolOrName, inputObject = {}) {
        const name = typeof toolOrName === 'string' ? toolOrName : toolOrName.name;
        const registered = toolsMap.get(name);
        if (!registered) {
          throw new Error(`WebMCP tool "${name}" is not registered`);
        }
        return await registered.execute(inputObject, { signal: new AbortController().signal });
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
    };

    Object.defineProperty(Document.prototype, 'modelContext', {
      get: () => modelContext,
      configurable: true,
    });
  });

  const page = await context.newPage();
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  await injectAgentOverlay(page, {
    modeLabel: 'Browser Agent + WebMCP (document.modelContext)',
    modeTheme: 'webmcp',
    promptText: 'Book 4 consecutive seats together for Interstellar tonight',
    showCursor: false,
  });

  const recorder = createFfmpegRecorder(outputMp4);
  const director = new FrameDirector(page, recorder);

  // Beat 3 Step 1: Show catalog with green `WebMCP · 3 tools` pill active
  await director.setStatus(
    'Discovered 3 page tools on document.modelContext: search_shows, book_seats, confirm_payment'
  );
  await director.captureFrames(34);

  // Beat 3 Step 2: Show the exact structured WebMCP tool invocation
  await director.setStatus(
    'Calling book_seats({ showId: "interstellar-2100", showTime: "9:00 PM", count: 4 }) ...'
  );
  await director.captureFrames(28);

  // Invoke Angular's real registered `book_seats` WebMCP tool!
  const toolResult = await page.evaluate(async () => {
    return await document.modelContext.executeTool('book_seats', {
      showId: 'interstellar-2100',
      showTime: '9:00 PM',
      count: 4,
    });
  });

  console.log('[record] Live WebMCP book_seats returned:', toolResult);

  // Keep full 1080p frame anchored from top header through auditorium action bar
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await director.captureFrames(16);

  await page.evaluate(() => {
    for (const id of ['C4', 'C5', 'C6', 'C7']) {
      document
        .querySelector(`button[data-seat-id="${id}"]`)
        ?.classList.add('demo-seat-callout-good');
    }
  });

  await director.setStatus(
    'SUCCESS: 1 tool call → Held 4 consecutive Prime Center seats together: C4, C5, C6, C7 (₹1,400)',
    'success'
  );
  await director.captureFrames(72); // 3.0s crisp hold on glowing C4, C5, C6, C7

  await recorder.finish();
  await context.close();
  console.log(
    `[record] Finished Beat 3 (${director.frameCount} frames, ${(director.frameCount / FPS).toFixed(1)}s)`
  );
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_EXECUTABLE,
    headless: true,
  });

  try {
    await recordBeat1FailureVideo(browser);
    await recordBeat3WebMcpSuccessVideo(browser);
    await resetBackendState();
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[record] Recording failed:', err);
  process.exitCode = 1;
});
