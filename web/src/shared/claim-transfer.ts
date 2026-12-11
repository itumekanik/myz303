/** Transfer only the learner's chosen claim and its question through a local fragment. */
const SECTION = "#deneme/rr-claim";
const PREFIX = SECTION + "?";
const LIMIT = 420;

export interface ClaimTransfer {
  question: string;
  claim: string;
}

function clean(text: string): string {
  return text.slice(0, LIMIT).trim();
}

export function claimHref(transfer: ClaimTransfer): string {
  const query = new URLSearchParams({ claim: clean(transfer.claim), question: clean(transfer.question) });
  return "retrieval.html" + PREFIX + query.toString();
}

export function readClaimTransfer(hash: string): ClaimTransfer | null {
  if (!hash.startsWith(PREFIX) || hash.length > 10_200) return null;
  const query = new URLSearchParams(hash.slice(PREFIX.length));
  const claim = clean(query.get("claim") ?? "");
  return claim ? { claim, question: clean(query.get("question") ?? "") } : null;
}

/** Use the transcript once and retain the section anchor when the lesson records its reading place. */
export function takeClaimTransfer(): ClaimTransfer | null {
  if (!location.hash.startsWith(PREFIX)) return null;
  const transfer = readClaimTransfer(location.hash);
  history.replaceState(history.state, "", SECTION);
  return transfer;
}
