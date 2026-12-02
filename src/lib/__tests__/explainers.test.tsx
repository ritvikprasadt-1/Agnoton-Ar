import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SceneSvg } from '../../components/CanvasStage';
import { buildExplainer, primitiveNames } from '../explainers';
import { parseSceneDsl, reduceSceneDsl } from '../sceneDsl';

/** The §5.1 acceptance suite: 20 varied prompts across domains. */
const PROMPTS = [
  'How a transformer works',
  'Photosynthesis',
  'How the heart pumps blood',
  'Why orbits work',
  'Supply and demand',
  'How sorting works',
  'The industrial revolution',
  'Compound interest',
  'How neural networks learn',
  'The water cycle',
  'How does a blockchain work?',
  'What is inflation?',
  'Explain the French Revolution',
  'How do vaccines work?',
  'Why is the sky blue?',
  'How does a combustion engine work?',
  'Explain recursion',
  'What is opportunity cost?',
  'How do tides work?',
  'Explain DNA replication',
];

describe('explainer compiler', () => {
  it('implements a reusable primitive set', () => {
    expect(primitiveNames.length).toBeGreaterThanOrEqual(20);
  });

  it.each(PROMPTS)('compiles “%s” into 3 readable scenes', (topic) => {
    const ex = buildExplainer(topic);
    expect(ex.scenes.length).toBeGreaterThanOrEqual(3);
    expect(ex.title.length).toBeGreaterThan(3);
    expect(ex.summary.length).toBeGreaterThan(20);
    for (const scene of ex.scenes) {
      expect(scene.elements.length).toBeGreaterThan(3);
      expect(scene.narration.length).toBeGreaterThan(40);
      const ids = scene.elements.map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const el of scene.elements) {
        for (const key of ['x', 'y', 'x2', 'y2', 'width', 'height', 'r', 'rx', 'ry'] as const) {
          if (el[key] !== undefined) expect(Number.isFinite(el[key])).toBe(true);
        }
      }
    }
  });

  it.each(PROMPTS)('renders “%s” without throwing', (topic) => {
    const ex = buildExplainer(topic);
    for (const scene of ex.scenes) {
      const { container, unmount } = render(<SceneSvg scene={scene} interactive={false} />);
      expect(container.querySelector('svg')).not.toBeNull();
      expect(container.querySelectorAll('g').length).toBeGreaterThan(3);
      unmount();
    }
  });

  it('its own output survives the DSL validator', () => {
    const ex = buildExplainer('How a transformer works');
    for (const scene of ex.scenes) {
      const lines = [
        JSON.stringify({ op: 'scene', id: scene.id, title: scene.title, camera: scene.camera }),
        ...scene.elements.map((el) => JSON.stringify({ op: 'add', sceneId: scene.id, element: el })),
        JSON.stringify({ op: 'narrate', sceneId: scene.id, text: scene.narration, highlight: scene.highlight ?? [] }),
      ];
      const { ops, errors } = parseSceneDsl(lines.join('\n'));
      expect(errors).toEqual([]);
      const reduced = reduceSceneDsl(ops);
      expect(reduced.errors).toEqual([]);
      expect(reduced.scenes[0].elements).toHaveLength(scene.elements.length);
    }
  });

  it('is deterministic — the same topic renders the same scene graph', () => {
    const a = buildExplainer('Photosynthesis');
    const b = buildExplainer('Photosynthesis');
    expect(a.scenes.map((s) => s.elements.map((e) => e.id))).toEqual(
      b.scenes.map((s) => s.elements.map((e) => e.id)),
    );
  });

  it('routes topics to domain recipes rather than one hardcoded visual', () => {
    expect(buildExplainer('Photosynthesis').id).not.toBe(buildExplainer('Compound interest').id);
    expect(buildExplainer('Why orbits work').id).not.toBe(buildExplainer('How sorting works').id);
  });
});
