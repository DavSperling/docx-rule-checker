import { expect, test } from "vitest";
import { readEvents } from "../lib/events.ts";

const streamOf = (...chunks: string[]) => new Blob(chunks).stream();
async function collect(stream: ReadableStream<Uint8Array<ArrayBuffer>>) {
  const events = [];
  for await (const event of readEvents(stream)) events.push(event);
  return events;
}

test("reads one event per line, even when a line arrives in several chunks", async () => {
  const slow = new ReadableStream({
    start(controller) {
      for (const part of ['{"error":"é', '1"}\n{"err', 'or":"2"}\n']) controller.enqueue(new TextEncoder().encode(part));
      controller.close();
    },
  });
  expect(await collect(slow)).toEqual([{ error: "é1" }, { error: "2" }]);
});

test("ignores a last line that was cut", async () => {
  expect(await collect(streamOf('{"error":"1"}\n{"err'))).toEqual([{ error: "1" }]);
});
