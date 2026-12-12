import { useEffect, useMemo, useState } from 'react';
import Heatmap from './Heatmap';
import type { SelectedSkyObject } from '../sky/stellariumAdapter';
import { diffractionLimitArcsec } from '../physics/optics';
import type { SimulationConfig } from '../physics/types';
import { convolveWithPsf, fetchTargetObservation, type TargetObservation } from '../astronomy/targetImage';

type Props = {
  selectedObject: SelectedSkyObject | null;
  psfBefore: Float32Array;
  psfAfter: Float32Array;
  idealPsf: Float32Array;
  config: SimulationConfig;
};

export default function TargetImagePanel({ selectedObject, psfBefore, psfAfter, idealPsf, config }: Props) {
  const [observation, setObservation] = useState<TargetObservation | null>(null);
  const [status, setStatus] = useState('스텔라리움에서 천체를 선택하면 실제 관측 자료를 요청합니다.');
  const [error, setError] = useState('');
  const ra = selectedObject?.rightAscensionHours;
  const dec = selectedObject?.declinationDegrees;

  useEffect(() => {
    if (ra === null || ra === undefined || dec === null || dec === undefined) {
      setObservation(null);
      setError('');
      setStatus('선택된 천체의 적경·적위 좌표가 필요합니다.');
      return;
    }
    const controller = new AbortController();
    setObservation(null);
    setError('');
    setStatus('CDS HiPS2FITS에서 DSS2 Red 관측 FITS 자료를 가져오는 중…');
    fetchTargetObservation(ra, dec, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setObservation(result);
      setStatus('실제 FITS 관측 자료를 불러왔습니다.');
    }).catch(reason => {
      if (controller.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : String(reason));
      setStatus('관측 자료를 불러오지 못했습니다.');
    });
    return () => controller.abort();
  }, [ra, dec]);

  const images = useMemo(() => {
    if (!observation) return null;
    const psfPixelScale = diffractionLimitArcsec(config) / 1.22;
    const ideal = convolveWithPsf(observation.image, idealPsf, 64, observation.pixelScaleArcsec, psfPixelScale);
    const before = convolveWithPsf(observation.image, psfBefore, 64, observation.pixelScaleArcsec, psfPixelScale);
    const after = convolveWithPsf(observation.image, psfAfter, 64, observation.pixelScaleArcsec, psfPixelScale);
    let displayMax = 1e-8;
    for (const image of [ideal, before, after]) {
      for (const value of image) displayMax = Math.max(displayMax, value);
    }
    return { ideal, before, after, displayMax };
  }, [observation, idealPsf, psfBefore, psfAfter, config]);

  return (
    <section className="section-block">
      <div className="section-title">
        <div><div className="eyebrow">REAL SKY SURVEY · FITS PIPELINE</div><h2>실제 천체 관측 이미지 비교</h2></div>
        <span>{status}</span>
      </div>
      {!selectedObject ? (
        <div className="panel target-empty">스텔라리움 화면에서 천체를 선택하세요. 선택한 천체의 좌표로 실제 관측 자료를 검색합니다.</div>
      ) : (
        <>
          <div className="panel target-meta">
            <div><strong>{selectedObject.name}</strong><small>RA {ra?.toFixed(5)} h · Dec {dec?.toFixed(5)}°</small></div>
            {observation && <div><small>{observation.survey} · {observation.width} × {observation.height} px</small><small>Pixel scale: {observation.pixelScaleArcsec?.toFixed(3) ?? '헤더에 없음'} arcsec/px · Unit: {observation.unit ?? '미기재'}</small></div>}
            {observation && <a href={observation.sourceUrl} target="_blank" rel="noreferrer">원본 FITS 출처</a>}
          </div>
          {error && <div className="error-box target-error" role="alert">{error} 브라우저의 외부 데이터 접근(CORS) 제한일 수도 있습니다. <a href={`https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fred&format=fits&projection=TAN&coordsys=icrs&width=128&height=128&fov=0.08&ra=${(ra! * 15).toFixed(6)}&dec=${dec!.toFixed(6)}`} target="_blank" rel="noreferrer">CDS HiPS2FITS에서 직접 확인</a></div>}
          {images && observation ? (
            <>
              <div className="image-grid target-image-grid">
                <div className="panel image-card"><div className="panel-heading"><h3>이상적 기준</h3><span className="tag">DIFFRACTION ONLY</span></div><Heatmap values={images.ideal} maxValue={images.displayMax} size={64} label="회절 한계 PSF를 적용한 천체 영상"/></div>
                <div className="panel image-card"><div className="panel-heading"><h3>보정 전</h3><span className="tag warn">ATMOSPHERE</span></div><Heatmap values={images.before} maxValue={images.displayMax} size={64} label="대기 난류 PSF를 적용한 천체 영상"/></div>
                <div className="panel image-card"><div className="panel-heading"><h3>AO 보정 후</h3><span className="tag good">AO CORRECTED</span></div><Heatmap values={images.after} maxValue={images.displayMax} size={64} label="AO 잔여 PSF를 적용한 천체 영상"/></div>
              </div>
              <div className="panel science-note">
                <strong>자료 해석 주의</strong>
                <p>DSS2 Red는 실제 지상 관측 조사 자료입니다. 원본에는 조사 망원경·검출기 및 대기 영향이 이미 포함될 수 있습니다. 따라서 이 결과는 관측된 천체 형태에 시뮬레이션 PSF를 추가 적용한 비교이며, 대기가 전혀 없는 천체의 참된 고해상도 영상이나 연구급 복원 결과라고 볼 수 없습니다. 현재 PSF도 교육용 AO 모델이며 실제 장비 보정값으로 검증되지 않았습니다.</p>
              </div>
            </>
          ) : <div className="panel target-empty"> {error ? '관측 자료가 준비되지 않았습니다.' : 'FITS 자료를 불러온 뒤 전처리와 PSF 컨볼루션을 수행합니다.'}</div>}
        </>
      )}
    </section>
  );
}
