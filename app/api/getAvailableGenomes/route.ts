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
