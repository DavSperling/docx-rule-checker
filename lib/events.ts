import type { CheckEvent } from "./schema.ts";

/** Reads the events of a check as they arrive, one JSON object per line. */
export async function* readEvents(body: ReadableStream<Uint8Array<ArrayBuffer>>): AsyncGenerator<CheckEvent> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    const lines = (pending + value).split("\n");
    pending = lines.pop()!;
    for (const line of lines) yield JSON.parse(line);
  }
}
