export const cursorFor = (message) =>
  message && !message.pending && !message.failed
    ? new Date(message.createdAt).getTime() + ':' + message._id
    : undefined;

// Refresh the visible window, including gaps longer than one page after an outage.
export async function readHistory(getPage, before, oldest, signal) {
  const batches = [];
  let more;
  do {
    const { data } = await getPage({ before, signal });
    signal.throwIfAborted();
    const batch = data.messages;
    batches.push(batch);
    const next = cursorFor(batch[0]);
    more = data.totalPages > 1 && !!next && next !== before;
    before = next;
  } while (more && oldest && before > oldest);
  const messages = batches.reverse().flat();
  if (oldest && before && before < oldest) {
    return { messages: messages.filter(m => cursorFor(m) >= oldest), more: true };
  }
  return { messages, more };
}

// Socket events and local sends during the request take precedence.
export function reconcileHistory(previous, snapshot, incoming, prepend) {
  const current = new Map(previous.map(m => [m._id, m]));
  const original = new Map(snapshot.map(m => [m._id, m]));
  const result = new Map();
  for (const m of incoming) {
    if (!original.has(m._id) || current.has(m._id)) result.set(m._id, m);
  }
  for (const m of previous) {
    if (prepend || m.pending || m.failed || original.get(m._id) !== m) result.set(m._id, m);
  }
  return [...result.values()];
}
