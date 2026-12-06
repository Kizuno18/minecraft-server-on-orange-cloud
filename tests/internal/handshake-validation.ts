import * as Data from "effect/Data";
import * as Effect from "effect/Effect";

import { readGreeting } from "../../src/internal/minecraft-protocol.ts";

const NEGATIVE_HOST_LENGTH_HANDSHAKE = Uint8Array.fromHex("070001f8ffffff0f");
const VALID_STATUS_HANDSHAKE = Uint8Array.fromHex("1000fd05096c6f63616c686f737463dd01");
const STATUS_STATE = 1;

class HandshakeCheckFailed extends Data.TaggedError("HandshakeCheckFailed")<{
  readonly message: string;
}> {}

const singleChunkReader = (chunk: Uint8Array) => {
  const queue = [chunk];
  return {
    read: () => {
      const value = queue.shift();
      return Promise.resolve(
        value === undefined ? ({ done: true } as const) : ({ done: false, value } as const),
      );
    },
  };
};

const expectRejectedNegativeHost = readGreeting(
  singleChunkReader(NEGATIVE_HOST_LENGTH_HANDSHAKE),
).pipe(
  Effect.flatMap((greeting) =>
    Effect.fail(
      new HandshakeCheckFailed({
        message: `Expected negative host length handshake to fail, got nextState=${String(greeting.nextState)}.`,
      }),
    ),
  ),
  Effect.catchTag("ProtocolFailure", () => Effect.void),
);

const expectAcceptedValidHandshake = readGreeting(singleChunkReader(VALID_STATUS_HANDSHAKE)).pipe(
  Effect.flatMap((greeting) =>
    greeting.nextState === STATUS_STATE
      ? Effect.void
      : Effect.fail(
          new HandshakeCheckFailed({
            message: `Expected nextState=${String(STATUS_STATE)}, got ${String(greeting.nextState)}.`,
          }),
        ),
  ),
);

export const verifyHandshakeValidation = Effect.all([
  expectRejectedNegativeHost,
  expectAcceptedValidHandshake,
]).pipe(Effect.asVoid);
