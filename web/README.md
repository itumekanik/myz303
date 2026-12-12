# AI learning path: the static site

The learning path of this repository (perceptron → MLP → CNN → …) as a static web site. It needs no
server and no Python: everything, including training the networks, runs in the browser.

- **Online:** https://itumekanik.github.io/myz303/, published on GitHub Pages by
  [.github/workflows/web.yml](../.github/workflows/web.yml).
- **Offline:** download `ai-learning-path.zip` from the start page, unpack it and double-click
  `index.html`. The same files work from the disk (`file://`) as from the web.
- **With PyTorch:** [dashboard.py](../dashboard.py) in the repository root serves the same pages
  (`dist/`) and answers the CNN chapter's requests itself, so training runs in PyTorch on this
  computer instead of in the browser (see "The Python dashboard" below).

Nine chapters are ready: 1 the perceptron, 2 the multilayer network (MLP), 3 the convolutional
network (CNN, SimpleCNN on MNIST), 4 object detection and segmentation (YOLO26 on aerial images),
5 recurrent networks (RNN, GRU and LSTM learning a building's response to earthquakes), 6 tokenization
and embeddings (BPE and word2vec on a corpus of Turkish civil-engineering texts), 7 the attention
mechanism (a layer of self-attention that fills blanks in the same corpus's sentences), 8 the
Transformer (a small GPT that writes text like the same corpus, a copy of it fine-tuned to answer
questions, and a Vision Transformer on MNIST), 9 retrieval and evidence-based answers (RAG: searching
fictional field notes and checking a GPT's answer against its source).

## For students

Open the site (or `index.html` of the downloaded copy) in a current Chrome, Edge, Firefox or Safari.
Pick a chapter on the start page; the title at the top left of every chapter opens the learning path.
The language (TR/EN) and theme switches are at the top right, the glossary next to them.

Expand **Chart values** below a graph to read its plotted samples with the keyboard or by touch. Use the
series picker when a graph has separate series, then move the sample slider with the arrow keys. In the
RNN's Inside tab, the heat map's moment and neuron sliders show the selected numeric values beside
each signal.

In the CNN chapter, the Inference and Theory tabs use a model that comes with the site (trained with
`SimpleCNN.py` in PyTorch, 99.29% test accuracy). The Training tab trains SimpleCNN again in your
browser, on your GPU: about 35–40 seconds per epoch on a gaming GPU, a few minutes per epoch on a
laptop's integrated GPU (lower the number of epochs to try it quickly). On a laptop with two GPUs,
choose "High performance" for the browser in the operating system's graphics settings. The model you
train is kept in this browser until you go back to the one that comes with the site.

In the RNN chapter the earthquakes and the building's response are computed in the page, and the
eight trained models come with the site (trained with `RNN_Earthquake.py` in PyTorch). The Training
tab trains a model again in your browser, on the CPU: the linear RNN in a few seconds, a GRU or an
LSTM in a minute or two.

In the embeddings chapter the page learns its two BPE tokenizers from the corpus (about a second) and
trains word2vec itself, on the CPU: an epoch takes under a second on three branches, about five seconds
on all fifteen. The three models of the Embedding space tab come with the site (trained with
`Embeddings_Corpus.py` in PyTorch).

In the attention chapter the three models come with the site (trained with `Attention_Corpus.py` in
PyTorch); the Training tab trains the same layer in your browser, on the CPU, on up to three branches:
about three seconds per epoch on two branches.

In the Transformer chapter the GPT and the ViT come with the site (trained with `Transformer_Corpus.py`
and `ViT_MNIST.py` in PyTorch); the page writes, scores and reads with them on the CPU. The Training tab
trains a small copying toy in your browser in about a minute. The Coding tab can make the page's GPT
into a file for Python (`gpt_page.npz`), so the Python file can be used without an hour of training on
a CPU.

## Development

Requires Node.js 22.18 or newer (the unit tests run the TypeScript files directly).

```bash
cd web
npm install
npm run dev          # http://127.0.0.1:5173/, rebuilds and reloads on every change
npm run build        # the site in dist/ (open dist/index.html, or `npm run preview`)
npm run check        # what CI runs: lint, typecheck, unit tests, build, end-to-end tests
```

| Command | What it does |
|---|---|
| `npm run lint` | ESLint and the Prettier format check |
| `npm run format` | formats the TypeScript, CSS, scripts and tests with Prettier |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |
| `npm test` | unit tests (`node:test`): the MLP engine's gradients, SimpleCNN's forward pass against PyTorch, the YOLO, RNN and text engines against Python, every Practice answer, chapter discovery |
| `npm run test:e2e` | Playwright: every page, both served over http and opened from `file://` (and a short training run on TensorFlow.js) |
| `npm run test:browsers` | the same tests in Firefox and WebKit (http and `file://`) and on an emulated Android phone and iPhone |
| `npm run preview` | serves `dist/` at http://127.0.0.1:4173/ |

The end-to-end tests use the installed Google Chrome locally and Playwright's Chromium on CI
(`npx playwright install chromium` once, if Chrome is not installed). `npm run test:browsers` needs
`npx playwright install firefox webkit` once. On GitHub they run when a version tag is pushed, and
their result does not affect the published site. Playwright's WebKit is close to Safari but is not
Safari, so a change that matters on Apple devices still deserves a look on a real one.

### Making a change

`web/` is the only copy of the pages: the site on GitHub Pages, the offline ZIP and the Python
dashboard all serve what is built from it.

1. Change the files under `src/` (or the Python files the Coding tabs show).
2. `npm run dev` and look at it in the browser; to see the CNN chapter train with PyTorch, also
   start the dashboard (`python dashboard.py` in the repository root): it serves the `dist/` that
   `npm run dev` keeps rebuilding, so reloading the page shows the change.
3. `npm run check`, then commit.
4. To release what changed, add a section to [CHANGELOG.md](../CHANGELOG.md) (`## [1.1.0] -
   2026-12-01`, what changed for the reader) and set the same version in `package.json`
   (`npm version 1.1.0 --no-git-tag-version`). The build takes the version and the date from the
   changelog and fails if the two differ. The pages show them at the bottom of the start page and
   of the chapter menu, with the commit the site was built from.
5. Pushes to `main` of `itumekanik/myz303` and pull requests to it run the checks; only that `main`
   publishes. The mirror repository gets the same pushes but runs no jobs. The workflow builds the site, checks
   the packaged civil model and compares the online page and ZIP build identifiers over
   HTTP before upload. After deployment it also checks the public download.
   To test packaging locally after `npm run build`, run `python tools/site_release.py package`
   in `web/`. This adds the ZIP and enables its link. Rebuild to return to the unpackaged site.
6. Before publishing, build a preview of the commit and approve it (below): only an approved build
   goes live, and the live site is then compared with it.

### Previewing a build and publishing it

`npm run stage` (`scripts/preview.mjs`) builds any commit the way CI builds it, keeps it next to the
others, and publishes the one that was approved. The working copy is never touched: each preview is
checked out into a temporary git worktree with LF line endings, gets its own `npm ci`, is built and
packaged with its ZIP, and is copied to `previews/<ref>-<commit>/` at the repository root (ignored
by git). Built this way, a preview is CI's build of the same commit byte for byte; the build of
d5fb864 matched the live site file for file.

```bash
npm run stage -- build main                       # or a branch, a tag, a commit
npm run stage -- build codex/some-branch
npm run stage -- list                             # previews, their commits, the approved one
npm run stage -- open main-5e622d8                # http://127.0.0.1:4180/ and the file:// path
npm run stage -- approve main-5e622d8             # the build to publish
npm run stage -- publish                          # what it would push (dry run)
npm run stage -- publish --yes                    # push, wait for the deployment, compare
npm run stage -- verify main-5e622d8 [--full]     # the live site against a preview, file by file
npm run stage -- remove main-5e622d8
```

A release then goes: write the changelog section and the version (step 4) and commit them with the
version tag; `build main`, look at it with `open`, `approve` it; `publish --yes`. Publishing refuses
an approval whose preview changed, a `main` that is not the approved commit, and anything that is
not a fast-forward of `myz303/main`. It pushes the commit and its tags to `myz303` (which publishes)
and to the mirror, waits for GitHub Pages to serve that commit, and compares the pages, scripts and
`build.json` with the preview (`--full` also fetches the data files), then the ZIP with
`tools/site_release.py verify`. A preview of a commit older than `tools/site_release.py` has no ZIP.

### The Python dashboard

`python dashboard.py` (or `start.bat` on Windows) serves `dist/` at http://127.0.0.1:8000/ and
adds `data-engine="server"` to every page it sends (`<html data-engine="server">`). Pages read
it through [shared/engine.ts](src/shared/engine.ts):

- the CNN page sends its `/api/*` requests to the server instead of answering them in
  `engines/cnn/backend.ts`; the server trains with PyTorch and saves the model to
  `checkpoints/simple_cnn.pt`, and nothing is loaded from `data/` or `vendor/`;
- text that is true for only one of the two is marked in the HTML (`data-engine="browser"` or
  `"server"`, also inside the texts of `help.js`, `tutorial.js` and the glossary; a block of the
  Coding tab takes `engine: "server"`), and the stylesheet hides the one that does not apply.

`dashboard.py` opens the course map by default. Use `--cnn` for the direct training shortcut.
The console warns when the page build and checkout have different commits or a build input
has changed since the pages were generated. The end-to-end tests
check the server mode without Python (`tests/e2e/server.spec.ts`: Playwright marks the pages and
answers `/api/status` as the dashboard would).

### The CNN chapter's data

`public/data/` holds what the CNN chapter needs from the Python side, written by
[tools/export_assets.py](tools/export_assets.py) from the dashboard's checkpoint and MNIST download:

| File | Content | Loaded |
|---|---|---|
| `cnn-trained.js` | the trained weights (float32, PyTorch layout) and the run's settings | when the page opens |
| `cnn-run.js` | that run: curves, filters, sample predictions, log | when the page opens |
| `cnn-initial.js` | the random weights that run started from ("before training") | when that model is chosen |
| `mnist-test.js` | the 10,000 test images | for test images (Inference, Theory) |
| `mnist-train.js` | the 60,000 training images, and which 12,000 are the validation set (the same split as `SimpleCNN.py`) | when a training run starts |

After training a new model with the Python dashboard, refresh them (from the repository root):

```bash
.venv/Scripts/python.exe web/tools/export_assets.py      # Windows; .venv/bin/python on macOS / Linux
```

The script also writes `tests/fixtures/cnn-parity.json`, PyTorch's outputs at every layer for a few
test images, which the unit tests compare with the TypeScript forward pass.

### The YOLO chapter's data

Two YOLO26n models trained on SpaceNet aerial tiles run in the page with ONNX Runtime Web (WebAssembly,
one thread). [tools/export_yolo_assets.py](tools/export_yolo_assets.py) writes:

| File | Content | Size |
|---|---|---|
| `yolo-seg.js` | instance segmentation (building, sports field): ONNX, float16 weights, float32 inputs and outputs | 6.8 MB |
| `yolo-sem.js` | semantic segmentation (background, building, road, green, water, parking), the same way | 3.9 MB |
| `yolo-samples.js` | eight validation tiles (two per city), their true polygons and land-cover masks, metres per pixel | 1.9 MB |
| `yolo-run.js` | the three training runs (curves per epoch, scores per class) and one tile predicted after 1, 5, 10, 25, 50, 75 and 100 epochs | 0.3 MB |
| `yolo-outputs.js` | the Outputs tab: the files of the instance model's run, its console lines, results.csv, label statistics, four batch pictures, the confusion matrix at 96 thresholds with example crops, the P/R/F1/PR curves and the land-cover pixel matrix | 1.5 MB |

and `tests/fixtures/yolo-parity.json`: OpenCV's resize, Ultralytics' letterbox, NMS, masks and AP on
small inputs, which `tests/unit/yolo.test.ts` compares with `engines/yolo/`. ONNX Runtime's own
WebAssembly binary is not in the repository: the build writes it to `data/ort-wasm.js` from
`node_modules/onnxruntime-web` (5.1 MB).

### The RNN chapter's data

Nothing is downloaded: the earthquakes (Kanai–Tajimi noise from a 32-bit generator) and the
building's response (Newmark) are computed in the page by `engines/rnn/quake.ts` and in Python by
`RNN_Earthquake.py`, number for number. [tools/export_rnn_assets.py](tools/export_rnn_assets.py) reads
the runs of `RNN_Earthquake.py` (`runs/rnn/`) and writes:

| File | Content | Size |
|---|---|---|
| `rnn-models.js` | the eight trained models (linear RNN, tanh RNN, GRU, LSTM for the linear and the yielding building): weights, training history, scores on the test and the strong records; and the MLP-with-a-window comparison | 0.3 MB |

and `tests/fixtures/rnn-parity.json`: records, predictions and gradients computed in Python, which
`tests/unit/rnn.test.ts` compares with `engines/rnn/`.

```bash
python RNN_Earthquake.py train linear            # and rnn, gru, lstm; again with --yielding; then window
python web/tools/export_rnn_assets.py
```

### The embeddings chapter's data

The corpus is in the repository ([corpus/](../corpus/)): 210 Turkish documents on fifteen branches and
English translations of 30 of them. The page splits words, learns BPE, counts and trains with
`engines/text/`, which gives the same numbers as `Embeddings_Corpus.py` (the same random generator,
the same tie rules, sums in the same order). [tools/export_text_assets.py](tools/export_text_assets.py)
trains what is missing with `Embeddings_Corpus.py` (kept in `runs/embeddings/`) and writes:

| File | Content | Size |
|---|---|---|
| `text-corpus.js` | every document's branch, kind, title and text (gzip); the Coding tab rebuilds `corpus.zip` from it | 1.1 MB |
| `text-models.js` | word2vec with two seeds and counting (PPMI + SVD): 6,775 words × 50 numbers of 8 bits each, the first model's context vectors, the training histories, and the 62 analogies with each model's answers | 2.0 MB |

and `tests/fixtures/text-parity.json`: words, BPE merges, TF-IDF, the classifier, co-occurrence, PPMI,
SVD and a small word2vec training computed in Python, which `tests/unit/text.test.ts` compares with
`engines/text/`.

```bash
python web/tools/export_text_assets.py            # from the repository root; trains what is missing
```

### The attention chapter's data

The page reads the corpus and chapter 6's word vectors from chapter 6's files and cuts the sentences
itself with `engines/attention/`, which trains the same model as `Attention_Corpus.py` step for step
(the same random generator, the same blanks, Adam as PyTorch computes it).
[tools/export_attention_assets.py](tools/export_attention_assets.py) trains what is missing with
`Attention_Corpus.py` on the CPU (kept in `runs/attention/`) and writes:

| File | Content | Size |
|---|---|---|
| `attention-models.js` | three models (attention with positions, the same weight, attention without positions): word vectors in 8 bits, the attention matrices and biases in float32, the training histories and test scores, the heads' distances | 1.7 MB |

and `tests/fixtures/attention-parity.json`: sentences, blanks, typed sentences as Python reads them, three
small trainings in float64 and two more kept as digests (no residual; five heads without positions on short
pieces), the shipped models' outputs and scores, the heads, the meanings and the branch classifier, which
`tests/unit/attention.test.ts` compares with `engines/attention/`.

```bash
python web/tools/export_attention_assets.py       # after export_text_assets.py; trains what is missing
```

The **Pretraining on training documents only** comparison loads `attention-train-only.js` on demand. It includes all four
combinations of learned/equal weights and sine/no position codes. The 150 training documents provide the
vocabulary, SGNS word vectors and attention weights. Another 15 documents select the epoch and 45 documents
provide the test blanks. Scores describe the packed weights used by the browser. Unknown words can appear
in test inputs but are excluded as answers, so the test blank count differs from the chapter 6 vocabulary
used by the archival example above.

```bash
python Attention_Corpus.py compare --init train-word2vec  # uses CUDA when available, else CPU
python web/tools/export_attention_assets.py --train-only
```

The checkpoints and train-only SGNS cache are stored separately in `runs/attention-train-only/`. Supply
the same `--run-dir` to both commands to use a different location.

### The Transformer chapter's data

The page reads the corpus from chapter 6's file and MNIST's test digits from chapter 3's, and runs the
models with `engines/transformer/`, which gives the same numbers as PyTorch in float64 and trains small
GPTs and the copying toy step for step as PyTorch does (the same random generator, AdamW as PyTorch
computes it). [tools/export_transformer_assets.py](tools/export_transformer_assets.py) trains what is
missing with `Transformer_Corpus.py` and `ViT_MNIST.py` (on a GPU if there is one: about 50 minutes on an
RTX 2060 when nothing is there yet; kept in `runs/transformer/` and `runs/vit/`) and writes:

| File | Content | Size |
|---|---|---|
| `transformer-models.js` | the GPT (its tokenizer's merges; matrices in 8 bits per row, the rest in float32), its training record with texts written along the way, fourteen variants with their curves and texts, the counting models' and the heads' numbers, the pretraining table, the ViT (8 bits) and its tables against chapter 3's CNN | 1.75 MB |

and `tests/fixtures/transformer-parity.json`: texts as Python's tokenizer cuts them, the shipped GPT's
scores, attention, logit lens and losses, texts written with several sampling settings, the heads and the
copy test, the counting models, four small trainings in float64, the copying toy and the ViT's outputs,
which `tests/unit/transformer.test.ts` compares with `engines/transformer/`.

```bash
python web/tools/export_transformer_assets.py     # after export_text_assets.py; trains what is missing
python web/tools/export_transformer_assets.py --evaluation-only
```

The evaluation-only command reuses the existing GPT checkpoints and the browser's packed weights.
It checks that the tokenizer and main weights match the shipped model before it rewrites the test
scores. GPT and the counting models score the same test targets, including the last partial
window, with input context reset at the same boundary. The previous scores and the training
records stay in the export. This mode needs an existing export and does not train any model.

### The chat fine-tuning lab

Open **Ask both models** on the course map or go to `transformer.html#sohbet/tc-question`.
The language selector translates the interface. The tiny GPTs take Turkish questions and run locally.
For a controlled comparison, give both models the same role markers. The prompt experiment
also keeps the two outputs from the base weights alone. Unknown characters and collisions with
the previous run are shown next to the input. In **Training**, change the loss mask and inspect
the total, number of scored targets and mean without changing the underlying probabilities.

#### Civil engineering models

The default chat model is `transformer-civil.js`, a supervised fine-tune of the packaged base GPT
using 56 Turkish topics, course questions, short quotations and examples with insufficient evidence.
[The curriculum](tools/civil_curriculum.tsv) contains short teaching definitions and alternative names.
These AI-assisted examples have automated checks and no independent engineering review.
The older `transformer-chat.js` checkpoint remains available from the selector. The archived
assessment buttons use the checkpoints and prompt budgets for which those results were recorded.

Chapter 9's `retrieval.html#deneme/rr-civil` uses the same source panel as Chat.
A rule-based Turkish search keeps each glossary heading together with its paragraph, handles
common suffixes, then selects a relevant sentence. The teaching cards supply additional terms
when the glossaries have no corresponding entry. A card that also served as a training target is
explicitly marked. A question typed with Turkish letters is matched with the letters it uses (so
"kurlar" is not "kür"); one typed without them is matched with the letters folded. The claim worksheet below searches all paragraphs and can turn off the glossary
boost. Its language selector is independent of the interface language.

For a source that fits the context and vocabulary, a separate GPT checkpoint
(`transformer-quotation.js`) tries to reproduce the selected evidence. The source text is
always taken directly from the document. The quotation model was trained on most glossary
sentences (all but six held-out concepts), so a literal match mostly shows recall of a training
target: it reproduced only two of the eight evaluated sentences it had not seen, and when words in a
passage were changed it wrote the trained words. A literal match therefore does not show that the
model read the sentence from its input. The learner
must still check relevance, units and the substance of a claim. The unverified draft can be
inspected alongside the actual prompt. These tools cannot establish the safety of a structure
or fill in missing project measurements.

Run these checks from the repository root, using the local Python environment and Node 22.18+.

```bash
python web/tools/train_civil.py --check
python web/tools/train_quotation.py --check
node web/tools/eval-civil.mjs --verbose
node web/tools/eval-civil.mjs --postcheck
```

The Node evaluation replays quantized browser weights. It reports exact chat matches, retrieval
rank, source type, abstentions, and literal quotation matches among prompts that fit. The
development and transfer probes are excluded from the supervised prompt sets word for word, but
every development question is within one or two words of a training prompt ("Beton kürünün amacı
nedir?" against "Beton kürünün amacı ne?"), so the exact-match score mostly measures recall of
taught wordings. These probes informed development. The post-check uses additional phrasings written after both models were
frozen. Its results prompted a change in the glossary ranking only. Use `--sweep` for a
separate template-based coverage check. These checks do not measure general engineering accuracy.

To rebuild the weights, run `python web/tools/train_civil.py` followed by
`python web/tools/train_quotation.py`. Both commands replace the corresponding packaged file.
Training uses CUDA when available. `--device cpu` is also supported. Device and library
differences can change the selected weights. Re-run the checks after training.

#### Archived chat experiment

```bash
python web/tools/train_transformer_chat.py
```

Run the command from the repository root with PyTorch and NumPy installed. It starts from the
shipped base model's packed weights and reads the Turkish examples in `web/tools/chat_curriculum.json`.
It writes its checkpoint under `runs/transformer-chat/` and the browser weights under
`web/public/data/`. Use `--device cpu` for a CPU run and `--export-only` to reuse the checkpoint.
The supervised loss covers the reply tokens and end marker. Validation uses new questions about
taught concepts to select the checkpoint. Separate test sets measure new questions about taught
concepts and questions about unseen topics. The tab shows the reference-answer loss and actual
greedy outputs so students can inspect an answer even when its format looks convincing.

The [versioned provenance correction](tools/chat_provenance_v2.json) supersedes the authorship
notes in the two original chat JSON files. Codex helped create those exercises and fictional
records. The automated checks measure consistency with the archived examples and outputs.
Independent expert review of the answers is undocumented. Run `python web/tools/verify_archives.py`
from the repository root to check the archived inputs, assigned splits and linked model fingerprints.
Keep the originals intact when preparing a new dataset version.

The separate answer and abstention assessment uses `web/tools/chat_assessment.json`. Questions in
this file come from families outside the training and validation data. The same inputs are shown to
the base GPT, the previous chat checkpoint and the current one. The rubric checks for required
phrases, known contradictions and a standalone admission that the source is insufficient. Open a
case to inspect the full answer and the rules behind its label. A reply marked unverified needs
reading by a person. The earlier model's generated replies are archived in
`web/tools/chat_assessment_previous.json`. Supply its packed export with `--previous` to regenerate
that archive.

### Short answers with literal evidence

The grounded-answer model adds training cases for numbers and units, definitions, conflicting
records and missing sources. From the repository root, recreate the lesson recipe with:

```bash
python web/tools/train_transformer_chat.py --evidence --steps 2100 --eval-every 140 --batch 32
```

This run stores a separate checkpoint under `runs/transformer-chat-evidence/`. The fixed questions
in `web/tools/chat_evidence_holdout.json` are evaluated after checkpoint selection. The table in Chat
reports the short-answer rule, a verbatim match to the expected citation sentence and appropriate
abstention. The exact model answers and source passages can be inspected in the same panel.

### Sentence IDs as evidence

The separate `transformer-citations.js` checkpoint starts from the packaged free-quotation model
and learns to name a source sentence such as `P1.2`. Recreate it from the repository root with
`python web/tools/train_transformer_citations.py`. The previous model file supplies both the starting
weights and the free-quotation comparison. The new checkpoint stays in
`runs/transformer-chat-citations/`.

The lesson runs the same question and complete passages through both models with a 32-token reply
budget. The source formatting differs and all sentences actually sent are visible. The browser
looks up the selected ID among those sentences and renders the original text. The held-out report
measures answers, expected evidence, their joint success and appropriate abstention. Read the cited
sentence alongside the answer to check whether a valid ID really supports it.

### Select evidence before generating

Run `python web/tools/train_transformer_evidence_first.py` from the repository root to fit the
sentence ranker and write the frozen comparison. The ranker learns weights for features such as
question overlap, units and wording about source authority. Validation chooses the minimum score
and the minimum gap between the top two sentences. The same packed sentence-ID GPT answers in
both conditions. It sees either all the input sentences or only the sentence that the ranker chose,
with its original ID. A ranker abstention stops before generation.

In RAG, score the sentences first and inspect the choice before running the answer. The Chat tab
also includes held-out pairs with source positions swapped. The report separates the ranker's
selection from answer and citation correctness after generation.

After generating the one-sentence draft, open **Check the answer against its source**. The browser
checks the cited ID and one literal number with its unit, when present. It puts free-text drafts
aside for manual review. In Chat's **answer check** (`transformer.html#sohbet/tc-answer-check`),
compare what happens when a unit changes and when the same number refers to a different object.
The table regrades the same 26 archived questions and shows both how many correct drafts were held
back and how many answers to unanswerable questions got through.

In **Change one word in the source** (`retrieval.html#deneme/rr-source-contrast`), switch between
two source sentences that differ in one word. Predict which version supports the same draft, then
compare the exercise feedback with the browser's amount check. The three examples change the object
counted, the property measured, or the approval status. You can also run the same GPT with both
sources and inspect its exact inputs and outputs. Each replay uses the same question and reply budget.

In **When sources disagree** (`retrieval.html#deneme/rr-source-conflict`), read two records before
deciding whether either supports a single answer. The exercises contrast equally authoritative
counts, a draft and an approved record, and measurements at different times. The optional model
replay reads both sources twice and reverses their order while preserving their IDs. Compare the
exact prompts, citations, and how each draft fares against the exercise key.

The **final experiment** (`retrieval.html#alistirma/rr-course-finish`) ranks the same passages with
TF-IDF and mean word2vec vectors. Each search has the same `k` and uses the same Turkish query.
Then the same sentence-ID GPT runs without sources and with each method’s hits. The learner records
which method retrieves the relevant passage and whether the generated draft uses it. The summary
includes the question, query, `k`, supplied passages, model drafts and the learner’s observation.

### From a completion to checking a claim

After generating a continuation, open **Turn this beginning into a question**. The Chat tab keeps the
original text visible while you rewrite the beginning as a question. After generating a reply, choose
one claim and open the RAG exit task. You can look up a passage in the course corpus or add an excerpt
from a source you have read. Record which words support or contradict the claim, or mark the available
evidence as insufficient. The worksheet records the reader's judgment.

The optional **15-minute learner pilot** in Generate times the steps through Chat and the RAG
worksheet. Its copyable summary includes step times, the evidence judgment and the observer's note.
The timers are kept locally for the session. See the [pilot guide](../review2/09-ogrenci-pilotu.md).

The prepared RAG experiment keeps the question, assistant weights and reply budget fixed. Forecast
which condition will help, then compare replies without context, with retrieved context and with the
known relevant passage supplied directly. The exact prompts show which passages fit. A case without
a known relevant passage has no direct-passage run. Separate source and answer checks show where the
pipeline went wrong.

## How it works

```
src/
  app/            the page shell (shell.html), the start page (landing.html, landing.ts)
  chapters/<id>/  one folder per chapter (see below)
  engines/        net.js: a small MLP with backpropagation, SGD and Adam (chapters 1–2)
    cnn/          SimpleCNN in the browser (chapter 3):
                    forward.ts   the forward pass in plain TypeScript (Inference, Theory)
                    backend.ts   dashboard.py's API (/api/status, /api/predict, …) answered locally
                    session.ts   a training run on TensorFlow.js (WebGPU, else WebGL)
                    store.ts     the browser's own model (IndexedDB)
                    data.ts, weights.ts, drawing.ts, tf.ts
    yolo/         YOLO26n in the browser (chapter 4), matching Ultralytics step by step:
                    image.ts     letterbox and OpenCV's bilinear resize, byte for byte
                    detect.ts    the 8400 candidates, confidence filter, NMS
                    masks.ts     masks from 32 prototypes, area in m²
                    metrics.ts   matching, precision, recall, AP
                    model.ts     ONNX Runtime Web: loading and running both models
    rnn/          recurrent networks in the browser (chapter 5), matching PyTorch:
                    quake.ts     synthetic earthquakes and the building (Newmark), as in RNN_Earthquake.py
                    cells.ts     linear RNN, tanh RNN, GRU, LSTM: forward pass, BPTT, clipping, Adam
                    train.ts     training in slices (the page keeps drawing), with a cosine learning rate
                    metrics.ts   NRMSE, peaks, permanent drift, eigenvalues → period and damping
                    signals.ts   every signal inside a cell, one neuron's sums, weight blocks, saturation
    text/         tokenization and embeddings (chapter 6), matching Embeddings_Corpus.py:
                    text.ts      Turkish lower case, words, paragraphs, the documents kept apart
                    stats.ts     Zipf and Heaps
                    bpe.ts       BPE (learning with a heap, splitting), the token cost of two languages
                    tfidf.ts     TF-IDF, search, the branch classifier (softmax regression, Adam)
                    count.ts     co-occurrence, PPMI, a randomized SVD
                    sgns.ts      word2vec: skip-gram with negative sampling, trained in slices
                    space.ts     neighbours, analogies, Procrustes, PCA, the branch of every word
                    linalg.ts    the small dense linear algebra they need
                    corpus.ts    loading the corpus and the trained models
    attention/    the attention mechanism (chapter 7), matching Attention_Corpus.py:
                    sentences.ts sentences, the three sets, blanks
                    model.ts     one layer of self-attention: forward, backward by hand, Adam, training
                    pool.ts      the branch classifier of Theory 3 (one learned query)
                    read.ts      the heads' distances, a word's vectors in context, frequency alone
                    data.ts      loading the trained models
    transformer/  the Transformer (chapter 8), matching Transformer_Corpus.py and ViT_MNIST.py:
                    tokens.ts    GPT-2-style pre-tokens and BPE on the raw text, [DOC] and [?]
                    gpt.ts       the GPT: forward with a KV cache, backward by hand, AdamW, clipping
                    sample.ts    temperature, top-k, top-p, writing
                    ngram.ts     counting models with Kneser–Ney smoothing
                    read.ts      the logit lens, surprise, the heads' averages, the copy test
                    train.ts     training small GPTs and the copying toy
                    vit.ts       the Vision Transformer, [CLS]'s attention, the position vectors
                    corpus.ts    the documents as token streams, bits per character
                    copies.ts    finding written text in the training text
                    data.ts      loading the models
    rand.ts       mulberry32, the random generator of chapters 5–8 (the same numbers as in Python)
    run.ts        long computations in slices, so the page keeps drawing
    data.ts       loading the data files in public/data/
  shared/         what every chapter page uses: i18n, core (navigation, charts, chapter menu),
                  kit (planes, graphs, controls), lesson (Math and Coding tabs), codeview,
                  glossary/, math (KaTeX), switches (theme, language), page (tabs and hooks)
  styles/         app.css = KaTeX + style.css + landing.css
public/data/      the data files of chapters 3–8 (tools/export_*.py)
scripts/          build.mjs, dev.mjs, serve.mjs, chapters.mjs (chapter discovery),
                  release.mjs (the version, from CHANGELOG.md)
tools/            export_assets.py (Python: checkpoint and MNIST → public/data/),
                  export_yolo_assets.py (Python: the YOLO models and tiles → public/data/),
                  export_rnn_assets.py (Python: the RNN chapter's models → public/data/),
                  export_text_assets.py (Python: chapter 6's corpus and models → public/data/)
tests/            unit/ (node:test), e2e/ (Playwright), fixtures/
```

**Opening from the disk.** Browsers refuse `fetch()`, `<script type="module" src>`, workers from
files and font files on a page opened from `file://`. So `scripts/build.mjs` (esbuild) bundles every
page into one classic script (IIFE), bundles the Python sources of the Coding tabs as text, and
inlines KaTeX's fonts into the stylesheet. The page scripts and the stylesheet carry a content hash
in their names, so a new release never runs with an old copy of them from the browser's cache; the
files in `data/` and `vendor/` keep their names. Data files are scripts too (`window.__AI_DATA__[name] = …`, binary arrays as
base64, gzip-compressed where it helps) loaded with a `<script>` tag when they are needed, and
TensorFlow.js is loaded the same way (from `vendor/`) only when a training run starts.

**The CNN chapter without a server.** Its page code (`chapters/cnn/app.js`, `theory.js`) was
written for the Python dashboard's API. `engines/cnn/backend.ts` answers the same requests with the
same JSON, so the page works as before: predictions come from the TypeScript forward pass (a few
milliseconds per image, the same numbers as PyTorch to 1e-3), training from TensorFlow.js. A run in
the browser uses `SimpleCNN.py`'s settings, validation split, initialisation, optimizer and layers,
but another random generator, so it gets close to PyTorch's results rather than repeating them.

**Chapters.** `src/chapters/<id>/chapter.json` describes a chapter (see
[chapter.schema.json](src/chapters/chapter.schema.json)): its place on the path (`order`), title,
year, and `status`. A `planned` chapter appears as "coming soon". A `ready` chapter also has:

- `main.js`: the page's entry point, importing its modules in start-up order;
- `panels.html`: the tab panels inside `<main>`;
- `logo.svg`: the logo in the top bar;
- optionally `badges.html` (more badges in the top bar), `before-main.html` and `after-main.html`.

The build finds the folders, numbers the chapters, generates `<id>.html` from `src/app/shell.html`
and gives every page the chapter list (the chapter menu, the start page, glossary links). Adding a
folder is all it takes to add a chapter.

**Ported code.** The chapter content and the shared UI came from the Python dashboard's former
`static/` folder as JavaScript modules with explicit imports. They are still JavaScript
(`allowJs`, not type checked); new code is TypeScript in strict mode (erasable syntax only, so
Node runs the unit tests without a build step). Code that runs early but needs a module loaded later (core.js → the glossary
panel) goes through `shared/page.ts` hooks, so the module graph has no cycles.

## Licenses

The repository's own code is MIT. KaTeX (MIT) is bundled into the stylesheet and the page scripts.
TensorFlow.js (Apache 2.0) is copied to `vendor/`. MNIST (Yann LeCun, Corinna Cortes, Christopher
Burges; CC BY-SA 3.0) is in `public/data/` as the original files.

The YOLO chapter brings in more licenses:

| Part | License |
|---|---|
| ONNX Runtime Web (bundled into the page script; its WebAssembly in `data/ort-wasm.js`) | MIT |
| SpaceNet 2 imagery and building outlines (the tiles in `yolo-samples.js`, the training data) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), SpaceNet on AWS |
| Sports fields, roads, green areas, water and parking (labels made from OpenStreetMap) | [ODbL](https://opendatacommons.org/licenses/odbl/), © OpenStreetMap contributors |
| Ultralytics YOLO26 (the training code and the pretrained weights the models started from) | [AGPL-3.0](https://www.ultralytics.com/license); Ultralytics counts models trained with it as covered by it |

So the two models in `yolo-seg.js` and `yolo-sem.js` are shared under AGPL-3.0, and the tiles and
labels under CC BY-SA 4.0 and ODbL, whatever the license of the code around them.

The RNN chapter brings in no other license: its earthquake records are synthetic, made by its own
code, and its models were trained with PyTorch (BSD-style license) on them. Real records (AFAD, ESM)
are not distributed with the site, because no terms allowing it were found; the Coding tab shows how
to load a record downloaded by the reader.

The embeddings chapter brings in no other license either: its corpus was written for this course by
Claude (Anthropic) and is shared under the repository's MIT license, and its models were trained on it
with PyTorch. Hugging Face's tokenizers (Apache 2.0) and gensim (LGPL-2.1) are used only by two optional
commands of `Embeddings_Corpus.py` (`hf`, `gensim`) and are not part of the site.

The attention chapter brings in no other license: its models were trained on the same corpus with
PyTorch. Hugging Face's transformers (Apache 2.0) and the Turkish BERT it downloads
(dbmdz/bert-base-turkish-cased) are used only by the optional `hf` command of `Attention_Corpus.py`
and are not part of the site.

The Transformer chapter brings in no other license: its GPT was trained on the same corpus and its ViT
on MNIST (as in chapter 3), both with PyTorch. Hugging Face's transformers (Apache 2.0) and the models it
downloads (dbmdz/bert-base-turkish-cased, google/vit-base-patch16-224-in21k) are used only by the
optional `hf` commands of `Transformer_Corpus.py` and `ViT_MNIST.py` and are not part of the site.

The chat and RAG material brings in no other license either. The chat models (`transformer-civil.js`,
`transformer-quotation.js`, `transformer-chat.js`,
`transformer-citations.js`) were fine-tuned from the chapter's GPT, the sentence ranker
(`transformer-evidence-first.js`) was fitted with the tools in `web/tools/`, and the attention runs in
`attention-train-only.js` were trained on the corpus's training documents, all with PyTorch. Their
questions, records and passages (`web/tools/chat_*.json`, `web/tools/evidence_first_holdout.json`,
`src/chapters/retrieval/cases.ts`) are fictional teaching material written for this course: they hold
no real measurements or records, and are shared under the repository's MIT license.
