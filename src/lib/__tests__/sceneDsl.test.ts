import { describe, expect, it } from 'vitest';
import {
  DSL_LIMITS,
  parseOp,
  parseSceneDsl,
  reduceSceneDsl,
  validateElement,
} from '../sceneDsl';

const sceneLine = '{"op":"scene","id":"s1","title":"Test","camera":{"x":0,"y":0,"zoom":1}}';
const addLine =
  '{"op":"add","sceneId":"s1","element":{"id":"heart","type":"path","d":"M0 0 C 40 -60 120 -60 160 0","stroke":"#2CFF9A","fill":"none"}}';

describe('Scene DSL parsing', () => {
  it('accepts the documented starter scene', () => {
    const { ops, errors } = parseSceneDsl(`${sceneLine}\n${addLine}`);
    expect(errors).toHaveLength(0);
    expect(ops).toHaveLength(2);
    expect(ops[0]).toMatchObject({ op: 'scene', id: 's1', title: 'Test' });
  });

  it('reports a line number for invalid JSON instead of throwing', () => {
    const { ops, errors } = parseSceneDsl(`${sceneLine}\nnot json`);
    expect(ops).toHaveLength(1);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ ok: false, line: 2, error: 'not valid JSON' });
  });

  it('rejects unknown element types and ops', () => {
    const bad = parseOp('{"op":"add","sceneId":"s1","element":{"id":"x","type":"script"}}');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toMatch(/unknown element type/);
    const badOp = parseOp('{"op":"exec","sceneId":"s1"}');
    expect(badOp.ok).toBe(false);
  });

  it('refuses arbitrary CSS in colour fields', () => {
    const el = validateElement({ id: 'a', type: 'rect', fill: 'url(javascript:alert(1))' });
    expect(el.ok).toBe(false);
  });

  it('bounds numbers, strings and path data', () => {
    expect(validateElement({ id: 'a', type: 'circle', r: Number.POSITIVE_INFINITY }).ok).toBe(false);
    expect(validateElement({ id: 'a', type: 'circle', r: 1e9 }).ok).toBe(false);
    expect(validateElement({ id: 'a', type: 'text', text: 'x'.repeat(500) }).ok).toBe(false);
    expect(validateElement({ id: 'a', type: 'path', d: 'M0 0 L10 10 <script>' }).ok).toBe(false);
  });

  it('refuses oversized input', () => {
    const long = `{"op":"narrate","sceneId":"s1","text":"${'x'.repeat(DSL_LIMITS.maxLineLength)}"}`;
    expect(parseOp(long).ok).toBe(false);
  });

  it('rejects a camera zoom outside the allowed range', () => {
    const r = parseOp('{"op":"scene","id":"s1","title":"T","camera":{"zoom":400}}');
    expect(r.ok).toBe(false);
  });
});

describe('Scene DSL reducer', () => {
  it('applies add, update and remove in order', () => {
    const { ops } = parseSceneDsl(
      [
        sceneLine,
        addLine,
        '{"op":"update","sceneId":"s1","id":"heart","patch":{"type":"path","stroke":"#ffffff"}}',
        '{"op":"add","sceneId":"s1","element":{"id":"label","type":"text","text":"Left ventricle","x":10,"y":20}}',
        '{"op":"remove","sceneId":"s1","id":"label"}',
        '{"op":"narrate","sceneId":"s1","text":"Each beat pushes blood.","highlight":["heart"]}',
      ].join('\n'),
    );
    const { scenes, errors } = reduceSceneDsl(ops);
    expect(errors).toHaveLength(0);
    expect(scenes).toHaveLength(1);
    expect(scenes[0].elements).toHaveLength(1);
    expect(scenes[0].elements[0].stroke).toBe('#ffffff');
    expect(scenes[0].narration).toBe('Each beat pushes blood.');
    expect(scenes[0].highlight).toEqual(['heart']);
  });

  it('reports operations that target a missing scene instead of silently dropping them', () => {
    const { ops } = parseSceneDsl(
      '{"op":"add","sceneId":"nope","element":{"id":"a","type":"circle","r":4}}',
    );
    const { scenes, errors } = reduceSceneDsl(ops);
    expect(scenes).toHaveLength(0);
    expect(errors[0]).toMatch(/unknown scene nope/);
  });

  it('caps scenes and elements', () => {
    const lines = [sceneLine];
    for (let i = 0; i < DSL_LIMITS.maxElementsPerScene + 5; i++) {
      lines.push(`{"op":"add","sceneId":"s1","element":{"id":"e${i}","type":"circle","r":2}}`);
    }
    const { ops } = parseSceneDsl(lines.join('\n'));
    const { scenes, errors } = reduceSceneDsl(ops);
    expect(scenes[0].elements.length).toBe(DSL_LIMITS.maxElementsPerScene);
    expect(errors.some((e) => /element cap/.test(e))).toBe(true);
  });

  it('treats a duplicate scene id as an error, not a reset', () => {
    const { ops } = parseSceneDsl([sceneLine, sceneLine].join('\n'));
    const { scenes, errors } = reduceSceneDsl(ops);
    expect(scenes).toHaveLength(1);
    expect(errors[0]).toMatch(/duplicate scene id/);
  });
});
