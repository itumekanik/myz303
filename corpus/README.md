# Corpus: civil engineering texts in Turkish

The text that chapter 6 of the learning path, "Tokenizasyon ve gömmeler" (tokenization and embeddings), trains its
tokenizers and word embeddings on. The plan is in
[plans/2026-12-04_tokenizasyon-gommeler.md](../plans/2026-12-04_tokenizasyon-gommeler.md).

## Who wrote it

A language model wrote every document. Claude (Anthropic) wrote them for this project in December 2026, one agent
per branch, following the writing rules in [YAZIM_KURALLARI.md](YAZIM_KURALLARI.md) and the branch briefs in
[dallar/](dallar/). Claude Opus wrote documents 01–08 of reinforced concrete and hydraulics. Claude Sonnet wrote
everything else: documents 01–08 of transport and traffic; the ten branches of phase 1's first two batches
(mechanics, structural analysis, steel structures, timber and masonry structures, building materials; construction
management, soil mechanics, earthquake engineering, water resources, highway and railway engineering); and in the
third batch occupational health and safety, surveying, and documents 09–14 of the three pilot branches.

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

Pilot (phase 0 of the plan, documents 01–08), grown in phase 1's third batch (documents 09–14):

| Branch | Folder | Documents | Words (`wc -w`) |
| --- | --- | --- | --- |
| Betonarme (reinforced concrete) | `betonarme/` | 14, and English translations of 08 and 14 | 19,037 and 2,759 |
| Hidrolik (hydraulics) | `hidrolik/` | 14, and English translations of 08 and 14 | 18,521 and 2,593 |
| Ulaştırma ve trafik (transport and traffic) | `ulastirma-trafik/` | 14, and English translations of 08 and 14 | 19,133 and 2,851 |

Phase 1, first batch (about 20,000 words per branch):

| Branch | Folder | Documents | Words (`wc -w`) |
| --- | --- | --- | --- |
| Mekanik (mechanics) | `mekanik/` | 14, and English translations of 12 and 14 | 18,353 and 2,972 |
| Yapı statiği (structural analysis) | `yapi-statigi/` | 14, and English translations of 12 and 14 | 18,457 and 3,011 |
| Çelik yapılar (steel structures) | `celik/` | 14, and English translations of 12 and 14 | 18,289 and 2,955 |
| Ahşap ve yığma yapılar (timber and masonry) | `ahsap-yigma/` | 14, and English translations of 12 and 14 | 18,036 and 3,057 |
| Yapı malzemesi (building materials) | `yapi-malzemesi/` | 14, and English translations of 12 and 14 | 17,837 and 3,059 |

Phase 1, second batch:

| Branch | Folder | Documents | Words (`wc -w`) |
| --- | --- | --- | --- |
| Yapı işletmesi (construction management) | `yapi-isletmesi/` | 14, and English translations of 12 and 14 | 18,525 and 3,056 |
| Zemin mekaniği (soil mechanics and geotechnics) | `zemin/` | 14, and English translations of 12 and 14 | 18,474 and 3,026 |
| Deprem mühendisliği (earthquake engineering) | `deprem/` | 14, and English translations of 12 and 14 | 18,322 and 3,045 |
| Su kaynakları (water resources and hydrology) | `su-kaynaklari/` | 14, and English translations of 12 and 14 | 18,450 and 3,156 |
| Yol ve demiryolu (highway and railway engineering) | `yol/` | 14, and English translations of 12 and 14 | 18,287 and 3,036 |

Phase 1, third batch:

| Branch | Folder | Documents | Words (`wc -w`) |
| --- | --- | --- | --- |
| İş sağlığı ve güvenliği (occupational health and safety) | `is-guvenligi/` | 14, and English translations of 12 and 14 | 18,818 and 2,995 |
| Ölçme bilgisi (surveying) | `olcme/` | 14, and English translations of 12 and 14 | 18,699 and 3,008 |

Together 277,238 Turkish and 44,579 English words in fifteen branches.

## Layout

- `<branch>/NN-<genre>-<title>.md`: one document per file. A header block gives the branch (`dal`), the genre
  (`tur`), the title (`baslik`) and the language (`dil`).
- Genres: `ders-notu` (lecture note), `cozumlu-ornek` (worked examples), `saha-notu` (site or field notes),
  `rapor` (test or study report), `terimler` (glossary), `soru-cevap` (questions and answers), `vaka` (case story).
- `<branch>/en/`: English translations of some documents; `kaynak` names the Turkish original.

## License

The same as the repository's: MIT.
