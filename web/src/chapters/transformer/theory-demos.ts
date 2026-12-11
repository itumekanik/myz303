/**
 * The live demos of the Theory tab of chapter 8, one per section. They compute on the page with
 * engines/transformer and the data the tabs share (page.ts: the GPT, the corpus as tokens, the trigram model; the
 * ViT and the MNIST test digits only when asked), loaded the first time a demo needs it. Python's numbers (the models
 * trained without one part, pretraining, the ViT against the CNN) come from the data file. The Theory tab is built
 * again when the language changes (theory.ts): what the demos show is kept here.
 */
import { h } from "../../shared/core.js";
import { runSliced } from "../../engines/run.ts";
import { nextScores, softmaxInPlace, trace } from "../../engines/transformer/gpt.ts";
import { lens } from "../../engines/transformer/read.ts";
import { candidates, generate } from "../../engines/transformer/sample.ts";
import { clsAttention, vitForward } from "../../engines/transformer/vit.ts";
import { firstWrittenNumber } from "./facts.ts";
import {
  button,
  EXAMPLES,
  heatCanvas,
  int,
  keepFocus,
  lab,
  nf,
  pct,
  seg,
  showToken,
  slider,
  T,
  tokenChips,
  vitLab,
  XYPlot,
  type Lab,
} from "./page.ts";

const demo = (...children: (Node | null)[]): HTMLElement => h("div", { class: "t-demo eb-demo" }, ...children);
const head = (text: string): HTMLElement => h("div", { class: "rq-demo-head", text });
const caption = (text: string): HTMLElement => h("p", { class: "sub rq-caption", text });
const loading = (): HTMLElement => h("p", { class: "eb-busy", text: T({ tr: "Veri yükleniyor…", en: "Loading the data…" }) });

/** Runs `use` once the data is there (at once if it is); an error replaces the demo's body. */
function withData(body: HTMLElement, use: (l: Lab) => void): void {
  body.replaceChildren(loading());
  lab().then(
    (l) => use(l),
    (e: Error) => body.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })),
  );
}

/** What a demo shows, kept through a language switch (the demos are built again then). */
const kept = {
  block: "noresid",
  next: 6,
  tokens: "Kolonlar düşey yükleri temele aktarır; C30 betonda fck = 30 MPa'dır.",
  temperature: 0.8,
  facts: 0,
  factsRun: null as { prompt: number; samples: string[] } | null,
  family: "decoder" as "encoder" | "decoder" | "both",
  vit: 0,
  vitShown: false,
  calc: { layers: 4, dim: 128, vocab: 2171, context: 128 },
};

/**
 * What the demos compute once and keep: their inputs are fixed, so a language switch, which builds the tab again,
 * does not compute them again (the GPT's passes take a few hundred milliseconds).
 */
const memo = {
  next: null as Float64Array | null,
  greedy: null as string | null,
  samples: new Map<number, string>(),
  lens: null as { ids: number[]; rows: ReturnType<typeof lens> } | null,
};

/** The facts demo of the page as it is now: a run that ends after a language switch draws into the new demo. */
const facts = { running: false, show: null as (() => void) | null, button: null as HTMLButtonElement | null };

/** A variant of the data file by its name. */
const variant = (l: Lab, name: string) => l.file.variants.find((v) => v.name === name)!;

/** Bars of a few numbers with names (lower is better unless said otherwise). */
function bars(rows: { name: string; value: number; text: string; mark?: boolean }[], max: number): HTMLElement {
  return h(
    "div",
    { class: "eb-bars" },
    ...rows.map((r) =>
      h(
        "div",
        { class: "eb-bar-row" + (r.mark ? " tf-best" : "") },
        h("span", { class: "eb-bar-name", text: r.name }),
        h(
          "span",
          { class: "eb-bar", "aria-hidden": "true" },
          h("span", { class: "eb-bar-fill", style: `width: ${Math.max(1, (100 * r.value) / max)}%` }),
        ),
        h("span", { class: "eb-bar-value", text: r.text }),
      ),
    ),
  );
}

// ---------------------------------------------------------------------
// 1. From a layer to a block: the models with one part missing
// ---------------------------------------------------------------------
const BLOCK_PARTS: { name: string; text: { tr: string; en: string } }[] = [
  { name: "main", text: { tr: "Bölümün modeli (dört parça)", en: "The chapter's model (all four parts)" } },
  { name: "noffn", text: { tr: "İleri beslemeli ağ yok", en: "No feed-forward network" } },
  { name: "nonorm", text: { tr: "Normalizasyon yok", en: "No normalisation" } },
  { name: "noattn", text: { tr: "Dikkat yok", en: "No attention" } },
  { name: "noresid", text: { tr: "Artık bağlantı yok", en: "No residual connection" } },
];

export function blockDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const draw = () => {
      const rows = BLOCK_PARTS.map((p) => ({ ...p, v: variant(l, p.name) }));
      const max = Math.max(...rows.map((r) => r.v.bpc));
      const pick = rows.find((r) => r.name === kept.block) ?? rows[0];
      body.replaceChildren(
        bars(
          rows.map((r) => ({
            name: T(r.text),
            value: r.v.bpc,
            text: T({ tr: `${nf(r.v.bpc, 2)} bit`, en: `${nf(r.v.bpc, 2)} bits` }),
            mark: r.name === kept.block,
          })),
          max,
        ),
        seg(
          rows.map((r) => [r.name, T(r.text)] as [string, string]),
          kept.block,
          T({ tr: "Bir modelin yazdığı", en: "What a model writes" }),
          (v) => {
            kept.block = v;
            keepFocus(body, draw);
          },
        ),
        h(
          "div",
          { class: "rq-readout", "aria-live": "polite" },
          h("p", {
            text: T({
              tr: `${T(pick.text)} (${int(pick.v.parameters)} parametre), “Betonarme kirişlerde” başlangıcından:`,
              en: `${T(pick.text)} (${int(pick.v.parameters)} parameters), from “Betonarme kirişlerde”:`,
            }),
          }),
          h("p", { class: "tf-text", text: pick.v.sample }),
        ),
        caption(
          T({
            tr: "Test belgelerinde karakter başına bit (düşük olan iyi). Her model aynı veri, adım ve tohumla eğitildi; yalnızca bir parçası eksik. Örnek metinleri Python'daki modeller yazdı (ağırlıklar 8 bite yuvarlanmadan).",
            en: "Bits per character on the test documents (lower is better). Every model was trained with the same data, steps and seed; only one part is missing. The sample texts were written by the models in Python (before their weights were rounded to 8 bits).",
          }),
        ),
      );
    };
    draw();
  });
  return demo(head(T({ tr: "Bir parça eksik olunca", en: "With one part missing" })), body);
}

// ---------------------------------------------------------------------
// 2. The next token: the causal mask
// ---------------------------------------------------------------------
export function nextDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const tok = l.gpt.tok;
    const ids = [0, ...tok.encode("Kolonlar düşey yükleri temele aktarır.")];
    const pieces = ids.map((id) => tok.vocab[id]);
    const n = ids.length - 1; // inputs: all but the last; targets: all but the first
    const draw = () => {
      const i = Math.min(kept.next, n - 1);
      const table = h(
        "table",
        {
          class: "at-matrix tf-mask",
          "aria-label": T({
            tr: "Nedensel maske: satırdaki konum hangi konumları görür",
            en: "The causal mask: which places the place in the row sees",
          }),
        },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h("td", { class: "at-corner" }),
            ...pieces.slice(0, n).map((p) => h("th", { scope: "col" }, h("span", { text: showToken(p) }))),
            h("th", { scope: "col", text: T({ tr: "hedef", en: "target" }) }),
          ),
        ),
        h(
          "tbody",
          {},
          ...pieces
            .slice(0, n)
            .map((p, r) =>
              h(
                "tr",
                { class: r === i ? "mark" : null },
                h("th", { scope: "row", text: showToken(p) }),
                ...pieces
                  .slice(0, n)
                  .map((_, c) =>
                    c <= r
                      ? h("td", { style: "--w: 40%", text: "✓", "aria-label": T({ tr: "Görünür", en: "Visible" }) })
                      : h("td", { class: "tf-masked", text: "×", "aria-label": T({ tr: "Maskeli", en: "Masked" }) }),
                  ),
                h("td", { class: "eb-mono", text: showToken(pieces[r + 1]) }),
              ),
            ),
        ),
      );
      body.replaceChildren(
        tokenChips(pieces.slice(0, n), {
          label: T({ tr: "Bir konum seçin", en: "Pick a place" }),
          selected: i,
          shade: (j) => (j <= i ? 0.45 : null),
          onPick: (j) => {
            kept.next = j;
            keepFocus(body, draw);
          },
          focus: "gt-next",
        }),
        h("div", { class: "at-matrix-wrap" }, table),
        h("div", {
          class: "rq-readout",
          "aria-live": "polite",
          text: T({
            tr: `Konum ${i}: model ${showToken(pieces[0])} … ${showToken(pieces[i])} token'larını görür ve “${showToken(pieces[i + 1])}” token'ını tahmin etmeyi öğrenir. Bu ${n} token'lık metin aynı anda ${n} eğitim örneği verir.`,
            en: `Place ${i}: the model sees the tokens ${showToken(pieces[0])} … ${showToken(pieces[i])} and learns to predict “${showToken(pieces[i + 1])}”. This text of ${n} tokens gives ${n} training examples at once.`,
          }),
        }),
      );
    };
    draw();
  });
  return demo(head(T({ tr: "Bir metin, birçok örnek", en: "One text, many examples" })), body);
}

// ---------------------------------------------------------------------
// 3. Measuring a language model
// ---------------------------------------------------------------------
export function measureDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const ng = l.file.ngram;
    const rows = [
      { name: T({ tr: "Tekli sayım (sıklık)", en: "Unigram count (frequency)" }), value: ng[0].bpc },
      { name: T({ tr: "İkili sayım", en: "Bigram count" }), value: ng[1].bpc },
      { name: T({ tr: "Üçlü sayım", en: "Trigram count" }), value: ng[2].bpc },
      { name: T({ tr: "GPT, dikkatsiz", en: "GPT without attention" }), value: variant(l, "noattn").bpc },
      { name: "GPT", value: l.file.gpt.test.bpc, mark: true },
    ];
    const max = Math.max(...rows.map((r) => r.value));
    const context = l.file.gpt.test.context ?? l.gpt.w.cfg.context;
    const fullWindows = Math.floor((l.data.test.length - 1) / context) * context;
    const newEvaluation = l.file.gpt.test.targets !== undefined;
    const historical = l.file.historical_evaluation;
    const plot = new XYPlot({
      label: T({ tr: "Girdi konumuna göre ortalama test kaybı", en: "Mean test loss by input position" }),
      height: 190,
      xName: T({ tr: "görünen girdi token'ı", en: "visible input tokens" }),
      yName: T({ tr: "kayıp (nat)", en: "loss (nats)" }),
      x: [1, context],
      tip: (s, i) => ({
        title: T({ tr: `${s.x[i]} görünür girdi`, en: `${s.x[i]} visible inputs` }),
        rows: [{ value: nf(s.y[i], 2), label: T({ tr: "kayıp", en: "loss" }) }],
      }),
    });
    const by = l.file.gpt.by_position;
    plot.set([{ x: by.map((_, i) => i + 1), y: by, color: "--series-1", width: 2, name: "GPT" }]);
    body.replaceChildren(
      bars(
        rows.map((r) => ({
          name: r.name,
          value: r.value,
          text: T({ tr: `${nf(r.value, 2)} bit`, en: `${nf(r.value, 2)} bits` }),
          mark: r.mark,
        })),
        max,
      ),
      caption(
        newEvaluation
          ? T({
              tr: `Karakter başına bit. Modeller aynı test akışındaki ${int(l.file.gpt.test.targets!)} hedefi ${context} token'lık pencerelerle puanlar. Son kısa pencere ve ilkinden sonraki [DOC] hedefleri dahildir. Dikkatsiz GPT tam Python ağırlıklarıyla, sayfadaki GPT 8 bit matrislerle ölçüldü.`,
              en: `Bits per character. The models score the same ${int(l.file.gpt.test.targets!)} test targets in windows of ${context}, including the short tail and [DOC] targets after the first marker. The GPT without attention uses the Python checkpoint weights. The chapter GPT uses its packed 8-bit matrices.`,
            })
          : T({
              tr: `Arşiv puanları. 8 bit GPT ${int(fullWindows)} hedefi tam ${context} token'lık pencerelerde ölçtü ve ortalamayı testin tümüne uyguladı. Sayım modelleri ${int(l.data.test.length - 1)} hedefi kesintisiz ölçtü. Dikkatsiz GPT satırı Python'daki tam ağırlıklardan gelir.`,
              en: `Archived scores. The 8-bit GPT measured ${int(fullWindows)} targets in full windows of ${context} and used the mean for the whole test stream. Counting models measured all ${int(l.data.test.length - 1)} targets continuously. The no-attention GPT row uses full Python weights.`,
            }),
      ),
      historical
        ? h(
            "details",
            {},
            h("summary", { text: T({ tr: "Önceki ölçüm düzeni", en: "Previous evaluation protocol" }) }),
            caption(
              T({
                tr: `Arşiv puanları, karakter başına bit: üçlü sayım ${nf(historical.ngram[2].bpc, 5)}, GPT ${nf(historical.gpt.bpc, 5)}. Sayım modeli akışı kesintisiz okudu. GPT yalnızca ${int(fullWindows)} hedefi kapsayan tam pencereleri puanladı ve ortalamayı bütün akışa uyguladı.`,
                en: `Archived bits per character: trigram ${nf(historical.ngram[2].bpc, 5)}, GPT ${nf(historical.gpt.bpc, 5)}. The counting model read the continuous stream. GPT scored only the full windows (${int(fullWindows)} targets) and applied their mean to the full stream.`,
              }),
            ),
          )
        : null,
      plot.wrap,
      caption(
        T({
          tr: `Konum grafiği Python kaydındaki tam pencerelerden gelir. Tek görünür girdiyle sonraki hedefin ortalama kaybı ${nf(by[0], 2)} nat, 17 girdiyle ${nf(by[16], 2)}. Her nokta başka hedefleri ortalar. Alttaki deneme aynı hedefleri sabit tutar.`,
          en: `The position chart uses the full windows from the Python record. Mean next-token loss is ${nf(by[0], 2)} nats with one visible input and ${nf(by[16], 2)} with 17. Each point averages different targets. The experiment below holds its targets fixed.`,
        }),
      ),
      contextExperiment(l),
    );
  });
  return demo(head(T({ tr: "Saymak ve öğrenmek", en: "Counting and learning" })), body);
}

function contextExperiment(l: Lab): HTMLElement {
  const result = h("p", { class: "rq-readout", role: "status" });
  const run = button(T({ tr: "Aynı hedefleri farklı bağlamla puanla", en: "Score the same targets with different contexts" }), async () => {
    run.disabled = true;
    const src = l.data.test;
    const max = l.gpt.w.cfg.context;
    const offsets: number[] = [];
    for (let t = max; t < src.length; t += Math.max(1, Math.floor(src.length / 8))) {
      if (!src.subarray(t - max, t + 1).includes(0)) offsets.push(t);
    }
    const lengths = [1, 4, 16, 32, max];
    const scores = await runSliced(
      (function* () {
        const mean: number[] = [];
        for (const n of lengths) {
          let total = 0;
          for (const t of offsets) {
            const z = nextScores(l.gpt.w, src.subarray(t - n, t));
            softmaxInPlace(z);
            total -= Math.log(z[src[t]]);
            yield;
          }
          mean.push(total / offsets.length);
        }
        return mean;
      })(),
    );
    result.textContent =
      scores && offsets.length
        ? T({
            tr: `Aynı ${offsets.length} test hedefinde ortalama kayıp (nat): ${scores.map((v, i) => `${lengths[i]} girdi → ${nf(v, 2)}`).join(" · ")}. Her önek 0. konumdan başlar.`,
            en: `Mean loss (nats) for the same ${offsets.length} test targets: ${scores.map((v, i) => `${lengths[i]} inputs → ${nf(v, 2)}`).join(" · ")}. Each prefix starts at position 0.`,
          })
        : T({ tr: "Ölçüme uygun hedef bulunamadı.", en: "No eligible targets were found." });
    run.disabled = false;
  });
  return h("div", {}, run, result);
}

// ---------------------------------------------------------------------
// 4. Tokens
// ---------------------------------------------------------------------
export function tokensDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const tok = l.gpt.tok;
    const area = h("textarea", { class: "eb-text", rows: "2", "aria-label": T({ tr: "Bir metin", en: "A text" }) }) as HTMLTextAreaElement;
    area.value = kept.tokens;
    const out = h("div");
    const show = () => {
      kept.tokens = area.value;
      const pieces = tok.pieces(area.value);
      const words = (area.value.match(/\p{L}+/gu) ?? []).length;
      out.replaceChildren(
        tokenChips(pieces, {
          label: T({ tr: "Metnin token'ları", en: "The text's tokens" }),
          cls: (i) => (pieces[i] === "[?]" ? "copied" : ""),
        }),
        h("p", {
          class: "rq-readout",
          "aria-live": "polite",
          text: T({
            tr: `${int([...area.value].length)} karakter, ${int(words)} kelime, ${int(pieces.length)} token. · bir boşluğu, [?] eğitimde görülmemiş bir karakteri gösterir.`,
            en: `${int([...area.value].length)} characters, ${int(words)} words, ${int(pieces.length)} tokens. · marks a space, [?] a character never seen in training.`,
          }),
        }),
      );
    };
    area.addEventListener("input", show);
    show();
    const rows = [
      { name: "chars", label: { tr: "Karakterler (birleştirme yok)", en: "Characters (no merges)" } },
      { name: "merges1000", label: { tr: "1.000 birleştirme", en: "1,000 merges" } },
      { name: "main", label: { tr: "2.000 birleştirme (bölümün)", en: "2,000 merges (the chapter's)" } },
      { name: "merges4000", label: { tr: "4.000 birleştirme", en: "4,000 merges" } },
    ];
    const table = h(
      "table",
      { class: "yo-table" },
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          ...[
            { tr: "Token'lar", en: "Tokens" },
            { tr: "Sözlük", en: "Vocabulary" },
            { tr: "Token/kelime", en: "Tokens per word" },
            { tr: "Bit/karakter", en: "Bits per character" },
          ].map((t) => h("th", { scope: "col", text: T(t) })),
        ),
      ),
      h(
        "tbody",
        {},
        ...rows.map((r) => {
          const v = variant(l, r.name);
          return h(
            "tr",
            { class: r.name === "main" ? "yo-total" : null },
            h("th", { scope: "row", text: T(r.label) }),
            h("td", { text: int(v.vocab) }),
            h("td", { text: nf(v.tokens_per_word, 2) }),
            h("td", { text: nf(v.bpc, 3) }),
          );
        }),
      ),
    );
    body.replaceChildren(
      area,
      out,
      h("div", { class: "yo-table-wrap" }, table),
      caption(
        T({
          tr: "Her satır kendi token'larıyla eğitilmiş aynı boyda bir GPT; test belgelerinde.",
          en: "Every row is a GPT of the same size trained with its own tokens; on the test documents.",
        }),
      ),
    );
  });
  return demo(head(T({ tr: "Bir metnin token'ları", en: "A text's tokens" })), body);
}

// ---------------------------------------------------------------------
// 5. Writing: temperature
// ---------------------------------------------------------------------
const WRITE_PROMPT = "Betonarme kirişlerde";

export function writeDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const { tok, w } = l.gpt;
    const prompt = tok.encode(WRITE_PROMPT);
    const z = (memo.next ??= nextScores(w, [0, ...prompt]));
    const greedy = (memo.greedy ??= tok.decode(generate(w, prompt, 30, { temperature: 0, topK: 0, topP: 1 }, 0)));
    const out = h("div");
    const draw = () => {
      const t = kept.temperature;
      const { order, p } = candidates(z, { temperature: t, topK: 0, topP: 1 });
      const list = Array.from(order.subarray(0, 8), (id, i) => ({ id, p: p[i] }));
      let entropy = 0;
      for (const q of p) if (q > 0) entropy -= q * Math.log2(q);
      let sample = memo.samples.get(t);
      if (sample === undefined) {
        sample = tok.decode(generate(w, prompt, 30, { temperature: t, topK: 0, topP: 1 }, 1));
        memo.samples.set(t, sample);
      }
      out.replaceChildren(
        bars(
          list.map((c) => ({ name: showToken(tok.vocab[c.id]), value: c.p, text: pct(c.p, 1) })),
          Math.max(...list.map((c) => c.p)),
        ),
        h(
          "div",
          { class: "rq-readout", "aria-live": "polite" },
          h("p", {
            text: T({
              tr: `Sıcaklık ${nf(t, 1)}: dağılımın belirsizliği ${nf(entropy, 1)} bit. Bu sıcaklıkla bir örnek (tohum 1):`,
              en: `Temperature ${nf(t, 1)}: the distribution's uncertainty is ${nf(entropy, 1)} bits. A sample at this temperature (seed 1):`,
            }),
          }),
          h("p", { class: "tf-text" }, h("span", { class: "eb-muted", text: WRITE_PROMPT }), h("strong", { text: sample })),
        ),
      );
    };
    const s = slider(T({ tr: "Sıcaklık", en: "Temperature" }), {
      min: 0.1,
      max: 2,
      step: 0.1,
      value: kept.temperature,
      format: (v) => nf(v, 1),
      onInput: (v) => {
        kept.temperature = v;
        draw();
      },
    });
    draw();
    body.replaceChildren(
      h("p", {
        class: "eb-muted",
        text: T({
          tr: `“${WRITE_PROMPT}” başlangıcından sonra en olası sekiz token:`,
          en: `The eight most likely tokens after “${WRITE_PROMPT}”:`,
        }),
      }),
      s,
      out,
      h(
        "div",
        { class: "at-step" },
        h("p", {
          text: T({
            tr: "Açgözlü seçim (sıcaklık 0, her zaman en olası token):",
            en: "Greedy choice (temperature 0, always the most likely token):",
          }),
        }),
        h("p", { class: "tf-text" }, h("span", { class: "eb-muted", text: WRITE_PROMPT }), h("strong", { text: greedy })),
      ),
    );
  });
  return demo(head(T({ tr: "Bir sonraki token'ın dağılımı", en: "The next token's distribution" })), body);
}

// ---------------------------------------------------------------------
// 6. Fluent but right?
// ---------------------------------------------------------------------
export function factsDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const prompts = l.file.facts.slice(0, 3).map((f) => f.prompt);
    const reference = [30, 200, 420];
    const spellings = ["fck = 30", "Es = 200", "fyk = 420"];
    const out = h("div");
    const show = () => {
      const r = kept.factsRun;
      if (!r || r.prompt !== kept.facts) {
        out.replaceChildren();
        return;
      }
      const first = r.samples.map(firstWrittenNumber);
      const values = first.flatMap(({ value }) => (value === null ? [] : [value]));
      const distinct = new Set(values);
      const hits = values.filter((value) => value === reference[r.prompt]).length;
      const spelling = spellings[r.prompt];
      const read = values.length;
      const sources = l.data.parts.train.map((i) => l.docs[i]).filter((doc) => doc.text.includes(spelling));
      out.replaceChildren(
        h(
          "ol",
          { class: "tf-samples" },
          ...r.samples.map((s, k) =>
            h(
              "li",
              {},
              h("span", { class: "eb-muted", text: prompts[r.prompt] }),
              h("strong", { text: s }),
              h("span", {
                class: "eb-count",
                text:
                  first[k].value === null
                    ? T({ tr: ` → ${first[k].display} (okunamadı)`, en: ` → ${first[k].display} (unreadable)` })
                    : ` → ${first[k].display}`,
              }),
            ),
          ),
        ),
        h("p", {
          class: "rq-readout",
          "aria-live": "polite",
          text: T({
            tr: `${r.samples.length} örnekten ${read} ilk sayı okunabildi; ${distinct.size} farklı değer var. Referans sayı ${reference[r.prompt]} ile ${hits} eşleşme. Bu, birim ve bağlam denetimi içermeyen sayısal bir karşılaştırmadır.`,
            en: `${read} of the ${r.samples.length} first numbers could be read; there are ${distinct.size} different values. ${hits} match the reference number ${reference[r.prompt]}. This numeric comparison does not check units or context.`,
          }),
        }),
        caption(
          T({
            tr: `Dışa aktarımda “${spelling}” yazımının eğitim metnindeki birebir sayımı: ${l.file.facts_in_corpus[spelling]}. ${sources.map((doc) => doc.title).join(" · ")}`,
            en: `Literal count for the spelling “${spelling}” in the exported training text: ${l.file.facts_in_corpus[spelling]}. ${sources.map((doc) => doc.title).join(" · ")}`,
          }),
        ),
      );
    };
    const run = button(
      T({ tr: "20 kez yazdır", en: "Write 20 times" }),
      async () => {
        if (facts.running) return; // aria-disabled, not disabled: the button keeps the keyboard focus
        facts.running = true;
        facts.button?.setAttribute("aria-disabled", "true");
        const prompt = l.gpt.tok.encode(prompts[kept.facts]);
        const samples: string[] = [];
        const which = kept.facts;
        await runSliced(
          (function* () {
            for (let seed = 0; seed < 20; seed++) {
              samples.push(l.gpt.tok.decode(generate(l.gpt.w, prompt, 12, { temperature: 0.8, topK: 40, topP: 1 }, seed)));
              yield seed;
            }
          })(),
        );
        kept.factsRun = { prompt: which, samples };
        facts.running = false;
        facts.button?.setAttribute("aria-disabled", "false");
        facts.show?.(); // the demo shown now, also when the language changed meanwhile
      },
      "btn btn-primary",
    );
    run.setAttribute("aria-disabled", String(facts.running));
    facts.button = run;
    facts.show = show;
    const picker = seg(
      prompts.map((p, k) => [k, p] as [number, string]),
      kept.facts,
      T({ tr: "Başlangıç", en: "Beginning" }),
      (v) => {
        kept.facts = v;
        show();
      },
    );
    show();
    body.replaceChildren(
      picker,
      h("div", { class: "eb-tools" }, run),
      out,
      caption(
        T({
          tr: "Sıcaklık 0,8, top-k 40, tohumlar 0–19: Python'daki generate'in yazdıklarıyla aynı.",
          en: "Temperature 0.8, top-k 40, seeds 0–19: the same as what Python's generate writes.",
        }),
      ),
    );
  });
  return demo(head(T({ tr: "Biçim ve olgu", en: "Form and fact" })), body);
}

// ---------------------------------------------------------------------
// 7. Blocks and heads: the logit lens of a sentence
// ---------------------------------------------------------------------
export function layersDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const { tok, w } = l.gpt;
    memo.lens ??= (() => {
      const ids = [0, ...tok.encode(EXAMPLES[0])].slice(0, 16);
      return { ids, rows: lens(w, trace(w, ids)) };
    })();
    const { ids, rows } = memo.lens;
    const stages = [T({ tr: "Vektörler", en: "Vectors" }), ...w.blocks.map((_, b) => T({ tr: `Blok ${b + 1}`, en: `Block ${b + 1}` }))];
    const table = h(
      "table",
      { class: "yo-table tf-lens" },
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          ...[T({ tr: "Token", en: "Token" }), T({ tr: "Doğrusu", en: "Right" }), ...stages].map((t) => h("th", { scope: "col", text: t })),
        ),
      ),
      h(
        "tbody",
        {},
        ...rows
          .slice(0, ids.length - 1)
          .map((r, i) =>
            h(
              "tr",
              {},
              h("th", { scope: "row", text: showToken(tok.vocab[ids[i]]) }),
              h("td", { text: showToken(tok.vocab[ids[i + 1]]) }),
              ...r.guesses.map((g) =>
                h("td", { class: g.id === ids[i + 1] ? "tf-right" : null, title: pct(g.p, 1), text: showToken(tok.vocab[g.id]) }),
              ),
            ),
          ),
      ),
    );
    body.replaceChildren(
      h("div", { class: "yo-table-wrap" }, table),
      caption(
        T({
          tr: "Her blokta modelin o noktada yazacağı token; yeşil olanlar doğru. Bütün metin için Katmanlar sekmesine bakın.",
          en: "At every block the token the model would write there; the green ones are right. See the Layers tab for the whole text.",
        }),
      ),
    );
  });
  return demo(head(T({ tr: "Tahmin blok blok", en: "The guess block by block" })), body);
}

// ---------------------------------------------------------------------
// 8. Encoder, decoder, both
// ---------------------------------------------------------------------
export function familyDemo(): HTMLElement {
  const body = h("div");
  const draw = () => {
    const fam = kept.family;
    const cell = (see: boolean, kind = "") =>
      h("td", { class: see ? kind : "tf-masked", style: see ? "--w: 40%" : null, text: see ? "✓" : "" });
    const grid = (rows: string[], cols: string[], see: (i: number, j: number) => boolean, label: string, kind = "") =>
      h(
        "div",
        { class: "at-matrix-wrap" },
        h(
          "table",
          { class: "at-matrix tf-mask", "aria-label": label },
          h(
            "thead",
            {},
            h("tr", {}, h("td", { class: "at-corner" }), ...cols.map((c) => h("th", { scope: "col" }, h("span", { text: c })))),
          ),
          h(
            "tbody",
            {},
            ...rows.map((r, i) => h("tr", {}, h("th", { scope: "row", text: r }), ...cols.map((_, j) => cell(see(i, j), kind)))),
          ),
        ),
      );
    const src = ["kolon", "·düşey", "·yük", "·taşır", "."];
    const tgt = ["column", "·carries", "·vertical", "·load", "."];
    const parts: Node[] = [];
    if (fam === "encoder")
      parts.push(grid(src, src, () => true, T({ tr: "Kodlayıcı: herkes herkesi görür", en: "Encoder: everyone sees everyone" })));
    else if (fam === "decoder")
      parts.push(
        grid(
          src,
          src,
          (i, j) => j <= i,
          T({ tr: "Kod çözücü: her konum kendisini ve solunu görür", en: "Decoder: each position sees itself and its left context" }),
        ),
      );
    else
      parts.push(
        h("p", {
          class: "eb-muted",
          text: T({
            tr: "Kodlayıcı (Türkçe cümle, maskesiz) ve kod çözücünün kendi dikkati (İngilizce, nedensel):",
            en: "The encoder (the Turkish sentence, no mask) and the decoder's own attention (the English one, causal):",
          }),
        }),
        grid(src, src, () => true, T({ tr: "Kodlayıcı", en: "Encoder" })),
        grid(tgt, tgt, (i, j) => j <= i, T({ tr: "Kod çözücü", en: "Decoder" })),
        h("p", {
          class: "eb-muted",
          text: T({
            tr: "Çapraz dikkat: kod çözücünün her token'ı kodlayıcının bütün token'larına bakar:",
            en: "Cross-attention: every token of the decoder looks at all the encoder's tokens:",
          }),
        }),
        grid(tgt, src, () => true, T({ tr: "Çapraz dikkat", en: "Cross-attention" })),
      );
    const text = {
      encoder: {
        tr: "Kodlayıcı (BERT, 7. bölümün katmanı): her token iki yanını görür. Metni anlamaya, boşluk doldurmaya, sınıflandırmaya uygun; metin yazamaz.",
        en: "Encoder (BERT, chapter 7's layer): every token sees both sides. Good for understanding text, filling blanks, classifying; it cannot write.",
      },
      decoder: {
        tr: "Kod çözücü (GPT, bu bölümün modeli): her konum kendisini ve solunu görür. Sağındaki ilk token'ı tahmin eder.",
        en: "Decoder (GPT, this chapter's model): every position sees itself and its left context. It predicts the first token to its right.",
      },
      both: {
        tr: "İkisi birden (2017'nin asıl Transformer'ı, T5): kodlayıcı kaynak metni okur, kod çözücü hedef metni yazar ve çapraz dikkatle kaynağa bakar. Çeviri ve özetleme için tasarlandı.",
        en: "Both (2017's original Transformer, T5): the encoder reads the source text, the decoder writes the target and looks at the source through cross-attention. Designed for translation and summarising.",
      },
    }[fam];
    body.replaceChildren(
      seg(
        [
          ["encoder", T({ tr: "Kodlayıcı (BERT)", en: "Encoder (BERT)" })],
          ["decoder", T({ tr: "Kod çözücü (GPT)", en: "Decoder (GPT)" })],
          ["both", T({ tr: "İkisi birden", en: "Both" })],
        ] as ["encoder" | "decoder" | "both", string][],
        fam,
        T({ tr: "Mimari", en: "Architecture" }),
        (v) => {
          kept.family = v;
          keepFocus(body, draw);
        },
      ),
      ...parts,
      h("p", { class: "rq-readout", "aria-live": "polite", text: T(text) }),
    );
  };
  draw();
  return demo(head(T({ tr: "Kim kimi görür?", en: "Who sees whom?" })), body);
}

// ---------------------------------------------------------------------
// 9. Pretraining and fine-tuning
// ---------------------------------------------------------------------
export function pretrainDemo(): HTMLElement {
  const body = h("div");
  withData(body, (l) => {
    const rows = l.file.finetune;
    const groups = [10, 100, null];
    const modes: { mode: "probe" | "finetune" | "scratch"; text: { tr: string; en: string } }[] = [
      { mode: "probe", text: { tr: "ön eğitimli, sabit", en: "pretrained, frozen" } },
      { mode: "finetune", text: { tr: "ön eğitimli, ince ayar", en: "pretrained, fine-tuned" } },
      { mode: "scratch", text: { tr: "sıfırdan", en: "from scratch" } },
    ];
    const blocks = groups.map((g) => {
      const mine = rows.filter((r) => r.per_branch === g);
      const n = mine[0]?.sentences ?? 0;
      return h(
        "div",
        { class: "eb-row" },
        h(
          "div",
          { class: "eb-row-head" },
          h("strong", {
            text:
              g === null
                ? T({ tr: `Bütün etiketli cümleler (${int(n)})`, en: `All labelled sentences (${int(n)})` })
                : T({ tr: `Dal başına ${g} cümle (${int(n)})`, en: `${g} sentences per branch (${int(n)})` }),
          }),
        ),
        bars(
          modes.map((m) => {
            const r = mine.find((x) => x.mode === m.mode)!;
            return { name: T(m.text), value: r.test, text: pct(r.test, 1), mark: m.mode === "finetune" };
          }),
          0.7,
        ),
      );
    });
    body.replaceChildren(
      ...blocks,
      caption(
        T({
          tr: "Bir test cümlesinin 15 daldan hangisinden geldiğini doğru bulma oranı (şans: %6,7). “Sabit”: ön eğitimli GPT değişmez, yalnızca üstündeki doğrusal katman eğitilir. Python'da, bölümün GPT'siyle.",
          en: "The share of test sentences whose branch (of 15) is found (chance: 6.7%). “Frozen”: the pretrained GPT does not change, only the linear layer on top learns. In Python, with the chapter's GPT.",
        }),
      ),
    );
  });
  return demo(head(T({ tr: "Az etiketle sınıflandırma", en: "Classifying with few labels" })), body);
}

// ---------------------------------------------------------------------
// 10. ViT
// ---------------------------------------------------------------------
const VIT_PICKS = [0, 1, 2];

export function vitDemo(): HTMLElement {
  const body = h("div");
  const show = () => {
    body.replaceChildren(loading());
    vitLab().then(
      (v) => {
        const draw = () => {
          const index = VIT_PICKS[kept.vit];
          const px = Float64Array.from(v.pixels.subarray(index * 784, index * 784 + 784), (x) => x / 255);
          const pass = vitForward(v.vit, px, 1);
          const { rollout } = clsAttention(v.vit, pass);
          let best = 0;
          for (let c = 1; c < 10; c++) if (pass.p[c] > pass.p[best]) best = c;
          const side = v.vit.side;
          const img = heatCanvas(px, 28, 28, { label: T({ tr: "Rakam", en: "The digit" }), cell: 4 });
          const roll = heatCanvas(rollout, side, side, {
            label: T({ tr: "[CLS]'nin bütün bloklar boyunca dikkati", en: "[CLS]'s attention through all blocks" }),
            cell: 16,
          });
          body.replaceChildren(
            seg(
              VIT_PICKS.map((_, k) => [k, T({ tr: `Rakam ${k + 1}`, en: `Digit ${k + 1}` })] as [number, string]),
              kept.vit,
              T({ tr: "Test rakamı", en: "Test digit" }),
              (k) => {
                kept.vit = k;
                keepFocus(body, draw);
              },
            ),
            h(
              "div",
              { class: "tf-vit-maps" },
              h("figure", {}, img, h("figcaption", { text: T({ tr: "Giriş (28 × 28)", en: "The input (28 × 28)" }) })),
              h(
                "figure",
                {},
                roll,
                h("figcaption", { text: T({ tr: "[CLS]'nin baktığı yamalar (7 × 7)", en: "The patches [CLS] looks at (7 × 7)" }) }),
              ),
            ),
            h("p", {
              class: "rq-readout",
              "aria-live": "polite",
              text: T({
                tr: `ViT'nin cevabı ${best} (${pct(pass.p[best], 1)}); doğrusu ${v.labels[index]}.`,
                en: `The ViT's answer is ${best} (${pct(pass.p[best], 1)}); the right one is ${v.labels[index]}.`,
              }),
            }),
          );
        };
        draw();
      },
      (e: Error) => body.replaceChildren(h("p", { class: "banner", role: "alert", text: e.message })),
    );
  };
  if (kept.vitShown) show();
  else
    body.replaceChildren(
      button(T({ tr: "Rakamları yükle (2,2 MB)", en: "Load the digits (2.2 MB)" }), () => {
        kept.vitShown = true;
        show();
      }),
    );
  return demo(head(T({ tr: "Yamalar ve [CLS]", en: "Patches and [CLS]" })), body);
}

// ---------------------------------------------------------------------
// Recap: scale
// ---------------------------------------------------------------------
/** Parameters of a GPT like the chapter's: tokens, and per block attention (4d² + 4d), feed-forward (8d² + 5d), two normalisations (4d); a last normalisation. */
export const gptParameters = (layers: number, d: number, V: number): number => V * d + layers * (12 * d * d + 13 * d) + 2 * d;

export function scaleDemo(): HTMLElement {
  const body = h("div");
  const out = h("div");
  const draw = () => {
    const c = kept.calc;
    const N = gptParameters(c.layers, c.dim, c.vocab);
    out.replaceChildren(
      h("p", {
        class: "rq-readout",
        "aria-live": "polite",
        text: T({
          tr: `${int(N)} parametre. Bir token'ın eğitimi yaklaşık 6 · ${int(N)} = ${int(6 * N)} işlem (ileri ve geri geçiş); bağlam ${int(c.context)} olunca dikkat token başına ${int(6 * c.layers * c.context * c.dim)} işlem daha.`,
          en: `${int(N)} parameters. Training on one token costs about 6 · ${int(N)} = ${int(6 * N)} operations (forward and backward); with a context of ${int(c.context)}, attention adds ${int(6 * c.layers * c.context * c.dim)} per token.`,
        }),
      }),
    );
  };
  const mk = (label: string, key: keyof typeof kept.calc, min: number, max: number, step: number) =>
    slider(label, {
      min,
      max,
      step,
      value: kept.calc[key],
      format: (v) => int(v),
      onInput: (v) => {
        kept.calc[key] = v;
        draw();
      },
    });
  draw();
  const table = h(
    "table",
    { class: "yo-table" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        ...[
          { tr: "Model", en: "Model" },
          { tr: "Blok", en: "Blocks" },
          { tr: "Genişlik", en: "Width" },
          { tr: "Bağlam", en: "Context" },
          { tr: "Parametre", en: "Parameters" },
          { tr: "Eğitim token'ı", en: "Training tokens" },
        ].map((t) => h("th", { scope: "col", text: T(t) })),
      ),
    ),
    h(
      "tbody",
      {},
      h(
        "tr",
        {},
        h("th", { scope: "row", text: T({ tr: "Bu bölümün GPT'si", en: "This chapter's GPT" }) }),
        h("td", { text: "4" }),
        h("td", { text: "128" }),
        h("td", { text: "128" }),
        h("td", { text: T({ tr: "1,07 milyon", en: "1.07 million" }) }),
        h("td", { text: T({ tr: "16 milyon (432 bin × 38)", en: "16 million (432 thousand × 38)" }) }),
      ),
      h(
        "tr",
        {},
        h("th", { scope: "row", text: T({ tr: "GPT-2 (2019, küçük)", en: "GPT-2 (2019, small)" }) }),
        h("td", { text: "12" }),
        h("td", { text: int(768) }),
        h("td", { text: int(1024) }),
        h("td", { text: T({ tr: "124 milyon", en: "124 million" }) }),
        h("td", { text: T({ tr: "milyarlarca", en: "billions" }) }),
      ),
      h(
        "tr",
        {},
        h("th", { scope: "row", text: "GPT-3 (2020)" }),
        h("td", { text: "96" }),
        h("td", { text: int(12288) }),
        h("td", { text: int(2048) }),
        h("td", { text: T({ tr: "175 milyar", en: "175 billion" }) }),
        h("td", { text: T({ tr: "300 milyar", en: "300 billion" }) }),
      ),
    ),
  );
  body.replaceChildren(
    h(
      "div",
      { class: "eb-tools" },
      mk(T({ tr: "Blok", en: "Blocks" }), "layers", 1, 96, 1),
      mk(T({ tr: "Genişlik d", en: "Width d" }), "dim", 16, 12288, 16),
    ),
    h(
      "div",
      { class: "eb-tools" },
      mk(T({ tr: "Sözlük", en: "Vocabulary" }), "vocab", 100, 100000, 100),
      mk(T({ tr: "Bağlam", en: "Context" }), "context", 16, 4096, 16),
    ),
    out,
    h("div", { class: "yo-table-wrap" }, table),
    caption(
      T({
        tr: "GPT-3'ün sayıları makalesinden. GPT-2'nin parametre sayısı yayımlanan modelden (makale 117 milyon diyordu); eğitim token'ı makalede yok, metin yaklaşık 40 GB'tı. Bizim modelin sayıları bu bölümün kodundan.",
        en: "GPT-3's numbers are from its paper. GPT-2's parameter count is from the released model (the paper said 117 million); the paper gives no token count, the text was about 40 GB. Our model's numbers are from this chapter's code.",
      }),
    ),
  );
  return demo(head(T({ tr: "Ne kadar büyük?", en: "How large?" })), body);
}
