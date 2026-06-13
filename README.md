# CatalogFusion

CatalogFusion is a production-ready MVP for consolidating multiple supplier PDF catalogs into one master catalog PDF. Users upload PDFs, the app extracts text and embedded images when possible, calls Gemini or another OpenAI-compatible model through LangChain for structured product extraction, persists results in PostgreSQL with Prisma, and generates a downloadable PDF.

## Stack

- Next.js 16 App Router
- TypeScript
- Tailwind CSS
- Recoil
- Framer Motion
- Next.js Route Handlers
- Prisma ORM with PostgreSQL
- LangChain and a simple LangGraph workflow
- PDF text extraction and PDF generation

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create your environment file:

```bash
cp .env.example .env
```

3. Start PostgreSQL and set `DATABASE_URL` in `.env`.

4. Generate and push the Prisma schema:

```bash
npm run prisma:generate
npm run prisma:push
```

5. Configure Gemini:

```bash
GEMINI_API_KEY="your-key"
GEMINI_MODEL="gemini-3.5-flash"
```

CatalogFusion sends Gemini requests through Google's OpenAI-compatible endpoint by default. To use another OpenAI-compatible provider instead, set `OPENAI_API_KEY`, `OPENAI_BASE_URL`, and `OPENAI_MODEL`.

If no model API key is configured, CatalogFusion uses a deterministic fallback extractor so the upload flow still works locally.

6. Run the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Workflow

The catalog processing pipeline is implemented in `src/lib/langgraph/catalogWorkflow.ts`:

```text
START
-> Extract PDF Text
-> Extract Images
-> LLM Product Extraction
-> Save Products
-> Generate Catalog Summary
-> Generate PDF
-> END
```

## API Routes

- `GET /api/catalogs` - list catalogs
- `POST /api/catalogs` - upload and process multiple PDFs
- `GET /api/catalogs/[id]` - fetch one catalog with products
- `GET /api/catalogs/[id]/download` - download the generated master PDF

## Notes

- No authentication, payments, teams, Redis, queues, OCR microservices, vector database, or RAG are included.
- Embedded image extraction is best-effort and saves raw JPEG/PNG streams found inside PDF buffers.
- Uploaded and generated files are stored locally by default under `.data/`.
- The project includes Recoil-style atoms under `src/recoil/`. Because the current official `recoil` runtime crashes against Next.js 16's React bundle, the UI uses a small atom-backed compatibility hook in `src/recoil/useRecoilCompatState.ts` until Recoil ships a compatible release.
- Scripts run Next.js 16 in webpack mode for Recoil compatibility: `npm run dev` and `npm run build`.
