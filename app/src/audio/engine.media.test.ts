import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AudioEngine } from './engine';

const tracks: FakeTrack[] = [];
class FakeTrack {
  src: string;
  loop = false;
  preload = '';
  paused = true;
  volume = 1;
  currentTime = 0;
  play = vi.fn(async () => { this.paused = false; });
  pause = vi.fn(() => { this.paused = true; });
  constructor(src: string) { this.src = src; tracks.push(this); }
  addEventListener() {}
}
class FakeContext {
  currentTime = 0; state = 'running'; destination = {};
  createGain() { return { gain: { setTargetAtTime: vi.fn() }, connect: vi.fn() }; }
  createDynamicsCompressor() { return { threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 }, connect: vi.fn() }; }
  async suspend() { this.state = 'suspended'; }
  async resume() { this.state = 'running'; }
  async close() { this.state = 'closed'; }
}
beforeEach(() => { vi.useFakeTimers(); tracks.length = 0; vi.stubGlobal('Audio', FakeTrack); vi.stubGlobal('AudioContext', FakeContext); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('plays the supplied tracks for title, answer, and map while respecting mute and visibility', async () => {
  const engine = new AudioEngine();
  await engine.unlock();
  expect(tracks.map(track => track.src)).toEqual(['/audio/menu.wav', '/audio/board.wav', '/audio/thinking.wav']);
  expect(tracks.every(track => track.loop)).toBe(true);
  expect(tracks[0].play).toHaveBeenCalledOnce();
  engine.setScene('thinking');
  expect(tracks[0].pause).toHaveBeenCalled();
  expect(tracks[2].play).toHaveBeenCalledOnce();
  engine.setScene('board');
  expect(tracks[1].play).toHaveBeenCalledOnce();
  engine.setPreferences({ music: .4, effects: .6, muted: true });
  expect(tracks[1].paused).toBe(true);
  engine.setPreferences({ music: .4, effects: .6, muted: false });
  expect(tracks[1].volume).toBe(.4);
  engine.setHidden(true);
  expect(tracks[1].paused).toBe(true);
  engine.dispose();
});
