import assert from "node:assert/strict";
import { it } from "node:test";
import { claimHref, readClaimTransfer } from "../../src/shared/claim-transfer.ts";

it("carries a claim with or without optional pilot timing across chapter fragments", () => {
  const claim = { question: "Soru / başlık?", claim: "Kaynakta %12 yazıyor." };
  const hashFrom = (href: string) => href.slice(href.indexOf("#"));
  assert.deepEqual(readClaimTransfer(hashFrom(claimHref(claim))), claim);

  const withPilot = { ...claim, pilot: { startedAt: 10_000, chatAt: 15_000, evidenceAt: 24_000 } };
  assert.deepEqual(readClaimTransfer(hashFrom(claimHref(withPilot))), withPilot);
});

it("keeps the learner's claim when a timing fragment is malformed", () => {
  for (const pilot of ["800,400,900", "abc,400,900", "100,400,900,1000", "100,400", "0,0,0"]) {
    assert.deepEqual(readClaimTransfer(`#deneme/rr-claim?claim=Bir+iddia&pilot=${pilot}`), {
      question: "",
      claim: "Bir iddia",
    });
  }
});
