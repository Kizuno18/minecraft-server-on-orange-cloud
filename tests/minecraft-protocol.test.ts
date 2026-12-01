import { describe, expect, test } from "bun:test";
import * as Effect from "effect/Effect";

import { readPacket } from "../src/internal/minecraft-protocol.ts";

const emptyReader = {
  read: async () => ({ done: false as const, value: new Uint8Array() }),
};

const chunkReader = (chunks: readonly Uint8Array[]) => {
  let index = 0;
  return {
    read: async () =>
      index < chunks.length
        ? ({ done: false as const, value: chunks[index++] } as const)
        : ({ done: true as const } as const),
  };
};

describe("readPacket", () => {
  test("rejects an endless stream of empty chunks", async () => {
    const exit = await Effect.runPromiseExit(readPacket(emptyReader, new Uint8Array()));
    expect(exit._tag).toBe("Failure");
  });

  test("still reassembles a packet split across chunks", async () => {
    const reader = chunkReader([Uint8Array.of(1), Uint8Array.of(0)]);
    const exit = await Effect.runPromiseExit(readPacket(reader, new Uint8Array()));
    expect(exit._tag).toBe("Success");
    if (exit._tag === "Success") {
      expect([...exit.value.bytes]).toEqual([1, 0]);
      expect(exit.value.rest.length).toBe(0);
    }
  });
});
