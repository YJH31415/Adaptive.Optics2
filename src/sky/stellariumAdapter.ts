export type SelectedSkyObject = {
  name: string;
  rightAscensionHours: number | null;
  declinationDegrees: number | null;
  altitudeDegrees: number | null;
  azimuthDegrees: number | null;
  magnitude: number | null;
};

type DataSourceModule = {
  addDataSource: (source: { url: string; key?: string }) => void;
  visible?: boolean;
  lines_visible?: boolean;
  images_visible?: boolean;
};

type EngineObserver = {
  latitude: number;
  longitude: number;
  elevation: number;
  utc: number;
  yaw: number;
  pitch: number;
};

type EngineObject = {
  designations?: () => string[];
  getInfo?: (key: string) => unknown;
};

type ProgressBar = {
  label?: string;
  value?: number;
  total?: number;
  error?: number;
  error_msg?: string;
};

export type StellariumInstance = {
  core: {
    stars: DataSourceModule;
    skycultures: DataSourceModule;
    dsos: DataSourceModule;
    landscapes: DataSourceModule;
    milkyway: DataSourceModule;
    planets: DataSourceModule;
    minor_planets: DataSourceModule;
    comets: DataSourceModule;
    atmosphere: DataSourceModule;
    constellations: DataSourceModule;
    observer: EngineObserver;
    fov: number;
    selection: EngineObject | null;
    lock?: EngineObject | null;
    progressbars?: ProgressBar[];
  };
  change: (callback: (object: unknown, attribute: string) => void) => void;
  convertFrame: (
    observer: EngineObserver,
    from: string,
    to: string,
    vector: number[]
  ) => number[];
  c2s: (vector: number[]) => number[];
  anp: (angle: number) => number;
  anpm: (angle: number) => number;
  pointAndLock: (object: EngineObject, duration?: number, fov?: number) => void;
};

type EngineOptions = {
  wasmFile: string;
  canvas: HTMLCanvasElement;
  onReady: (instance: StellariumInstance) => void;
  onAbort?: (reason: unknown) => void;
  printErr?: (message: string) => void;
};

declare global {
  interface Window {
    StelWebEngine?: (options: EngineOptions) => Promise<StellariumInstance> | void;
  }
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const UNIX_EPOCH_MJD = 40587;
let scriptPromise: Promise<void> | null = null;

function loadEngineScript(url: string): Promise<void> {
  if (window.StelWebEngine) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.onload = () => {
      if (window.StelWebEngine) resolve();
      else reject(new Error('엔진 스크립트는 로드됐지만 StelWebEngine 함수가 없습니다.'));
    };
    script.onerror = () => reject(new Error('Stellarium JavaScript 파일을 불러오지 못했습니다.'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

function registerDataSources(instance: StellariumInstance, dataRoot: string) {
  const core = instance.core;
  const root = dataRoot.endsWith('/') ? dataRoot : dataRoot + '/';

  // The pinned upstream sample skydata is shipped with this site build.
  core.stars.addDataSource({ url: root + 'stars' });
  core.skycultures.addDataSource({ url: root + 'skycultures/western', key: 'western' });
  core.dsos.addDataSource({ url: root + 'dso' });
  core.milkyway.addDataSource({ url: root + 'surveys/milkyway' });
  core.planets.addDataSource({ url: root + 'surveys/sso/moon', key: 'moon' });
  core.planets.addDataSource({ url: root + 'surveys/sso/sun', key: 'sun' });
  core.planets.addDataSource({ url: root + 'surveys/sso/moon', key: 'default' });
  core.minor_planets.addDataSource({ url: root + 'mpcorb.dat', key: 'mpc_asteroids' });
  core.comets.addDataSource({ url: root + 'CometEls.txt', key: 'mpc_comets' });

  // Use Stellarium's bundled default sample landscape so the sky has a
  // visible horizon/ground immediately. This is the upstream Guéreins sample,
  // not terrain inferred from the observer's coordinates.
  core.landscapes.addDataSource({
    url: root + 'landscapes/guereins',
    key: 'guereins'
  });
  core.landscapes.visible = true;
  core.atmosphere.visible = true;
  core.constellations.lines_visible = true;
  core.milkyway.visible = true;
  core.dsos.visible = true;
}

export async function startStellarium(
  canvas: HTMLCanvasElement,
  onChange: () => void,
  onSelectionChange?: (object: SelectedSkyObject | null) => void
): Promise<StellariumInstance> {
  const assetRoot = import.meta.env.BASE_URL + 'stellarium/';
  await loadEngineScript(assetRoot + 'stellarium-web-engine.js');

  return new Promise((resolve, reject) => {
    const constructor = window.StelWebEngine;
    if (!constructor) {
      reject(new Error('Stellarium 엔진 생성자를 찾을 수 없습니다.'));
      return;
    }

    let initialized = false;
    const finishInitialization = (instance: StellariumInstance) => {
      if (initialized) return;
      initialized = true;
      try {
        registerDataSources(instance, assetRoot + 'data/');
        instance.core.fov = 60 * DEG_TO_RAD;
        // A changed selection means the user clicked a different celestial
        // object. Re-aim the view at its current horizontal coordinates.
        let previousSelection = instance.core.selection;
        instance.change((_object, attribute) => {
          const selection = instance.core.selection;
          if (selection !== previousSelection) {
            previousSelection = selection;
            const selected = getSelectedSkyObject(instance);
            if (selection) {
              // Use the engine's native tracking API. It updates the view smoothly
              // and keeps the selected object centered as the sky/time advances.
              instance.core.lock = selection;
              instance.pointAndLock(selection, 0.8, 20 * DEG_TO_RAD);
            } else {
              instance.core.lock = null;
            }
            onSelectionChange?.(selected);
          }
          if (attribute !== 'hovered') onChange();
        });
        onChange();
        resolve(instance);
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };

    try {
      const result = constructor({
        wasmFile: assetRoot + 'stellarium-web-engine.wasm',
        canvas,
        onReady: finishInitialization,
        onAbort: reason => reject(new Error('Stellarium WASM 중단: ' + String(reason))),
        printErr: message => console.error('[Stellarium]', message)
      });
      // MODULARIZE builds return a Promise. Observe it as well as onReady so
      // startup failures are not silently lost and either completion path works.
      if (result && typeof result.then === 'function') {
        result.then(finishInitialization).catch(error => {
          reject(error instanceof Error ? error : new Error(String(error)));
        });
      }
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}

export function applyObserverSettings(
  instance: StellariumInstance,
  settings: {
    latitude: number;
    longitude: number;
    elevationMeters: number;
    utcMilliseconds: number;
    azimuthDegrees: number;
    altitudeDegrees: number;
    fieldOfViewDegrees: number;
    sampleLandscapeVisible: boolean;
  }
) {
  const observer = instance.core.observer;
  observer.latitude = settings.latitude * DEG_TO_RAD;
  observer.longitude = settings.longitude * DEG_TO_RAD;
  observer.elevation = settings.elevationMeters;
  observer.utc = settings.utcMilliseconds / 86400000 + UNIX_EPOCH_MJD;
  observer.yaw = settings.azimuthDegrees * DEG_TO_RAD;
  observer.pitch = settings.altitudeDegrees * DEG_TO_RAD;
  instance.core.fov = settings.fieldOfViewDegrees * DEG_TO_RAD;
  instance.core.landscapes.visible = settings.sampleLandscapeVisible;
}

export function getSelectedSkyObject(
  instance: StellariumInstance
): SelectedSkyObject | null {
  const object = instance.core.selection;
  if (!object) return null;

  const designations = object.designations?.() ?? [];
  const rawName = designations.find(name => !name.startsWith('NAME ')) ?? designations[0];
  const name = rawName?.replace(/^NAME\s+/, '') || '이름 정보가 없는 천체';
  const rawRaDec = object.getInfo?.('radec');
  let rightAscensionHours: number | null = null;
  let declinationDegrees: number | null = null;
  let altitudeDegrees: number | null = null;
  let azimuthDegrees: number | null = null;

  if (
    (Array.isArray(rawRaDec) || ArrayBuffer.isView(rawRaDec)) &&
    (rawRaDec as ArrayLike<number>).length >= 2
  ) {
    const raDec = Array.from(rawRaDec as ArrayLike<number>);
    rightAscensionHours = instance.anp(raDec[0]) * 12 / Math.PI;
    declinationDegrees = instance.anpm(raDec[1]) * RAD_TO_DEG;

    const cirs = instance.convertFrame(instance.core.observer, 'ICRF', 'CIRS', raDec);
    const observed = instance.convertFrame(instance.core.observer, 'CIRS', 'OBSERVED', cirs);
    const horizontal = instance.c2s(observed);
    azimuthDegrees = instance.anp(horizontal[0]) * RAD_TO_DEG;
    altitudeDegrees = instance.anpm(horizontal[1]) * RAD_TO_DEG;
  }

  const rawMagnitude = object.getInfo?.('vmag');
  const magnitude = typeof rawMagnitude === 'number' && Number.isFinite(rawMagnitude)
    ? rawMagnitude
    : null;

  return {
    name,
    rightAscensionHours,
    declinationDegrees,
    altitudeDegrees,
    azimuthDegrees,
    magnitude
  };
}

export function getSkyDataStatus(instance: StellariumInstance): string {
  const bars = instance.core.progressbars ?? [];
  const failed = bars.find(bar => bar.error || bar.error_msg);
  if (failed) return '천체 데이터 오류: ' + (failed.error_msg || failed.label || '데이터 요청 실패');

  const active = bars.find(bar =>
    typeof bar.total === 'number' &&
    bar.total > 0 &&
    typeof bar.value === 'number' &&
    bar.value < bar.total
  );
  if (active) {
    const percent = Math.round(((active.value ?? 0) / (active.total ?? 1)) * 100);
    return (active.label || '천체 데이터') + ' 로딩 ' + percent + '%';
  }
  if (bars.length === 0) return '엔진 초기화 완료 · 천체 데이터 요청 확인 중';
  return '등록된 천체 데이터 요청 완료';
}
