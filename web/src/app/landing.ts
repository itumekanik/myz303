/**
 * The start page (index.html): what the course is, the chapters of the learning path, and how to
 * use it without a server. Built from the chapter list, again on every language change.
 */
import { I18N, L, applyStaticTranslations } from "../shared/i18n.js";
import { wireSwitches } from "../shared/switches.ts";
import { CHAPTERS, readingPlace, type Text } from "../shared/chapters.ts";
import { onServer } from "../shared/engine.ts";
import { chapterProgress, hasCourseSummary } from "../shared/practice.ts";
import { BOOKMARK, READING_PLACE } from "../shared/reading.ts";
import { REPO, versionLine } from "../shared/version.ts";

/** The downloadable copy of this site (put next to index.html by the deployment). */
const ZIP = "ai-learning-path.zip";
const inputs = [1, 0];
const triedPairs = new Set<string>(["1,0"]);

type Child = Node | string | null | false;
function el(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  for (const child of children) if (child) node.append(child);
  return node;
}

function html(tag: string, text: Text, attrs: Record<string, string> = {}): HTMLElement {
  const node = el(tag, attrs);
  node.innerHTML = L(text); // static, author-written markup
  return node;
}

/** Two target rules for the same inputs. No model or training is involved yet. */
function firstExample(): HTMLElement {
  const buttons = inputs.map((_, i) => {
    const button = el("button", { type: "button", class: "lp-input" });
    button.addEventListener("click", () => {
      inputs[i] = 1 - inputs[i]!;
      triedPairs.add(`${inputs[0]},${inputs[1]}`);
      update();
    });
    return button;
  });
  const output = el("div", { class: "lp-output", role: "status", "aria-atomic": "true" });
  const note = el("p", { class: "lp-puzzle-note" });
  function update(): void {
    buttons.forEach((button, i) => {
      const value = inputs[i]!;
      button.setAttribute("aria-pressed", String(value === 1));
      button.replaceChildren(L({ tr: `Girdi ${i + 1}`, en: `Input ${i + 1}` }), el("b", {}, String(value)));
    });
    const sum = inputs[0]! + inputs[1]!;
    const rule = (name: string, condition: Text, on: boolean) =>
      el(
        "div",
        { class: "lp-rule" },
        el("span", {}, el("strong", {}, name), el("span", {}, L(condition))),
        el("b", { class: on ? "lp-on" : "" }, on ? "1" : "0"),
      );
    output.replaceChildren(
      rule("AND", { tr: "İkisi de 1 mi?", en: "Are both inputs 1?" }, sum === 2),
      rule("XOR", { tr: "Yalnızca biri 1 mi?", en: "Is exactly one input 1?" }, sum === 1),
    );
    note.textContent =
      triedPairs.size < 4
        ? L({
            tr: `Denenen durum: ${triedPairs.size}/4 — tüm dört çifti deneyip AND ile XOR'u karşılaştırın.`,
            en: `Tried ${triedPairs.size}/4 combinations — test all four to compare AND and XOR.`,
          })
        : L({
            tr: "Dört durumu da gördünüz: AND yalnız (1, 1) köşesinde 1 verirken XOR iki karşılıklı köşede 1 verir. 1. bölüm tek bir nöronun AND'i öğrenip XOR'da neden takıldığını gösterir.",
            en: "You tested all four: AND gives 1 only at corner (1, 1), while XOR gives 1 at two opposite corners. Chapter 1 shows why one neuron learns AND yet cannot learn XOR.",
          });
  }
  update();
  return el(
    "div",
    { class: "lp-example", role: "group", "aria-labelledby": "lp-example-title" },
    html("h3", { tr: "İki girdi, iki kural", en: "Two inputs, two rules" }, { id: "lp-example-title" }),
    el("div", { class: "lp-switches" }, ...buttons),
    output,
    note,
  );
}

function chapterCard(c: (typeof CHAPTERS)[number]): HTMLElement {
  const practice = chapterProgress(c.id);
  const when = c.url ? c.year : `${c.year} · ${L({ tr: "yakında", en: "coming soon" })}`;
  const meta = practice ? `${when} · ${L({ tr: "Alıştırma", en: "Practice" })} ${practice.done}/${practice.total}` : when;
  const body = [
    el("span", { class: "lp-num" }, String(c.number)),
    el(
      "span",
      { class: "lp-text" },
      el("span", { class: "lp-title" }, L(c.title)),
      el("span", { class: "lp-sub" }, L(c.route?.question ?? c.sub)),
      el(
        "span",
        { class: "lp-meta" },
        meta,
        practice
          ? L({
              tr: ` işlendi · ${practice.correct} doğru · ${practice.review} tekrar`,
              en: ` attempted · ${practice.correct} correct · ${practice.review} to revisit`,
            })
          : c.id === "retrieval" && hasCourseSummary()
            ? L({ tr: " · Özet hazırlandı", en: " · Summary prepared" })
            : null,
      ),
    ),
    c.url ? el("span", { class: "lp-go", "aria-hidden": "true" }, "→") : null,
  ];
  return el("li", {}, c.url ? el("a", { class: "lp-chapter", href: c.url }, ...body) : el("div", { class: "lp-chapter soon" }, ...body));
}

/** How the site can be used without anything installed (GitHub Pages, or the downloaded copy). */
function offlineCard(offline: boolean, hasArchive: boolean): HTMLElement {
  return el(
    "section",
    { class: "card lp-offline" },
    html("h2", { tr: "Kurulum gerekmez", en: "Nothing to install" }),
    html("p", {
      tr: "Deneyler tarayıcınızda çalışır. Python kurmanız gerekmez. Sayfaları ve model dosyalarını indirdikten sonra dersi internetsiz de kullanabilirsiniz.",
      en: "Experiments run in your browser without installing Python. Once you download the pages and model files, you can also use the course offline.",
    }),
    offline
      ? html("p", {
          tr: "Şu an bu sitenin bilgisayarınızdaki kopyasını kullanıyorsunuz.",
          en: "You are using the copy of this site on your computer.",
        })
      : hasArchive
        ? html("p", {
            tr: `İnternetsiz kullanmak için <a href="${ZIP}" download>sitenin ZIP dosyasını indirin</a>, bir klasöre açın ve <code>index.html</code>'e çift tıklayın.`,
            en: `To use it offline, <a href="${ZIP}" download>download the site as a ZIP file</a>, unpack it into a folder and double-click <code>index.html</code>.`,
          })
        : null,
    html("p", {
      tr: `Kaynak kod, Python sürümleri ve sunuculu panel: <a href="${REPO}" rel="noopener">GitHub</a>.`,
      en: `Source code, the Python versions and the dashboard with a server: <a href="${REPO}" rel="noopener">GitHub</a>.`,
    }),
  );
}

/** The same pages served by the Python dashboard (dashboard.py), which trains the CNN with PyTorch. */
function serverCard(): HTMLElement {
  return el(
    "section",
    { class: "card lp-offline" },
    html("h2", { tr: "Python paneli", en: "The Python dashboard" }),
    html("p", {
      tr: "Bu sayfaları bu bilgisayardaki Python paneli (<code>dashboard.py</code>) sunuyor. CNN bölümünde eğitim, tarayıcı yerine burada PyTorch ile çalışır ve model <code>checkpoints/simple_cnn.pt</code> dosyasına kaydedilir; diğer her şey sitedekiyle aynıdır.",
      en: "These pages are served by the Python dashboard (<code>dashboard.py</code>) on this computer. In the CNN chapter, training runs here with PyTorch instead of in the browser, and the model is saved to <code>checkpoints/simple_cnn.pt</code>; everything else is the same as on the site.",
    }),
    html("p", {
      tr: `Kaynak kod ve çevrimiçi sürüm: <a href="${REPO}" rel="noopener">GitHub</a>.`,
      en: `Source code and the online version: <a href="${REPO}" rel="noopener">GitHub</a>.`,
    }),
  );
}

function render(): void {
  const main = document.getElementById("landing");
  if (!main) return;
  const offline = location.protocol === "file:";
  const first = CHAPTERS.find((c) => c.url);
  const last = readingPlace();
  main.replaceChildren(
    el(
      "section",
      { class: "card lp-hero" },
      el(
        "div",
        { class: "lp-intro" },
        el("span", { class: "lp-course" }, "MYZ303E"),
        html("h2", { tr: "Tek bir nöron hangi kuralı öğrenebilir?", en: "Which rule can a single neuron learn?" }),
        html("p", {
          tr: "Bu ders, tek bir karar biriminden (perceptron) başlayıp görüntü işleyen CNN ve YOLO'ya, deprem dizilerini öğrenen RNN'lere, modern dil modellerine (Transformer) ve kaynak doğrulayan RAG sistemlerine adım adım ilerler. Ön bilgi ya da Python kurulumu gerekmez.",
          en: "This course builds step by step from one decision unit (the perceptron) to vision networks (CNN and YOLO), earthquake sequence models (RNN), modern language models (Transformers), and evidence-grounded RAG systems. No prior ML background or Python setup is needed.",
        }),
        html("p", {
          tr: "Başlamak için sağdaki iki girdi düğmesiyle dört olasılığı deneyin (1 = evet, 0 = hayır). AND ve XOR hangi durumda aynı sonucu veriyor?",
          en: "To begin, toggle the two inputs on the right through all four combinations (1 = yes, 0 = no). When do AND and XOR agree?",
        }),
        el(
          "div",
          { class: "lp-actions" },
          last
            ? el(
                "a",
                { class: "btn primary lp-resume", href: last.href },
                L({ tr: `${L(last.title)} bölümüne dön →`, en: `Return to ${L(last.title)} →` }),
              )
            : null,
          first?.url
            ? el(
                "a",
                { class: `btn ${last ? "" : "primary "}lp-start`, href: first.url },
                L({ tr: `${L(first.title)} ile başla →`, en: `Start with ${L(first.title)} →` }),
              )
            : null,
        ),
      ),
      firstExample(),
    ),
    el(
      "section",
      { class: "lp-path" },
      html("h2", { tr: "Öğrenme yolu", en: "Learning path" }),
      html("p", {
        tr: "Her bölümde <b>Teori</b> ve <b>Deneme</b> sekmeleri temel yolu oluşturur; önce <b>Deneyi aç</b> ile tahminde bulunun, ardından <b>Alıştırma</b> ile bilginizi sınayın. İstediğinizde <b>Matematik</b> (türetmeler) ve <b>Kodlama</b> (PyTorch / NumPy) sekmeleriyle derinleşebilirsiniz.",
        en: "In each chapter, <b>Theory</b> and the interactive labs form the core pass: start with <b>Open the experiment</b>, predict before checking, and verify in <b>Practice</b>. Whenever you want more depth, explore <b>Math</b> (step-by-step derivations) and <b>Coding</b> (PyTorch / NumPy).",
      }),
      el(
        "div",
        { class: "lp-actions lp-shortcuts" },
        el(
          "span",
          {},
          L({
            tr: "İleri bölümlerden inşaat örnekleri (Bölüm 8 ve 11)",
            en: "Civil engineering previews (Chapters 8 & 11)",
          }),
        ),
        el(
          "a",
          { class: "btn small", href: "transformer.html#sohbet/tc-question" },
          L({ tr: "İki modele soru sor", en: "Ask both models" }),
        ),
        el(
          "a",
          { class: "btn small", href: "retrieval.html#deneme/rr-civil" },
          L({ tr: "İnşaat sözlüğüne sor · RAG", en: "Ask the civil glossary · RAG" }),
        ),
      ),
      el("ol", { class: "lp-list" }, ...CHAPTERS.map(chapterCard)),
    ),
    el(
      "section",
      { class: "card lp-bonus" },
      el(
        "div",
        { class: "lp-bonus-text" },
        el(
          "span",
          { class: "lp-bonus-kicker" },
          L({ tr: "Özel Uygulama · Önceden Eğitilmiş Model", en: "Special Lab · Pre-trained Model" }),
        ),
        el("h3", {}, L({ tr: "Türkçe Şiir GPT", en: "Turkish Poetry GPT" })),
        el(
          "p",
          {},
          L({
            tr: "Türkçe şiirlerle önceden eğitilmiş 3,22M parametreli karakter-düzeyi GPT modelini yeniden eğitim beklemeden doğrudan tarayıcınızda çalıştırın.",
            en: "Run the pre-trained 3.22M-parameter character-level Turkish poetry GPT directly in your browser without retraining.",
          }),
        ),
      ),
      el("a", { class: "btn primary lp-poetry-link", href: "siir-gpt.html" }, L({ tr: "Şiir GPT'yi aç →", en: "Open Poetry GPT →" })),
    ),
    onServer ? serverCard() : offlineCard(offline, main.hasAttribute("data-offline-archive")),
    el("footer", { class: "lp-foot" }, versionLine("lp-version", { full: true })),
  );
  document.documentElement.lang = I18N.lang;
}

wireSwitches();
applyStaticTranslations();
render();
document.addEventListener("lang-change", render);
window.addEventListener("storage", (event) => {
  // a chapter open in another tab: its bookmark, reading place, practice answers or course summary
  if (event.key === null || [BOOKMARK, READING_PLACE, "practice-v1", "rag-finish-v1"].includes(event.key)) render();
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) render();
});
