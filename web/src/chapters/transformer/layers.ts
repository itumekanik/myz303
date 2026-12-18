/**
 * Chapter 8, Layers tab. A text through the GPT (engines/transformer/gpt.ts, the same numbers as PyTorch): every
 * block's every head's attention (each token sees itself and the tokens before it), where one
 * token looks, what the model would write after the token vectors and after each block (the logit lens), and what the
 * heads do on average on the test documents (head_roles() and copy_test() of Transformer_Corpus.py).
 */
import { h } from "../../shared/core.js";
import { trace, type Trace } from "../../engines/transformer/gpt.ts";
import { lens, type LensRow } from "../../engines/transformer/read.ts";
import { EXAMPLES, button, heatCanvas, keepFocus, nf, pc, pcs, pct, showToken, T, tokenChips, topK, withLab, type Lab } from "./page.ts";

const state = { text: EXAMPLES[0], block: 0, head: 3, token: null as number | null, row: 0, column: 0 };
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
  state.row = Math.min(state.row, tr.L - 1);
  state.column = Math.min(state.column, tr.L - 1);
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
            if (j > i)
              return h("td", {
                class: "tf-masked",
                text: "×",
                "aria-label": T({ tr: "Maskeli gelecek token", en: "Masked future token" }),
              });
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
  return h(
    "div",
    {
      class: "at-matrix-wrap",
      role: "region",
      tabindex: "0",
      "aria-label": T({ tr: "Dikkat ağırlıkları tablosu", en: "Attention weights table" }),
    },
    table,
  );
}

/** Inspect any cell, including in the long sequences for which we omit the bulky matrix. */
function cellReader(ws: readonly string[], A: Float64Array, head: number): HTMLElement {
  const n = ws.length;
  const readout = h("output", { id: "tl-cell-readout", class: "eb-count", for: "tl-row tl-column", role: "status" });
  const update = () => {
    const from = showToken(ws[state.row]);
    const to = showToken(ws[state.column]);
    const masked = state.column > state.row;
    const value = pcs(A[(head * n + state.row) * n + state.column]);
    readout.textContent = T({
      tr: masked ? `${from} → ${to}: 0%. Sütundaki token gelecekte kaldığı için maskeli.` : `${from} → ${to}: ${value} dikkat ağırlığı.`,
      en: masked
        ? `${from} → ${to}: 0%. The token in the column is masked because it is in the future.`
        : `${from} → ${to}: ${value} attention weight.`,
    });
  };
  const control = (key: "row" | "column", label: string) => {
    const select = h(
      "select",
      { id: `tl-${key}`, class: "eb-input eb-short", "data-focus": `tl-${key}` },
      ...ws.map((w, i) => h("option", { value: String(i), selected: i === state[key], text: `${i + 1} · ${showToken(w)}` })),
    ) as HTMLSelectElement;
    select.addEventListener("change", () => {
      state[key] = Number(select.value);
      update();
    });
    return h("label", { class: "eb-row" }, h("span", { text: label }), select);
  };
  update();
  return h(
    "fieldset",
    {},
    h("legend", { text: T({ tr: "Dikkat tablosundan bir değer okuyun", en: "Read a value from the attention table" }) }),
    h(
      "div",
      { class: "eb-tools" },
      control("row", T({ tr: "Bakan token (satır)", en: "Looking token (row)" })),
      control("column", T({ tr: "Bakılan token (sütun)", en: "Attended token (column)" })),
    ),
    readout,
  );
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
    state.row = state.column = 0;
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
          state.row = state.column = 0;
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
  const row = sel === null ? null : A.subarray((state.head * n + sel) * n, (state.head * n + sel) * n + sel + 1);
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
      state.row = j;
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
        tr: "Önce bir token seçin ve en yüksek ağırlıkları okuyun. Her başlık, seçilen token'a ve solundakilere ağırlık dağıtır. Haritada satır bakan, sütun bakılan token'dır. [DOC] belge başlangıcıdır.",
        en: "First select a token and read its largest weights. Each head distributes weight across that token and its left context. The row is the token looking and the column is the one it looks at. [DOC] marks a document start.",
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
    row
      ? h("p", {
          id: "tl-weight-readout",
          class: "eb-count",
          role: "status",
          text:
            T({ tr: `Konum ${sel! + 1}: ${showToken(ws[sel!])} → `, en: `Position ${sel! + 1}: ${showToken(ws[sel!])} → ` }) +
            topK(row, 5)
              .map(({ id, p }) => `${showToken(ws[id])} [${id + 1}]: ${pcs(p)}`)
              .join(" · "),
        })
      : null,
    grid,
    h("h3", {
      class: "eb-h3",
      text: T({ tr: `Blok ${state.block + 1}, başlık ${state.head + 1}`, en: `Block ${state.block + 1}, head ${state.head + 1}` }),
    }),
    cellReader(ws, A, state.head),
    n <= 40
      ? matrixTable(ws, A, state.head, n, sel)
      : h("p", {
          class: "eb-muted",
          text: T({
            tr: "Uzun metinde her dikkat ağırlığını yukarıdaki satır ve sütun seçiminden okuyabilirsiniz.",
            en: "For longer text, use the row and column controls above to read any attention weight.",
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
              g.id === next ? h("span", { "aria-label": T({ tr: "eşleşti", en: "match" }), text: " ✓" }) : null,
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
        tr: "Her bloktan sonraki ara vektörü modelin son normalizasyonu ve çıkış ağırlıklarıyla okuyun. Model burada dursaydı ilk aday ne olurdu? ✓ işareti bir sonraki gerçek token'la eşleşmeyi gösterir.",
        en: "Read the intermediate vector after each block using the model's final normalisation and output weights. What would be its top candidate if it stopped here? A ✓ marks a match with the actual next token.",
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
    h(
      "p",
      { class: "at-step" },
      T({
        tr: `Önek içi dizi tekrarı. Rastgele token dizilerinin birinci ve ikinci bölümlerinde kayıp ${nf(f.copy.first, 1)} ve ${nf(f.copy.second, 1)} nat; bu örneklerde ikinci bölüm daha kolay tahmin edilmedi. `,
        en: `Repeated runs in a prefix. The first and second occurrences of random token runs gave ${nf(f.copy.first, 1)} and ${nf(f.copy.second, 1)} nats; the repeat was no easier to predict here. `,
      }),
      h("a", {
        href: "#egitim",
        "data-go": "train",
        text: T({
          tr: "Eğitim sekmesindeki oyuncak tekrar deneyiyle karşılaştırın →",
          en: "Compare with the synthetic repeat toy in Training →",
        }),
      }),
    ),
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
