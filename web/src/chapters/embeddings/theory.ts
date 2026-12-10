/**
 * Chapter 6, Theory tab: the introduction (the eight sections follow in phase 4 of the plan).
 */
import { $, h } from "../../shared/core.js";
import { KIT } from "../../shared/kit.js";
import type { Text } from "../../shared/chapters.ts";
import { T } from "./page.ts";

const R = String.raw;
const { html } = KIT as { html: (tag: string, attrs: object, content: Text) => HTMLElement };

const INTRO = {
  h: { tr: "Tokenizasyon ve gömmeler: metinden vektöre", en: "Tokenization and embeddings: from text to vectors" },
  p: [
    {
      tr: R`Önceki bölümlerin ağları sayılarla çalıştı: piksellerle, bir deprem kaydının ivmeleriyle. Metin ise harflerden oluşur. Bir dil modeli metni okumadan önce iki iş yapılır: metin parçalara, yani token'lara bölünür ve her token bir vektöre, yani bir gömmeye çevrilir. Bu bölüm ikisini de anlatıyor ve gömme uzayının nasıl belirlendiğini gösteriyor.`,
      en: R`The networks of the earlier chapters worked with numbers: pixels, the accelerations of an earthquake record. Text, though, is made of letters. Before a language model reads a text, two things happen: the text is cut into pieces, tokens, and every token is turned into a vector, an embedding. This chapter is about both, and shows how the embedding space is determined.`,
    },
    {
      tr: R`Örnek bizim derlemimiz: inşaat mühendisliğinin 15 dalında, betonarmeden hidroliğe, zeminden iş güvenliğine, yaklaşık 277 bin kelimelik Türkçe metin. Metni bu ders için Claude (bir dil modeli) yazdı; ayrı bir model her dalı teknik hatalara karşı okudu. Sayfadaki her sayı bu derlemden, bölümün koduyla hesaplandı: Python'da Embeddings_Corpus.py, tarayıcıda onun aynı sonucu veren eşi.`,
      en: R`The example is our own corpus: about 277,000 words of Turkish on 15 branches of civil engineering, from reinforced concrete to hydraulics, from soil to occupational safety. Claude (a language model) wrote it for this course; another model read every branch for technical errors. Every number on the page was computed on this corpus with the chapter's code: Embeddings_Corpus.py in Python, and its twin in the browser, which gives the same results.`,
    },
  ],
};

let built = false;

function build(): void {
  const panel = $("#panel-theory") as HTMLElement;
  panel.replaceChildren(
    h(
      "div",
      { class: "card t-intro", id: "e-intro" },
      h("div", { class: "t-intro-text" }, h("h2", { text: T(INTRO.h) }), ...INTRO.p.map((p) => html("p", {}, p))),
    ),
  );
  built = true;
}

document.addEventListener("DOMContentLoaded", build);
document.addEventListener("lang-change", () => {
  if (built) build();
});
