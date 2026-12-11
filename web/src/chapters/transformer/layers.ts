/**
 * Chapter 8, Layers tab. A text through the GPT (engines/transformer/gpt.ts, the same numbers as PyTorch): every
 * block's every head's attention (a token sees only the tokens before it, so the matrices are triangles), where one
 * token looks, what the model would write after the token vectors and after each block (the logit lens), and what the
 * heads do on average on the test documents (head_roles() and copy_test() of Transformer_Corpus.py).
 */
import { h } from "../../shared/core.js";
import { trace, type Trace } from "../../engines/transformer/gpt.ts";
import { lens, type LensRow } from "../../engines/transformer/read.ts";
import { EXAMPLES, button, heatCanvas, keepFocus, nf, pc, pcs, pct, showToken, T, tokenChips, withLab, type Lab } from "./page.ts";

const state = { text: EXAMPLES[0], block: 0, head: 3, token: null as number | null };
/** what is typed into the text box but not shown yet: a redraw must not lose it */
let draft: string | null = null;

let L: Lab | null = null;
let started = false;
let tr: Trace | null = null;
let rows: LensRow[] = [];
let cut = 0;
const root = (): HTMLElement => document.getElementById("tl-root")!;
const card = (...children: (Node | null)[]): HTMLElement => h("section", { class: "card eb-card" }, ...children);
const intro = (text: string): HTMLElement => h("p", { class: "eb-intro", text });

function compute(): void {
  const all = [0, ...L!.gpt.tok.encode(state.text)];
  const C = L!.gpt.w.cfg.context;
  cut = Math.max(0, all.length - C);
  tr = trace(L!.gpt.w, all.slice(0, C));
  rows = lens(L!.gpt.w, tr);
  if (state.token !== null && state.token >= tr.L) state.token = null;
}

const pieces = (): string[] => Array.from(tr!.ids, (id) => L!.gpt.tok.vocab[id]);

// ---------------------------------------------------------------------
// Attention
// ---------------------------------------------------------------------
/** The weights of one head as a table: row i is where token i looks (its weights add up to 1). */
function matrixTable(ws: readonly string[], A: Float64Array, head: number, n: number, mark: number | null): HTMLElement {
  const table = h(
    "table",
    {
      class: "at-matrix",
      "aria-label": T({
        tr: `Blok ${state.block + 1}, başlık ${head + 1}: dikkat ağırlıkları`,
        en: `Block ${state.block + 1}, head ${head + 1}: attention weights`,
      }),
    },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        h("td", { class: "at-corner" }),
        ...ws.map((w, j) => h("th", { scope: "col", class: j === mark ? "mark" : null }, h("span", { text: showToken(w) }))),
      ),
    ),
    h(
      "tbody",
      {},
      ...ws.map((w, i) =>
        h(
          "tr",
          { class: i === mark ? "mark" : null },
          h("th", { scope: "row", text: showToken(w) }),
          ...ws.map((_, j) => {
            if (j > i) return h("td", { class: "tf-masked", title: T({ tr: "maske: gelecekteki token", en: "mask: a future token" }) });
            const a = A[(head * n + i) * n + j];
            return h("td", {
              style: `--w: ${Math.round(a * 100)}%`,
              title: `${showToken(w)} → ${showToken(ws[j])}: ${pcs(a)}`,
              text: pc(a),
            });
          }),
        ),
      ),
    ),
  );
  return h("div", { class: "at-matrix-wrap" }, table);
}

function attentionCard(): HTMLElement {
  const t = tr!;
  const ws = pieces();
  const { heads, layers } = L!.gpt.w.cfg;
  const input = h("input", {
    type: "text",
    id: "tl-text",
    class: "eb-input eb-wide",
    value: draft ?? state.text,
    "aria-label": T({ tr: "Bir metin", en: "A text" }),
    spellcheck: "false",
  }) as HTMLInputElement;
  input.addEventListener("input", () => (draft = input.value));
  const go = () => {
    state.text = input.value;
    draft = null;
    state.token = null;
    compute();
    keepFocus(root(), render);
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") go();
  });
  const examples = h("div", { class: "eb-tools", role: "group", "aria-label": T({ tr: "Örnek cümleler", en: "Example sentences" }) });
  EXAMPLES.forEach((text, k) =>
    examples.append(
      button(
        T({ tr: `Örnek ${k + 1}`, en: `Example ${k + 1}` }),
        () => {
          state.text = text;
          draft = null;
          state.token = null;
          compute();
          keepFocus(root(), render);
        },
        "btn btn-small",
      ),
    ),
  );
  const A = t.blocks[state.block].A;
  const n = t.L;
  const sel = state.token;
  const chips = tokenChips(ws, {
    label: T({
      tr: "Metnin token'ları: birine tıklayınca nereye baktığı görünür",
      en: "The text's tokens: click one to see where it looks",
    }),
    shade: sel === null ? undefined : (j) => (j <= sel ? A[(state.head * n + sel) * n + j] : null),
    note: (j) =>
      sel === null || j > sel ? showToken(ws[j]) : `${showToken(ws[sel])} → ${showToken(ws[j])}: ${pcs(A[(state.head * n + sel) * n + j])}`,
    selected: sel,
    onPick: (j) => {
      state.token = state.token === j ? null : j;
      keepFocus(root(), render);
    },
    focus: "tl-tok",
  });
  const grid = h("div", { class: "tf-head-grid", role: "group", "aria-label": T({ tr: "Bloklar ve başlıklar", en: "Blocks and heads" }) });
  const cell = Math.max(1, Math.min(6, Math.floor(108 / n)));
  for (let b = 0; b < layers; b++)
    for (let hd = 0; hd < heads; hd++) {
      const M = t.blocks[b].A.subarray(hd * n * n, (hd + 1) * n * n);
      const role = L!.file.heads.find((r) => r.block === b && r.head === hd)!;
      const tag = role.previous > 0.25 ? T({ tr: "önceki token'a bakar", en: "looks at the token before" }) : "";
      const name = T({ tr: `Blok ${b + 1} · başlık ${hd + 1}`, en: `Block ${b + 1} · head ${hd + 1}` });
      const btn = h(
        "button",
        {
          type: "button",
          class: "tf-head" + (b === state.block && hd === state.head ? " selected" : ""),
          "aria-pressed": String(b === state.block && hd === state.head),
          "data-focus": `tl-head-${b}-${hd}`,
        },
        heatCanvas(M, n, n, { label: name, cell }),
        h("span", { class: "tf-head-name", text: name }),
        tag ? h("span", { class: "tf-head-tag", text: tag }) : null,
      );
      btn.addEventListener("click", () => {
        state.block = b;
        state.head = hd;
        keepFocus(root(), render);
      });
      grid.append(btn);
    }
  return card(
    h("h2", { text: T({ tr: "Dikkat haritaları", en: "Attention maps" }) }),
    intro(
      T({
        tr: "Her blokta dört başlık var; her biri her token için öncekilere bir ağırlık dağıtır. Nedensel maske gelecekteki token'ları gizlediği için haritalar üçgendir: satır, bakan token; sütun, bakılan. Bir haritaya tıklayınca büyüğü, bir token'a tıklayınca o başlıkta nereye baktığı görünür. [DOC] belgenin başıdır.",
        en: "Every block has four heads; each shares out a weight over the tokens before every token. The causal mask hides the future tokens, so the maps are triangles: the row is the token that looks, the column the one looked at. Click a map to see it large, a token to see where it looks in that head. [DOC] is the start of the document.",
      }),
    ),
    h("div", { class: "eb-tools" }, input, Object.assign(button(T({ tr: "Göster", en: "Show" }), go), { id: "tl-show" })),
    examples,
    cut
      ? h("p", {
          class: "banner",
          text: T({
            tr: `Model en çok 128 token görür: son ${cut} token kesildi.`,
            en: `The model sees at most 128 tokens: the last ${cut} were cut.`,
          }),
        })
      : null,
    chips,
    grid,
    h("h3", {
      class: "eb-h3",
      text: T({ tr: `Blok ${state.block + 1}, başlık ${state.head + 1}`, en: `Block ${state.block + 1}, head ${state.head + 1}` }),
    }),
    n <= 40
      ? matrixTable(ws, A, state.head, n, sel)
      : h("p", {
          class: "eb-muted",
          text: T({
            tr: "Tablo 40 token'a kadar gösterilir; daha uzun metinde küçük haritaya bakın.",
            en: "The table is shown up to 40 tokens; for a longer text see the small map.",
          }),
        }),
  );
}

// ---------------------------------------------------------------------
// The logit lens
// ---------------------------------------------------------------------
function lensCard(): HTMLElement {
  const ws = pieces();
  const vocab = L!.gpt.tok.vocab;
  const stages = [
    T({ tr: "Vektörler", en: "Vectors" }),
    ...L!.gpt.w.blocks.map((_, b) => T({ tr: `Blok ${b + 1}`, en: `Block ${b + 1}` })),
  ];
  const shown = rows.slice(0, 40);
  const table = h(
    "table",
    { class: "yo-table tf-lens" },
    h(
      "thead",
      {},
      h(
        "tr",
        {},
        ...[T({ tr: "Token", en: "Token" }), T({ tr: "Doğru sonraki", en: "Right next" }), ...stages].map((t) =>
          h("th", { scope: "col", text: t }),
        ),
      ),
    ),
    h(
      "tbody",
      {},
      ...shown.map((r, i) => {
        const next = i + 1 < ws.length ? tr!.ids[i + 1] : -1;
        return h(
          "tr",
          {},
          h("th", { scope: "row", text: showToken(ws[i]) }),
          h("td", { class: "eb-mono", text: next >= 0 ? showToken(vocab[next]) : "—" }),
          ...r.guesses.map((g) =>
            h(
              "td",
              { class: g.id === next ? "tf-right" : null, title: pct(g.p, 1) },
              h("span", { text: showToken(vocab[g.id]) }),
              h("span", { class: "tf-lens-p", text: ` ${pc(g.p)}` }),
            ),
          ),
        );
      }),
    ),
  );
  const rights = L!.gpt.w.blocks.map((_, b) => rows.filter((r, i) => i + 1 < ws.length && r.guesses[b + 1].id === tr!.ids[i + 1]).length);
  return card(
    h("h2", { text: T({ tr: "Logit lens: tahmin katman katman", en: "The logit lens: the guess block by block" }) }),
    intro(
      T({
        tr: "Model yazacağı token'ı son bloktan sonra seçer. Ama aradaki akış da aynı son normalizasyon ve token vektörleriyle okunabilir: model orada dursaydı ne yazardı? Token vektörlerinden sonra (ilk sütun) model çoğu zaman token'ın kendisini söyler; bloklar ilerledikçe tahmin bağlama oturur. Doğru tahminler yeşil.",
        en: "The model chooses the token it writes after the last block. But the stream in between can be read with the same last normalisation and token vectors: what would the model write if it stopped there? After the token vectors (the first column) the model mostly names the token itself; block by block the guess settles into the context. Right guesses are green.",
      }),
    ),
    h("p", {
      class: "eb-count",
      text: T({
        tr: `Doğru tahmin sayısı (${ws.length - 1} konum): ` + rights.map((n, b) => `blok ${b + 1}: ${n}`).join(", "),
        en: `Right guesses (${ws.length - 1} positions): ` + rights.map((n, b) => `block ${b + 1}: ${n}`).join(", "),
      }),
    }),
    h("div", { class: "yo-table-wrap" }, table),
    rows.length > shown.length
      ? h("p", { class: "eb-muted", text: T({ tr: "Tablo ilk 40 konumu gösterir.", en: "The table shows the first 40 positions." }) })
      : null,
  );
}

// ---------------------------------------------------------------------
// What the heads do
// ---------------------------------------------------------------------
/** The measures of headRoles() for a head that shares its weight evenly over the tokens so far (row i: 1/(i+1) each). */
function evenHead(n: number): { previous: number; itself: number; first: number; distance: number } {
  let before = 0;
  let distance = 0;
  for (let i = 1; i < n; i++) {
    before += 1 / (i + 1);
    distance += i / 2;
  }
  return { previous: before / (n - 1), itself: (before + 1) / n, first: before / (n - 1), distance: distance / n };
}

function headsCard(): HTMLElement {
  const f = L!.file;
  const even = evenHead(L!.gpt.w.cfg.context);
  const best = f.heads.reduce((a, r) => (r.previous > a.previous ? r : a));
  const later = f.heads.filter((r) => r.block > 0).map((r) => r.distance);
  const most = Math.max(...f.heads.map((r) => r.first));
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
          { tr: "Başlık", en: "Head" },
          { tr: "Önceki token'a", en: "To the token before" },
          { tr: "Kendisine", en: "To itself" },
          { tr: "[DOC]'a (belge başı)", en: "To [DOC] (document start)" },
          { tr: "Ortalama uzaklık", en: "Mean distance" },
        ].map((t) => h("th", { scope: "col", text: T(t) })),
      ),
    ),
    h(
      "tbody",
      {},
      ...f.heads.map((r) =>
        h(
          "tr",
          {},
          h("th", { scope: "row", text: T({ tr: `Blok ${r.block + 1} · ${r.head + 1}`, en: `Block ${r.block + 1} · ${r.head + 1}` }) }),
          h("td", { class: r.previous > 0.25 ? "tf-strong" : null, text: pct(r.previous, 0) }),
          h("td", { text: pct(r.itself, 0) }),
          h("td", { text: pct(r.first, 0) }),
          h("td", { text: T({ tr: `${nf(r.distance, 1)} token`, en: `${nf(r.distance, 1)} tokens` }) }),
        ),
      ),
      h(
        "tr",
        { class: "tf-even" },
        h("th", { scope: "row", text: T({ tr: "Eşit dağıtsa", en: "If spread evenly" }) }),
        h("td", { text: pct(even.previous, 0) }),
        h("td", { text: pct(even.itself, 0) }),
        h("td", { text: pct(even.first, 0) }),
        h("td", { text: T({ tr: `${nf(even.distance, 1)} token`, en: `${nf(even.distance, 1)} tokens` }) }),
      ),
    ),
  );
  return card(
    h("h2", { text: T({ tr: "Başlıklar ortalamada ne yapıyor?", en: "What do the heads do on average?" }) }),
    intro(
      T({
        tr: `Test belgelerinin ilk 128 token'ında (45 belge, her biri [DOC] ile başlar) her başlığın ortalama ağırlığı; son satır, ağırlığını önceki token'lara eşit dağıtan bir başlığın değerleri. Blok ${best.block + 1} · başlık ${best.head + 1} ağırlığının ${pct(best.previous, 0)} kadarını bir önceki token'a verir ve ortalama ${nf(best.distance, 1)} token geriye bakar. Sonraki blokların başlıkları daha uzağa bakar: ortalama ${nf(Math.min(...later), 1)} ile ${nf(Math.max(...later), 1)} token arası. Büyük dil modellerinde bazı başlıklar ağırlıklarının büyük kısmını metnin ilk token'ına bırakır (“dikkat havuzu”). Bu küçük modelde öyle bir başlık yok: [DOC]'un payı en çok ${pct(most, 0)}, eşit dağıtan bir başlık da ${pct(even.first, 0)} verirdi. Yukarıdaki kısa cümlelerde [DOC]'un payı büyük görünür, çünkü bakılacak token azdır.`,
        en: `Each head's mean weight on the first 128 tokens of the test documents (45 documents, each starting with [DOC]); the last row is what a head sharing its weight evenly over the tokens before would give. Block ${best.block + 1} · head ${best.head + 1} gives ${pct(best.previous, 0)} of its weight to the token before and looks ${nf(best.distance, 1)} tokens back on average. The heads of the later blocks look further: between ${nf(Math.min(...later), 1)} and ${nf(Math.max(...later), 1)} tokens on average. In large language models some heads leave most of their weight on the text's first token (an “attention sink”). This small model has no such head: [DOC]'s share is at most ${pct(most, 0)}, and a head spreading evenly would give ${pct(even.first, 0)}. In the short sentences above [DOC]'s share looks large because there are few tokens to look at.`,
      }),
    ),
    h("div", { class: "yo-table-wrap" }, table),
    h("p", {
      class: "at-step",
      text: T({
        tr: `Model kopyalıyor mu? Rastgele token'lardan bir dizi iki kez yazılınca ikinci kopyanın kaybı ilkininkinden düşük değil (${nf(f.copy.first, 1)} ve ${nf(f.copy.second, 1)} nat): bu küçük model, 430 bin token'lık metinden kopyalayan başlıklar öğrenmedi. İki katmanın bunu nasıl yaptığını Eğitim sekmesindeki oyuncak gösterir.`,
        en: `Does the model copy? When a run of random tokens is written twice, the second copy's loss is no lower than the first's (${nf(f.copy.first, 1)} and ${nf(f.copy.second, 1)} nats): this small model did not learn copying heads from 430 thousand tokens of text. The toy in the Training tab shows how two layers do it.`,
      }),
    }),
  );
}

function render(): void {
  if (!L || !tr) return;
  keepFocus(root(), () => root().replaceChildren(h("div", { class: "eb-tab" }, attentionCard(), lensCard(), headsCard())));
}

function start(): void {
  if (started) return;
  started = true;
  withLab(root(), (l) => {
    L = l;
    compute();
    render();
  });
}

document.addEventListener("tab-shown", (e) => {
  if ((e as CustomEvent).detail === "layers") start();
});
document.addEventListener("lang-change", () => {
  if (L) render();
});
