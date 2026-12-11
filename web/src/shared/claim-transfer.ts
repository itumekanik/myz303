/** Transfer a claim and optional pilot timings through a local fragment. */
const SECTION = "#deneme/rr-claim";
const PREFIX = SECTION + "?";
const LIMIT = 420;

export interface ClaimTransfer {
  question: string;
  claim: string;
  pilot?: PilotTimes;
}

export interface PilotTimes {
  startedAt: number;
  chatAt: number;
  evidenceAt: number;
}

function clean(text: string): string {
  return text.slice(0, LIMIT).trim();
}

export function claimHref(transfer: ClaimTransfer): string {
  const query = new URLSearchParams({ claim: clean(transfer.claim), question: clean(transfer.question) });
  if (transfer.pilot) {
    const { startedAt, chatAt, evidenceAt } = transfer.pilot;
    query.set("pilot", [startedAt, chatAt, evidenceAt].join(","));
  }
  return "retrieval.html" + PREFIX + query.toString();
}

export function readClaimTransfer(hash: string): ClaimTransfer | null {
  if (!hash.startsWith(PREFIX) || hash.length > 10_200) return null;
  const query = new URLSearchParams(hash.slice(PREFIX.length));
  const claim = clean(query.get("claim") ?? "");
  if (!claim) return null;
  const [startedAt, chatAt, evidenceAt, extra] = (query.get("pilot") ?? "").split(",").map(Number);
  const valid =
    extra === undefined &&
    [startedAt, chatAt, evidenceAt].every(Number.isSafeInteger) &&
    startedAt > 0 &&
    startedAt <= chatAt &&
    chatAt <= evidenceAt;
  const transfer: ClaimTransfer = { claim, question: clean(query.get("question") ?? "") };
  if (valid) transfer.pilot = { startedAt, chatAt, evidenceAt };
  return transfer;
}

/** Use the transcript once and retain the section anchor when the lesson records its reading place. */
export function takeClaimTransfer(): ClaimTransfer | null {
  if (!location.hash.startsWith(PREFIX)) return null;
  const transfer = readClaimTransfer(location.hash);
  history.replaceState(history.state, "", SECTION);
  return transfer;
}
