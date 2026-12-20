/**
 * Chapter 10, Theory tab: dedicated deep-dive into BERT — morphing the 2017
 * "Attention Is All You Need" diagram into a Bidirectional Encoder, explaining MLM (80/10/10),
 * 3-part embeddings, downstream task heads, and bridging directly into RAG dense retrieval.
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { bertSurgeryDemo } from "./architecture-surgery.ts";
import { T } from "./page.ts";
import { bertLoopDemo, bidirectionalDemo, finetuneHeadsDemo, mlmCorruptDemo, segmentDemo } from "./theory-demos.ts";

const R = String.raw;
const { html, formula, sectionCard, nextChapterCard } = KIT as {
  html: (tag: string, attrs: object, content: Text) => HTMLElement;
  formula: (tex: string) => HTMLElement;
  sectionCard: (id: string, num: number, title: Text, paragraphs: (Node | null)[], demo: Node, mathSection?: string | null) => HTMLElement;
  nextChapterCard: () => HTMLElement | null;
};

interface Section {
  h: Text;
  p: Text[];
  model: Text;
}

const INTRO = {
  h: { tr: "BERT: Çift yönlü Kodlayıcı ve maskeli dil modeli", en: "BERT: The bidirectional Encoder and masked language model" },
  p: [
    {
      tr: R`9. bölümde [[gpt|GPT]]'nin 2017 <i>Attention Is All You Need</i> çiziminden sağdaki <b>Kod Çözücü</b> kulesini seçip soldan sağa sonraki token'ı tahmin ettiğini gördük. Aynı yıl (2018) [[bert|<b>BERT</b>]] (<i>Bidirectional Encoder Representations from Transformers</i>) tamamlayıcı olan karşıt yolu seçti: sağdaki Kod Çözücüyü çıkardı ve soldaki <b>çift yönlü Kodlayıcı</b> (Encoder) kulesini merkeze aldı.`,
      en: R`In Chapter 9, [[gpt|GPT]] kept the right <b>Decoder</b> tower from 2017's <i>Attention Is All You Need</i> to predict the next token left-to-right. That same year (2018), [[bert|<b>BERT</b>]] (<i>Bidirectional Encoder Representations from Transformers</i>) took the exact complementary cut: it dropped the Decoder and centered on the left <b>bidirectional Encoder</b> tower.`,
    },
    {
      tr: R`Neden? Çünkü bir cümleyi <i>derinlemesine anlamak</i> — sınıflandırmak, içinden kesin bir ölçüm çıkarmak ya da belgeler arasında anlamsal arama yapmak — için bir kelimenin hem <b>soluna</b> hem <b>sağına</b> aynı anda bakmak gerekir. 7. bölümde tek bir dikkat katmanıyla basit <code>[MASK]</code> boşluk doldurma göreviyle tanışmıştık; burada bu fikri çok katmanlı derin çift yönlü Kodlayıcıya ve <b>80/10/10</b> maskeleme kuralına yükseltip <a href="#" data-go="train">Canlı MLM Stüdyosunda</a> gerçek bir mini-BERT eğitiyoruz.`,
      en: R`Why? Deep language understanding — classification, extracting exact measurements, or semantic document search — needs every token to read both its <b>left</b> and <b>right</b> context simultaneously. Chapter 7 introduced simple <code>[MASK]</code> fill-in-the-blank with one attention layer; here we elevate that idea to a deep stacked bidirectional Encoder with the <b>80/10/10</b> masking rule and train a real mini-BERT live in the <a href="#" data-go="train">MLM Training Studio</a>.`,
    },
  ],
  compare: {
    title: { tr: "GPT (Bölüm 9) vs BERT (bu bölüm)", en: "GPT (Chapter 9) vs BERT (this chapter)" },
    head: [
      { tr: "Özellik", en: "Property" },
      { tr: "GPT (Decoder-Only)", en: "GPT (Decoder-Only)" },
      { tr: "BERT (Encoder-Only)", en: "BERT (Encoder-Only)" },
    ],
    rows: [
      [
        { tr: "Korunan kule", en: "Tower kept" },
        { tr: "Sağ: Kod Çözücü (Decoder)", en: "Right: Decoder" },
        { tr: "Sol: Kodlayıcı (Encoder)", en: "Left: Encoder" },
      ],
      [
        { tr: "Dikkat maskesi", en: "Attention mask" },
        { tr: "Nedensel alt üçgen (j ≤ t)", en: "Causal lower triangle (j ≤ t)" },
        { tr: "Maskesiz tam T × T (sol + sağ)", en: "Unmasked full T × T (left + right)" },
      ],
      [
        { tr: "Ön eğitim hedefi", en: "Pretraining objective" },
        { tr: "Sonraki token (tüm konumlarda kayıp)", en: "Next token (loss at every token)" },
        { tr: "MLM (%15 seçili konumda kayıp) + NSP", en: "MLM (loss on 15% masked) + NSP" },
      ],
      [
        { tr: "Giriş gömmesi", en: "Input embedding" },
        { tr: "Token E + Konum P", en: "Token E + Position P" },
        { tr: "Token E + Segment S + Konum P", en: "Token E + Segment S + Position P" },
      ],
      [
        { tr: "En güçlü alan", en: "Sweet spot" },
        { tr: "Metin üretme, sohbet, kod yazma", en: "Text generation, chat, coding" },
        { tr: "Anlama, sınıflandırma, NER, QA, RAG arama", en: "Understanding, NER, QA, RAG search" },
      ],
    ] as Text[][],
  },
};

const S: Record<string, Section> = {
  surgery: {
    h: { tr: "Attention Is All You Need'den BERT'e mimari dönüşüm", en: "Architectural morph: Attention Is All You Need → BERT" },
    p: [
      {
        tr: R`Bölüm 9'da 2017 Transformer çiziminin sol kulesini (Kodlayıcı) kesip atmıştık. Şimdi aynı makalenin şekline geri dönüp <b>tam simetrik kesimi</b> yapıyoruz: sağdaki Kod Çözücü kulesini ve Çapraz Dikkat köprüsünü çıkarıyoruz!`,
        en: R`In Chapter 9 we removed the left Encoder tower from the 2017 Transformer diagram. Now we return to the exact same blueprint and make the <b>mirror-image cut</b>: removing the right Decoder tower and Cross-Attention bridge!`,
      },
      {
        tr: R`Geriye kalan saf <b>Kodlayıcı (Encoder)</b> bloğunda nedensel maske yoktur — her token aynı katmanda cümlenin tamamına bakar. BERT bu gövdeye üç önemli ekleme yapar: <b>(1)</b> cümle başı <code>[CLS]</code> ve ayraç <code>[SEP]</code> özel token'ları; <b>(2)</b> Token + Segment + Öğrenilen Konum üçlü gömmesi; <b>(3)</b> ReLU yerine [[gelu|GELU]] ve yalnızca gizlenen <code>[MASK]</code> konumlarında çalışan ağırlık bağlı MLM başlığı.`,
        en: R`The surviving <b>Encoder</b> block has no causal mask — every token attends across the full sequence at every layer. BERT adds three signature upgrades: <b>(1)</b> special <code>[CLS]</code> and <code>[SEP]</code> markers; <b>(2)</b> summed Token + Segment + Learned Position embeddings; <b>(3)</b> [[gelu|GELU]] activations plus a weight-tied MLM head over masked positions.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda <b>▶ Dönüşümü oynat</b> düğmesine basıp GPT ile BERT'in aynı 2017 çiziminin iki yarısı olduğunu görsel olarak karşılaştırın. <em>Stüdyo şeffaflık notu:</em> Orijinal 2018 BERT Post-LN, iki segment ve 4d FFN kullanır; tarayıcıdaki canlı mini-BERT stüdyosu ise saniyeler içinde kararlı yakınsama için Pre-LN, tek segment ve 2d FFN sadeleştirmesiyle çalışır.`,
      en: R`<strong>Try it now:</strong> press <b>▶ Play morph</b> on the right and see visually how GPT and BERT are opposite halves of the same 2017 diagram. <em>Studio transparency note:</em> original 2018 BERT used Post-LN, two segments and a 4d FFN; our live browser mini-BERT studio simplifies to Pre-LN, single-segment input and a 2d FFN for fast, stable in-browser convergence.`,
    },
  },
  bidir: {
    h: { tr: "Çift yönlü tam dikkat (T × T) neden fark yaratır?", en: "Why full bidirectional attention (T × T) matters" },
    p: [
      {
        tr: R`Şu iki inşaat cümlesine bakın: <i>“yapı <b>[MASK]</b> yüküne dayanır”</i> ve <i>“yapı <b>[MASK]</b> suyuna dayanır”</i>. Boşluğun solundaki kelimeler iki cümlede <b>bire bir aynıdır</b> (“yapı”). Yalnızca sola bakan nedensel bir model bu boşluğu çözemez — cevabı belirleyen ipucu boşluğun <b>sağındadır</b> (“yüküne” → deprem, “suyuna” → yeraltı).`,
        en: R`Compare two sentences: <i>“frame resists <b>[MASK]</b> load safely”</i> vs <i>“frame resists <b>[MASK]</b> water safely”</i>. Every word to the left of the blank is <b>identical</b>. A left-only causal model cannot resolve it — the decisive clue sits to the <b>right</b> (“load” → seismic, “water” → ground).`,
      },
      {
        tr: R`BERT'te nedensel maske olmadığı için dikkat matrisinin tüm \(T^2\) hücresi açıktır: her katmanda <code>[MASK]</code> vektörü hem sol hem sağ komşuların \(K, V\) temsillerini doğrudan harmanlar. Üstelik sonraki bloklarda bu çift yönlü bilgi cümlenin her köşesinden tekrar tekrar birbirine akar (derin çift yönlülük).`,
        en: R`Without a causal mask, all \(T^2\) cells of BERT's attention matrix stay open: at every layer, <code>[MASK]</code> mixes \(K, V\) from both left and right neighbours directly. Stacking blocks lets bidirectional context flow repeatedly across the entire sentence.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda BERT ile GPT arasında geçiş yapın ve Cümle A / B'de sağdaki ipucunun nasıl görünür veya −∞ ile kapalı olduğunu inceleyin.`,
      en: R`<strong>Try it now:</strong> switch between BERT and GPT on the right and toggle Sentences A and B to see how −∞ hides the right-hand clue in GPT.`,
    },
  },
  mlm: {
    h: { tr: "Maskeli Dil Modelleme (MLM) ve 80 / 10 / 10 kuralı", en: "Masked Language Modeling (MLM) & the 80 / 10 / 10 rule" },
    p: [
      {
        tr: R`7. bölümdeki tek katmanlı dikkat deneyinde gizlenen kelimeleri hep <code>[MASK]</code> yapmıştık. Çift yönlü çok katmanlı bir ağda da GPT gibi "sonraki kelimeyi tahmin et" diyemeyiz — çünkü \(t+1\). kelime zaten sağ bağlamda açıkça görünür ve model kendi cevabını hileyle kopyalar! BERT'in çözümü <b>Maskeli Dil Modelleme (MLM)</b>dir: cümledeki token'ların rastgele <b>%15</b>'ini seç, boz ve kaybı <b>yalnızca o %15 konumda</b> hesapla.`,
        en: R`In Chapter 7's single-layer attention experiment every hidden word became <code>[MASK]</code>. In a deep bidirectional network we likewise cannot train with GPT's next-token objective — token \(t+1\) is already visible to the right, so the model would trivially copy the answer! BERT's solution is <b>Masked Language Modeling (MLM)</b>: pick a random <b>15%</b> of tokens, corrupt them, and compute loss <b>only on those 15% positions</b>.`,
      },
      {
        tr: R`Peki seçilen %15'in hepsini <code>[MASK]</code> yapsak ne olur? Ön eğitimde model yalnızca <code>[MASK]</code> gördüğü konumları ciddiye alır, oysa ince ayarda (sınıflandırma, QA, arama) metinde hiç <code>[MASK]</code> yoktur! Bu uyumsuzluğu çözmek için BERT <b>80 / 10 / 10 kuralını</b> uygular: seçilen konumların %80'i <code>[MASK]</code> olur, %10'u rastgele başka bir kelimeyle değiştirilir, %10'una hiç dokunulmaz — böylece model <i>her kelimenin</i> doğruluğunu bağlamdan sınamak zorunda kalır.`,
        en: R`Why not turn all 15% into <code>[MASK]</code>? During downstream fine-tuning, <code>[MASK]</code> never appears in real text! To prevent this train/test mismatch, BERT applies the <b>80 / 10 / 10 rule</b>: 80% become <code>[MASK]</code>, 10% become a random word, and 10% stay unchanged — forcing BERT to build rich contextual vectors for <i>every</i> token.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda <b>🎲 Yeni maskeleme örneği</b> düğmesine birkaç kez basın; mor, turuncu ve yeşil konumların nasıl kayba girdiğini, diğer kelimelerin ise kayıp ağırlığı 0 aldığını görün.`,
      en: R`<strong>Try it now:</strong> click <b>🎲 Roll new mask sample</b> several times to watch purple, orange and green slots enter the loss while all other tokens get loss weight 0.`,
    },
  },
  pipeline: {
    h: { tr: "BERT MLM eğitiminin 6 animasyonlu aşaması", en: "The 6 animated phases of BERT MLM training" },
    p: [
      {
        tr: R`BERT eğitim adımı GPT'nin 6 fazlı döngüsüne çok benzer, ama iki kritik farkla: <b>(1)</b> Faz 2'de dikkat matrisi alt üçgen değil <b>tam \(T \times T\)</b> olduğundan <code>[MASK]</code> sağdan da bilgi çeker; <b>(2)</b> Faz 4'te kayıp dizideki tüm konumlarda değil <b>yalnızca seçilen maskeli küme \(\mathcal{M}\) üzerinde</b> ortalanır.`,
        en: R`A BERT MLM step mirrors GPT's 6-phase loop with two vital differences: <b>(1)</b> in Phase 2, attention is <b>full \(T \times T\)</b> so <code>[MASK]</code> pulls evidence from the right as well as the left; <b>(2)</b> in Phase 4, cross-entropy averages strictly over the masked subset \(\mathcal{M}\).`,
      },
      {
        tr: R`Faz 5'te harika bir şey olur: kayıp yalnızca <code>[MASK]</code> konumunda hesaplanmış olsa bile, geri yayılım çift yönlü dikkat ağırlıkları üzerinden <b>hem soldaki hem sağdaki komşu kelimelerin</b> anahtar, değer ve gömme ağırlıklarını günceller! Böylece tüm sözlük ve tüm bloklar birlikte öğrenir.`,
        en: R`Something remarkable happens in Phase 5: even though loss exists only at <code>[MASK]</code>, backpropagation travels through the bidirectional attention weights into <b>both left and right neighbour tokens</b>, updating embeddings and projection matrices across the entire stack!`,
      },
    ],
    model: {
      tr: R`<strong>Canlı ağ üzerinde görün:</strong> Sağdaki 6 fazı oynattıktan sonra <a href="#" data-go="train">Eğitim Stüdyosu</a>'nda gerçek çift yönlü mini-BERT'i canlı eğitip sağ bağlamı kapatma deneyini yapın!`,
      en: R`<strong>Watch it live:</strong> after stepping through the 6 phases, open the <a href="#" data-go="train">Training Studio</a> to train the real bidirectional mini-BERT and test toggling right context off!`,
    },
  },
  segments: {
    h: { tr: "[CLS], [SEP], Segment gömmeleri ve NSP → RoBERTa", en: "[CLS], [SEP], Segment embeddings & NSP → RoBERTa" },
    p: [
      {
        tr: R`Soru–cevap veya iki cümle arasındaki mantıksal ilişkiyi çözmek için BERT tek dizide iki segment alabilir: <code>[CLS] Cümle A [SEP] Cümle B [SEP]</code>. Her token'ın giriş vektörü üç tablonun toplamıdır: <b>Token gömmesi \(E\)</b> + <b>Segment gömmesi (\(S_A\) veya \(S_B\))</b> + <b>Konum gömmesi \(P\)</b>. Ayrıca BERT, GPT'nin boşluk önekli BPE'sinden (<code>▁kiriş</code>) farklı olarak <b>WordPiece</b> alt-kelime bölücüsü kullanır: kelimenin devam parçaları <code>##</code> önekiyle işaretlenir (ör. <code>kiriş</code> + <code>##ler</code> + <code>##de</code>).`,
        en: R`For question answering or sentence-pair tasks, BERT packs two segments into one input: <code>[CLS] Sentence A [SEP] Sentence B [SEP]</code>. Each token starts as the sum of three learned tables: <b>Token \(E\)</b> + <b>Segment (\(S_A\) or \(S_B\))</b> + <b>Position \(P\)</b>. Unlike GPT's space-prefixed BPE (<code>▁kiriş</code>), BERT uses <b>WordPiece</b> subwords that mark continuation pieces with <code>##</code> (e.g., <code>kiriş</code> + <code>##ler</code> + <code>##de</code>).`,
      },
      {
        tr: R`2018'deki orijinal BERT, MLM'nin yanında bir de <b>Sonraki Cümle Tahmini (NSP)</b> eğitmişti: B cümlesi gerçekten A'nın devamı mı (IsNext) yoksa rastgele başka bir belgeden mi (NotNext)? 2019'da <b>RoBERTa</b> önemli bir deneyle şunu kanıtladı: NSP beklenenden kolay bir konu eşleştirmesine dönüşüyordu — NSP'yi kaldırıp her epoch'ta <b>dinamik maskeleme</b> ve daha büyük batch kullanmak BERT'i belirgin biçimde güçlendirdi.`,
        en: R`Original BERT (2018) paired MLM with <b>Next Sentence Prediction (NSP)</b>: did B really follow A (IsNext) or come from a random document (NotNext)? In 2019, <b>RoBERTa</b> showed NSP acted mostly as an easy topic check — removing NSP and switching to <b>dynamic masking</b> over full documents significantly boosted accuracy.`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda IsNext ile NotNext arasında geçiş yapın ve 3 parçalı gömme tablosunun iki cümleyi nasıl ayırdığını inceleyin.`,
      en: R`<strong>Try it now:</strong> toggle IsNext vs NotNext on the right and inspect how the 3-row embedding table separates Segment A and Segment B.`,
    },
  },
  finetune: {
    h: { tr: "Tek BERT gövdesi, 4 görev başlığı — ve RAG köprüsü", en: "One BERT backbone, 4 task heads — and the bridge to RAG" },
    p: [
      {
        tr: R`BERT'in asıl gücü "bir kez pahalı ön eğitim, her görev için ucuz ince ayar" ilkesidir. Aynı ön eğitimli Kodlayıcı gövdesinin üstüne yalnızca birkaç bin parametrelik hafif bir görev başlığı eklenir: <code>[CLS]</code> vektörüyle sınıflandırma, her token çıktısıyla varlık tanıma (NER), iki doğrusal puanlayıcıyla pasaj içinden kesin cevap kesiti bulma (Extractive QA).`,
        en: R`BERT's breakthrough was "pretrain once, fine-tune cheaply for any task." Attaching a tiny linear head on top of the same pretrained Encoder handles classification (from <code>[CLS]</code>), token tagging / NER (from every token), and extractive QA (predicting start/end span pointers inside a source passage).`,
      },
      {
        tr: R`Ve işte <b>Bölüm 11 (RAG)</b> ile altın köprü: çift yönlü Kodlayıcılar (Sentence-BERT, E5, BGE) bir sorunun ve her belge pasajının tüm kelimelerini iki yandan okuyup yoğun bir <b>anlamsal arama vektörüne</b> dönüştürür. Böylece GPT (üretici, Bölüm 9) ile BERT-tabanlı Kodlayıcı (arayıcı, Bölüm 10) modern RAG sistemlerinde el ele çalışır!`,
        en: R`And here is the golden bridge to <b>Chapter 11 (RAG)</b>: bidirectional Encoders (Sentence-BERT, E5, BGE) read every query and document passage from both sides to produce dense <b>semantic retrieval vectors</b>. In modern RAG systems, BERT-style Encoders (retrieval) and GPT-style Decoders (generation) work hand in hand!`,
      },
    ],
    model: {
      tr: R`<strong>Şimdi deneyin:</strong> Sağda 4 görev başlığı arasında geçiş yapın; özellikle <b>RAG Anlamsal Arama</b> sekmesinin bir sonraki bölümle nasıl birleştiğine bakın.`,
      en: R`<strong>Try it now:</strong> switch across all 4 task heads on the right and see how <b>RAG Dense Search</b> connects directly to the final chapter.`,
    },
  },
};

const ORDER: [string, Section, Record<number, string | Text>, () => HTMLElement][] = [
  ["bt-surgery", S.surgery, {}, bertSurgeryDemo],
  [
    "bt-bidir",
    S.bidir,
    {
      1: {
        tr: R`\mathrm{BiAttn}(X) = \mathrm{softmax}\!\left(\frac{Q K^{\top}}{\sqrt{d_h}}\right) V \qquad (\text{tüm }(i,j)\text{ açık})`,
        en: R`\mathrm{BiAttn}(X) = \mathrm{softmax}\!\left(\frac{Q K^{\top}}{\sqrt{d_h}}\right) V \qquad (\text{all }(i,j)\text{ open})`,
      },
    },
    bidirectionalDemo,
  ],
  [
    "bt-mlm",
    S.mlm,
    {
      0: R`L_{\text{MLM}} = -\frac{1}{|\mathcal{M}|}\sum_{i \in \mathcal{M}} \ln P_\theta\!\big(x_i \mid \tilde x\big)`,
    },
    mlmCorruptDemo,
  ],
  [
    "bt-pipeline",
    S.pipeline,
    {
      1: R`\frac{\partial L_{\text{MLM}}}{\partial z_{i,v}} = \begin{cases} \frac{1}{|\mathcal{M}|}\big(p_{i,v} - \mathbf{1}[v = x_i]\big) & i \in \mathcal{M} \\ 0 & i \notin \mathcal{M} \end{cases}`,
    },
    bertLoopDemo,
  ],
  [
    "bt-segments",
    S.segments,
    {
      0: R`x^{(0)}_t = E[x_t] + S[\text{seg}(t)] + P[t]`,
    },
    segmentDemo,
  ],
  ["bt-finetune", S.finetune, {}, finetuneHeadsDemo],
];

const MATH_LINKS: Record<string, string> = {
  "bt-surgery": "bm-arch",
  "bt-bidir": "bm-bidir",
  "bt-mlm": "bm-mlm",
  "bt-pipeline": "bm-mlm",
  "bt-segments": "bm-emb",
  "bt-finetune": "bm-heads",
};

const RECAP = {
  h: { tr: "Özet: GPT üretir, BERT iki yandan anlar", en: "Recap: GPT generates; BERT understands from both sides" },
  p: {
    tr: R`BERT, 2017 Transformer'ından Kod Çözücüyü ve Çapraz Dikkati çıkarıp <b>çift yönlü Kodlayıcıyı</b> korudu. Maskesiz \(T \times T\) dikkatte her kelime sol ve sağ komşularını birlikte okur; ön eğitimde yalnızca seçilen %15 konum (80/10/10 kuralıyla) kayba girer. Bu çift yönlü temsiller sınıflandırma, NER, çıkarıcı QA ve RAG anlamsal aramasının bel kemiğidir.`,
    en: R`BERT carved the <b>bidirectional Encoder</b> out of the 2017 Transformer by removing the Decoder and Cross-Attention. Full unmasked \(T \times T\) attention fuses left and right context at every layer, trained via MLM loss on 15% selected tokens (80/10/10). Those bidirectional vectors power classification, NER, extractive QA and dense RAG retrieval.`,
  },
  q: {
    tr: R`Kendinizi deneyin: (1) 2017 Transformer'dan hangi parçalar çıkarılınca BERT oluşur? (2) BERT'te neden görünür (maskesiz) kelimelerde MLM kaybı 0 tutulur? (3) 80/10/10 kuralında %10 rastgele ve %10 dokunulmayan token ne işe yarar? (4) Bir RAG sisteminde BERT-benzeri Kodlayıcı ile GPT-benzeri Kod Çözücü hangi rolleri paylaşır?`,
    en: R`Check yourself: (1) Which components are removed from the 2017 Transformer to get BERT? (2) Why is MLM loss set to 0 on unmasked tokens? (3) What purpose do the 10% random and 10% unchanged tokens serve in the 80/10/10 rule? (4) What roles do a BERT-style Encoder and GPT-style Decoder play together inside RAG?`,
  },
  a: {
    tr: R`(1) Sağdaki Kod Çözücü (Decoder) kulesi ve Çapraz Dikkat köprüsü. (2) Tam çift yönlü dikkatte görünür bir token kendi kimliğini kopyalayarak sıfır kayıpla hile yapabilir; ayrıca gerçek eğitim sinyali gizli kelimenin bağlamdan çıkarılmasıdır. (3) İnce ayarda [MASK] hiç görünmeyeceği için modelin normal kelimelerde de yüksek kaliteli bağlamsal vektör üretmesini sağlar. (4) BERT-benzeri Kodlayıcı soru ve belgeleri yoğun arama vektörlerine çevirip ilgili pasajları getirir; GPT-benzeri Kod Çözücü getirilen pasajlara dayanarak yanıtı üretir.`,
    en: R`(1) The right Decoder stack and the Cross-Attention bridge. (2) Under full bidirectional attention an unmasked token can trivially copy itself; real supervision comes from inferring hidden tokens from context. (3) Because [MASK] never appears during fine-tuning, it forces BERT to produce strong contextual representations for ordinary unmasked words too. (4) A BERT-style Encoder embeds queries and documents to retrieve relevant passages, while a GPT-style Decoder reads those passages to generate the grounded answer.`,
  },
};

let built = false;

function build(): void {
  const panel = $("#panel-theory") as HTMLElement;
  const c = INTRO.compare;
  const table = h(
    "table",
    { class: "yo-table yo-compare" },
    h("thead", {}, h("tr", {}, ...c.head.map((t) => h("th", { scope: "col", text: T(t) })))),
    h(
      "tbody",
      {},
      ...c.rows.map(([k, a, b]) => h("tr", {}, h("th", { scope: "row", text: T(k) }), h("td", { text: T(a) }), h("td", { text: T(b) }))),
    ),
  );
  const intro = h(
    "div",
    { class: "card t-intro pc-intro", id: "bt-intro" },
    h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    h("div", { class: "pc-intro-side" }, h("div", { class: "mini-title", text: T(c.title) }), h("div", { class: "yo-table-wrap" }, table)),
  );

  const sections = ORDER.map(([id, sec, formulas, demo], idx) => {
    const body: (Node | null)[] = [];
    sec.p.forEach((p, i) => {
      body.push(html("p", {}, p));
      const f = formulas[i];
      if (f) body.push(formula(typeof f === "string" ? f : T(f)));
    });
    body.push(html("div", { class: "in-model" }, sec.model));
    return sectionCard(id, idx + 1, sec.h, body, demo(), MATH_LINKS[id]);
  });

  const familyTriad = h(
    "div",
    { class: "in-model", style: "margin: 0.9rem 0" },
    h("strong", {
      text: T({
        tr: "Üç Transformer ailesi tamamlandı (Bölüm 8–10): ",
        en: "The three Transformer families complete (Chapters 8–10): ",
      }),
    }),
    T({
      tr: "Yalnız Kodlayıcı (BERT / RoBERTa → çift yönlü anlama ve anlamsal arama), Yalnız Kod Çözücü (GPT / LLaMA → nedensel metin üretimi ve sohbet) ve Kodlayıcı–Kod Çözücü (2017 Vaswani / T5 / BART → bir metni iki yandan okuyup başka bir metne çevirme veya özetleme). Şimdi Bölüm 11'de bu aileleri harici bilgiyle birleştiriyoruz!",
      en: "Encoder-Only (BERT / RoBERTa → bidirectional understanding and semantic retrieval), Decoder-Only (GPT / LLaMA → causal generation and chat), and Encoder–Decoder (2017 Vaswani / T5 / BART → reading a source bidirectionally to translate or summarize into a target). Next in Chapter 11 we combine them with external evidence!",
    }),
  );

  const recap = h(
    "div",
    { class: "card t-recap", id: "bt-recap" },
    h("h2", { text: T(RECAP.h) }),
    html("p", {}, RECAP.p),
    familyTriad,
    html("p", { class: "t-self" }, RECAP.q),
    h("details", { class: "t-answers" }, h("summary", { text: T({ tr: "Kısa cevaplar", en: "Short answers" }) }), html("p", {}, RECAP.a)),
    h(
      "div",
      { class: "chapter-next-actions" },
      h("button", {
        type: "button",
        class: "btn small primary",
        "data-go": "train",
        text: T({ tr: "Canlı BERT MLM Stüdyosunu aç →", en: "Open Live BERT MLM Studio →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "math",
        text: T({ tr: "BERT matematiğini incele →", en: "Study BERT math →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "code",
        text: T({ tr: "PyTorch & Sentence-BERT Kodlama →", en: "PyTorch & Sentence-BERT Coding →" }),
      }),
      h("button", {
        type: "button",
        class: "btn small",
        "data-go": "practice",
        text: T({ tr: "Alıştırmalarla kendini sına →", en: "Test yourself in Practice →" }),
      }),
    ),
    nextChapterCard(),
  );

  panel.replaceChildren(intro, ...sections, recap);
  built = true;
}

build();
document.addEventListener("lang-change", () => {
  if (built) build();
});
