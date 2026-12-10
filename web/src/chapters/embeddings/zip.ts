/**
 * A small ZIP writer (files stored as they are, no compression), so that the Coding tab can hand out the corpus as
 * corpus.zip, offline too: the files are rebuilt from data/text-corpus.js, header included, byte for byte as in the
 * repository's corpus/ folder.
 */
import type { CorpusFile } from "../../engines/text/corpus.ts";

const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** CRC-32 of the bytes, as ZIP files use it. */
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** The files as one ZIP archive; names are UTF-8 (flag bit 11). */
export function zipFiles(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); // local file header
    local.setUint16(4, 20, true); // version needed
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, 0, true); // time
    local.setUint16(12, 0x21, true); // date: 1980-01-01
    local.setUint32(14, crc, true);
    local.setUint32(18, f.data.length, true);
    local.setUint32(22, f.data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, f.data);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true); // central directory header
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint16(12, 0, true);
    dir.setUint16(14, 0x21, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, f.data.length, true);
    dir.setUint32(24, f.data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), name);
    offset += 30 + name.length + f.data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); // end of central directory
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** The corpus's documents as the files of corpus/, header and all. */
export function corpusFiles(file: CorpusFile): { name: string; data: Uint8Array }[] {
  const enc = new TextEncoder();
  return file.docs.map((d) => {
    const head = ["---", `dal: ${d.b}`, `tur: ${d.k}`, `baslik: ${d.t}`, `dil: ${d.l}`, ...(d.s ? [`kaynak: ${d.s}`] : []), "---"].join(
      "\n",
    );
    return { name: `corpus/${d.b}/${d.l === "en" ? "en/" : ""}${d.f}`, data: enc.encode(`${head}\n${d.x}`) };
  });
}

/** corpus/README.md of the archive: who wrote the texts, and how to use them. Embeddings_Corpus.py reads only the
 * branch folders (and .txt files at the top), so the file is not taken for a document. */
export const README = `# İnşaat mühendisliği derlemi

Yapay zekâ öğrenme yolunun 6. bölümü, "Tokenizasyon ve gömmeler", bu metinlerle çalışır: inşaat mühendisliğinin
15 dalında 210 Türkçe belge (yaklaşık 250 bin kelime) ve 30'unun İngilizce çevirisi (her dalın en/ klasöründe).

Belgelerin hepsini bir dil modeli yazdı: Claude (Anthropic), Aralık 2026'da bu ders için. Dalı yazmamış başka bir
model her dalı teknik hatalar için okudu ve çözümlü örneklerin sayılarını yeniden hesapladı. Metinler yine de hata
içerebilir. Konular dar ve bir modelin kendi anlatım alışkanlıkları var; bu yüzden istatistikleri doğal Türkçeninkinden
farklıdır. Kitaplardan, standartlardan ya da yönetmeliklerden alıntı yoktur.

Her belgenin başında, iki --- satırı arasında, dalı (dal), türü (tur), başlığı (baslik), dili (dil) ve çevirilerde
Türkçe aslının dosya adı (kaynak) durur.

Kullanmak için corpus.zip'i Embeddings_Corpus.py dosyasının yanına koyun: dosya onu ilk çalıştırmada açar. Ya da
kendiniz açın; corpus/ klasörü dosyanın yanında olmalı.

Lisans: deponun lisansı, MIT.

---

# A civil-engineering corpus

Chapter 6 of the AI learning path, "Tokenization and embeddings", works with these texts: 210 Turkish documents
(about 250 thousand words) on 15 branches of civil engineering, and English translations of 30 of them (in each
branch's en/ folder).

A language model wrote every document: Claude (Anthropic), in December 2026, for this course. Another model, which
had not written the branch, read every branch for technical errors and recomputed the numbers of the worked
examples. The texts can still contain mistakes. The topics are narrow and a model has its own habits of phrasing, so
their statistics differ from those of natural Turkish. There are no quotations from books, standards or regulations.

At the top of every document, between two --- lines: its branch (dal), kind (tur), title (baslik), language (dil)
and, for translations, the file name of the Turkish original (kaynak).

To use them, put corpus.zip next to Embeddings_Corpus.py: the file unpacks it on its first run. Or unpack it
yourself; the folder corpus/ must sit next to the file.

Licence: the repository's, MIT.
`;

/** corpus.zip: the README, then every document. */
export function corpusArchive(file: CorpusFile): Uint8Array {
  return zipFiles([{ name: "corpus/README.md", data: new TextEncoder().encode(README) }, ...corpusFiles(file)]);
}
