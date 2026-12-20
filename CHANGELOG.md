# Changelog

What changed in the AI learning path (the site at https://itumekanik.github.io/myz303/, its offline
copy and the Python dashboard). The newest release is first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/): a new chapter or feature raises the second number, a
fix the third.

The site shows the newest version here at the bottom of the start page and of the chapter menu (the
page title, top left). To release one, add a section below with the version and the date, set the
same version in `web/package.json`, and push to `main`. The build fails if the two differ.

## [1.14.0] - 2026-12-20

### Added

- **Complete Chapter 9–11 curriculum:** added dedicated PyTorch & Hugging Face **Coding** tabs to Chapter 9 (GPT) and Chapter 10 (BERT), plus full **Math** (BM25, RRF, Recall@k/MRR/NDCG@k, Bi-Encoder vs. Cross-Encoder, context budget & abstention gates), **Coding** (zero-dependency end-to-end `RAG_Pipeline_Demo.py`), and 10-question scored **Practice** tabs to Chapter 11 (RAG).
- **Modern LLM concepts:** interactive Chinchilla IsoFLOP scaling curves (`D ≈ 20N`), In-Context Learning (zero-shot vs. few-shot), and RoPE / RMSNorm / SwiGLU / GQA KV-Cache VRAM reduction explorer in Chapter 9.
- **High-impact animations & simulations (Chapters 3–11 & Poetry GPT):** MaxPool2 → 28×28 Receptive Field back-tracer and 3-channel RGB convolution mini-demo (Ch. 3); sliding-window NMS candidate queue and live CIoU readout (Ch. 4); backward gradient pulse, LSTM forget-gate valve and exact `f / fᵧ` bilinear hysteresis loop (Ch. 5); negative-sampling pull–push collapse simulator and 2D cosine vs. Euclidean comparison (Ch. 6); 5-word self-attention playback and multi-head projection flow diagram (Ch. 7); TR→EN SOV↔SVO cross-attention arcs and sinusoidal PE relative-offset heatmap (Ch. 8); SFT gradient mask chips and KV-Cache step grid (Ch. 9); QA start/end span arcs and Bi-Encoder cosine matrix (Ch. 10); interactive chunking overlap visualizer and 4-stage RAG fault-injection diagram (Ch. 11); live context-window highlighting, pruned candidate feedback and experiment presets in Poetry GPT.

### Changed

- **Two-pass 360° pedagogical & UX audit across all 11 chapters:** standardized Turkish terminology (`kafa`, `algı alanı`, `\ln`, locale-aware `%` formatting), removed cross-chapter duplication between Chapters 8–11, improved mobile ergonomics & horizontal-scroll cues, and unified offline `file://` navigation and run-box instructions.

### Fixed

- Deep links inside collapsed `<details data-expand-on-jump>` blocks now expand immediately before scrolling; language and theme switches preserve user edits, cursors and accordions; fixed dark/light WCAG AA contrast, SVG arc scoping, timer/listener cleanups, `generate_cached` greedy branch, PyTorch 2.x nested-tensor warning, and RAG amount/percent regex matching.

## [1.13.0] - 2026-12-18

### Added

- **Dedicated Turkish Poetry GPT page (`siir-gpt.html`):** runs the pre-trained character-level Turkish poetry GPT PyTorch checkpoints (`mini_gpt_siir_5000.pth`, 3.22M parameters, 4 layers / 8 heads / 256d, and `model_siir.pth`, 0.43M parameters, 2 layers / 4 heads / 128d) directly in the browser without retraining, packaged as offline-compatible per-row int8 + gzip JS bundles (`100%` top-1 PyTorch logit parity on the 3.22M model).
- Live KV-cached streaming poetry generation with temperature, Top-k, Top-p (nucleus), output length, fixed/random seed controls, ready-to-try Turkish verse starters, live top-6 next-character probability cards, and links from the landing page and Chapter 9 (GPT).

## [1.12.0] - 2026-12-18

### Added

- **Chapter 9, dedicated GPT:** animated 5-stage architectural surgery from the 2017 *Attention Is All You Need* diagram to Pre-LN Decoder-only GPT, a live Float64 mini-GPT training studio with whole-network X-ray and 6-phase slow-motion stepping, and a bottom-to-top inference & 2D PCA embedding-space simulator with live Unembedding (`W_U`), temperature/Top-k/Top-p controls, 16D embedding strips, clickable per-layer calculations and a detailed math pop-up.
- **Chapter 10, dedicated BERT:** animated 5-stage architectural morph from the 2017 Transformer to bidirectional Encoder-only BERT, a live Float64 Masked Language Modeling (MLM) studio with full `T×T` bidirectional attention, 80/10/10 masking policy and right-context ablation. Retrieval and evidence-based answers (RAG) continues as **Chapter 11**.
- **Chapter 6, 2D Word2Vec intuition bridge:** interactive 8-word, 2-linear-hidden-neuron network synchronized with a live 2D `(w₁, w₂)` coordinate map and a Skip-gram vs. CBOW switcher.
- **Chapter 7, hand-traceable 2D Self-Attention studio:** editable `5 × 2` matrix pipeline (`X → QKᵀ/√2 → exp → Softmax A → Y = A·V`) with clickable cell arithmetic inspection, 2D vector-shift arrows and instant Unmasked vs. Causal Mask (`−∞`) comparison.

### Changed

- Improved pedagogical clarity, jump-navigation pills, bilingual glossary coverage and worked-example cues across all chapters.

## [1.11.1] - 2026-12-13

### Fixed

- Theory headings, math links, chart legends and digit selectors wrap on narrow screens,
  including when the system uses wider fonts.

## [1.11.0] - 2026-12-13

### Added

- Each of the nine chapters now links to a worked calculation. Pause, rewind or step through
  the model's intermediate values, from a perceptron update to the terms behind a passage score.
  The new playback controls also support arrow keys, Home and End.
- A two-input AND and XOR experiment on the course map, a prediction to check in each chapter
  and a direct link to the corresponding practice activity.
- **Chapter 9, retrieval and evidence-based answers (RAG):** fictional field notes searched with
  TF-IDF and word2vec; the same GPT answers with no source, with the retrieved passages and with the
  known relevant passage. A claim is checked against its source sentence: a sentence-ID model, a
  selector that picks the evidence before the answer, a number-and-unit check, one-word source edits,
  conflicting records and the order of the sources. A final experiment compares both searches on one
  question and prepares a short report.
- **Chapter 8, Chat tab:** copies of the GPT fine-tuned for questions and answers, compared with the
  base GPT on the same question and with the same prompt format, and held-out assessments with the
  models' real outputs. A Turkish civil-engineering assistant (fine-tuned on 56 topics) answers next
  to a lookup in the course's 15 glossaries; a separate quotation model tries to copy the source
  sentence (it reproduces sentences it was trained on, not new ones).
- **Learning path:** every chapter opens with a question, a task and a takeaway; chapter bookmarks;
  the data, weights and runtime of each experiment; practice progress by outcome (attempted,
  correct, to revisit); two exercises on supervised fine-tuning.
- **Checks:** CI verifies the archived weights, the training inputs and splits, the dashboard build
  and the offline ZIP, and compares the published page with its ZIP after each deployment.

### Changed

- Chapters 1–8 revised after two course reviews (`review2/`, `reviews/12`, `reviews/13`): the
  validation set chooses before the held-out test opens (MLP, CNN), YOLO's counts and areas use one
  pixel grid, RNN readings keep their real values, the attention runs trained on the training
  documents only, GPT scored over complete windows, ViT patch swaps; balanced practice options.

### Fixed

- Corrected worked examples and clarified the Turkish and English explanations of loss,
  normalization, attention, causal masking and source evidence. Search now distinguishes a
  zero cosine score from an undefined similarity.
- Pages no longer freeze while the GPT reads a long prompt; results, predictions and nested labs
  survive a language switch; run buttons keep the keyboard focus; double clicks no longer start and
  stop a run at once.

## [1.10.0] - 2026-12-11

### Added

- **Chapter 8, the Transformer:** the last chapter of the path. Chapter 6's corpus as running text: a
  small GPT (four Transformer blocks, 1.07 million parameters) learns to predict the next token and
  writes Turkish that looks like the corpus but invents its facts. Its tokens come from chapter 6's
  BPE run on the raw text, much as GPT-2 does it (2,000 merges, 2,171 tokens). On the 45 test
  documents it needs 1.72 bits per character; the best counting model needs 1.87. A Vision
  Transformer reads MNIST digits with the same blocks (96.97%; chapter 3's CNN 99.50%). The page runs
  both models with the same numbers as PyTorch and `Transformer_Corpus.py`, and trains a copying toy
  itself. The chapter is the second half of week 12's interactive page.
  - **Theory:** ten sections with live demos: from a layer to a block (and what the model loses
    without each part); the next token and the causal mask; measuring a language model (loss,
    perplexity, bits per character, counting models); tokens with the space as part of the text;
    writing with temperature, top-k and top-p; fluent but right? (20 samples, 20 different values for
    fck, none of them right); blocks and heads (the logit lens, induction heads); encoder, decoder and
    both; pretraining and fine-tuning; images as sequences (ViT). 19 glossary terms in a new group.
  - **Generate tab:** writing token by token with Python's sampling (the same tokens from the same
    seed), each step's candidates, the written text's runs found in the training text, and a text
    scored token by token by the GPT and by the trigram model.
  - **Layers tab:** a text's 16 attention maps, where a token looks, the logit lens after every block,
    and the heads' averages next to a head that spreads its weight evenly (this small model has no
    attention sink).
  - **Training tab:** the copying toy trained in the browser (two layers learn to copy after a long
    pause, one layer does not), what its heads do, the GPT's recorded training with texts written
    along the way, and the model next to fourteen variants of it.
  - **ViT tab:** a test digit or a drawing: its patches, the answer, where [CLS] looks in every block,
    the position vectors' similarity, and the ViT against the CNN on 1,000, 5,000 and 50,000 images.
  - **Inside, Math, Coding and Practice:** a text through a block in seven steps; eight Math sections
    whose widgets compute with the engine, with a note on what today's models do differently;
    thirteen steps through `Transformer_Corpus.py` and `ViT_MNIST.py` with real outputs, the page's
    own model downloadable for Python (`gpt_page.npz`: no hour of training on a CPU), and optional
    fine-tuning of a Turkish BERT and a pretrained ViT with Hugging Face; 27 questions and seven
    experiments.
- **Chapter 7, end of the Theory tab:** the "Next chapter" card now leads to chapter 8.

### Fixed

- **Chapters 6 and 7, Python:** `--corpus .` (your own texts in the current folder) no longer saves
  over the main models, and a zip file given as a corpus is refused with a message instead of being
  read as text.
- **Chapter 6:** strings are sorted by code point everywhere, as in Python (characters past U+FFFF
  were sorted wrongly; our corpus has none).
- **Every chapter:** a Theory formula wider than its box can be scrolled with the keyboard.

## [1.9.0] - 2026-12-11

### Added

- **Chapter 7, the attention mechanism:** how a network learns which word of a sentence to look at,
  on chapter 6's corpus again, sentence by sentence (21,310 sentences). One layer of self-attention
  learns to fill a blank in a sentence, the task BERT is trained on, starting from chapter 6's
  word2vec. Three models alike in all but one thing come with the site: attention with sine position
  codes, the same weight for every other word, and attention without positions. On the 7,204 blanks
  of the 45 test documents the right word is among the first five guesses 19.8%, 15.3% and 15.9% of
  the time (9.4% with word frequency alone). The page trains the same layer with the same numbers as
  PyTorch and `Attention_Corpus.py`, step for step. The chapter is the first half of week 12's
  interactive page; the Transformer follows in chapter 8.
  - **Theory:** eight sections with live demos: the limit of one vector per word ("basınç" in
    concrete and in hydraulics); a soft dictionary of unit weights from our corpus (query, key,
    value); averaging with one learned query, which finds a sentence's branch (trained on the page);
    the scaled dot product and why √d; self-attention and its matrix; learning by filling blanks;
    order and position; multi-head attention, meaning in context and the n² cost, with the honest
    finding that a plain average tells a sentence's topic as well (better for six of seven words).
    Nine glossary terms in a new group.
  - **Attention map tab:** a test sentence or your own, where each word looks in each head, the
    whole matrix, and the three models' guesses for a hidden word.
  - **Meanings tab:** a word with several meanings in all its sentences: a map of its vectors
    coloured by branch, what the model expects in its place in each branch, and how well three
    kinds of vectors keep the branches apart.
  - **Training tab:** Python's three models with their curves, and the layer trained in the browser
    on up to three branches (attention or the same weight, positions or none, 1, 2 or 5 heads, fixed
    or fine-tuned vectors).
  - **Inside, Math, Coding and Practice:** a sentence through the layer, number by number; six Math
    sections whose widgets compute with the engine (the gradient checked against finite
    differences); eleven steps through `Attention_Corpus.py`, with an optional one on a Turkish BERT
    from Hugging Face; 25 questions and five experiments.
- **Chapter 6, end of the Theory tab:** the "Next chapter" card now leads to chapter 7.

### Fixed

- **Chapter 6:** a language switch no longer starts the Theory demos over (the typed text, the toy
  BPE's step, the token cost, the trained classifier and the word2vec map stay, and a running
  training goes on), and counting 15 branches with a window of 10 no longer freezes the page.
- **Every chapter:** one listener for theme changes instead of one per drawing, and the header of a
  code box fits a 320 px screen (its Copy button was cut).

## [1.8.0] - 2026-12-10

### Added

- **Chapter 6, tokenization and embeddings:** how a computer reads text and how words become vectors,
  on a corpus of our own: 210 Turkish documents (about 250,000 words) on fifteen branches of civil
  engineering, and English translations of 30 of them, written for this course by Claude and read by
  a second model (`corpus/`). Everything runs in the browser: the page learns its BPE tokenizers,
  counts, searches and trains word2vec itself, with the same algorithms and the same random numbers
  as `Embeddings_Corpus.py`; three models trained in Python come with the site. The chapter is week
  11's interactive page (NLP basics). The attention mechanism and the Transformer move to chapters 7
  and 8.
  - **Theory:** eight sections with live demos: text as code points and bytes (the Turkish I and ı);
    words and the vocabulary (Zipf, Heaps, words never seen); BPE merge by merge; what a tokenizer
    costs (the same documents take 0.96 times the English tokens with a Turkish BPE, 2.12 times with
    an English one); bag of words and TF-IDF, with a classifier that finds the branch of 79% of the
    paragraphs of documents it never saw; co-occurrence, PPMI and SVD; word2vec trained on the page;
    and reading the space (neighbours, analogies such as basınç − beton + donatı ≈ çekme, two seeds
    laid on each other by Procrustes). 26 glossary terms in a new group.
  - **Tokenizer tab:** your own text split four ways, with token numbers; BPE's 2,000 merges played
    step by step, and where the suffixes are born (-lar at merge 84); the corpus's Zipf and Heaps
    plots and its vocabulary branch by branch.
  - **Embedding space tab:** three trained models (word2vec with two seeds, and PPMI with SVD): a
    word's nearest neighbours, a map of up to three branches, 62 analogies and where each model ranks
    the expected word, and search with TF-IDF next to search with word vectors.
  - **Training tab:** word2vec or PPMI trained on the page on the branches you choose, the loss, the
    map as it forms, and a second seed laid on the first.
  - **Inside, Math, Coding and Practice:** a word's row of the embedding table and one step of SGD
    with negative sampling; eight Math sections whose widgets compute with the corpus and the trained
    models; fifteen steps through `Embeddings_Corpus.py` (BPE from scratch and with Hugging Face's
    tokenizers, PPMI with a randomized SVD, word2vec in PyTorch, gensim's Word2Vec and FastText),
    with a button that builds `corpus.zip` in the page, offline too; 28 questions and five
    experiments.
- **RNN chapter, end of the Theory tab:** the "Next chapter" card now leads to chapter 6.

### Fixed

- **Every chapter:** a terminal output or a formula that is wider than its box scrolls sideways; it
  can now be reached with the keyboard (Tab) and scrolled with the arrow keys.

## [1.7.0] - 2026-12-03

### Added

- **RNN chapter, Inside tab:** what happens inside the cells of the trained networks, like the CNN
  chapter's layer views. The cell's drawing with one neuron's numbers at the chosen moment (a gate's
  box fills as far as it is open), every vector of the cell as a strip, the neuron's equations written
  out with its numbers, and every signal over the whole earthquake as a heat map. The linear RNN's two
  neurons read as the building's displacement and velocity through one fixed matrix (NRMSE 0.004 and
  0.010 on test record 17), the weights in their PyTorch blocks, and how far the activations saturate.
  A switch shows the same structure with the weights before training.
- **RNN chapter, Theory:** the network unrolled in time at the top, like the CNN chapter's
  architecture diagram: five steps of the chosen cell on test record 17, the hidden state flowing
  between them, the gates' mean opening, and links to the sections that explain each part.
- **RNN chapter, Practice:** four questions on the inside of the cells (31 in all); the glossary's
  "gate" and "cell state" lead to the Inside tab too.

## [1.6.0] - 2026-12-03

### Added

- **RNN chapter, Earthquake tab:** a random earthquake. "New earthquake" draws a seed no set uses, so
  the networks see the record for the first time, and a PGA slider (0.05–1 g) makes the same
  earthquake stronger or weaker: past 0.4 g, the most the networks saw in training, the page says
  they extrapolate. The record line gives the seed and the call that makes the same earthquake in
  `RNN_Earthquake.py`.

## [1.5.0] - 2026-12-03

### Added

- **Chapter 5, recurrent networks (RNN and LSTM):** a one-storey building shaken by synthetic
  earthquakes, and four networks that learn its roof displacement from the ground acceleration alone:
  a linear RNN with two hidden neurons (the building's own equation of motion), a tanh RNN, a GRU and
  an LSTM, for a building that stays elastic and one that yields. Nothing is downloaded: the records
  (Kanai–Tajimi noise from a 32-bit generator) and the response (Newmark) are computed in the page and
  in `RNN_Earthquake.py` with the same numbers. The chapter is week 10's interactive page (sequence
  models; the lab is damage detection from vibration records).
  - **Theory:** eight sections with live demos, among them a linear RNN trained on the page whose
    eigenvalues give the building's period and damping back, the gradient through time in the
    trained models, inside the LSTM on the yielding building, and a damage alarm with measurement
    noise. 21 glossary terms in a new group.
  - **Earthquake tab:** the eight trained models on a test record or a stronger one, the building
    swaying as the record plays, a network's hidden state, and a stiffness-loss slider with the alarm.
  - **Training tab:** a model trained in the browser, on the CPU, with its loss, its prediction, the
    gradient through time and, for the linear RNN, its eigenvalues on the unit circle.
  - **Math, Coding and Practice:** eight sections whose widgets compute with the trained models;
    fourteen steps through `RNN_Earthquake.py`; 27 questions and four experiments on the models.
- **YOLO chapter, end of the Theory tab:** the "Next chapter" card now leads to chapter 5.

### Fixed

- **YOLO chapter, Practice:** the question on the size of a prototype pixel now asks for two
  decimals. 1.2, the right answer (1.22 m) rounded too far, was taken for the typical mistake of
  leaving out the shrink from 650 to 640. A new test checks every chapter's questions for this: the
  right answer, rounded, never reads as a typical mistake.

## [1.4.2] - 2026-12-01

### Fixed

- **YOLO chapter, models:** the three models are trained again on labels made with the fixed
  `YOLO_SpaceNet_data.py` (the known issue of 1.4.0). In the land-cover labels 6.7% of the pixels
  changed, mostly woods, parks and roads that had been "background".
  - **Land cover:** measured on the same corrected labels, mIoU rose from 0.47 to 0.51 and pixel
    accuracy from 70% to 75%. Green areas gained the most (IoU 0.50 → 0.68).
  - **Buildings and sports fields:** four more fields in training; the mask mAP50 stays about the
    same (0.49).

  Every number the chapter measured on the models is updated: the examples in Theory and Math, the
  training record, the Outputs tab's matrices and curves, the sample outputs in Coding, the practice
  answers and the glossary.

## [1.4.1] - 2026-11-27

### Added

- **YOLO chapter, Outputs tab:** two sections that teach the measures apart from YOLO, by hand.
  - **The confusion matrix with three classes:** 30 photos of cats, dogs and mice, a 3×3 matrix,
    and TP, FP, FN and TN for the class you pick, coloured on the photos and in the matrix. Then
    precision, recall and F1 per class, their macro, weighted and micro averages, and two more
    models: one that rarely sees a mouse, one that always says "dog".
  - **AP and mAP by hand:** eight ranked photos per class, with precision and recall after each, the
    PR curve and its envelope. Any answer can be switched between right and wrong, and AP and mAP
    are computed again.

  A table shows TP, FP, FN and TN in a medical test, a spam filter and a concrete crack detector.
  Five new practice questions (42 in all), and a glossary term for the three averages.

### Fixed

- **CNN chapter, training in the browser:** without a usable graphics card TensorFlow.js trains on
  the CPU, and the page froze for the whole run: the step counter, the log and the Stop button did
  not respond. The page now stays responsive between batches.

## [1.4.0] - 2026-11-27

A new chapter 4: object detection and segmentation with YOLO, on satellite images. The chapters
still to come (RNN, attention, Transformer) move to 5, 6 and 7.

### Added

- **Chapter 4, YOLO:** two YOLO26n models, trained for the chapter on SpaceNet satellite tiles of
  Las Vegas, Paris, Shanghai and Khartoum, run in the browser (also from the offline copy). One
  finds buildings and sports fields with their outlines, the other maps roads, green areas, water
  and parking. The chapter has seven tabs:
  - **Theory:** eight sections with live demos: the four tasks, boxes and IoU, the three grids of
    8400 candidates, the confidence threshold and NMS step by step, masks from prototypes, training,
    precision, recall and mAP, and areas in m².
  - **Detection:** a validation tile or your own image, with thresholds you move, building count,
    footprint area, built-up ratio, a comparison with the true outlines and a land-cover map.
  - **Training:** the record of our runs, pretrained against from scratch, and the same tile
    after 1 to 100 epochs.
  - **Outputs:** how to read what training writes, file by file, and the confusion matrix in four
    steps: TP, FP, FN and TN on a damage survey, a toy tile, our model's matrix at any threshold
    with examples for every cell, and the land-cover model's pixel matrix. Then the P, R, F1 and PR
    curves.
  - **Math:** box decoding, IoU and its losses, binary cross-entropy, the mask loss, NMS, AP and
    area errors, with widgets that compute.
  - **Coding:** two Python files, `YOLO_SpaceNet_data.py` (data and labels) and `YOLO_SpaceNet.py`
    (training, measuring, export), best run on Google Colab.
  - **Practice:** 37 questions, five of them experiments on the real model.

  22 new glossary terms. The README lists the licences of the imagery (CC BY-SA 4.0) and of the
  OpenStreetMap labels (ODbL).
- **MLP chapter:** a new Theory section on overfitting and the training, validation and test sets,
  with a network that memorizes 12 noisy points; the playground keeps a quarter of the points for
  testing.
- **Practice:** every chapter ends with five "Putting it together" questions, and a typical wrong
  number (a forgotten bias, the wrong logarithm, …) gets its own explanation.
- **Coding:** every Coding tab says how to run its Python file, with or without installing Python,
  and the file downloads from the page.

### Changed

- **CNN chapter:** it opens on its Theory tab, and teaches the smallest CNN first; Dropout and
  BatchNorm come last.
- **Top bar:** the home button sits on the right, next to the glossary.

### Known issues

- **YOLO labels:** the chapter's models were trained before two bugs in the label script were found
  (holes where two land-cover polygons overlap, and OpenStreetMap areas made of several pieces).
  `YOLO_SpaceNet_data.py` is fixed; the models will be retrained in a later release. (Done in 1.4.2.)

## [1.3.0] - 2026-11-22

The CNN chapter gets its Practice tab, so all three chapters now have one.

### Added

- **Practice tab in the CNN chapter:** 20 questions in the order of the Theory sections, on
  convolution, BatchNorm, activation, pooling, Dropout, softmax and optimization.
- **Experiments on the trained model:** the student predicts first, then the SimpleCNN that comes
  with the site really runs: on digits moved by 2 and by 8 pixels, and on a completely black image.
  The model's files are loaded only when the first experiment runs.

### Fixed

- **Top bar:** it no longer overflows the window with six tabs or with a wider font. If everything
  does not fit on one row, the controls move to a second row.

## [1.2.0] - 2026-11-22

The MLP chapter gets its Practice tab. This is also the first release on the site with the Practice
tab of the Perceptron chapter: 1.1.0 was tagged but never published, because its checks failed.

### Added

- **Practice tab in the MLP chapter:** 19 questions in the order of the Theory sections, on
  activations, the hidden layer, the loss, backpropagation, capacity and images. In prediction
  questions the chapter's real network runs in the browser and shows the result.

### Fixed

- **Phones:** with a wider font the last tab no longer falls out of sight; the tabs wrap to a
  second line when they do not fit.

## [1.1.0] - 2026-11-22

Students can now test themselves in the browser, without Python. The Perceptron chapter is the
first to have it.

### Added

- **Practice tab in the Perceptron chapter:** 15 questions in the order of the Theory sections.
  Multiple-choice and numeric questions give immediate feedback and say why an answer is wrong. In
  prediction questions the student decides first, then the real perceptron runs and shows the
  result.
- **Progress:** finished questions are kept in this browser and are not sent anywhere. The chapter
  and the start page show how many are done, and the progress can be reset.

### Changed

- On phones the Playground tab has a shorter Turkish name, so that five tabs fit on one line.

## [1.0.2] - 2026-11-22

The site checked in Firefox, in WebKit (Safari's engine) and on emulated phones.

### Fixed

- **CNN training:** a number typed into the training form while the page is still loading is no
  longer replaced by the default, so a 1-epoch run can no longer turn into 10 epochs.
- **Firefox:** a formula in the CNN chapter's optimization demo no longer produces invalid markup.
- **Safari:** resizing the charts and demos no longer raises a page error.
- **Phones and narrow windows:** moving the keyboard focus to the hidden top bar brings the bar
  back instead of making the page jump.

### Added

- `npm run test:browsers` runs the end-to-end tests in Firefox, WebKit and on an emulated Android
  phone and iPhone. The automatic checks run them too, without holding back publishing.

## [1.0.1] - 2026-11-22

A review of the whole project: fixes in every chapter, in training, in accessibility and in setup.

### Fixed

- **CNN training in the browser:** a run no longer waits while its tab is hidden, and memory no
  longer grows with every batch. If the GPU stops responding, the page says so and the next run
  continues with WebGL. Stop also works during validation and testing. "Before training" changes
  only after a run's first epoch, and a run that ends early is labelled as unfinished.
- **CNN chapter:** going back to the site's model also restores its charts and table. Switching
  models quickly no longer leaves the wrong weights in the Theory demos. Cross-entropy is right for
  very large logits. Clearing a drawing no longer shows an error.
- **Perceptron:** Regenerate keeps points placed by hand, the calculation shows the learning rate
  the step was made with, turning the boundary stays within the sliders' range, and a run cut off
  at the epoch limit is marked in the table.
- **MLP:** the loss demo says "at the minimum" only when it is there, and deleting the last point
  stops training.
- **Navigation:** Back after a glossary link returns to the same place, a reload keeps the reading
  position, a malformed address opens the first tab, and moving along the tabs with the arrow keys
  no longer fills the history.
- **Dashboard:** other web sites can no longer start or stop training through a browser on this
  computer, and malformed requests get a clear error.
- **Setup:** `start.bat` completes an interrupted installation and installs the smaller CPU build
  of PyTorch when there is no NVIDIA GPU.

### Changed

- **Accessibility:** text and buttons meet the WCAG AA contrast level in both themes, the keyboard
  focus is no longer lost or hidden under the top bar, and scrolling follows the system's "reduce
  motion" setting.
- The playgrounds stay responsive on slower computers, and animations stop when their tab is left.
- A chapter opened in English has its Glossary button in English, and the pages fit a 320 px
  screen in both languages.

### Added

- `requirements.txt` and setup steps for macOS and Linux.
- Automatic checks of the Python scripts and of the dashboard's start-up.

## [1.0.0] - 2026-11-20

The first release for students: the whole learning path works from GitHub Pages, from the
downloaded copy and from the Python dashboard, all built from one source (`web/`).

### Added

- The version and the date at the bottom of the start page and of the chapter menu, with a link
  to this list of changes.
- This changelog.

### Changed

- The Python dashboard (`dashboard.py`, `start.bat`) serves the same pages as the site. In the CNN
  chapter, training on the dashboard runs in PyTorch on this computer and is saved to
  `checkpoints/simple_cnn.pt`. Everywhere else it runs in the browser. Texts that hold for only
  one of the two (the run banner, the info popups, a few notes and glossary entries) are shown
  only where they apply.
- The old addresses `/perceptron` and `/mlp` lead to `perceptron.html` and `mlp.html`.
- `start.bat` builds the pages the first time it runs, if Node.js is installed.

### Removed

- `static/`, the dashboard's own copy of the pages.

## [0.4.0] - 2026-11-19

The learning path as a static site that needs no server and no Python.

### Added

- The site at https://itumekanik.github.io/myz303/, published by GitHub Actions after every
  change. A ZIP of the site can be downloaded from the start page; unpacked, it opens by
  double-clicking `index.html`, without internet.
- A start page: what the course is and the chapters of the learning path.
- The CNN chapter in the browser: inference and the Theory tab use SimpleCNN trained in PyTorch
  (99.29% test accuracy), and the Training tab trains it again on the student's GPU with
  TensorFlow.js. The trained model is kept in the browser until the student goes back to the one
  that comes with the site.

## [0.3.0] - 2026-11-19

The dashboard becomes a course: three chapters in historical order.

### Added

- Chapter 1, the perceptron (1958): theory with interactive demos, a playground, the math
  (including Novikoff's convergence proof) and `Perceptron.py` written from scratch.
- Chapter 2, the multilayer network (1986): XOR in the hidden space, the loss surface,
  backpropagation step by step, fitting a curve, a playground with 0 to 3 hidden layers, the
  math of backpropagation and `MLP.py` with a gradient check.
- The chapter menu behind the page title, and glossary terms for the new chapters.
- Learning goals at the start of every chapter, a recap at the end, and self-check questions in
  the CNN chapter.

### Changed

- The CNN chapter builds on chapters 1 and 2 instead of starting from zero.
- Exercises run from easy to hard, with hints.

### Fixed

- A teaching review corrected several claims, among them: XOR's stuck runs sit on a flat region,
  not a local minimum; 2×2 pooling is robust to about one pixel, not shift invariant; dropout
  prevents co-adaptation. Two broken exercises and the perceptron's ×2 button were fixed.

## [0.2.0] - 2026-11-17

The CNN dashboard explains itself.

### Added

- The Math tab: the mathematics of every SimpleCNN layer, with derivations revealed step by step
  and seven interactive examples.
- A glossary of key terms with cards and a searchable side panel.
- Info popups on the Training tab, with live values from the current settings.
- BatchNorm explained in six steps on Conv1's real output.
- The optimizers (SGD, Momentum, Adam) on a 3D loss surface.
- Formulas typeset with KaTeX.
- The last training run is kept across restarts of the dashboard.

### Changed

- The pages work from 320 px phones to wide screens.
- Back and Forward work across tabs and sections, and the address keeps the section.

## [0.1.0] - 2026-11-12

The first version: a dashboard (`dashboard.py`) for SimpleCNN on MNIST.

### Added

- Training, Inference and Theory tabs, with the network's layers, filters and maps shown for a
  drawn or chosen digit.
- The Coding tab: a step-by-step tutorial on `SimpleCNN.py`.
- A switch between the model before and after training.
- Turkish and English, a light and a dark theme, and `start.bat` to start it on Windows.
