// reads a server-sent-events response and hands back each event's data, parsed as json
export async function* readSseJson(response: Response): AsyncGenerator<Record<string, unknown>> {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    // cleaned as a whole, since a line break can arrive split across two chunks; the last event
    // still counts when the stream ends without a blank line after it
    buffer = (buffer + (done ? `${decoder.decode()}\n\n` : decoder.decode(value, { stream: true }))).replace(/\r\n/g, "\n");

    let split: number;
    while ((split = buffer.indexOf("\n\n")) !== -1) {
      const event = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      const data = event
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");
      if (!data || data === "[DONE]") continue;
      try {
        yield JSON.parse(data);
      } catch {
        // a malformed event is skipped, the rest of the stream still counts
      }
    }
    if (done) break;
  }
}

// pulls the most useful message out of a failed provider response
export async function errorText(response: Response): Promise<string> {
  try {
    const body = await response.json();
    return body?.error?.message ?? body?.message ?? response.statusText;
  } catch {
    return response.statusText;
  }
}
