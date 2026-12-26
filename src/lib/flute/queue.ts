/** Frames the GPU may owe at any moment. */
const MAX_OWED = 2;
/** A fence that never answers must not stop the drawing. */
const GIVE_UP_MS = 1000;

export interface FrameQueue {
  /** False while the GPU is still busy with the frames it already has. */
  hasRoom(now?: number): boolean;
  /** Call right after the last draw of a frame. */
  push(now?: number): void;
}

/**
 * Browsers accept frames faster than a slow GPU can finish them, and nothing shows it:
 * requestAnimationFrame keeps its pace while the work piles up, until a scroll has to wait
 * for all of it. Fences tell how much is pending, so the caller can skip a frame instead.
 */
export function createFrameQueue(gl: WebGL2RenderingContext): FrameQueue {
  const owed: { fence: WebGLSync; since: number }[] = [];

  return {
    hasRoom(now = performance.now()) {
      while (
        owed.length &&
        (gl.getSyncParameter(owed[0].fence, gl.SYNC_STATUS) === gl.SIGNALED || now - owed[0].since > GIVE_UP_MS)
      ) {
        gl.deleteSync(owed.shift()!.fence);
      }
      return owed.length < MAX_OWED;
    },
    push(now = performance.now()) {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (fence) owed.push({ fence, since: now });
      gl.flush();
    },
  };
}
