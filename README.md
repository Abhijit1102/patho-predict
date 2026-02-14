# 🧬 Patho-Predict

> AI-powered genomic variant pathogenicity prediction — combining UCSC reference data, ClinVar annotations, and a Modal-deployed ML backend.

---

## Overview

**Patho-Predict** is a full-stack bioinformatics web application that predicts the clinical impact of single-nucleotide variants (SNVs). Enter a chromosomal position and an alternative nucleotide, and the app fetches the reference context, translates the codon change into an amino acid substitution, and runs it through a scoring pipeline to classify the variant as **Likely Pathogenic**, **Uncertain Significance**, or **Likely Benign**.

---

## Features

- 🔬 **Variant Pathogenicity Prediction** — codon-aware amino acid change detection with biochemical severity scoring
- 🧪 **ClinVar Integration** — highlights known variants at the queried position with their existing clinical classifications
- 🗺️ **UCSC Genome Browser Integration** — reference sequence fetched live for any supported genome assembly (hg38, hg19, mm39, etc.)
- 🔎 **Gene Search** — NCBI-powered gene lookup with chromosome and genomic coordinate resolution
- 📊 **Gene Viewer** — visualizes gene bounds and sequence context around the queried position
- ⚡ **Modal ML Backend** — serverless Python inference endpoint, auto-scaling with zero cold-start overhead in production

---

## Architecture

```
┌─────────────────────────────────────────┐
│           Next.js Frontend              │
│                                         │
│  GeneViewer ──► VariantAnalysis         │
│       │               │                 │
│  Gene Search     ClinVar Overlay        │
└────────────┬──────────┬─────────────────┘
             │          │
    ┌─────────▼──┐  ┌───▼──────────────┐
    │  Next.js   │  │   Next.js        │
    │  API Route │  │   API Routes     │
    │  /analyze  │  │  /clinvar        │
    │  Variant   │  │  /geneDetails    │
    │  WithAPI   │  │  /geneSequence   │
    └─────┬──────┘  │  /ucscGenomes    │
          │         │  /chromosomes    │
          │         │  /searchGenes    │
          │         └──────┬───────────┘
          │                │
    ┌─────▼──────┐   ┌─────▼──────────┐
    │   Modal    │   │  External APIs │
    │  FastAPI   │   │                │
    │  Endpoint  │   │  UCSC Genome   │
    │            │   │  NCBI ClinVar  │
    │  - UCSC    │   │  NLM Clinical  │
    │    ref     │   │  Tables        │
    │  - Codon   │   └────────────────┘
    │    lookup  │
    │  - Scoring │
    └────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14+, TypeScript, Tailwind CSS, shadcn/ui |
| API Routes | Next.js App Router API handlers |
| ML Backend | Python 3.11, Modal, FastAPI, Biopython |
| Genome Data | UCSC Genome Browser REST API |
| Variant Data | NCBI ClinVar, NLM Clinical Tables |
| Deployment | Vercel (frontend), Modal (ML inference) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- A [Modal](https://modal.com) account and CLI installed
- A [Vercel](https://vercel.com) account (for production deployment)

### 1. Clone the repository

```bash
git clone https://github.com/your-username/patho-predict.git
cd patho-predict
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the project root:

```env
# URL of your deployed Modal endpoint
ANALYZE_SINGLE_VARIANT_BASE_URL=https://your-modal-workspace--variant-small-predict.modal.run
```

### 4. Deploy the Modal backend

```bash
# Install Modal CLI
pip install modal

# Authenticate
modal setup

# Deploy the prediction endpoint
modal deploy modal_backend.py
```

Copy the printed endpoint URL into your `.env.local` as `ANALYZE_SINGLE_VARIANT_BASE_URL`.

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## API Reference

### `POST /api/analyzeVariantWithAPI`

Proxies a variant analysis request to the Modal ML endpoint.

**Request body:**
```json
{
  "position": 43168069,
  "alternative": "T",
  "genomeId": "hg38",
  "chromosome": "17"
}
```

**Response:**
```json
{
  "success": true,
  "input": { "chromosome": "17", "position": 43168069, "alt": "T", "genome": "hg38" },
  "prediction": {
    "classification": "Likely Pathogenic",
    "riskScore": 0.7,
    "confidence": "70.00%"
  },
  "evidence": { "refAA": "D", "altAA": "V" }
}
```

---

### `GET /api/clinvarVariants?chrom=chr17&min=43044295&max=43170245&genomeId=hg38`

Returns known ClinVar variants within a genomic region.

---

### `GET /api/searchGenes?query=BRCA1&genome=hg38`

Searches NCBI for genes matching the query string. Returns up to 10 results with symbol, name, chromosome, and GeneID.

---

### `GET /api/fetchGeneDetails/[geneId]`

Fetches detailed NCBI gene record for a specific GeneID.

---

### `GET /api/fetchGeneSequence?chrom=chr17&start=43044295&end=43170245&genome=hg38`

Fetches the raw DNA sequence for a genomic region from UCSC.

---

### `GET /api/ucscGenomes`

Returns all available UCSC genome assemblies, organized by organism.

---

### `GET /api/chromosomes?genome=hg38`

Returns the list of chromosomes for a given genome assembly.

---

## Prediction Model

The Modal backend scores variants using three independent signals combined in a weighted model:

```
risk = (0.45 × CADD-like) + (0.35 × ESM2-proxy) + (0.20 × Conservation)
```

| Signal | Method | Weight |
|---|---|---|
| **CADD-like** | Transition (0.4) vs transversion (0.85) penalty | 45% |
| **ESM2-proxy** | Biochemical amino acid group change severity | 35% |
| **Conservation** | GC% of 10-base window around variant position | 20% |

**Classification thresholds:**

| Risk Score | Classification |
|---|---|
| ≥ 0.65 | Likely Pathogenic |
| 0.45 – 0.64 | Uncertain Significance |
| < 0.45 | Likely Benign |

> **Note:** This is a research/educational heuristic model. It is **not a clinical diagnostic tool**. For clinical decision-making, use validated tools such as CADD, REVEL, or ClinVar-curated classifications.

---

## Project Structure

```
patho-predict/
├── app/
│   ├── page.tsx                        # Main application page
│   └── api/
│       ├── analyzeVariantWithAPI/      # Modal proxy route
│       ├── clinvarVariants/            # ClinVar fetch route
│       ├── fetchGeneDetails/[geneId]/  # NCBI gene details
│       ├── fetchGeneSequence/          # UCSC sequence fetch
│       ├── ucscGenomes/                # UCSC genome list
│       ├── chromosomes/                # Chromosome list
│       └── searchGenes/                # Gene search
├── components/
│   ├── custom-ui/
│   │   ├── variant-analysis.tsx        # Main variant input + results UI
│   │   └── gene-viewer.tsx             # Gene context visualization
│   └── ui/                             # shadcn/ui base components
├── lib/
│   ├── ncbi/
│   │   ├── fetchClinvarVariants.ts
│   │   └── fetchGeneDetails.ts
│   └── ucsc/
│       ├── fetchGeneSequence.ts
│       └── getGenomeChromosomes.ts
├── types/
│   ├── genome.ts
│   └── ucsc.ts
├── modal_backend.py                    # Modal ML inference endpoint
└── .env.local                          # Environment variables (not committed)
```

---

## Limitations & Future Work

- The codon lookup uses a fixed ±2 base window heuristic — a production system should integrate transcript/CDS models via [pyensembl](https://github.com/openvax/pyensembl) or the Ensembl REST API for frame-accurate codon resolution
- The ESM2 proxy replaces the actual ESM-2 log-likelihood scoring — integrating the real [ESM-2 model](https://github.com/facebookresearch/esm) via Modal GPU would significantly improve accuracy
- PhyloP/PhastCons conservation scores should replace the GC% proxy for true evolutionary conservation
- Indels and multi-nucleotide variants (MNVs) are not currently supported

---

## License

MIT License — see [LICENSE](./LICENSE) for details.
