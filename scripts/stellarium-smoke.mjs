import { chromium } from 'playwright';

const baseUrl = 'http://127.0.0.1:4173/Adaptive.Optics2/';
const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--enable-webgl',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader'
  ]
});

const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const pageErrors = [];
const relevantResponses = [];
const requestedUrls = [];

page.on('pageerror', error => pageErrors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error') pageErrors.push(message.text());
});
page.on('request', request => requestedUrls.push(request.url()));
page.on('response', response => {
  const url = response.url();
  if (
    url.includes('stellarium-web-engine') ||
    url.includes('/stellarium/data/')
  ) {
    relevantResponses.push({ url, status: response.status() });
  }
});

try {
  const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if (!response || !response.ok()) {
    throw new Error('Vite preview returned an unsuccessful page response.');
  }

  await page.waitForSelector('.sky-canvas', { timeout: 15000 });
  await page.waitForFunction(() => {
    const status = document.querySelector('.sky-panel .status')?.textContent ?? '';
    return !status.includes('엔진 파일 확인 중') && !status.includes('연결 실패');
  }, { timeout: 60000 });

  const canvasState = await page.locator('.sky-canvas').evaluate(canvas => {
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return {
      width: canvas.width,
      height: canvas.height,
      webgl: Boolean(context)
    };
  });

  if (!canvasState.webgl || canvasState.width < 100 || canvasState.height < 100) {
    throw new Error('Stellarium canvas did not initialize a usable WebGL context.');
  }

  const requiredFragments = [
    'stellarium-web-engine.js',
    'stellarium-web-engine.wasm',
    '/stellarium/data/stars/properties',
    '/stellarium/data/skycultures/western/index.json'
  ];
  for (const fragment of requiredFragments) {
    if (!requestedUrls.some(url => url.includes(fragment))) {
      throw new Error('Required runtime request was not observed: ' + fragment);
    }
  }

  const failedAsset = relevantResponses.find(item =>
    item.status >= 400 &&
    (
      item.url.includes('stellarium-web-engine') ||
      item.url.includes('/stellarium/data/stars/properties') ||
      item.url.includes('/stellarium/data/skycultures/western/index.json')
    )
  );
  if (failedAsset) {
    throw new Error('A required Stellarium asset returned HTTP ' + failedAsset.status + ': ' + failedAsset.url);
  }

  const latitude = page.locator('.observer-grid input[type="number"]').first();
  await latitude.fill('35.1796');
  await page.waitForTimeout(500);

  if (pageErrors.length) {
    throw new Error('Browser reported runtime errors:\n' + pageErrors.join('\n'));
  }

  console.log(JSON.stringify({
    result: 'PASS',
    page: baseUrl,
    canvas: canvasState,
    engineAndCatalogueRequests: relevantResponses
  }, null, 2));
} finally {
  await browser.close();
}
