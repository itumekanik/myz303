/**
 * Chapter 11, Math tab: five core mathematical foundations of modern RAG —
 * BM25 term saturation & length normalization, Hybrid Search via Reciprocal Rank Fusion (RRF),
 * Retrieval Metrics (Recall@k, Precision@k, MRR, NDCG@k), Bi-Encoder vs Cross-Encoder cost/accuracy,
 * and Context Budget + Evidence-First threshold/margin abstention rules.
 */
import { fmtNum, h } from "../../shared/core.js";
import { L } from "../../shared/i18n.js";
import { createLesson } from "../../shared/lesson.js";
import type { Text } from "../../shared/chapters.ts";
import { slider } from "../../shared/plots.ts";

const R = String.raw;
const nf = (v: number, d = 2) => fmtNum(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d) as string;
const texNum = (v: number, d = 2) => nf(v, d).replace(",", "{,}");
const T = (t: Text) => L(t) as string;
const eq = (tex: string) => h("div", { class: "m-eq", text: `\\(\\displaystyle ${tex}\\)` });
const why = (text: string) => h("p", { class: "m-why", text });
const out = () => h("div", { class: "m-widget-out" });

type State = Record<string, Record<string, number>>;

const WIDGETS: Record<string, (state: State) => HTMLElement> = {
  /** Interactive BM25 term-frequency saturation & document length normalization explorer. */
  bm25(state) {
    const s = (state.bm25 ??= { tf: 3, lenPct: 100, k1: 12, b: 75 });
    const box = out();
    const draw = () => {
      const k1 = s.k1 / 10;
      const b = s.b / 100;
      const dlRatio = s.lenPct / 100;
      const denom = s.tf + k1 * (1 - b + b * dlRatio);
      const bm25Tf = (s.tf * (k1 + 1)) / denom;
      const ceil = k1 + 1;
      box.replaceChildren(
        eq(
          T({
            tr: R`\mathrm{TF}_{\text{BM25}} = \frac{${s.tf}\cdot(${texNum(k1, 1)} + 1)}{${s.tf} + ${texNum(k1, 1)}\big(1 - ${texNum(b, 2)} + ${texNum(b, 2)}\cdot ${texNum(dlRatio, 2)}\big)} = ${texNum(bm25Tf, 3)} \qquad (\text{üst sınır } k_1+1 = ${texNum(ceil, 1)})`,
            en: R`\mathrm{TF}_{\text{BM25}} = \frac{${s.tf}\cdot(${texNum(k1, 1)} + 1)}{${s.tf} + ${texNum(k1, 1)}\big(1 - ${texNum(b, 2)} + ${texNum(b, 2)}\cdot ${texNum(dlRatio, 2)}\big)} = ${texNum(bm25Tf, 3)} \qquad (\text{upper bound } k_1+1 = ${texNum(ceil, 1)})`,
          }),
        ),
        why(
          T({
            tr: `Ham TF-IDF'te kelime ${s.tf} kez geçince puan doğrusal olarak ${s.tf}× artardı. BM25'te ise katkı ${nf(bm25Tf, 3)} değerinde doymaya yaklaşır ve hiçbir zaman k₁ + 1 = ${nf(ceil, 1)} sınırını geçemez. Belge ortalamanın ${nf(dlRatio, 2)}× uzunluğundaysa uzun belgeler b = ${nf(b, 2)} oranında dengelenir.`,
            en: `Raw TF-IDF scales linearly to ${s.tf}× when a term repeats ${s.tf} times. BM25 saturates at ${nf(bm25Tf, 3)} and can never exceed k₁ + 1 = ${nf(ceil, 1)}. A document ${nf(dlRatio, 2)}× the average length is normalized according to b = ${nf(b, 2)}.`,
          }),
        ),
      );
    };
    const mk = (label: string, key: string, min: number, max: number, step: number, format: (v: number) => string) =>
      slider(label, {
        min,
        max,
        step,
        value: s[key],
        format,
        onInput: (v) => {
          s[key] = v;
          draw();
        },
      });
    draw();
    return h(
      "div",
      { class: "m-widget" },
      h(
        "div",
        { class: "m-controls" },
        mk(T({ tr: "Terim sıklığı f(t, d)", en: "Term frequency f(t, d)" }), "tf", 1, 20, 1, String),
        mk(T({ tr: "Belge uzunluğu |d|/avgdl", en: "Doc length |d|/avgdl" }), "lenPct", 40, 250, 10, (v) => `${nf(v / 100, 1)}×`),
        mk(T({ tr: "Doygunluk k₁", en: "Saturation k₁" }), "k1", 5, 25, 1, (v) => nf(v / 10, 1)),
        mk(T({ tr: "Uzunluk cezası b", en: "Length norm b" }), "b", 0, 100, 5, (v) => nf(v / 100, 2)),
      ),
      box,
    );
  },

  /** Interactive Reciprocal Rank Fusion (RRF) combiner comparing balanced vs one-sided hits. */
  rrf(state) {
    const s = (state.rrf ??= { rLex: 2, rDense: 2, k0: 60 });
    const box = out();
    const draw = () => {
      const score = 1 / (s.k0 + s.rLex) + 1 / (s.k0 + s.rDense);
      const oneSided = 1 / (s.k0 + 1) + 1 / (s.k0 + 25);
      const wins = score > oneSided;
      box.replaceChildren(
        eq(
          T({
            tr: R`\mathrm{RRF}(d) = \frac{1}{${s.k0} + ${s.rLex}} + \frac{1}{${s.k0} + ${s.rDense}} = ${texNum(score, 4)} \qquad \text{(tek taraflı \#1 / \#25: } ${texNum(oneSided, 4)}\text{)}`,
            en: R`\mathrm{RRF}(d) = \frac{1}{${s.k0} + ${s.rLex}} + \frac{1}{${s.k0} + ${s.rDense}} = ${texNum(score, 4)} \qquad \text{(one-sided \#1 / \#25: } ${texNum(oneSided, 4)}\text{)}`,
          }),
        ),
        why(
          wins
            ? T({
                tr: `Her iki aramada dengeli üst sıralarda yer alan belge (${nf(score, 4)}), yalnızca tek aramada #1 olup diğerinde #25'e düşen belgeyi (${nf(oneSided, 4)}) geçer! Ham puan ölçeklerini eşitlemek gerekmez.`,
                en: `A passage ranked consistently well by both retrievers (${nf(score, 4)}) beats a one-sided #1 / #25 hit (${nf(oneSided, 4)}) without calibrating incompatible raw score scales.`,
              })
            : T({
                tr: `Mevcut sıralarda RRF puanı (${nf(score, 4)}), tek taraflı #1 / #25 belgesinin (${nf(oneSided, 4)}) gerisinde kaldı. İki aramadan biri de üst sıralara çıkarsa hibrit puan hızla yükselir.`,
                en: `At these ranks, RRF (${nf(score, 4)}) trails a #1 / #25 specialist (${nf(oneSided, 4)}). Improving either retriever's rank lifts the fused score.`,
              }),
        ),
      );
    };
    const mk = (label: string, key: string, min: number, max: number, step: number) =>
      slider(label, {
        min,
        max,
        step,
        value: s[key],
        format: (v) => `#${v}`,
        onInput: (v) => {
          s[key] = v;
          draw();
        },
      });
    draw();
    return h(
      "div",
      { class: "m-widget" },
      h(
        "div",
        { class: "m-controls" },
        mk(T({ tr: "BM25 sırası", en: "BM25 rank" }), "rLex", 1, 20, 1),
        mk(T({ tr: "BERT Bi-Encoder sırası", en: "BERT Bi-Encoder rank" }), "rDense", 1, 20, 1),
        slider(T({ tr: "Yumuşatma sabiti k₀", en: "Smoothing constant k₀" }), {
          min: 10,
          max: 100,
          step: 10,
          value: s.k0,
          format: String,
          onInput: (v) => {
            s.k0 = v;
            draw();
          },
        }),
      ),
      box,
    );
  },

  /** Interactive Retrieval Metrics calculator: Recall@k, Precision@k, MRR and NDCG@k. */
  metrics(state) {
    const s = (state.metrics ??= { goldRank: 2, k: 3 });
    const box = out();
    const draw = () => {
      const hit = s.goldRank <= s.k ? 1 : 0;
      const recall = hit;
      const prec = hit / s.k;
      const mrr = 1 / s.goldRank;
      const ndcg = hit ? 1 / Math.log2(s.goldRank + 1) : 0;
      box.replaceChildren(
        eq(
          R`\mathrm{Recall}@${s.k} = ${recall}, \quad \mathrm{Precision}@${s.k} = ${texNum(prec, 2)}, \quad \mathrm{MRR} = \frac{1}{${s.goldRank}} = ${texNum(mrr, 3)}, \quad \mathrm{NDCG}@${s.k} = ${texNum(ndcg, 3)}`,
        ),
        why(
          hit
            ? T({
                tr: `Tek doğru kanıt ${s.goldRank}. sırada ve k = ${s.k} içine girdi (Recall@${s.k} = 1). Sıra #1'den #${s.goldRank}'e düştükçe NDCG logaritmik olarak ${nf(ndcg, 3)}'e, MRR ise 1/${s.goldRank} = ${nf(mrr, 3)}'e iner.`,
                en: `The single gold passage sits at rank #${s.goldRank}, inside top-${s.k} (Recall@${s.k} = 1). Dropping from #1 to #${s.goldRank} lowers NDCG logarithmically to ${nf(ndcg, 3)} and MRR to 1/${s.goldRank} = ${nf(mrr, 3)}.`,
              })
            : T({
                tr: `Doğru kanıt ${s.goldRank}. sırada kaldı ama yalnızca ilk k = ${s.k} pasaj GPT'ye veriliyor → Recall@${s.k} = 0 ve NDCG@${s.k} = 0! Model bu bilgiyi hiç göremeyecek.`,
                en: `The gold passage landed at rank #${s.goldRank}, outside top-${s.k} → Recall@${s.k} = 0 and NDCG@${s.k} = 0! GPT will never see the evidence.`,
              }),
        ),
      );
    };
    const rSl = slider(T({ tr: "Doğru kanıtın sırası (r)", en: "Gold passage rank (r)" }), {
      min: 1,
      max: 8,
      step: 1,
      value: s.goldRank,
      format: (v) => `#${v}`,
      onInput: (v) => {
        s.goldRank = v;
        draw();
      },
    });
    const kSl = slider(T({ tr: "Getirme kesmesi (k)", en: "Retrieval cutoff (k)" }), {
      min: 1,
      max: 6,
      step: 1,
      value: s.k,
      format: (v) => `k = ${v}`,
      onInput: (v) => {
        s.k = v;
        draw();
      },
    });
    draw();
    return h("div", { class: "m-widget" }, h("div", { class: "m-controls" }, rSl, kSl), box);
  },

  /** Interactive Evidence-First Threshold + Margin Abstention calculator. */
  gates(state) {
    const s = (state.gates ??= { s1: 76, s2: 61, tau: 55, margin: 12 });
    const box = out();
    const draw = () => {
      const s1 = s.s1 / 100;
      const clamped = s.s2 > s.s1;
      const s2 = Math.min(s.s1, s.s2) / 100;
      const tau = s.tau / 100;
      const delta = s.margin / 100;
      const gap = s1 - s2;
      const passTau = s1 >= tau;
      const passDelta = gap >= delta;
      const verdict =
        passTau && passDelta
          ? T({ tr: "GEÇTİ → d* seçilir", en: "PASS → select d*" })
          : !passTau
            ? T({ tr: "ÇEKİMSER (eşik altı)", en: "ABSTAIN (below τ)" })
            : T({ tr: "ÇEKİMSER (marj yetersiz)", en: "ABSTAIN (margin < Δ)" });
      box.replaceChildren(
        eq(
          R`s_1 = ${texNum(s1, 2)} ${passTau ? R`\ge` : R`<`} \tau = ${texNum(tau, 2)}, \qquad s_1 - s_2 = ${texNum(s1, 2)} - ${texNum(s2, 2)} = ${texNum(gap, 2)} ${passDelta ? R`\ge` : R`<`} \Delta = ${texNum(delta, 2)} \;\Longrightarrow\; \text{${verdict}}`,
        ),
        why(
          passTau && passDelta
            ? T({
                tr: "En iyi cümle hem eşiği geçti hem de ikinci adaya net fark attı; GPT yalnızca bu doğrulanmış cümleye dayanarak cevap yazar.",
                en: "The top sentence cleared both the confidence threshold and the runner-up margin; GPT answers strictly from this selected sentence.",
              })
            : T({
                tr: `${clamped ? `Not: s₂ ≤ s₁ olduğundan etkin s₂ = ${nf(s2, 2)} alındı. ` : ""}İki kapıdan en az biri kapanınca sistem uydurma riske girmeden çekimser kalır. Özellikle çelişen iki kayıt yakın puan aldığında marj kapısı (s₁ − s₂ ≥ Δ) hatalı tahmini durdurur.`,
                en: `${clamped ? `Note: because s₂ ≤ s₁, effective s₂ is clamped to ${nf(s2, 2)}. ` : ""}When either gate fails, the system abstains rather than guessing. The margin gate (s₁ − s₂ ≥ Δ) specifically blocks guessing when two competing records tie closely.`,
              }),
        ),
      );
    };
    const mk = (label: string, key: string, min: number, max: number) =>
      slider(label, {
        min,
        max,
        step: 2,
        value: s[key],
        format: (v) => nf(v / 100, 2),
        onInput: (v) => {
          s[key] = v;
          draw();
        },
      });
    draw();
    return h(
      "div",
      { class: "m-widget" },
      h(
        "div",
        { class: "m-controls" },
        mk(T({ tr: "1. aday puanı s₁", en: "Top score s₁" }), "s1", 30, 96),
        mk(T({ tr: "2. aday puanı s₂", en: "Runner-up s₂" }), "s2", 10, 90),
        mk(T({ tr: "Eşik τ", en: "Threshold τ" }), "tau", 30, 90),
        mk(T({ tr: "En küçük fark Δ", en: "Min margin Δ" }), "margin", 0, 30),
      ),
      box,
    );
  },
};

const SECTIONS = [
  {
    id: "rrm-bm25",
    title: { tr: "TF-IDF'ten BM25'e: doygunluk ve uzunluk normalizasyonu", en: "From TF-IDF to BM25: saturation & length normalization" },
    blocks: [
      {
        p: {
          tr: R`Klasik [[tf-idf|TF-IDF]] bir terimin belgede 10 kez geçmesini 1 kez geçmesinden tam 10 kat daha değerli sayar ve uzun raporları haksız biçimde öne çıkarabilir. Modern arama motorlarının kelime tabanı olan <b>BM25</b> (Robertson & Zaragoza, 2009), iki hiperparametreyle bu iki kusuru çözer: <b>\(k_1 \in [1{,}2,\ 2{,}0]\)</b> terim tekrarına tavan (doygunluk) koyar, <b>\(b \approx 0{,}75\)</b> ise belge uzunluğu \(|d|\)'yi ortalama uzunluk \(\mathrm{avgdl}\)'ye göre dengeler.`,
          en: R`Classical [[tf-idf|TF-IDF]] rewards 10 repetitions linearly as 10× better than 1 and can bias toward long reports. <b>BM25</b> (Robertson & Zaragoza, 2009) fixes both flaws with two knobs: <b>\(k_1 \in [1.2,\ 2.0]\)</b> saturates repeated counts, while <b>\(b \approx 0.75\)</b> normalizes document length \(|d|\) against the corpus mean \(\mathrm{avgdl}\).`,
        },
      },
      {
        eq: {
          tr: R`\mathrm{BM25}(q, d) = \sum_{t \in q} \mathrm{IDF}(t)\,\frac{f(t, d)\,(k_1 + 1)}{f(t, d) + k_1\!\left(1 - b + b\,\dfrac{|d|}{\mathrm{avgdl}}\right)}, \qquad \mathrm{IDF}(t) = \ln\!\left(\frac{N - n_t + 0{,}5}{n_t + 0{,}5} + 1\right)`,
          en: R`\mathrm{BM25}(q, d) = \sum_{t \in q} \mathrm{IDF}(t)\,\frac{f(t, d)\,(k_1 + 1)}{f(t, d) + k_1\!\left(1 - b + b\,\dfrac{|d|}{\mathrm{avgdl}}\right)}, \qquad \mathrm{IDF}(t) = \ln\!\left(\frac{N - n_t + 0.5}{n_t + 0.5} + 1\right)`,
        },
      },
      { widget: "bm25" },
      {
        links: [
          { tab: "theory", section: "rr-search" },
          { tab: "code", section: "rrc-hybrid" },
        ],
      },
    ],
  },
  {
    id: "rrm-rrf",
    title: { tr: "Hibrit arama ve RRF (Reciprocal Rank Fusion)", en: "Hybrid search & Reciprocal Rank Fusion (RRF)" },
    blocks: [
      {
        p: {
          tr: R`BM25 puanları sınırsız pozitif sayılar (ör. 14,8), BERT Bi-Encoder kosinüs puanları ise \([-1, 1]\) aralığındadır; iki ham puanı doğrudan toplamak ölçek dengesizliği yaratır. <b>RRF</b> (Cormack ve ark., 2009) ham puanları tamamen bırakıp yalnızca her sıralayıcıdaki <b>sıra numarasını</b> (\(\mathrm{rank}_r(d) \in \{1, 2, \dots\}\)) birleştirir:`,
          en: R`BM25 outputs unbounded positive scores (e.g. 14.8), whereas BERT Bi-Encoder cosine similarities lie in \([-1, 1]\); adding raw scores directly breaks calibration. <b>RRF</b> (Cormack et al., 2009) discards raw scales and fuses only each retriever's <b>rank position</b> (\(\mathrm{rank}_r(d) \in \{1, 2, \dots\}\)):`,
        },
      },
      {
        eq: {
          tr: R`\mathrm{RRF}(d) = \sum_{r \in \{\text{BM25},\,\text{Yoğun}\}} \frac{1}{k_0 + \mathrm{rank}_r(d)} \qquad (\text{standart } k_0 = 60)`,
          en: R`\mathrm{RRF}(d) = \sum_{r \in \{\text{BM25},\,\text{Dense}\}} \frac{1}{k_0 + \mathrm{rank}_r(d)} \qquad (\text{standard } k_0 = 60)`,
        },
      },
      { widget: "rrf" },
      {
        links: [
          { tab: "theory", section: "rr-search" },
          { tab: "code", section: "rrc-hybrid" },
        ],
      },
    ],
  },
  {
    id: "rrm-metrics",
    title: { tr: "Arama metrikleri: Recall@k, Precision@k, MRR ve NDCG@k", en: "Retrieval metrics: Recall@k, Precision@k, MRR & NDCG@k" },
    blocks: [
      {
        p: {
          tr: R`RAG boru hattında üretici GPT'yi değerlendirmeden önce arama katmanını ayrı ölçmek zorunludur (4 aşamalı hata merdiveninin 2. basamağı). <b>Recall@k</b> doğru kanıtın ilk \(k\) içine girip girmediğini (ikili kapsama), <b>MRR</b> ilk doğru sonucun ne kadar tepede olduğunu, <b>NDCG@k</b> ise dereceli ilgi düzeylerini logaritmik konum indirimiyle ölçer:`,
          en: R`Before judging the GPT generator, measure the retrieval layer on its own (Stage 2 of the failure ladder). <b>Recall@k</b> tracks whether relevant evidence entered top-\(k\), <b>MRR</b> measures how high the first hit landed, and <b>NDCG@k</b> scores graded relevance with logarithmic rank discounting:`,
        },
      },
      {
        eq: {
          tr: R`\begin{aligned}
\mathrm{Recall}@k &= \frac{|\text{ilk }k\text{ içindeki ilgili}|}{|\text{tüm ilgili}|}, \qquad \mathrm{MRR} = \frac{1}{|Q|}\sum_{q=1}^{|Q|}\frac{1}{\mathrm{rank}_q} \\
\mathrm{DCG}@k &= \sum_{i=1}^{k}\frac{2^{\mathrm{rel}_i} - 1}{\log_2(i + 1)}, \qquad \mathrm{NDCG}@k = \frac{\mathrm{DCG}@k}{\mathrm{IDCG}@k}
\end{aligned}`,
          en: R`\begin{aligned}
\mathrm{Recall}@k &= \frac{|\text{relevant in top }k|}{|\text{all relevant}|}, \qquad \mathrm{MRR} = \frac{1}{|Q|}\sum_{q=1}^{|Q|}\frac{1}{\mathrm{rank}_q} \\
\mathrm{DCG}@k &= \sum_{i=1}^{k}\frac{2^{\mathrm{rel}_i} - 1}{\log_2(i + 1)}, \qquad \mathrm{NDCG}@k = \frac{\mathrm{DCG}@k}{\mathrm{IDCG}@k}
\end{aligned}`,
        },
      },
      { widget: "metrics" },
      {
        links: [
          { tab: "theory", section: "rr-why-rag" },
          { tab: "play", section: "rr-benchmarks" },
        ],
      },
    ],
  },
  {
    id: "rrm-rerank",
    title: { tr: "Bi-Encoder vs Cross-Encoder: maliyet ve doğruluk dengesi", en: "Bi-Encoder vs Cross-Encoder: cost & accuracy trade-off" },
    blocks: [
      {
        p: {
          tr: R`Bölüm 10'daki BERT kodlayıcısı RAG'de iki farklı biçimde kullanılır. <b>Bi-Encoder</b> soruyu ve \(N\) pasajı bağımsız kodlayıp vektörleri önceden indeksler — sorgu zamanı maliyeti HNSW gibi bir <b>ANN</b> indeksiyle \(O(\log N)\)'dir, fakat soru ile pasaj token'ları arasında çapraz dikkat kurulmaz. <b>Cross-Encoder</b> ise <code>[CLS] soru [SEP] pasaj [SEP]</code> çiftini birlikte okuyup tam \(O(L^2)\) çift yönlü dikkat uygular; çok daha keskindir ama 1 milyon belgede çalıştırılamaz. Bu yüzden üretim sistemleri <b>iki aşamalı</b> çalışır:`,
          en: R`Chapter 10's BERT encoder serves two distinct roles in RAG. A <b>Bi-Encoder</b> embeds queries and \(N\) passages separately so vectors are pre-indexed — online search takes \(O(\log N)\) with an HNSW <b>ANN</b> index, but tokens never cross-attend between query and passage. A <b>Cross-Encoder</b> encodes <code>[CLS] query [SEP] passage [SEP]</code> jointly with full \(O(L^2)\) attention — far sharper, yet impossible over 1M passages. Production pipelines therefore use <b>two stages</b>:`,
        },
      },
      {
        table: {
          head: [
            { tr: "Aşama", en: "Stage" },
            { tr: "Mimari", en: "Architecture" },
            { tr: "Aday sayısı", en: "Candidates" },
            { tr: "Sorgu maliyeti", en: "Online cost" },
          ],
          rows: [
            [
              { tr: "1. Aday getirme", en: "1. First-stage retrieval" },
              { tr: "BM25 + BERT Bi-Encoder + RRF", en: "BM25 + BERT Bi-Encoder + RRF" },
              { tr: "N = 10⁶ → K = 50", en: "N = 10⁶ → K = 50" },
              { tr: "O(log N) · < 10 ms", en: "O(log N) · < 10 ms" },
            ],
            [
              { tr: "2. Yeniden sıralama", en: "2. Reranking" },
              { tr: "BERT Cross-Encoder", en: "BERT Cross-Encoder" },
              { tr: "K = 50 → k = 3", en: "K = 50 → k = 3" },
              { tr: "O(K · L²) · ~40 ms", en: "O(K · L²) · ~40 ms" },
            ],
            [
              { tr: "3. Cevap üretimi", en: "3. Generation" },
              { tr: "GPT (Decoder-only)", en: "GPT (Decoder-only)" },
              { tr: "k = 3 pasaj → yanıt", en: "k = 3 passages → reply" },
              { tr: "Prefill + KV-Cache Decode", en: "Prefill + KV-Cache Decode" },
            ],
          ],
        },
      },
      {
        links: [
          { chapter: "bert", tab: "code", section: "btc-sbert" },
          { tab: "theory", section: "rr-search" },
        ],
      },
    ],
  },
  {
    id: "rrm-gates",
    title: { tr: "Bağlam bütçesi ve eşik + marj çekimserlik kuralı", en: "Context budget & threshold + margin abstention rule" },
    blocks: [
      {
        p: {
          tr: R`İlk \(k\) pasaj bulunduktan sonra iki kesin eşitsizlik karar verir: <b>(1)</b> pencereye kaç pasajın kırpılmadan sığacağını belirleyen <b>bağlam bütçesi</b>, ve <b>(2)</b> seçilen en iyi cümlenin hem güven eşiğini (\(\tau\)) hem de ikinci adayla aradaki en küçük farkı (\(\Delta\)) geçip geçmediğini denetleyen <b>çekimserlik kuralı</b>:`,
          en: R`After fetching top-\(k\) passages, two explicit inequalities govern reliability: <b>(1)</b> the <b>context budget</b> limiting how many whole passages fit alongside the reply reserve, and <b>(2)</b> the <b>abstention rule</b> requiring the top sentence to clear both a score threshold (\(\tau\)) and a minimum lead (\(\Delta\)) over the runner-up:`,
        },
      },
      {
        eq: {
          tr: R`1 + |q| + \sum_{i=1}^{m} |p_i| + R_{\text{yanıt}} \le W_{\text{bağlam}}, \qquad \mathrm{seç}(d^*) \iff \big(s_1 \ge \tau\big) \;\land\; \big(s_1 - s_2 \ge \Delta\big)`,
          en: R`1 + |q| + \sum_{i=1}^{m} |p_i| + R_{\text{reply}} \le W_{\text{ctx}}, \qquad \mathrm{select}(d^*) \iff \big(s_1 \ge \tau\big) \;\land\; \big(s_1 - s_2 \ge \Delta\big)`,
        },
      },
      { widget: "gates" },
      {
        links: [
          { tab: "theory", section: "rr-grounding" },
          { tab: "code", section: "rrc-budget" },
        ],
      },
    ],
  },
];

createLesson({
  tab: "math",
  main: "#rrm-main",
  toc: "#rrm-toc",
  sections: SECTIONS,
  widgets: WIDGETS,
  kicker: { tr: "Kısım", en: "Section" },
});
