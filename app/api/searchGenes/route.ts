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
