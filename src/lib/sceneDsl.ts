import type { Scene, SceneElement, SceneOp } from './types';

/**
 * Scene DSL v1.
 *
 * The model streams JSON Lines. Every line is untrusted: it is bounded,
 * validated against a strict shape and either applied or rejected with a
 * readable reason. Nothing is executed.
 */

export const DSL_LIMITS = {
  maxLines: 400,
  maxLineLength: 4000,
  maxElementsPerScene: 80,
  maxScenes: 12,
} as const;

export type ParseResult =
  | { ok: true; op: SceneOp }
  | { ok: false; error: string; line: number; raw: string };

const ELEMENT_TYPES = new Set([
  'rect', 'circle', 'ellipse', 'line', 'arrow', 'path', 'polygon', 'polyline',
  'curve', 'text', 'latex', 'node', 'bar', 'axis', 'orbit', 'wave', 'helix',
  'array', 'city', 'mountain',
]);

const NUMERIC_KEYS = [
  'x', 'y', 'x2', 'y2', 'width', 'height', 'r', 'rx', 'ry', 'strokeWidth',
  'size', 'opacity', 'rounded', 'rotate', 'delay',
] as const;

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function boundedString(v: unknown, max: number): v is string {
  return typeof v === 'string' && v.length > 0 && v.length <= max;
}

export function validateElement(input: unknown): { ok: true; el: SceneElement } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') return { ok: false, error: 'element must be an object' };
  const raw = input as Record<string, unknown>;
  if (!boundedString(raw.id, 64)) return { ok: false, error: 'element.id must be 1–64 chars' };
  if (typeof raw.type !== 'string' || !ELEMENT_TYPES.has(raw.type)) {
    return { ok: false, error: `unknown element type: ${String(raw.type)}` };
  }
  const el: SceneElement = { id: raw.id, type: raw.type as SceneElement['type'] };
  for (const k of NUMERIC_KEYS) {
    const v = raw[k];
    if (v === undefined) continue;
    if (!isFiniteNumber(v)) return { ok: false, error: `${k} must be a finite number` };
    if (Math.abs(v) > 1e6) return { ok: false, error: `${k} is out of bounds` };
    (el as unknown as Record<string, unknown>)[k] = v;
  }
  if (raw.text !== undefined) {
    if (!boundedString(raw.text, 400)) return { ok: false, error: 'text must be 1–400 chars' };
    el.text = raw.text;
  }
  if (raw.label !== undefined && boundedString(raw.label, 120)) el.label = raw.label;
  if (raw.d !== undefined) {
    if (typeof raw.d !== 'string' || raw.d.length > 4000) return { ok: false, error: 'd must be a path string under 4000 chars' };
    if (!/^[MLCQATSHVZmlcqatshvz0-9eE.,\s+-]+$/.test(raw.d)) return { ok: false, error: 'd contains unsupported path commands' };
    el.d = raw.d;
  }
  if (raw.points !== undefined) {
    if (!Array.isArray(raw.points) || raw.points.length > 400) return { ok: false, error: 'points must be an array ≤ 400' };
    const pts: [number, number][] = [];
    for (const p of raw.points) {
      if (!Array.isArray(p) || p.length !== 2 || !isFiniteNumber(p[0]) || !isFiniteNumber(p[1])) {
        return { ok: false, error: 'each point must be [x, y]' };
      }
      pts.push([p[0], p[1]]);
    }
    el.points = pts;
  }
  if (raw.values !== undefined) {
    if (!Array.isArray(raw.values) || raw.values.length > 64) return { ok: false, error: 'values must be an array ≤ 64' };
    if (!raw.values.every((v) => isFiniteNumber(v) && v >= 0 && v <= 1)) {
      return { ok: false, error: 'values must be numbers between 0 and 1' };
    }
    el.values = raw.values as number[];
  }
  for (const k of ['color', 'fill', 'stroke'] as const) {
    const v = raw[k];
    if (v === undefined) continue;
    if (typeof v !== 'string' || v.length > 40) return { ok: false, error: `${k} must be a short string` };
    if (!/^(#[0-9a-fA-F]{3,8}|rgba?\([\d.,\s]+\)|none|[a-z]+)$/.test(v)) {
      return { ok: false, error: `${k} must be a colour, not arbitrary CSS` };
    }
    el[k] = v;
  }
  if (raw.dashed !== undefined) el.dashed = raw.dashed === true;
  if (raw.pulse !== undefined) el.pulse = raw.pulse === true;
  return { ok: true, el };
}

export function parseOp(raw: string, line = 1): ParseResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'empty line', line, raw };
  if (trimmed.length > DSL_LIMITS.maxLineLength) return { ok: false, error: 'line too long', line, raw };
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'not valid JSON', line, raw };
  }
  if (!parsed || typeof parsed !== 'object') return { ok: false, error: 'op must be an object', line, raw };
  const o = parsed as Record<string, unknown>;
  if (typeof o.op !== 'string') return { ok: false, error: 'missing op', line, raw };

  switch (o.op) {
    case 'scene': {
      if (!boundedString(o.id, 64)) return { ok: false, error: 'scene.id required', line, raw };
      if (!boundedString(o.title, 120)) return { ok: false, error: 'scene.title required', line, raw };
      const camera = o.camera === undefined ? undefined : parseCamera(o.camera);
      if (camera === null) return { ok: false, error: 'invalid camera', line, raw };
      return { ok: true, op: { op: 'scene', id: o.id, title: o.title, camera } as SceneOp };
    }
    case 'add': {
      if (!boundedString(o.sceneId, 64)) return { ok: false, error: 'add.sceneId required', line, raw };
      const el = validateElement(o.element);
      if (!el.ok) return { ok: false, error: el.error, line, raw };
      return { ok: true, op: { op: 'add', sceneId: o.sceneId, element: el.el } };
    }
    case 'update': {
      if (!boundedString(o.sceneId, 64) || !boundedString(o.id, 64)) {
        return { ok: false, error: 'update needs sceneId and id', line, raw };
      }
      if (!o.patch || typeof o.patch !== 'object') return { ok: false, error: 'update.patch required', line, raw };
      const merged = validateElement({ ...(o.patch as object), id: o.id, type: (o.patch as Record<string, unknown>).type ?? 'rect' });
      if (!merged.ok) return { ok: false, error: merged.error, line, raw };
      return { ok: true, op: { op: 'update', sceneId: o.sceneId, id: o.id, patch: merged.el } };
    }
    case 'remove': {
      if (!boundedString(o.sceneId, 64) || !boundedString(o.id, 64)) {
        return { ok: false, error: 'remove needs sceneId and id', line, raw };
      }
      return { ok: true, op: { op: 'remove', sceneId: o.sceneId, id: o.id } };
    }
    case 'camera': {
      if (!boundedString(o.sceneId, 64)) return { ok: false, error: 'camera.sceneId required', line, raw };
      const camera = parseCamera(o.camera);
      if (!camera) return { ok: false, error: 'invalid camera', line, raw };
      return { ok: true, op: { op: 'camera', sceneId: o.sceneId, camera } };
    }
    case 'narrate': {
      if (!boundedString(o.sceneId, 64)) return { ok: false, error: 'narrate.sceneId required', line, raw };
      if (!boundedString(o.text, 600)) return { ok: false, error: 'narrate.text must be 1–600 chars', line, raw };
      if (o.highlight !== undefined) {
        if (!Array.isArray(o.highlight) || o.highlight.length > 20) {
          return { ok: false, error: 'highlight must be an id array ≤ 20', line, raw };
        }
      }
      return {
        ok: true,
        op: { op: 'narrate', sceneId: o.sceneId, text: o.text, highlight: (o.highlight as string[]) ?? [] },
      };
    }
    default:
      return { ok: false, error: `unknown op: ${o.op}`, line, raw };
  }
}

function parseCamera(input: unknown): { x: number; y: number; zoom: number } | null {
  if (!input || typeof input !== 'object') return null;
  const c = input as Record<string, unknown>;
  const x = isFiniteNumber(c.x) ? c.x : 0;
  const y = isFiniteNumber(c.y) ? c.y : 0;
  const zoom = isFiniteNumber(c.zoom) ? c.zoom : 1;
  if (zoom < 0.2 || zoom > 8) return null;
  return { x, y, zoom };
}

export function parseSceneDsl(text: string): { ops: SceneOp[]; errors: ParseResult[] } {
  const lines = text.split('\n').slice(0, DSL_LIMITS.maxLines);
  const ops: SceneOp[] = [];
  const errors: ParseResult[] = [];
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    const result = parseOp(line, i + 1);
    if (result.ok) ops.push(result.op);
    else errors.push(result);
  });
  return { ops, errors };
}

export function emptyScene(id: string, title: string): Scene {
  return { id, title, narration: '', camera: { x: 0, y: 0, zoom: 1 }, elements: [] };
}

/** Apply a streamed op log. Returns scenes plus the reasons any op was skipped. */
export function reduceSceneDsl(ops: SceneOp[]): { scenes: Scene[]; errors: string[] } {
  const scenes: Scene[] = [];
  const errors: string[] = [];
  const find = (id: string) => scenes.find((s) => s.id === id);

  for (const op of ops) {
    if (op.op === 'scene') {
      if (scenes.length >= DSL_LIMITS.maxScenes) {
        errors.push(`scene cap of ${DSL_LIMITS.maxScenes} reached`);
        continue;
      }
      if (find(op.id)) {
        errors.push(`duplicate scene id ${op.id}`);
        continue;
      }
      const s = emptyScene(op.id, op.title);
      if (op.camera) s.camera = op.camera;
      scenes.push(s);
      continue;
    }
    const target = find(op.sceneId);
    if (!target) {
      errors.push(`unknown scene ${op.sceneId} for ${op.op}`);
      continue;
    }
    switch (op.op) {
      case 'add': {
        if (target.elements.length >= DSL_LIMITS.maxElementsPerScene) {
          errors.push(`element cap reached in ${target.id}`);
          break;
        }
        const existing = target.elements.findIndex((e) => e.id === op.element.id);
        if (existing >= 0) {
          errors.push(`duplicate element id ${op.element.id}`);
          break;
        }
        target.elements.push(op.element);
        break;
      }
      case 'update': {
        const idx = target.elements.findIndex((e) => e.id === op.id);
        if (idx < 0) {
          errors.push(`update of missing element ${op.id}`);
          break;
        }
        target.elements[idx] = { ...target.elements[idx], ...op.patch, id: op.id };
        break;
      }
      case 'remove': {
        const before = target.elements.length;
        target.elements = target.elements.filter((e) => e.id !== op.id);
        if (target.elements.length === before) errors.push(`remove of missing element ${op.id}`);
        break;
      }
      case 'camera':
        target.camera = op.camera;
        break;
      case 'narrate':
        target.narration = op.text;
        target.highlight = op.highlight ?? [];
        break;
    }
  }
  return { scenes, errors };
}

export function serializeElement(el: SceneElement): string {
  return JSON.stringify({ op: 'add', sceneId: 's1', element: el });
}
