import { memo, useLayoutEffect, useState } from 'react';
import orbit from '../assets/sat-loading/Loading-Orbit-Satreskrim.svg?raw';
import community from '../assets/sat-loading/Polisi-Bersama-Masyarakat-Transparan.png';
import './SatLoading.css';

const labels = { personnel: 'Memuat portal personel', spkt: 'Memuat portal SPKT' };

// Mount a fresh local SVG once per transition. Progress updates must not restart it.
const Orbit = memo(function Orbit() {
  return <div className="sat-orbit" aria-hidden="true" dangerouslySetInnerHTML={{ __html: orbit }} />;
});

export default function SatLoading({ portal, onFinish, onCancel }) {
  const [progress, setProgress] = useState(0);

  useLayoutEffect(() => {
    const navigation = performance.getEntriesByType?.('navigation')?.[0];
    const duration = portal ? 1500 : navigation?.type === 'reload' ? 2500 : 3000;
    const start = performance.now();
    let frame;
    function tick(now) {
      const elapsed = Math.max(0, now - start);
      // App keeps this screen mounted until the session check also finishes.
      setProgress(Math.min(99, Math.floor(elapsed * 100 / duration)));
      if (elapsed < duration) frame = requestAnimationFrame(tick);
      else onFinish(portal);
    }
    function cancel(event) {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      cancelAnimationFrame(frame);
      onCancel(null);
    }

    frame = requestAnimationFrame(tick);
    const events = portal ? ['popstate', 'pagehide', 'keydown'] : [];
    events.forEach(name => window.addEventListener(name, cancel));
    return () => {
      cancelAnimationFrame(frame);
      events.forEach(name => window.removeEventListener(name, cancel));
    };
  }, [portal, onFinish, onCancel]);

  return (
    <main className="sat-loading">
      <div className="sat-loading-inner">
        <Orbit />
        <div className="sat-loading-title">SATRESKRIM</div>
        <div className="sat-loading-subtitle">Polres Kolaka Timur</div>
        <img src={community} alt="Polisi Bersama Masyarakat" />
        <div className="sat-loading-status">
          <span id="sat-loading-label">{labels[portal] || 'Memuat sistem'}</span>
          <span aria-hidden="true">{String(progress).padStart(3, '0')}%</span>
        </div>
        <div className="sat-loading-track" role="progressbar" aria-labelledby="sat-loading-label"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div style={{ transform: 'scaleX(' + progress / 100 + ')' }} />
        </div>
      </div>
    </main>
  );
}
