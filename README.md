```typescript
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { position, alternative, genomeId, chromosome } = body;

    console.log("position : ", position)

    // validation
    if (!position || !alternative || !genomeId || !chromosome) {
      return NextResponse.json(
        { error: "Missing required parameters" },
        { status: 400 }
      );
    }

    // IMPORTANT: remove "chr"
    const cleanChromosome = chromosome.replace(/^chr/i, "");

    // ---- send JSON to Express server ----
    const apiResponse = await fetch(
      process.env.ANALYZE_SINGLE_VARIANT_BASE_URL!,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          position: position,
          alternative: alternative,
          genomeId: genomeId,
          chromosome: cleanChromosome,
        }),
        cache: "no-store",
      }
    );

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      return NextResponse.json(
        { error: "External API failed", details: errorText },
        { status: 500 }
      );
    }

    const data = await apiResponse.json();

    return NextResponse.json(data);

  } catch (error: any) {
    return NextResponse.json(
      { error: "Server error", details: error.message },
      { status: 500 }
    );
  }
}

```


```typescript
import { NextRequest, NextResponse } from "next/server";
import { fetchClinvarVariants } from "@/lib/ncbi/fetchClinvarVariants";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const chrom = searchParams.get("chrom");
    const min = searchParams.get("min");
    const max = searchParams.get("max");
    const genomeId = searchParams.get("genomeId");

    if (!chrom || !min || !max || !genomeId) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 }
      );
    }

    const variants = await fetchClinvarVariants(
      chrom,
      { min: Number(min), max: Number(max) },
      genomeId
    );

    return NextResponse.json({ variants }, { status: 200 });

  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to fetch ClinVar variants" },
      { status: 500 }
    );
  }
}

```


```typescript
import { NextResponse } from "next/server";
import { fetchGeneDetails } from "@/lib/ncbi/fetchGeneDetails";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ geneId: string }> } 
) {
  // unwrap the promise
  const resolvedParams = await params;

  // console.log("resolvedParams:", resolvedParams);

  const { geneId } = resolvedParams;

  if (!geneId) {
    return NextResponse.json(
      { error: "geneId is required" },
      { status: 400 }
    );
  }

  try {
    const data = await fetchGeneDetails(geneId);
    // console.log("fetched data:", data);

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("Error in GET /fetchGeneDetails/[geneId]:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from "next/server";
import { fetchGeneSequence } from "@/lib/ucsc/fetchGeneSequence";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const chrom = searchParams.get("chrom");
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    const genome = searchParams.get("genome");

    if (!chrom || !start || !end || !genome) {
      return NextResponse.json(
        { error: "Missing parameters" },
        { status: 400 }
      );
    }

    const result = await fetchGeneSequence(
      chrom,
      Number(start),
      Number(end),
      genome
    );

    return NextResponse.json(result, { status: 200 });

  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch sequence" },
      { status: 500 }
    );
  }
}

```


```typescript
import { NextResponse } from "next/server";
import {
  OrganizedGenomes,
  UcscGenomeApiResponse,
  GenomeOption,
} from "@/types/ucsc";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const response = await fetch(
      "https://api.genome.ucsc.edu/list/ucscGenomes",
      {
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: `UCSC failed (${response.status})` },
        { status: 500 }
      );
    }

    const genomeData: UcscGenomeApiResponse = await response.json();

    const genomes = genomeData.ucscGenomes;

    const structuredGenomes: OrganizedGenomes = {};

    for (const genomeId in genomes) {
      const g = genomes[genomeId];

      const organism = g.organism ?? "Other";

      const option: GenomeOption = {
        id: genomeId,
        name: g.description || genomeId,
        sourceName: g.sourceName || genomeId,
        active: Boolean(g.active),
      };

      if (!structuredGenomes[organism]) {
        structuredGenomes[organism] = [];
      }

      structuredGenomes[organism].push(option);
    }

    return NextResponse.json({ genomes: structuredGenomes });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to load genomes" },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from "next/server";
import { getGenomeChromosomes } from "@/lib/ucsc/getGenomeChromosomes";

// force dynamic (VERY IMPORTANT for APIs calling external services)
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const genomeId = req.nextUrl.searchParams.get("genome");

    if (!genomeId) {
      return NextResponse.json(
        { error: "Missing genome parameter" },
        { status: 400 }
      );
    }

    const chromosomes = await getGenomeChromosomes(genomeId);

    return NextResponse.json({
      success: true,
      genome: genomeId,
      chromosomes,
    });
  } catch (error) {
    console.error("Chromosome API error:", error);

    return NextResponse.json(
      { error: "Failed to fetch chromosome list" },
      { status: 500 }
    );
  }
}
import { GeneFromSearch } from "@/types/genome";
import { NextRequest, NextResponse } from "next/server";

// force dynamic (VERY IMPORTANT for APIs calling external services)
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const query = searchParams.get("query");
    const genome = searchParams.get("genome");

    if (!query) {
      return NextResponse.json(
        { error: "Missing gene query" },
        { status: 400 }
      );
    }

    const url = "https://clinicaltables.nlm.nih.gov/api/ncbi_genes/v3/search";

    const params = new URLSearchParams({
      terms: query,
      df: "chromosome,Symbol,description,map_location,type_of_gene",
      ef: "chromosome,Symbol,description,map_location,type_of_gene,GenomicInfo,GeneID",
    });

    const response = await fetch(`${url}?${params}`, {
      cache: "no-store", // VERY important (prevents Next caching old genes)
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "NCBI API error" },
        { status: 500 }
      );
    }

    const data = await response.json();

    const results: GeneFromSearch[] = [];

    // NCBI format: [count, ?, fieldMap, rows]
    if (data[0] > 0) {
      const fieldMap = data[2];
      const geneIds = fieldMap?.GeneID || [];

      for (let i = 0; i < Math.min(10, data[0]); i++) {
        if (i < data[3].length) {
          try {
            const display = data[3][i];

            let chrom = display[0];
            if (chrom && !chrom.startsWith("chr")) {
              chrom = `chr${chrom}`;
            }

            results.push({
              symbol: display[1],
              name: display[2],
              chrom: chrom || "",
              description: display[2],
              gene_id: String(geneIds[i] ?? ""),
            });
          } catch {
            continue;
          }
        }
      }
    }

    return NextResponse.json({
      query,
      genome,
      results,
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}


```
this are backend route for UI  app is called patho-predict using import modal
from pydantic import BaseModel

# -------- Small Image --------
image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "fastapi",
        "uvicorn",
        "requests",
        "biopython",
        "pandas"
    )
)


app = modal.App("variant-small", image=image)


class VariantRequest(BaseModel):
    position: int
    alternative: str
    genomeId: str
    chromosome: str


# ---------- UCSC BASE ----------
def get_reference_base(genome, chrom, pos):
    import requests

    url = f"https://api.genome.ucsc.edu/getData/sequence?genome={genome};chrom={chrom};start={pos-1};end={pos}"
    r = requests.get(url)
    return r.json()["dna"].upper()


# ---------- CODON → AA ----------
def get_amino_acid_change(genome, chrom, pos, alt):
    import requests
    from Bio.Seq import Seq

    ref = get_reference_base(genome, chrom, pos)

    start = pos - 2
    end = pos + 1

    url = f"https://api.genome.ucsc.edu/getData/sequence?genome={genome};chrom={chrom};start={start};end={end}"
    r = requests.get(url)
    codon = r.json()["dna"].upper()

    mutated = codon[:1] + alt + codon[2:]

    ref_aa = str(Seq(codon).translate())
    alt_aa = str(Seq(mutated).translate())

    return ref, ref_aa, alt_aa


# ---------- Conservation Score ----------
def conservation_score(ref_aa, alt_aa):
    """
    Simple biochemical severity approximation
    (acts as mini pathogenicity predictor)
    """

    damaging = {
        ("C","W"),("C","R"),("G","W"),("G","R"),
        ("P","L"),("P","S"),("W","G"),("W","C")
    }

    if ref_aa == alt_aa:
        return "Benign", 0.95

    if (ref_aa, alt_aa) in damaging:
        return "Pathogenic", 0.85

    # polarity / charge change
    polar = "STNQ"
    nonpolar = "AVLIMFWY"
    charged = "DEKRH"

    if (ref_aa in charged and alt_aa in nonpolar) or (ref_aa in nonpolar and alt_aa in charged):
        return "Likely Pathogenic", 0.70

    return "Uncertain", 0.50


# ---------- ENDPOINT ----------

@app.function(cpu=1, memory=1024)
@modal.fastapi_endpoint(method="POST")
def predict(request: VariantRequest):

    try:
        chrom = request.chromosome
        if not chrom.startswith("chr"):
            chrom = "chr" + chrom

        ref_base, ref_aa, alt_aa = get_amino_acid_change(
            request.genomeId,
            chrom,
            request.position,
            request.alternative
        )

        classification, risk = conservation_score(ref_aa, alt_aa)

        return {
            "success": True,
            "input": {
                "chromosome": chrom.replace("chr",""),
                "position": request.position,
                "alt": request.alternative,
                "genome": request.genomeId,
            },
            "prediction": {
                "classification": classification,
                "riskScore": risk,
                "confidence": f"{risk*100:.2f}%"
            },
            "evidence": {
                "refAA": ref_aa,
                "altAA": alt_aa
            }
        }

    except Exception as e:
        return {"success": False, "error": str(e)}
modal predict patho gene 
```

i want readme for this app
