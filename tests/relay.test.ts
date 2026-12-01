import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";

import { writeBytes } from "../src/internal/relay.ts";

type SocketLike = Parameters<typeof writeBytes>[0];

const socketWith = (writer: {
  write: (bytes: Uint8Array) => Promise<void>;
  releaseLock: () => void;
}) => ({ writable: { getWriter: () => writer } }) as unknown as SocketLike;

describe("writeBytes", () => {
  test("releases the writer lock after a successful write", async () => {
    let released = 0;
    const socket = socketWith({
      write: async () => {},
      releaseLock: () => {
        released++;
      },
    });
    const exit = await Effect.runPromiseExit(writeBytes(socket, new Uint8Array([1])));
    expect(exit._tag).toBe("Success");
    expect(released).toBe(1);
  });

  test("releases the writer lock when write throws synchronously", async () => {
    let released = 0;
    const socket = socketWith({
      write: () => {
        throw new Error("broken writer");
      },
      releaseLock: () => {
        released++;
      },
    });
    const exit = await Effect.runPromiseExit(writeBytes(socket, new Uint8Array([1])));
    expect(exit._tag).toBe("Failure");
    expect(released).toBe(1);
  });
});
