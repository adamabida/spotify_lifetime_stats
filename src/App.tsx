import React, { useState, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { parseSpotifyFiles, msToBreakdown, type ParseResult, type AggEntry } from './parser';
import { useAnimatedCounter } from './useAnimatedCounter';

/* ================================================================
   RANKED LIST ITEM
   ================================================================ */
function ListItem({ entry, rank, maxMs }: { entry: AggEntry; rank: number; maxMs: number }) {
  const barW   = Math.round((entry.msPlayed / maxMs) * 100);
  const hours  = (entry.msPlayed / 3_600_000).toFixed(1);
  const isTop3 = rank <= 3;

  return (
    <motion.div
      className="list-item"
      style={{ '--bar-w': `${barW}%`, '--bar-opacity': 0.15 + (barW / 100) * 0.35 } as React.CSSProperties}
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.03, duration: 0.3 }}
    >
      <span className={`list-rank ${isTop3 ? 'top3' : ''}`}>
        {isTop3 ? ['🥇','🥈','🥉'][rank - 1] : `#${rank}`}
      </span>
      <div className="list-bar" style={{ opacity: 0.15 + (barW / 100) * 0.6 }} />
      <div className="list-info">
        <div className="list-name" title={entry.name}>{entry.name}</div>
        <div className="list-sub">{entry.streams.toLocaleString()} streams</div>
      </div>
      <div className="list-meta">
        <div className="list-hours">{hours}h</div>
        <div className="list-streams">{Math.round(entry.msPlayed / 60_000).toLocaleString()} min</div>
      </div>
    </motion.div>
  );
}

/* ================================================================
   RANKED LIST PANEL
   ================================================================ */
function ListPanel({ title, entries }: { title: string; entries: AggEntry[] }) {
  const maxMs = entries[0]?.msPlayed ?? 1;
  return (
    <div className="list-panel glass-card" style={{ padding: '1rem' }}>
      <div className="list-panel-title">{title}</div>
      <div className="list-scroll">
        {entries.map((entry, i) => (
          <ListItem key={entry.name + i} entry={entry} rank={i + 1} maxMs={maxMs} />
        ))}
      </div>
    </div>
  );
}

/* ================================================================
   STATS BAR
   ================================================================ */
function StatsBar({
  totalMs, mode, onModeChange, onReset,
}: {
  totalMs: number;
  mode: 'artists' | 'songs';
  onModeChange: (m: 'artists' | 'songs') => void;
  onReset: () => void;
}) {
  const { days, hours, minutes } = useMemo(() => msToBreakdown(totalMs), [totalMs]);
  const animDays    = useAnimatedCounter({ target: days,    active: true, duration: 1600 });
  const animHours   = useAnimatedCounter({ target: hours,   active: true, duration: 1800 });
  const animMinutes = useAnimatedCounter({ target: minutes, active: true, duration: 2000 });

  return (
    <div className="stats-bar">
      <span className="stats-brand">♫ Lifetime Stats</span>

      <div className="stats-counters">
        {[
          { v: animDays,    l: 'days' },
          { v: animHours,   l: 'hours' },
          { v: animMinutes, l: 'minutes' },
        ].map(({ v, l }) => (
          <div key={l} className="stat-pill">
            <span className="stat-value">{v.toLocaleString()}</span>
            <span className="stat-label">{l}</span>
          </div>
        ))}
      </div>

      <div className="stats-right">
        <div className="toggle-wrap">
          <button id="toggle-artists" className={`toggle-option ${mode === 'artists' ? 'active' : ''}`} onClick={() => onModeChange('artists')}>🎤 Artists</button>
          <button id="toggle-songs"   className={`toggle-option ${mode === 'songs'   ? 'active' : ''}`} onClick={() => onModeChange('songs')}>🎵 Songs</button>
        </div>
        <button className="reset-btn" id="btn-reset" onClick={onReset}>↩ Reset</button>
      </div>
    </div>
  );
}

/* ================================================================
   DASHBOARD
   ================================================================ */
function Dashboard({ result, mode, onModeChange, onReset }: {
  result: ParseResult;
  mode: 'artists' | 'songs';
  onModeChange: (m: 'artists' | 'songs') => void;
  onReset: () => void;
}) {
  // Split top 20 into two columns of 10
  const entries = mode === 'artists' ? result.artists : result.songs;
  const left  = entries.slice(0, 10);
  const right = entries.slice(10, 20);

  return (
    <div className="dashboard">
      <StatsBar totalMs={result.totalMs} mode={mode} onModeChange={onModeChange} onReset={onReset} />
      <AnimatePresence mode="wait">
        <motion.div
          key={mode}
          className="list-scene"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
        >
          <ListPanel title={`Top 1–10 ${mode === 'artists' ? 'Artists' : 'Songs'}`}  entries={left}  />
          <ListPanel title={`Top 11–20 ${mode === 'artists' ? 'Artists' : 'Songs'}`} entries={right} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ================================================================
   UPLOAD ZONE
   ================================================================ */
function UploadZone({ onFiles, loading }: { onFiles: (f: File[]) => void; loading: boolean }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const process = useCallback((files: FileList | null) => {
    if (!files) return;
    const json = [...files].filter(f => f.name.endsWith('.json'));
    if (json.length) onFiles(json);
  }, [onFiles]);

  return (
    <div className="upload-scene">
      {/* decorative rings */}
      <style>{`
        @keyframes ring-pulse { 0%,100%{transform:translate(-50%,-50%) scale(1);opacity:.5} 50%{transform:translate(-50%,-50%) scale(1.04);opacity:1} }
      `}</style>
      {[200,340,480].map((s,i) => (
        <div key={i} style={{ position:'absolute', top:'50%', left:'50%', width:s, height:s, borderRadius:'50%', border:`1px solid rgba(34,197,94,${0.07-i*0.015})`, animation:`ring-pulse ${3+i}s ease-in-out infinite ${i*0.5}s`, pointerEvents:'none' }} />
      ))}

      <motion.h1 className="upload-title" initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.6 }}>
        Spotify Lifetime<br />Tracker
      </motion.h1>
      <p className="upload-subtitle">Visualize your listening history as clean, ranked leaderboards.</p>

      <motion.div
        className={`glass-card dropzone ${dragging ? 'dragging' : ''}`}
        initial={{ opacity:0, y:30, scale:0.97 }} animate={{ opacity:1, y:0, scale:1 }}
        transition={{ duration:0.65, delay:0.15 }}
        onDrop={e => { e.preventDefault(); setDragging(false); process(e.dataTransfer.files); }}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onClick={() => !loading && inputRef.current?.click()}
      >
        <div className="dropzone-icon">{loading ? '⏳' : '🎵'}</div>
        <div className="dropzone-text">{loading ? 'Analysing your history…' : 'Drop your Spotify JSON files here'}</div>
        <div className="dropzone-hint">{loading ? 'Crunching numbers…' : 'Extended streaming history • Multiple files OK'}</div>
        {loading
          ? <div className="loading-bar-wrap"><div className="loading-bar" /></div>
          : <button id="btn-browse" className="upload-btn" onClick={e => { e.stopPropagation(); inputRef.current?.click(); }}>Browse Files</button>
        }
        <input ref={inputRef} type="file" multiple accept=".json" style={{ display:'none' }} onChange={e => process(e.target.files)} id="file-input" />
      </motion.div>

      <p style={{ color:'rgba(209,250,229,0.2)', fontSize:'0.72rem', letterSpacing:'0.04em' }}>
        All processing is done locally — your data never leaves your device.
      </p>
    </div>
  );
}

/* ================================================================
   ROOT APP
   ================================================================ */
export default function App() {
  const [state,  setState]  = useState<'upload'|'loading'|'dashboard'>('upload');
  const [result, setResult] = useState<ParseResult | null>(null);
  const [mode,   setMode]   = useState<'artists'|'songs'>('artists');

  const handleFiles = useCallback(async (files: File[]) => {
    setState('loading');
    try {
      const parsed = await parseSpotifyFiles(files);
      setResult(parsed);
      setState('dashboard');
    } catch { setState('upload'); }
  }, []);

  const handleReset = useCallback(() => { setResult(null); setMode('artists'); setState('upload'); }, []);

  return (
    <>
      <div className="app-bg" />
      <AnimatePresence mode="wait">
        {state !== 'dashboard' && (
          <motion.div key="upload" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0, scale:0.97 }} transition={{ duration:0.35 }} style={{ position:'fixed', inset:0, zIndex:10 }}>
            <UploadZone onFiles={handleFiles} loading={state === 'loading'} />
          </motion.div>
        )}
        {state === 'dashboard' && result && (
          <motion.div key="dash" initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ duration:0.4 }} style={{ position:'fixed', inset:0 }}>
            <Dashboard result={result} mode={mode} onModeChange={setMode} onReset={handleReset} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
