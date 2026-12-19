import { h } from "../../shared/core.js";
import { loadTrainOnly, TRAIN_ONLY_ORDER, weightsOf, type TrainOnlyFile, type TrainOnlyModel } from "../../engines/attention/data.ts";
import type { Weights } from "../../engines/attention/model.ts";
import { guesses, guessList, hide, int, MODEL_NAMES, nf, pct, rankOf, run, sentenceView, T } from "./page.ts";

const TITLE = { tr: "Yalnızca eğitim belgeleriyle ön eğitim", en: "Pretraining on training documents only" };
const NAMES = {
  ...MODEL_NAMES,
  uniform: { tr: "Eşit ağırlık, konumlu", en: "Equal weights with positions" },
  uniform_nopos: { tr: "Eşit ağırlık, konumsuz", en: "Equal weights without positions" },
};
let open = false;
let model: TrainOnlyModel = "attention";
const weights = new Map<TrainOnlyModel, Promise<Weights>>();

function table(file: TrainOnlyFile): HTMLElement {
  const rows = [
    { name: T({ tr: "Kelime sıklığı", en: "Word frequency" }), score: file.frequency, epoch: "—" },
    ...TRAIN_ONLY_ORDER.map((key) => ({
      name: T(NAMES[key]),
      score: file.models[key].test,
      epoch: int(file.models[key].epoch),
    })),
  ];
  const headings = [
    { tr: "Model", en: "Model" },
    { tr: "İlk tahmin", en: "Top-1" },
    { tr: "İlk beş", en: "Top-5" },
    { tr: "Kayıp", en: "Loss" },
    { tr: "Seçilen tur", en: "Selected epoch" },
  ];
  return h(
    "div",
    { class: "yo-table-wrap" },
    h(
      "table",
      { id: "aw-clean-test", class: "yo-table" },
      h("caption", {
        text: T({ tr: `Testte ${int(file.frequency.blanks)} ortak boşluk`, en: `${int(file.frequency.blanks)} shared test blanks` }),
      }),
      h("thead", {}, h("tr", {}, ...headings.map((label) => h("th", { scope: "col", text: T(label) })))),
      h(
        "tbody",
        {},
        ...rows.map(({ name, score, epoch }) =>
          h(
            "tr",
            {},
            h("th", { scope: "row", text: name }),
            ...[pct(score.top1, 1), pct(score.top5, 1), nf(score.loss, 2), epoch].map((text) => h("td", { text })),
          ),
        ),
      ),
    ),
  );
}

function example(file: TrainOnlyFile): HTMLElement {
  const { words, ids, at } = file.sample;
  const label = T({ tr: "Test cümlesini tamamlayan model", en: "Model to fill the test sentence" });
  const select = h(
    "select",
    { id: "aw-clean-model" },
    ...TRAIN_ONLY_ORDER.map((key) => h("option", { value: key, selected: key === model, text: T(NAMES[key]) })),
  ) as HTMLSelectElement;
  const status = h("p", { id: "aw-clean-answer", class: "sub", role: "status" });
  const results = h("div");
  let version = 0;
  const read = () => {
    const current = ++version;
    const key = model;
    status.textContent = T({ tr: "Tahmin hesaplanıyor…", en: "Calculating the prediction…" });
    results.replaceChildren();
    let pending = weights.get(key);
    if (!pending) {
      pending = weightsOf(file.models[key]);
      weights.set(key, pending);
    }
    void pending
      .then((w) => {
        if (current !== version) return;
        const pass = run(w, hide(Int32Array.from(ids), at, file.vocab.length));
        const rank = rankOf(w, pass, at, ids[at]).rank + 1;
        status.textContent = T({
          tr: `Doğru kelime “${words[at]}”, modelin ${int(rank)}. sırasında.`,
          en: `The correct word “${words[at]}” is at rank ${int(rank)} in the model's list.`,
        });
        results.replaceChildren(guessList(guesses(w, pass, at), file.vocab, ids[at]));
      })
      .catch(() => {
        if (current !== version) return;
        status.textContent = T({ tr: "Model ağırlıkları okunamadı.", en: "The model weights could not be read." });
      });
  };
  select.addEventListener("change", () => {
    model = select.value as TrainOnlyModel;
    read();
  });
  read();
  return h(
    "div",
    { class: "eb-rows" },
    h("h3", { text: T({ tr: "Sabit tohumla seçilen bir test boşluğu", en: "A test blank selected with a fixed seed" }) }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Bu örnekte tek kelime gizli. Model değişince doğru kelimenin sırası nasıl değişiyor?",
        en: "One word is hidden here. How does the correct word's rank change when you switch models?",
      }),
    }),
    sentenceView(words, { hidden: at, label: T({ tr: "Test cümlesi", en: "Test sentence" }) }),
    h("label", { class: "eb-field" }, label, select),
    status,
    results,
  );
}

export function trainOnlyCard(): HTMLElement {
  const restoreModel = document.activeElement?.id === "aw-clean-model";
  const body = h("div", { class: "eb-rows" });
  const details = h(
    "details",
    { class: "card eb-card", id: "aw-clean", open },
    h("summary", { id: "aw-clean-toggle", text: T(TITLE) }),
    body,
  ) as HTMLDetailsElement;

  function load() {
    if (!details.open) return;
    body.replaceChildren(h("p", { class: "sub", role: "status", text: T({ tr: "Sonuçlar yükleniyor…", en: "Loading results…" }) }));
    void loadTrainOnly()
      .then((file) => {
        const { train, valid, test } = file.partitions;
        const withPositions = file.models.attention.test.top5;
        const fixedWithPositions = withPositions - file.models.uniform.test.top5;
        const fixedWithoutPositions = file.models.nopos.test.top5 - file.models.uniform_nopos.test.top5;
        const kept = file.models.attention.epoch;
        const limit = Number(file.models.attention.settings.epochs);
        body.replaceChildren(
          h("p", {
            class: "sub",
            text: T({
              tr: `Sözlük (${int(file.vocab.length)} kelime), word2vec ve dikkat katmanı yalnız ${int(train.documents)} eğitim belgesinden öğrenildi. ${int(valid.documents)} doğrulama belgesi eğitim turunu seçti. Sonuçlar, ayrı ${int(test.documents)} belge üzerinde aynı boşluklardan hesaplandı.`,
              en: `The vocabulary (${int(file.vocab.length)} words), word2vec and attention layer learned only from ${int(train.documents)} training documents. ${int(valid.documents)} validation documents selected the epoch. The results use matching blanks across ${int(test.documents)} separate test documents.`,
            }),
          }),
          h("p", {
            class: "sub",
            text: T({
              tr: `Test cümlelerindeki ${int(file.testWords)} kelimenin ${int(file.testUnknown)} tanesi modelde [UNK] olarak temsil ediliyor. Ölçümde her cümledeki bilinen kelimelerin yaklaşık %15’i gizlendi. Tablo sayfaya gelen 8 bitlik modellerle ölçüldü; Python'un kendi çıktısı biraz farklı olabilir. Yukarıdaki arşiv eğitiminde başka bir sözlük ve boşluk kümesi kullanıldı.`,
              en: `Of ${int(file.testWords)} test words, ${int(file.testUnknown)} are represented as [UNK]. Evaluation masks about 15% of the known words in each sentence. The table was measured with the 8-bit models sent to the page; Python's own output can differ slightly. The archived runs above used a separate vocabulary and set of blanks.`,
            }),
          }),
          table(file),
          h("p", {
            class: "sub",
            text: T({
              tr: `Bu testte eşit ağırlıktan öğrenilen ağırlıklara geçiş, konum kodları açıkken ilk beş isabeti ${nf(fixedWithPositions * 100, 1)} yüzde puan yükseltti. Konum kodları kapalıyken fark ${nf(fixedWithoutPositions * 100, 1)} puandı.${kept >= limit ? ` Öğrenilen ağırlıklı konumlu modelde doğrulama kaybı son turda (${int(kept)}/${int(limit)}) en düşüktü; daha uzun bir eğitim bu farkı değiştirebilir.` : ""}`,
              en: `On this test, switching from equal to learned weights raised top-5 by ${nf(fixedWithPositions * 100, 1)} percentage points with position codes on. With position codes off, the difference was ${nf(fixedWithoutPositions * 100, 1)} points.${kept >= limit ? ` The learned-weight model with positions had its lowest validation loss at the last epoch (${int(kept)} of ${int(limit)}); longer training could change this difference.` : ""}`,
            }),
          }),
          example(file),
        );
        // The selector did not exist when keepFocus() ran. Never steal focus
        // from someone who has moved on while the file was loading.
        if (restoreModel && details.isConnected && details.open && document.activeElement === document.body)
          (body.querySelector("#aw-clean-model") as HTMLSelectElement | null)?.focus({ preventScroll: true });
      })
      .catch(() => {
        const retry = h("button", { class: "btn", type: "button", text: T({ tr: "Yeniden dene", en: "Try again" }) });
        retry.addEventListener("click", load);
        body.replaceChildren(
          h("p", {
            role: "status",
            text: T({ tr: "Eğitim-belgesi deneyinin dosyası yüklenemedi.", en: "The train-only run file could not be loaded." }),
          }),
          retry,
        );
      });
  }

  details.addEventListener("toggle", () => {
    open = details.open;
    if (!body.childElementCount) load();
  });
  load();
  return details;
}
