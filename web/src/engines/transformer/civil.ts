import { loadData } from "../data.ts";
import { civilSearch, glossary, type Primer } from "../text/civil.ts";
import { loadCorpus } from "../text/corpus.ts";
import { runSliced } from "../run.ts";
import { gptOf, loadTransformer, type Gpt, type GptFile } from "./data.ts";
import { literalEvidenceMatch, MAX_REPLY_TOKENS, promptWithRoles, replySteps } from "./chat.ts";

export interface CivilFile {
  version: number;
  primer: Primer;
  training: { train: number; validation: number; civil: number; selected: number };
  weights: GptFile["weights"];
}

async function read() {
  const [main, file] = await Promise.all([loadTransformer(), loadData<CivilFile>("transformer-civil")]);
  if (file.version !== 1) throw new Error("Unsupported civil checkpoint");
  return { model: await gptOf({ ...main.gpt, weights: file.weights }), file };
}
let checkpoint: ReturnType<typeof read> | undefined;
export function civilModel() {
  return (checkpoint ??= read().catch((error: unknown) => {
    checkpoint = undefined;
    throw error;
  }));
}

let entries: ReturnType<typeof glossary> | undefined;
let reader: Promise<Gpt> | undefined;
function quotationReader() {
  return (reader ??= Promise.all([loadTransformer(), loadData<Pick<CivilFile, "weights" | "version">>("transformer-quotation")])
    .then(([main, file]) => {
      if (file.version !== 1) throw new Error("Unsupported quotation checkpoint");
      return gptOf({ ...main.gpt, weights: file.weights });
    })
    .catch((e: unknown) => {
      reader = undefined;
      throw e;
    }));
}
export function quotePrompt(model: Gpt, question: string, quote: string) {
  const prompt = promptWithRoles(model.tok, "Metin: " + quote + " " + question);
  const limit = Math.min(MAX_REPLY_TOKENS, model.w.cfg.context - 1 - prompt.ids.length);
  if (prompt.ids.includes(1) || model.tok.encode(quote).length + 1 > limit) return null;
  return { prompt, limit };
}

export async function withEvidence(question: string, cancel: () => boolean = () => false) {
  const { model, file } = await civilModel();
  entries ??= glossary((await loadCorpus()).docs, file.primer);
  const result = civilSearch(entries, question);
  const input = result.answer && quotePrompt(model, question, result.answer.quote);
  // Copying is a separate fine-tuning task. The verbatim source remains available if this optional reader fails.
  const copy = input && !cancel() ? await quotationReader().catch(() => null) : null;
  const reply = input && copy && !cancel() ? await runSliced(replySteps(copy.w, input.prompt, input.limit), cancel) : null;
  const draft = reply ? model.tok.decode(reply.ids).trim() : null;
  const exact = Boolean(reply?.stopped && result.answer && literalEvidenceMatch(draft ?? "", result.answer.quote));
  return { ...result, question, input, draft, exact, unavailable: Boolean(input && !copy) };
}

export type CivilAnswer = Awaited<ReturnType<typeof withEvidence>>;
