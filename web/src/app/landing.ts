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
      tr: "Her şey tarayıcınızda çalışır: sunucu, Python ya da internet bağlantısı gerekmez. Hesaplar bu bilgisayarda yapılır, hiçbir veri bir yere gönderilmez.",
      en: "Everything runs in your browser: no server, no Python and no internet connection needed. All computations happen on this computer; no data is sent anywhere.",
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
      html("h2", { tr: "Tek bir nörondan derin ağlara", en: "From a single neuron to deep networks" }),
      html("p", {
        tr: "Bir çizginin hangi noktaları ayırabildiğini test edin. Sonra bir ağın bir rakamı nasıl tanıdığına ve bir dil modelinin bir sonraki token’ı nasıl seçtiğine bakın.",
        en: "Test which points a line can separate. Then see how a network recognizes a digit and how a language model chooses its next token.",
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
        el("a", { class: "btn", href: "transformer.html#sohbet/tc-question" }, L({ tr: "İki modele soru sor", en: "Ask both models" })),
        el(
          "a",
          { class: "btn", href: "retrieval.html#deneme/rr-civil" },
          L({ tr: "İnşaat sözlüğüne sor · RAG", en: "Ask the civil glossary · RAG" }),
        ),
      ),
      html("p", {
        tr: "Önce tahmin edin, deneyde sonucu sınayın, sonra gerekçenizi açıklayın. İlk sekiz bölümün Matematik ve Kodlama sekmelerinde ayrıntılara inebilirsiniz. 9. bölümde aramayı ve kanıtı Deneme alanında inceleyip Alıştırma’da bitirme deneyini yapın.",
        en: "Predict, test and explain. In chapters 1–8, explore the details in Math and Coding. In chapter 9, inspect search and evidence in the playground and complete the final experiment in Practice.",
      }),
    ),
    el(
      "section",
      { class: "lp-path" },
      html("h2", { tr: "Öğrenme yolu", en: "Learning path" }),
      el("ol", { class: "lp-list" }, ...CHAPTERS.map(chapterCard)),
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
