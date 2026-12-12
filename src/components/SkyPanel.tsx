import { useEffect, useRef, useState } from 'react';
import {
  applyObserverSettings,
  getSelectedSkyObject,
  getSkyDataStatus,
  startStellarium,
  type SelectedSkyObject,
  type StellariumInstance
} from '../sky/stellariumAdapter';

type Props = {
  onSelectedObject: (object: SelectedSkyObject | null) => void;
};

function localDateTimeValue(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function SkyPanel({ onSelectedObject }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<StellariumInstance | null>(null);
  const [latitude, setLatitude] = useState(37.5665);
  const [longitude, setLongitude] = useState(126.978);
  const [elevation, setElevation] = useState(38);
  const [dateTime, setDateTime] = useState(() => localDateTimeValue(new Date()));
  const [azimuth, setAzimuth] = useState(180);
  const [altitude, setAltitude] = useState(45);
  const [fieldOfView, setFieldOfView] = useState(60);
  const [sampleLandscape, setSampleLandscape] = useState(true);
  const [engineReady, setEngineReady] = useState(false);
  const [status, setStatus] = useState('Stellarium 엔진 파일 확인 중');
  const [error, setError] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let statusTimer = 0;
    const timeout = window.setTimeout(() => {
      if (!cancelled && !engineRef.current) {
        setError('엔진 초기화가 30초 안에 끝나지 않았습니다. 네트워크 또는 WASM 파일을 확인하세요.');
      }
    }, 30000);

    void startStellarium(canvas, () => {
      if (cancelled) return;
      const instance = engineRef.current;
      if (instance) {
        onSelectedObject(getSelectedSkyObject(instance));
        setStatus(getSkyDataStatus(instance));
      }
    }, selected => {
      if (cancelled) return;
      onSelectedObject(selected);
      if (selected?.azimuthDegrees !== null && selected?.azimuthDegrees !== undefined) {
        setAzimuth(Math.round(selected.azimuthDegrees));
      }
      if (selected?.altitudeDegrees !== null && selected?.altitudeDegrees !== undefined) {
        setAltitude(Math.round(selected.altitudeDegrees));
      }
    }).then(instance => {
      if (cancelled) return;
      engineRef.current = instance;
      setEngineReady(true);
      setStatus(getSkyDataStatus(instance));
      onSelectedObject(getSelectedSkyObject(instance));
      statusTimer = window.setInterval(() => {
        if (!cancelled && engineRef.current) {
          setStatus(getSkyDataStatus(engineRef.current));
        }
      }, 1200);
    }).catch(reason => {
      if (cancelled) return;
      const message = reason instanceof Error ? reason.message : String(reason);
      setError(message);
      setStatus('Stellarium 연결 실패');
      onSelectedObject(null);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      if (statusTimer) window.clearInterval(statusTimer);
      engineRef.current = null;
    };
  }, [onSelectedObject]);

  useEffect(() => {
    const instance = engineRef.current;
    if (!instance || !engineReady) return;

    const utcMilliseconds = new Date(dateTime).getTime();
    if (!Number.isFinite(utcMilliseconds)) {
      setError('관측 시각이 올바르지 않습니다.');
      return;
    }
    if (
      !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
      !Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      !Number.isFinite(elevation)
    ) {
      setError('위도는 -90~90°, 경도는 -180~180°, 고도는 유효한 숫자여야 합니다.');
      return;
    }

    try {
      applyObserverSettings(instance, {
        latitude,
        longitude,
        elevationMeters: elevation,
        utcMilliseconds,
        azimuthDegrees: azimuth,
        altitudeDegrees: altitude,
        fieldOfViewDegrees: fieldOfView,
        sampleLandscapeVisible: sampleLandscape
      });
      setError('');
      onSelectedObject(getSelectedSkyObject(instance));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }, [
    engineReady,
    latitude,
    longitude,
    elevation,
    dateTime,
    azimuth,
    altitude,
    fieldOfView,
    sampleLandscape,
    onSelectedObject
  ]);

  return (
    <section className="panel sky-panel">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">STELLARIUM WEB ENGINE</div>
          <h2>실시간 천체 관측</h2>
        </div>
        <span className="status"><i className={engineReady ? 'ready' : 'waiting'} />{status}</span>
      </div>

      <div className="sky-stage">
        <canvas
          ref={canvasRef}
          width={1600}
          height={720}
          className="sky-canvas"
          aria-label="Stellarium 천체 관측 화면"
        />
        {!engineReady && (
          <div className="sky-overlay" role="status">
            <strong>{error ? '엔진 연결을 완료하지 못했습니다' : 'Stellarium 엔진 준비 중'}</strong>
            <p>{error || '엔진과 천체 데이터가 준비되면 실제 하늘 화면이 여기에 표시됩니다.'}</p>
          </div>
        )}
      </div>

      <div className="observer-grid">
        <label>위도 (°)
          <input type="number" min="-90" max="90" step="0.0001" value={latitude}
            onChange={event => setLatitude(Number(event.target.value))} />
        </label>
        <label>경도 (°)
          <input type="number" min="-180" max="180" step="0.0001" value={longitude}
            onChange={event => setLongitude(Number(event.target.value))} />
        </label>
        <label>해발 고도 (m)
          <input type="number" min="-500" max="9000" step="1" value={elevation}
            onChange={event => setElevation(Number(event.target.value))} />
        </label>
        <label className="time-field">관측 시각 (현지 시간)
          <input type="datetime-local" value={dateTime}
            onChange={event => setDateTime(event.target.value)} />
        </label>
      </div>

      <div className="sky-controls">
        <label>방위각
          <input type="range" min="0" max="360" step="1" value={azimuth}
            disabled={!engineReady} onChange={event => setAzimuth(Number(event.target.value))} />
          <b>{azimuth}°</b>
        </label>
        <label>고도
          <input type="range" min="-10" max="90" step="1" value={altitude}
            disabled={!engineReady} onChange={event => setAltitude(Number(event.target.value))} />
          <b>{altitude}°</b>
        </label>
        <label>시야각
          <input type="range" min="5" max="120" step="1" value={fieldOfView}
            disabled={!engineReady} onChange={event => setFieldOfView(Number(event.target.value))} />
          <b>{fieldOfView}°</b>
        </label>
      </div>

      <div className="sky-options">
        <label className="toggle">
          <input type="checkbox" checked={sampleLandscape} disabled={!engineReady}
            onChange={event => setSampleLandscape(event.target.checked)} />
          지형 표시 (기본 지형: 프랑스 Guéreins 샘플)
        </label>
        <button type="button" onClick={() => setDateTime(localDateTimeValue(new Date()))}>
          현재 시각으로
        </button>
        <button type="button" onClick={() => {
          setLatitude(37.5665);
          setLongitude(126.978);
          setElevation(38);
        }}>
          서울 예시 위치
        </button>
      </div>

      {error && <div className="error-box" role="alert">{error}</div>}
      <div className="sky-note">
        천체 선택은 스텔라리움 화면에서 직접 클릭하세요. 별·별자리·심원천체는 함께 제공되는 공식 예제 카탈로그를 사용합니다.
        기본 지형은 Stellarium에서 제공하는 프랑스 Guéreins 샘플입니다. 관측 위치에 맞춘 실제 지형 데이터는 아닙니다.
      </div>
    </section>
  );
}
