import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Code2,
  Download,
  Expand,
  Pause,
  Play,
  Plus,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CanvasStage } from '../components/CanvasStage';
import { Card, SectionTitle } from '../components/ui';
import { buildExplainer, pickRecipe, primitiveNames } from '../lib/explainers';
import { useStore } from '../lib/store';
import { useOutletContext } from 'react-router-dom';
import type { SceneElement } from '../lib/types';

interface VoiceCtx {
  speak: (t: string, o?: { rate?: number; onWord?: (charIndex: number) => void; onDone?: () => void }) => boolean;
  stop: () => void;
}

export function Canvas() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const voice = useOutletContext<VoiceCtx>();
  const { state, logAction } = useStore();
  const [topicInput, setTopicInput] = useState('');
  const topic = params.get('topic') ?? 'How a transformer works';

  const explainer = useMemo(() => buildExplainer(topic), [topic]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [word, setWord] = useState(-1);
  const [tab, setTab] = useState<'narration' | 'dsl' | 'sources'>('narration');
  const [selected, setSelected] = useState<SceneElement | null>(null);
  const [fps, setFps] = useState(60);
  const stageWrap = useRef<HTMLDivElement>(null);
  const words = useMemo(() => explainer.scenes[index]?.narration.split(/\s+/).filter(Boolean) ?? [], [explainer, index]);
  const wordTimer = useRef<number | null>(null);
  const advanceTimer = useRef<number | null>(null);
  const autoRef = useRef(false);

  const scene = explainer.scenes[Math.min(index, explainer.scenes.length - 1)];

  const clearTimers = useCallback(() => {
    if (wordTimer.current) window.clearInterval(wordTimer.current);
    if (advanceTimer.current) window.clearTimeout(advanceTimer.current);
    wordTimer.current = null;
    advanceTimer.current = null;
    voice.stop();
  }, [voice]);

  const playScene = useCallback(() => {
    clearTimers();
    setWord(0);
    setPlaying(true);
    const rate = state.settings.speechRate;
    const usableTts = state.settings.ttsEnabled && 'speechSynthesis' in window;
    if (usableTts) {
      voice.speak(scene.narration, {
        rate,
        onWord: (charIndex) => {
          const upTo = scene.narration.slice(0, charIndex);
          setWord(upTo.split(/\s+/).filter(Boolean).length - 1);
        },
        onDone: () => {
          setWord(words.length - 1);
          advanceTimer.current = window.setTimeout(() => {
            if (autoRef.current && index < explainer.scenes.length - 1) {
              setIndex((i) => i + 1);
            } else {
              autoRef.current = false;
              setPlaying(false);
            }
          }, 700);
        },
      });
    } else {
      let w = 0;
      const step = 420 / rate;
      wordTimer.current = window.setInterval(() => {
        w += 1;
        if (w >= words.length) {
          if (wordTimer.current) window.clearInterval(wordTimer.current);
          setWord(words.length - 1);
          setPlaying(false);
        } else {
          setWord(w);
        }
      }, step);
      setWord(0);
    }
  }, [clearTimers, scene, state.settings.speechRate, state.settings.ttsEnabled, voice, words.length, index, explainer.scenes.length]);

  // Auto-advance when “Play all” is running and the scene index moves on.
  useEffect(() => {
    if (autoRef.current) playScene();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const pause = useCallback(() => {
    autoRef.current = false;
    clearTimers();
    setPlaying(false);
  }, [clearTimers]);

  const playAll = useCallback(() => {
    autoRef.current = true;
    if (index !== 0) {
      setIndex(0);
    } else {
      playScene();
    }
  }, [index, playScene]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    setWord(-1);
    setSelected(null);
  }, [index, topic]);

  // Real frame-rate probe: this is measured, not claimed.
  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      frames++;
      if (t - last >= 1000) {
        setFps(Math.round((frames * 1000) / (t - last)));
        frames = 0;
        last = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    setIndex(0);
  }, [topic]);

  function generate(e: React.FormEvent) {
    e.preventDefault();
    const t = topicInput.trim();
    if (!t) return;
    setTopicInput('');
    setParams({ topic: t });
    setIndex(0);
    setPlaying(false);
    logAction({
      label: 'scene.render',
      detail: `${pickRecipe(t).id} · ${t.slice(0, 60)} · cached locally`,
      risk: 'L0',
      status: 'success',
      leftDevice: false,
    });
  }

  const dsl = useMemo(() => {
    const lines: string[] = [
      JSON.stringify({ op: 'scene', id: scene.id, title: scene.title, camera: scene.camera }),
      ...scene.elements.map((el) => JSON.stringify({ op: 'add', sceneId: scene.id, element: el })),
      JSON.stringify({ op: 'narrate', sceneId: scene.id, text: scene.narration, highlight: scene.highlight ?? [] }),
    ];
    return lines.join('\n');
  }, [scene]);


  function serializeSvg(): string | null {
    const svg = stageWrap.current?.querySelector('svg');
    if (!svg) return null;
    const clone = svg.cloneNode(true) as SVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '960');
    clone.setAttribute('height', '600');
    return new XMLSerializer().serializeToString(clone);
  }

  function download(name: string, data: Blob | string, type: string) {
    const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function exportPng() {
    const svg = serializeSvg();
    if (!svg) return;
    const img = new Image();
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('render failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = W_PX;
    canvas.height = H_PX;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#050d0a';
    ctx.fillRect(0, 0, W_PX, H_PX);
    ctx.drawImage(img, 0, 0, W_PX, H_PX);
    canvas.toBlob((blob) => {
      if (blob) download(`agnoton-${scene.id}.png`, blob, 'image/png');
    }, 'image/png');
    logAction({
      label: 'canvas.export',
      detail: `PNG · ${scene.title} · rendered in memory`,
      risk: 'L0',
      status: 'success',
      leftDevice: false,
    });
  }

  return (
    <div className="page">
      <div className="row wrap" style={{ marginBottom: 16, gap: 10 }}>
        <form onSubmit={generate} className="row grow" style={{ gap: 8, minWidth: 260 }}>
          <input
            className="text-input"
            style={{ maxWidth: 420 }}
            placeholder={`Explain… (try “${['photosynthesis', 'orbits', 'compound interest', 'sorting'][index % 4]}”)`}
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            aria-label="Explain a topic"
          />
          <button className="btn btn--primary" type="submit">
            <Sparkles size={15} /> Generate
          </button>
        </form>
        <div className="grow" />
        <span className={fps >= 50 ? 'chip chip--accent' : 'chip chip--warn'} title="Measured frames per second">
          {fps} fps
        </span>
        <span className="chip chip--ghost">{scene.elements.length} elements</span>
      </div>

      <div className="explainer">
        <div className="stack">
          <div ref={stageWrap} style={{ position: 'relative' }}>
            <CanvasStage scene={scene} onSelect={(el) => setSelected(el)} />

            <div className="stage__top" style={{ pointerEvents: 'none' }}>
              <span className="stage__title">{scene.title}</span>
              <span className="spacer grow" />
              <span className="stage__title mono tiny">{scene.camera.zoom}×</span>
            </div>

            {selected && (
              <div className="popover" style={{ right: 12, top: 56 }}>
                <div className="tiny faint" style={{ padding: '0 4px 4px' }}>
                  {selected.type} · {selected.text ?? selected.id}
                </div>
                <button onClick={() => navigate(`/chat?q=${encodeURIComponent(`Explain the role of ${selected.label ?? selected.text ?? selected.id} in ${explainer.topic}`)}`)}>
                  Ask about this
                </button>
                <button onClick={() => setSelected(null)}>Dismiss</button>
              </div>
            )}

            <div className="stage__hud">
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => pause()} aria-label={playing ? 'Pause' : 'Play'}>
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setIndex((i) => Math.max(0, i - 1))} aria-label="Previous scene">
                <ChevronLeft size={16} />
              </button>
              <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setIndex((i) => Math.min(explainer.scenes.length - 1, i + 1))} aria-label="Next scene">
                <ChevronRight size={16} />
              </button>
              <div className="scrub">
                <input
                  type="range"
                  min={0}
                  max={explainer.scenes.length - 1}
                  step={1}
                  value={index}
                  onChange={(e) => setIndex(Number(e.target.value))}
                  aria-label="Scene"
                />
              </div>
              <span className="tiny mono faint">
                {index + 1}/{explainer.scenes.length}
              </span>
              <button
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={playing ? pause : playScene}
                aria-label={playing ? 'Stop narration' : 'Speak this scene'}
              >
                {playing ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            </div>
          </div>

          <div className="row wrap" style={{ gap: 8 }}>
            <button className="btn btn--sm" onClick={exportPng}>
              <Download size={14} /> PNG
            </button>
            <button
              className="btn btn--sm"
              onClick={() => {
                const svg = serializeSvg();
                if (svg) download(`agnoton-${scene.id}.svg`, svg, 'image/svg+xml');
              }}
            >
              <Download size={14} /> SVG
            </button>
            <button
              className="btn btn--sm"
              onClick={() => stageWrap.current?.requestFullscreen?.().catch(() => undefined)}
            >
              <Expand size={14} /> Fullscreen
            </button>
            <div className="grow" />
            <span className="tiny faint">tap any element to ask about it</span>
          </div>

          <Card>
            <div className="row wrap" style={{ gap: 4, marginBottom: 12 }}>
              {(['narration', 'dsl', 'sources'] as const).map((t) => (
                <button
                  key={t}
                  className={`btn btn--sm ${tab === t ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => setTab(t)}
                >
                  {t === 'dsl' ? <Code2 size={13} /> : t === 'sources' ? <ArrowRight size={13} /> : null}
                  {t === 'dsl' ? 'Scene DSL' : t === 'sources' ? 'Sources' : 'Narration'}
                </button>
              ))}
              <div className="grow" />
              <span className="tiny faint">Scene DSL v1 · validated JSON Lines</span>
            </div>

            {tab === 'narration' && (
              <>
                <p className="narration">
                  {words.map((w, i) => (
                    <span key={i}>
                      {i === word ? <mark>{w}</mark> : w}{' '}
                    </span>
                  ))}
                </p>
                <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
                  <button className="btn btn--sm btn--ghost" onClick={() => { pause(); navigate(`/chat?q=${encodeURIComponent(`Go deeper on ${explainer.topic}`)}`); }}>
                    Go deeper
                  </button>
                  <button className="btn btn--sm btn--ghost" onClick={() => { pause(); navigate(`/chat?q=${encodeURIComponent(`Quiz me on ${explainer.topic}`)}`); }}>
                    Quiz me
                  </button>
                  <button
                    className="btn btn--sm btn--ghost"
                    onClick={() => { pause(); navigate(`/chat?q=${encodeURIComponent(`Explain ${explainer.topic} more slowly`)}`); }}
                  >
                    Slower
                  </button>
                </div>
              </>
            )}

            {tab === 'dsl' && (
              <pre className="prose" style={{ maxHeight: 260, overflow: 'auto', margin: 0 }}>
                <code style={{ fontSize: '0.72rem', lineHeight: 1.6 }}>{dsl}</code>
              </pre>
            )}

            {tab === 'sources' && (
              <div className="stack" style={{ gap: 8 }}>
                {explainer.sources.map((s) => (
                  <a key={s.title} href={s.url} target="_blank" rel="noreferrer noopener">
                    {s.title} ↗
                  </a>
                ))}
                <p className="tiny faint" style={{ marginTop: 6 }}>
                  Offline, no source was fetched for this render. In the shipped app the gateway grounds facts
                  before the scenes are generated, and these links are the citations shown with the answer.
                </p>
              </div>
            )}
          </Card>
        </div>

        <aside className="explainer__side">
          <Card>
            <SectionTitle>Scenes</SectionTitle>
            <div className="scene-list">
              {explainer.scenes.map((s, i) => (
                <button
                  key={s.id}
                  className="scene-list__item"
                  data-active={i === index}
                  onClick={() => {
                    pause();
                    setIndex(i);
                  }}
                >
                  <span className="scene-list__num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="grow">{s.title}</span>
                  <ChevronRight size={13} />
                </button>
              ))}
              <button
                className="scene-list__item"
                onClick={() => navigate(`/chat?q=${encodeURIComponent(`Add a scene to the explainer about ${explainer.topic}`)}`)}
              >
                <span className="scene-list__num">+</span>
                <span className="grow">Add a scene</span>
              </button>
            </div>
            <div className="row" style={{ marginTop: 12, gap: 8 }}>
              <button className="btn btn--sm grow" onClick={playing ? pause : playAll}>
                <Play size={13} /> {playing ? 'Pause' : 'Play all'}
              </button>
              <button className="btn btn--sm" onClick={pause} aria-label="Pause">
                <Pause size={13} />
              </button>
            </div>
          </Card>

          <Card>
            <SectionTitle>This explainer</SectionTitle>
            <dl className="kv">
              <dt>Topic</dt>
              <dd>{explainer.topic}</dd>
              <dt>Recipe</dt>
              <dd>{explainer.id}</dd>
              <dt>Primitives</dt>
              <dd>{primitiveNames.length} in runtime</dd>
              <dt>Offline</dt>
              <dd>yes · bundled</dd>
              <dt>Cached</dt>
              <dd>this device</dd>
            </dl>
            <p className="tiny faint" style={{ marginTop: 10 }}>
              Rendered locally from a parametric recipe. No model call, no network.
            </p>
          </Card>

          <Card>
            <SectionTitle>Recent</SectionTitle>
            <div className="stack" style={{ gap: 6 }}>
              {['How a transformer works', 'Photosynthesis', 'Why orbits work', 'Compounding and the real return'].map((t) => (
                <button
                  key={t}
                  className="scene-list__item"
                  onClick={() => {
                    pause();
                    setParams({ topic: t });
                  }}
                >
                  <span className="grow truncate">{t}</span>
                  <Plus size={12} />
                </button>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

const W_PX = 1920;
const H_PX = 1200;

