import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { StoreProvider, __clearStorage } from '../lib/store';

function mount(path = '/') {
  return render(
    <StoreProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StoreProvider>,
  );
}

describe('app smoke', () => {
  beforeEach(() => {
    __clearStorage();
  });

  it('renders the home screen with the hero and today list', () => {
    mount('/');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/show.*do.*stay/s);
    expect(screen.getByText('Today')).toBeTruthy();
    expect(screen.getAllByRole('button').length).toBeGreaterThan(5);
  });

  it('renders the chat screen with a working composer', () => {
    mount('/chat');
    const box = screen.getByLabelText('Message') as HTMLTextAreaElement;
    expect(box.placeholder).toMatch(/Message Agnoton/);
    expect(screen.getByLabelText('Send')).toBeTruthy();
  });

  it('renders the canvas with a scene, narration and an SVG', () => {
    mount('/canvas?topic=Photosynthesis');
    const svg = document.querySelector('.stage svg');
    expect(svg).not.toBeNull();
    expect(screen.getAllByText(/Photosynthesis/).length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Scene')).toBeTruthy();
  });

  it('renders the settings sections and switches the theme token', () => {
    mount('/settings');
    expect(screen.getByText('Which brain answers')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Appearance' }));
    fireEvent.click(screen.getByRole('button', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('renders the timeline with seeded tasks', () => {
    mount('/tasks');
    expect(screen.getAllByText('Timeline').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Stretch and look away/).length).toBeGreaterThan(0);
  });

  it('renders memory and activity without crashing', () => {
    mount('/memory');
    expect(screen.getByLabelText('New memory')).toBeTruthy();
    mount('/activity');
    expect(screen.getAllByText('Activity').length).toBeGreaterThan(0);
  });

  it('shows the companion orb and opens the quick panel', () => {
    mount('/');
    const orb = screen.getByLabelText('Open Agnoton quick panel');
    fireEvent.pointerDown(orb, { clientX: 1, clientY: 1 });
    fireEvent.pointerUp(orb, { clientX: 1, clientY: 1 });
    const dialog = screen.getByRole('dialog', { name: 'Agnoton quick panel' });
    expect(within(dialog).getByLabelText('Quick ask')).toBeTruthy();
  });
});
