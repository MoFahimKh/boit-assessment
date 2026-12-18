# Document Analysis

Upload `.txt` and `.csv` documents, give an instruction, and get a comparison of the documents: discrepancies, missing information and other findings. Each finding quotes its sources, and each quote is checked against the original text.

The AI step uses a **mock provider**, so no API key is needed.

## Setup

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:3000, and the SQLite database is created on first start.

To try it, upload the files in `samples/valid` and pick one of the example instructions. The files in `samples/invalid` each fail with a different reason.

| Command | Purpose |
|---|---|
| `npm run dev` | Run the client and server with reload |
| `npm run build` | Build both |
| `npm run typecheck` | Typecheck both |
| `npm start -w server` | Run the built server (API only) |

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | API port |
| `DB_PATH` | `server/data.db` | Database file |
| `API_URL` | `http://localhost:3000` | Where the Vite dev server sends `/api` requests |

## Architecture

React and Vite on the client; Express, SQLite (`better-sqlite3`) and Zod on the server; TypeScript throughout, in an npm workspace.

```
Upload    file → validate → extract text → documents table

Analysis  for each document, one at a time:
            extract facts (regex) → split into chunks → LLM call per chunk
          then:
            combine per-document results → check quotes → analyses table
```

| Server file (`server/src`) | Role |
|---|---|
| `validate.ts`, `extract.ts` | Upload checks, and a registry of extractors by file type |
| `chunk.ts` | Splits a document into chunks of up to 4,000 characters |
| `fact.ts` | Finds dates, rupee amounts, and PAN-like and GST-like IDs |
| `llm/` | Provider interface, mock provider, and output validation with one retry |
| `provenance.ts` | Marks a source as verified only if its quote appears in that document |
| `pipeline.ts` | Runs the analysis steps |

Key decisions:

- **Documents are never merged into one prompt.** Each model call receives text from one document. The combine step receives only per-document results, which keeps each finding traceable to its source.
- **Model output is untrusted.** It must match a Zod schema. If it doesn't, the call is retried once with the error included.
- **Verification is done in code, not by the model.** Only whitespace differences are tolerated.
- **One bad document doesn't stop the rest.** It is reported as `failed` with a reason.

### API

| Endpoint | Request |
|---|---|
| `POST /api/documents` | Multipart form with one file in the `file` field |
| `POST /api/analysis` | `{ "documentIds": [1, 2], "instruction": "..." }` |
| `GET /api/analysis/:id` | – |

Rejected requests return a 4xx status with `{ "status": "failed", "reason": "..." }`. A document that can't be read, or an analysis that fails, is saved and returns 201 with `status: "failed"`, so clients should check `status`.

## Assumptions

- Documents are UTF-8 text, up to 10 MB each.
- Documents use Indian formats: rupee amounts, PAN and GSTIN.
- There is a single trusted user, running the app locally.
- Analyses are small enough to finish within one HTTP request.
- A mock is acceptable in place of a real AI provider.

## Completed functionality

- Drag-and-drop upload of multiple files, with a status and error for each
- Validation of file type, size, empty files and binaries renamed as text
- Text and CSV extraction, with failures recorded
- Fact extraction, chunking, per-document analysis and a combined result
- Verified or not verified marks on every source
- Instruction box with three example prompts
- Results view with a comparison table, discrepancies, missing information and copy as Markdown
- Loading, empty and error states, with retry

## Known limitations

- **The mock doesn't understand language.** It matches keywords from the instruction and compares facts as literal text. It reports `15/03/2024` and `2024-03-15` as different, and can't tell a buyer's PAN from a supplier's.
- **"Verified" means the quote exists**, not that the claim is correct. A shortened quote also passes: "Rs 500" matches "Rs 5000".
- **ID checks are by pattern only.** GSTIN check digits aren't validated.
- **Unquoted CSV amounts can be ambiguous.** `INR 500,200` is read as one amount.
- **Later chunks of a large CSV don't include the header row.**
- **Refreshing the page clears the file list and results.** The data is still in the database, but the UI doesn't reload it.
- **There are no automated tests in the repository.** The features were checked with curl, scripts and a headless browser.

## Security considerations

In place:

- Uploads are limited by size and type, checked for binary content, and held in memory, so a user-supplied filename is never used as a path.
- All SQL uses prepared statements, and request bodies are validated with Zod.
- React escapes document text and model output when displaying them.

Not in place, and needed before any shared or public use:

- **Authentication and access control.** Anyone who can reach the API can analyze any document or read any analysis by guessing its ID.
- **Data protection.** Document text, which may contain PANs and financial details, is stored unencrypted with no deletion or retention policy.
- **Abuse limits.** There is no rate limiting, and no cap on documents per analysis.
- **Prompt injection defences.** With a real model, a document could contain text that tries to steer the output. Separate calls, schema checks and quote verification reduce the impact but don't prevent it.

## Productionising

1. **Access:** add authentication, document ownership, HTTPS and rate limits.
2. **Real AI provider:** implement `LLMProvider`, with timeouts, backoff, cost limits and a data-handling agreement that covers personal data.
3. **Background jobs:** move analysis to a queue. `POST` would return straight away and the client would poll `GET /api/analysis/:id`.
4. **Storage:** move to PostgreSQL with versioned migrations, keep original files in encrypted object storage, and add retention and deletion.
5. **Quality:** add unit, API and browser tests in CI, plus a set of documents with known answers to measure analysis accuracy.
6. **Operations:** add structured logs without document content, metrics, error tracking, backups and containerised deployment, with the client served as static files.
7. **Features:** add PDF and DOCX extractors, normalise dates and amounts before comparing them, and add a history of past analyses.
