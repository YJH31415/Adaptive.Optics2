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
const failedRequests = [];

await page.addInitScript(() => {
  window.addEventListener('unhandledrejection', event => {
    console.error('UNHANDLED_PROMISE', String(event.reason));
  });
});
page.on('pageerror', error => pageErrors.push(error.message));
page.on('requestfailed', request => failedRequests.push({
  url: request.url(),
  failure: request.failure()?.errorText
}));
page.on('console', message => {
  if (message.type() === 'error') pageErrors.push(message.text());
});
page.on('request', request => requestedUrls.push(request.url()));
page.on('response', response => {
  const url = response.url();
  if (
    url.includes('stellarium-web-engine') ||
    url.includes('/stellarium/data/') ||
    url.includes('data.stellarium.org/landscapes/guereins')
  ) {
    relevantResponses.push({
      url,
      status: response.status(),
      contentType: response.headers()['content-type'] ?? ''
    });
  }
});

try {
  const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if (!response || !response.ok()) {
    throw new Error('Vite preview returned an unsuccessful page response.');
  }

  await page.waitForSelector('.sky-canvas', { timeout: 15000 });
  try {
    await page.waitForFunction(() => {
      const status = document.querySelector('.sky-panel .status')?.textContent ?? '';
      const error = document.querySelector('.sky-panel .error-box')?.textContent ?? '';
      return (!status.includes('엔진 파일 확인 중') && status.length > 0) || error.length > 0;
    }, null, { timeout: 40000 });
  } catch {
    // Collect the actual startup state below instead of hiding the useful error
    // behind a generic waitForFunction timeout.
  }

  const statusText = await page.locator('.sky-panel .status').innerText();
  const errorText = await page.locator('.sky-panel .error-box').allInnerTexts();
  const canvasState = await page.locator('.sky-canvas').evaluate(canvas => {
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return {
      width: canvas.width,
      height: canvas.height,
      webgl: Boolean(context)
    };
  });

  if (
    statusText.includes('엔진 파일 확인 중') ||
    statusText.includes('연결 실패') ||
    errorText.length > 0
  ) {
    throw new Error('Stellarium startup diagnostic: ' + JSON.stringify({
      statusText,
      errorText,
      canvasState,
      requestedUrls,
      relevantResponses,
      pageErrors,
      failedRequests,
      engineGlobalType: await page.evaluate(() => typeof window.StelWebEngine)
    }, null, 2));
  }

  if (!canvasState.webgl || canvasState.width < 100 || canvasState.height < 100) {
    throw new Error('Stellarium canvas did not initialize a usable WebGL context.');
  }

  // Aim at the horizon so the landscape HiPS imagery is requested,
  // rather than testing only the initial 45-degree sky view.
  const altitudeSlider = page.locator('.sky-controls input[type="range"]').nth(1);
  await altitudeSlider.fill('0');
  await page.waitForTimeout(5000);

  const requiredFragments = [
    'stellarium-web-engine.js',
    'stellarium-web-engine.wasm',
    '/stellarium/data/stars/properties',
    '/stellarium/data/skycultures/western/index.json',
    '/stellarium/data/landscapes/guereins/properties',
    '/stellarium/data/landscapes/guereins/Norder0/Allsky.webp'
  ];
  for (const fragment of requiredFragments) {
    if (!requestedUrls.some(url => url.includes(fragment))) {
      throw new Error('Required runtime request was not observed: ' + fragment + '\\nObserved requests: ' + requestedUrls.filter(url => url.includes('landscape') || url.includes('stellarium/data')).join('\\n'));
    }
  }

  const failedAsset = relevantResponses.find(item =>
    item.status >= 400 &&
    (
      item.url.includes('stellarium-web-engine') ||
      item.url.includes('/stellarium/data/stars/properties') ||
      item.url.includes('/stellarium/data/skycultures/western/index.json') ||
      item.url.includes('/stellarium/data/landscapes/guereins/') ||
      item.url.includes('data.stellarium.org/landscapes/guereins')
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
