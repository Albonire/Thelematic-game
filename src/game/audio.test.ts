import test from 'node:test';
import assert from 'node:assert/strict';
import { Sfx } from './audio';

interface FakeNode {
  gain?: { value: number; setValueAtTime: () => void; exponentialRampToValueAtTime: () => void };
  frequency?: { value: number; setValueAtTime: () => void; exponentialRampToValueAtTime: () => void };
  Q?: { value: number };
  type?: string;
  buffer?: unknown;
  connect: (dest: unknown) => unknown;
  start: () => void;
  stop: () => void;
}

class FakeAudioContext {
  state: AudioContextState;
  currentTime = 0;
  sampleRate = 16;
  destination = {};
  resumeCalls = 0;
  suspendCalls = 0;
  oscillatorsCreated = 0;

  constructor(initialState: AudioContextState = 'running') {
    this.state = initialState;
  }

  private makeNode(): FakeNode {
    return {
      gain: { value: 1, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      frequency: { value: 440, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      Q: { value: 1 },
      connect: (dest: unknown) => dest,
      start: () => {},
      stop: () => {},
    };
  }

  createGain() {
    return this.makeNode();
  }

  createBiquadFilter() {
    return this.makeNode();
  }

  createOscillator() {
    this.oscillatorsCreated++;
    return this.makeNode();
  }

  createBufferSource() {
    return this.makeNode();
  }

  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }

  async resume() {
    this.resumeCalls++;
    if (this.state === 'closed') {
      throw new DOMException('Cannot resume a closed AudioContext.', 'InvalidStateError');
    }
    this.state = 'running';
  }

  async suspend() {
    this.suspendCalls++;
    if (this.state === 'closed') {
      throw new DOMException('Cannot suspend a closed AudioContext.', 'InvalidStateError');
    }
    this.state = 'suspended';
  }

  async close() {
    this.state = 'closed';
  }
}

test('Sfx.init resumes a suspended AudioContext and never resumes a closed one', () => {
  const created: FakeAudioContext[] = [];
  const origWindow = (globalThis as any).window;
  (globalThis as any).window = {
    AudioContext: class extends FakeAudioContext {
      constructor() {
        super('suspended');
        created.push(this);
      }
    },
  };

  const sfx = new Sfx();
  try {
    sfx.init();
    assert.equal(created.length, 1);
    const first = created[0];
    assert.equal(first.resumeCalls, 1);

    // Calling init again while suspended calls resume again on the live context
    first.state = 'suspended';
    sfx.init();
    assert.equal(created.length, 1);
    assert.equal(first.resumeCalls, 2);

    // If the context gets closed externally, play() is a no-op and init() recreates cleanly
    first.state = 'closed';
    const oscBefore = first.oscillatorsCreated;
    sfx.play('select');
    assert.equal(first.oscillatorsCreated, oscBefore);

    sfx.init();
    assert.equal(created.length, 2);
    assert.equal(first.resumeCalls, 2); // never called resume on the closed context
    assert.equal(first.suspendCalls, 0);
  } finally {
    sfx.dispose();
    (globalThis as any).window = origWindow;
  }
});

test('Sfx.setMuted safely skips closed AudioContext', () => {
  const ctx = new FakeAudioContext('closed');
  const sfx = new Sfx();
  sfx.ctx = ctx as unknown as AudioContext;
  assert.doesNotThrow(() => sfx.setMuted(true));
  assert.equal(sfx.muted, true);
});
