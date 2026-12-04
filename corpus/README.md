# Corpus: civil engineering texts in Turkish

The text that chapter 6 of the learning path, "Tokenizasyon ve gömmeler" (tokenization and embeddings), trains its
tokenizers and word embeddings on. The plan is in
[plans/2026-12-04_tokenizasyon-gommeler.md](../plans/2026-12-04_tokenizasyon-gommeler.md).

## Who wrote it

A language model wrote every document. Claude (Anthropic) wrote them for this project in December 2026, one agent
per branch, following the writing rules in [YAZIM_KURALLARI.md](YAZIM_KURALLARI.md) and the branch briefs in
[dallar/](dallar/). Claude Opus wrote reinforced concrete and hydraulics. Claude Sonnet wrote transport and traffic
and the five branches of phase 1's first batch: mechanics, structural analysis, steel structures, timber and
masonry structures, and building materials.

- **Review:** another agent (Claude Opus), which had not written the branch, read every branch for technical
  errors and recomputed the numbers of the worked examples, field notes and reports. The high-severity findings
  were checked against the text, and the writer fixed the findings, or said why one was wrong.
- **Relation pairs:** each phase-1 brief lists word pairs, such as çelik – korozyon or kablo – çekme, that the
  writer used together in at least ten sentences of at least three documents, so that the chapter can show
  analogies (kral − erkek + kadın ≈ kraliçe) made of the corpus's own words. These pairs therefore occur together
  more often than in natural text.
- **Original text:** no quotations from books, standards or regulations. Clause numbers and code limits appear only
  where they are certain.
- **Limits:** the texts can still contain mistakes. Their statistics also differ from natural Turkish: the topics
  are narrow, and a model has its own habits of phrasing. The chapter says so to its readers.

## Status

Pilot (phase 0 of the plan):

| Branch | Folder | Documents | Words (`wc -w`) |
| --- | --- | --- | --- |
| Betonarme (reinforced concrete) | `betonarme/` | 8, and an English translation of the case story | 10,613 and 1,368 |
| Hidrolik (hydraulics) | `hidrolik/` | 8, and an English translation of the case story | 10,225 and 1,307 |
| Ulaştırma ve trafik (transport and traffic) | `ulastirma-trafik/` | 8, and an English translation of the case story | 10,408 and 1,481 |

Phase 1, first batch (about 20,000 words per branch):

| Branch | Folder | Documents | Words (`wc -w`) |
| --- | --- | --- | --- |
| Mekanik (mechanics) | `mekanik/` | 14, and English translations of 12 and 14 | 18,353 and 2,972 |
| Yapı statiği (structural analysis) | `yapi-statigi/` | 14, and English translations of 12 and 14 | 18,457 and 3,011 |
| Çelik yapılar (steel structures) | `celik/` | 14, and English translations of 12 and 14 | 18,289 and 2,955 |
| Ahşap ve yığma yapılar (timber and masonry) | `ahsap-yigma/` | 14, and English translations of 12 and 14 | 18,036 and 3,057 |
| Yapı malzemesi (building materials) | `yapi-malzemesi/` | 14, and English translations of 12 and 14 | 17,837 and 3,059 |

Together 122,218 Turkish and 19,210 English words. More branches follow in batches of five.

## Layout

- `<branch>/NN-<genre>-<title>.md`: one document per file. A header block gives the branch (`dal`), the genre
  (`tur`), the title (`baslik`) and the language (`dil`).
- Genres: `ders-notu` (lecture note), `cozumlu-ornek` (worked examples), `saha-notu` (site or field notes),
  `rapor` (test or study report), `terimler` (glossary), `soru-cevap` (questions and answers), `vaka` (case story).
- `<branch>/en/`: English translations of some documents; `kaynak` names the Turkish original.

## License

The same as the repository's: MIT.
