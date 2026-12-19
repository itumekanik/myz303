import { h } from "../../shared/core.js";
import { promptWithRoles } from "../../engines/transformer/chat.ts";
import { surprise } from "../../engines/transformer/read.ts";
import type { Gpt } from "../../engines/transformer/data.ts";
import { int, keepFocus, nf, seg, showToken, T } from "./page.ts";

const QUESTION = "BERT iki yana bakar mı?";
const ANSWER = "Evet.";
let objective: "all" | "answer" = "answer";
let scores: Float64Array | undefined;

export function chatTrainingCard(gpt: Gpt): HTMLElement {
  const body = h("div", { class: "eb-rows" });
  const { tok, w } = gpt;
  const { ids: prompt } = promptWithRoles(tok, QUESTION);
  const targets = [...prompt, ...tok.encode(ANSWER), 0];
  scores ??= surprise(w, [0, ...targets]);
  const losses = Array.from(scores, (p) => -Math.log(p));

  function draw() {
    const start = objective === "answer" ? prompt.length : 0;
    const shown = losses.slice(start);
    const total = shown.reduce((sum, value) => sum + value, 0);
    const mean = total / shown.length;
    const active = T({ tr: "Kayıpta", en: "In the loss" });
    const ignored = T({ tr: "Bağlam", en: "Context" });
    const tokens = targets.map((id) => (id === 0 ? T({ tr: "[SON]", en: "[END]" }) : showToken(tok.vocab[id])));
    body.replaceChildren(
      seg(
        [
          ["all", T({ tr: "Ön eğitim hedefi", en: "Pretraining objective" })],
          ["answer", T({ tr: "Sohbet hedefi", en: "Chat objective" })],
        ] as ["all" | "answer", string][],
        objective,
        T({ tr: "Kayıp kapsamı", en: "Loss scope" }),
        (picked) => {
          objective = picked;
          keepFocus(body, draw);
        },
      ),
      h(
        "ul",
        {
          class: "tf-tokens tf-architecture-pieces tf-loss-pieces",
          role: "list",
          "aria-label": T({ tr: "Eğitim hedefleri", en: "Training targets" }),
        },
        ...tokens.map((piece, i) =>
          h(
            "li",
            { class: i >= start ? "tf-tok selected" : "tf-tok prompt", "aria-label": `${piece} · ${i >= start ? active : ignored}` },
            h("span", { "aria-hidden": "true", text: i >= start ? "✓ " : "· " }),
            piece,
          ),
        ),
      ),
      h("p", {
        id: "tw-chat-loss-count",
        class: "rq-readout",
        role: "status",
        text: T({
          tr: `${int(shown.length)} / ${int(targets.length)} hedef kayıpta · Temel GPT ortalaması ${nf(total, 3)} ÷ ${int(shown.length)} ≈ ${nf(mean, 3)} nat/hedef`,
          en: `${int(shown.length)} / ${int(targets.length)} targets in the loss · base GPT mean ${nf(total, 3)} ÷ ${int(shown.length)} ≈ ${nf(mean, 3)} nats/target`,
        }),
      }),
      h(
        "details",
        {},
        h("summary", { text: T({ tr: "Hedefleri ve tek tek kayıplarını gör", en: "See each target and its loss" }) }),
        h(
          "div",
          { class: "yo-table-wrap" },
          h(
            "table",
            { class: "yo-table" },
            h(
              "thead",
              {},
              h(
                "tr",
                {},
                ...[
                  { tr: "Hedef token", en: "Target token" },
                  { tr: "Modelin kaybı (nat)", en: "Model loss (nats)" },
                  { tr: "Kapsam", en: "Scope" },
                ].map((entry) => h("th", { scope: "col", text: T(entry) })),
              ),
            ),
            h(
              "tbody",
              {},
              ...tokens.map((piece, i) =>
                h(
                  "tr",
                  {},
                  h("th", { scope: "row", text: piece }),
                  h("td", { text: nf(losses[i], 3) }),
                  h("td", { text: i >= start ? active : ignored }),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
  draw();

  const sources = h(
    "p",
    { class: "sub" },
    h("a", { href: "https://arxiv.org/abs/2203.02155", text: "InstructGPT (2022)" }),
    " · ",
    h("a", { href: "https://openai.com/index/chatgpt/", text: T({ tr: "ChatGPT'nin 2022 tanıtımı", en: "ChatGPT's 2022 introduction" }) }),
  );
  return h(
    "section",
    { class: "card eb-card", id: "tw-chat-training" },
    h("h2", { text: T({ tr: "Metni tamamlamaktan yanıt vermeye", en: "From continuing text to answering" }) }),
    h(
      "ol",
      { class: "tf-notes" },
      h("li", {
        text: T({
          tr: "Ön eğitim. GPT ham metni kaydırılmış girdi ve hedeflere dönüştürür. Her görünen önek bir sonraki token için bir eğitim örneği verir.",
          en: "Pretraining. GPT turns raw text into shifted inputs and targets. Every visible prefix gives a training example for the next token.",
        }),
      }),
      h("li", {
        text: T({
          tr: "Gözetimli ince ayar (SFT). Tabandaki ağırlıklardan başlanır. Soru girişte kalır. Kayıp yalnızca örnek cevabın token'ları ve cevabı kapatan işaret için hesaplanır. İleri geçiş ve nedensel dikkat aynı kalır.",
          en: "Supervised fine-tuning (SFT). Start from the base weights. The question stays in the input. Only the example answer tokens and its end marker contribute to the loss. The forward pass and causal attention stay the same.",
        }),
      }),
      h("li", {
        text: T({
          tr: "Tercih verisi. İnsanlar aynı soruya verilen cevapları sıralayabilir. InstructGPT ve 2022'de tanıtılan ChatGPT, gözetimli örneklerden sonra sıralamaları bir ödül modeli ve pekiştirmeli eğitim için de kullandı. Bu dersteki asistan, gözetimli ince ayar adımını gösteriyor.",
          en: "Preference data. People can rank answers to the same question. InstructGPT and the 2022 introduction of ChatGPT describe using rankings after supervised examples to train a reward model and refine the policy with reinforcement learning. This lesson's assistant demonstrates supervised fine-tuning.",
        }),
      }),
    ),
    h("h3", {
      text: T({
        tr: "Aynı soru-cevap dizisinde hangi hedefler kayba giriyor?",
        en: "Which targets contribute on the same question and answer?",
      }),
    }),
    h("p", {
      class: "sub",
      text: T({
        tr: "Aynı Temel GPT'nin ürettiği olasılıklar sabitken, hangi hedefleri kayba kattığınız ortalamayı değiştirir: örneğin soru token'larının kayıpları 1 ve 1, cevap token'larınınki 4 ve 4 olsaydı tüm dizinin ortalaması 2,5 çıkardı; oysa SFT soruyu maskeleyip yalnız cevap token'larını ortalar (4) — böylece gradyanlar soruyu tahmin etmek yerine cevabı iyileştirmeye gider.",
        en: "With the base GPT's probabilities fixed, choosing which targets enter the loss changes the average: if question tokens had losses of 1 and 1 while answer tokens had 4 and 4, averaging the whole sequence gives 2.5, whereas SFT masks the question and averages only the answer (4) — steering every gradient toward better answers rather than predicting the prompt.",
      }),
    }),
    h("p", { class: "tf-text", text: `Soru: ${QUESTION}\nCevap:\n${ANSWER}` }),
    body,
    h("p", {
      class: "sub",
      text: T({
        tr: "Bir sonraki adımda aynı soru ve aynı rol biçimiyle iki ağırlık kümesini karşılaştırın. Daha düşük cevap kaybı, referans cevaba daha çok olasılık verildiğini söyler. Yazılan cevabın doğruluğu ayrı bir kontroldür.",
        en: "Next, compare the two sets of weights on the same question and role format. Lower answer loss gives more probability to the reference answer. Check the generated answer for correctness separately.",
      }),
    }),
    h("a", {
      class: "btn small",
      href: "#",
      "data-go": "chat",
      text: T({ tr: "Sohbet sekmesini aç", en: "Open the Chat tab" }),
    }),
    sources,
  );
}
