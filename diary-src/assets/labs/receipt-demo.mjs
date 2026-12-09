// Offline teaching fixture. No photos, dates or conversations are sent anywhere.
export const sample = Object.freeze({
  date: "2026-12-09",
  lines: Object.freeze([
    Object.freeze({ unitPrice: 2400, quantity: 3 }),
    Object.freeze({ unitPrice: 4800, quantity: 1 }),
  ]),
  printedTotal: 12000,
});

export function buildMessages(history, question) {
  return [
    { role: "system", content: "Use Asia/Seoul for dates." },
    ...history.slice(-2),
    { role: "user", content: question },
  ];
}

export function withReceipt(messages, imageUrl) {
  const last = messages.at(-1);
  return [...messages.slice(0, -1), {
    role: "user",
    content: [
      { type: "text", text: last.content },
      { type: "image_url", image_url: { url: imageUrl } },
    ],
  }];
}

export function runTool(name, args, today) {
  switch (name) {
    case "get_date":
      if (args.timezone !== "Asia/Seoul") throw Error("bad timezone");
      return today();
    case "line_total":
      if (!Array.isArray(args.lines) || !args.lines.length ||
          !args.lines.every(({ unitPrice, quantity }) =>
            Number.isSafeInteger(unitPrice) && unitPrice >= 0 &&
            Number.isSafeInteger(quantity) && quantity > 0)) {
        throw Error("bad line items");
      }
      return args.lines.reduce((sum, { unitPrice, quantity }) =>
        sum + unitPrice * quantity, 0);
    default:
      throw Error("tool not allowed");
  }
}

export function toolResult(call, today) {
  let result;
  try {
    result = { value: runTool(call.name, call.args, today) };
  } catch (error) {
    result = { error: error.message };
  }
  return {
    role: "tool",
    tool_call_id: call.id,
    content: JSON.stringify(result),
  };
}

export function verifyReceipt(receipt, dateResult, totalResult) {
  const date = JSON.parse(dateResult.content);
  const total = JSON.parse(totalResult.content);
  return {
    today: date.error ? null : receipt.date === date.value,
    calculatedTotal: total.value ?? null,
    totalMatches: total.error ? null : receipt.printedTotal === total.value,
  };
}

export function runDemo(dateUnavailable = false) {
  const today = () => {
    if (dateUnavailable) throw Error("date service unavailable");
    return "2026-12-09"; // Fixed fixture clock, not the reader's current date.
  };
  const dateCall = {
    id: "check-date", name: "get_date", args: { timezone: "Asia/Seoul" }
  };
  const totalCall = {
    id: "check-total", name: "line_total", args: { lines: sample.lines }
  };
  const results = [toolResult(dateCall, today), toolResult(totalCall, today)];
  return { results, verdict: verifyReceipt(sample, ...results) };
}
