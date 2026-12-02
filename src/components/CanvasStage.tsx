import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { H, W } from '../lib/explainers';
import type { Scene, SceneElement } from '../lib/types';

const FONT = "'Space Grotesk', 'Inter', sans-serif";

function arrowPath(x1: number, y1: number, x2: number, y2: number) {
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

function Element({
  el,
  highlighted,
  onSelect,
}: {
  el: SceneElement;
  highlighted: boolean;
  onSelect?: (el: SceneElement) => void;
}) {
  const stroke = el.stroke ?? el.color ?? '#E8F5EF';
  const fill = el.fill ?? 'none';
  const sw = el.strokeWidth ?? 2;
  const common = {
    stroke,
    strokeWidth: sw,
    fill,
    strokeDasharray: el.dashed ? '6 6' : undefined,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    opacity: el.opacity ?? 1,
  };
  const interactive = onSelect
    ? {
        onClick: (e: React.MouseEvent) => {
          e.stopPropagation();
          onSelect(el);
        },
        style: { cursor: 'pointer' },
        tabIndex: 0,
        role: 'button' as const,
        'aria-label': `Ask about ${el.text ?? el.id}`,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(el);
          }
        },
      }
    : {};

  const glow = highlighted
    ? { filter: 'drop-shadow(0 0 10px rgba(61,255,168,0.55))' }
    : undefined;

  const body = () => {
    switch (el.type) {
      case 'rect':
      case 'node':
        return (
          <rect
            x={el.x}
            y={el.y}
            width={el.width}
            height={el.height}
            rx={el.rounded ?? 12}
            {...common}
          />
        );
      case 'circle':
        return <circle cx={el.x} cy={el.y} r={el.r ?? 20} {...common} />;
      case 'ellipse':
        return <ellipse cx={el.x} cy={el.y} rx={el.rx} ry={el.ry} {...common} />;
      case 'line':
        return <line x1={el.x} y1={el.y} x2={el.x2} y2={el.y2} {...common} />;
      case 'arrow':
        return (
          <line
            x1={el.x}
            y1={el.y}
            x2={el.x2}
            y2={el.y2}
            {...common}
            markerEnd="url(#agn-arrow)"
          />
        );
      case 'path':
        return <path d={el.d} {...common} />;
      case 'polygon':
        return <polygon points={(el.points ?? []).map((p) => p.join(',')).join(' ')} {...common} />;
      case 'polyline':
        return <polyline points={(el.points ?? []).map((p) => p.join(',')).join(' ')} {...common} />;
      case 'mountain':
        return (
          <path
            d={`M ${el.x} ${(el.y ?? 0) + (el.height ?? 100)} L ${(el.x ?? 0) + (el.width ?? 100) * 0.38} ${el.y} L ${(el.x ?? 0) + (el.width ?? 100) * 0.66} ${(el.y ?? 0) + (el.height ?? 100) * 0.35} L ${(el.x ?? 0) + (el.width ?? 100)} ${(el.y ?? 0) + (el.height ?? 100) * 0.6} L ${(el.x ?? 0) + (el.width ?? 100)} ${(el.y ?? 0) + (el.height ?? 100)} Z`}
            {...common}
          />
        );
      case 'bar': {
        const values = el.values ?? [0.5, 0.5];
        const total = values.reduce((a, b) => a + b, 0) || 1;
        let x = el.x ?? 0;
        const width = el.width ?? 200;
        const colors = ['#3DFFA8', '#5FD8FF', '#FFCB6B', '#B69CFF'];
        return (
          <g>
            <rect
              x={el.x}
              y={el.y}
              width={width}
              height={el.height ?? 20}
              rx={(el.height ?? 20) / 2}
              fill="rgba(141,255,196,0.08)"
            />
            {values.map((v, i) => {
              const w = (v / total) * width;
              const seg = (
                <rect
                  key={i}
                  x={x}
                  y={el.y}
                  width={Math.max(w - 2, 0)}
                  height={el.height ?? 20}
                  rx={Math.min((el.height ?? 20) / 2, 6)}
                  fill={i === 0 ? (el.color ?? colors[0]) : colors[(i + 1) % colors.length]}
                  opacity={i === 0 ? 0.95 : 0.55}
                />
              );
              x += w;
              return seg;
            })}
          </g>
        );
      }
      case 'text':
        return (
          <text
            x={el.x}
            y={el.y}
            fontSize={el.size ?? 18}
            fill={el.color ?? '#E8F5EF'}
            fontFamily={FONT}
            fontWeight={el.size && el.size > 24 ? 600 : 400}
            textAnchor={el.text && el.text.length > 0 ? 'start' : 'middle'}
            {...interactive}
          >
            {el.text}
          </text>
        );
      case 'latex':
        return (
          <text
            x={el.x}
            y={el.y}
            fontSize={el.size ?? 22}
            fill={el.color ?? '#3DFFA8'}
            fontFamily="'JetBrains Mono', monospace"
            fontStyle="italic"
            {...interactive}
          >
            {el.text}
          </text>
        );
      default:
        return null;
    }
  };

  const isText = el.type === 'text';

  return (
    <motion.g
      initial={{ opacity: 0, y: isText ? 6 : 0, scale: el.type === 'circle' ? 0.85 : 1 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.05 + (el.delay ?? 0), ease: [0.16, 1, 0.3, 1] }}
      style={glow}
      {...interactive}
    >
      {body()}
      {el.label && el.type !== 'text' && el.type !== 'latex' && (
        <text
          x={(el.x ?? 0) + (el.width ?? 0) / 2}
          y={(el.y ?? 0) + (el.height ?? 0) - 14}
          textAnchor="middle"
          fontFamily={FONT}
          fontSize={15}
          fill="#E8F5EF"
        >
          {el.label}
        </text>
      )}
    </motion.g>
  );
}

interface CanvasStageProps {
  scene: Scene;
  className?: string;
  highlightIds?: string[];
  onSelect?: (el: SceneElement) => void;
  interactive?: boolean;
  showGrid?: boolean;
}

export function SceneSvg({ scene, highlightIds = [], onSelect, interactive = true }: CanvasStageProps) {
  const hl = useMemo(() => new Set([...(scene.highlight ?? []), ...highlightIds]), [scene.highlight, highlightIds]);
  const zoom = scene.camera.zoom || 1;
  const tx = W / 2 - (W / 2 + scene.camera.x) * zoom;
  const ty = H / 2 - (H / 2 + scene.camera.y) * zoom;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" aria-label={scene.title} role="img">
      <defs>
        <marker id="agn-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#3DFFA8" />
        </marker>
        <radialGradient id="agn-vignette" cx="50%" cy="45%" r="70%">
          <stop offset="60%" stopColor="rgba(6,18,13,0)" />
          <stop offset="100%" stopColor="rgba(2,8,5,0.6)" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="url(#agn-vignette)" />
      <g transform={`translate(${tx} ${ty}) scale(${zoom})`} key={scene.id}>
        {scene.elements.map((el) => (
          <Element
            key={el.id}
            el={el}
            highlighted={hl.has(el.id)}
            onSelect={interactive ? onSelect : undefined}
          />
        ))}
      </g>
    </svg>
  );
}

export function CanvasStage(props: CanvasStageProps) {
  const [hoverId, setHoverId] = useState<string | null>(null);
  return (
    <div
      className={props.className ?? 'stage'}
      onMouseLeave={() => setHoverId(null)}
    >
      <div className="stage__grid" aria-hidden="true" />
      <SceneSvg {...props} highlightIds={[...(props.highlightIds ?? []), ...(hoverId ? [hoverId] : [])]} />
    </div>
  );
}
