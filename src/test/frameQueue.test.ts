import { describe, expect, it, vi } from 'vitest';
import { createFrameQueue } from '../lib/flute/queue';

/** The only part of WebGL the queue talks to: fences the GPU signals when it is done. */
const fakeGl = () => {
  const done = new Set<object>();
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1,
    SYNC_STATUS: 2,
    SIGNALED: 3,
    fenceSync: vi.fn(() => ({})),
    getSyncParameter: vi.fn((sync: object) => (done.has(sync) ? 3 : 4)),
    deleteSync: vi.fn(),
    flush: vi.fn(),
  };
  const finish = (n: number) => gl.fenceSync.mock.results.slice(0, n).forEach((r) => done.add(r.value as object));
  return { gl: gl as unknown as WebGL2RenderingContext, finish, deleted: gl.deleteSync };
};

describe('createFrameQueue', () => {
  it('lets the GPU owe two frames at most', () => {
    const { gl, finish } = fakeGl();
    const queue = createFrameQueue(gl);
    expect(queue.hasRoom(0)).toBe(true);
    queue.push(0);
    expect(queue.hasRoom(6)).toBe(true);
    queue.push(6);
    expect(queue.hasRoom(12)).toBe(false);
    finish(1);
    expect(queue.hasRoom(18)).toBe(true);
  });

  it('frees the fences it no longer needs', () => {
    const { gl, finish, deleted } = fakeGl();
    const queue = createFrameQueue(gl);
    queue.push(0);
    queue.push(6);
    finish(2);
    queue.hasRoom(12);
    expect(deleted).toHaveBeenCalledTimes(2);
  });

  it('goes on drawing when a fence never answers', () => {
    const { gl } = fakeGl();
    const queue = createFrameQueue(gl);
    queue.push(0);
    queue.push(6);
    expect(queue.hasRoom(200)).toBe(false);
    expect(queue.hasRoom(2000)).toBe(true);
  });
});
