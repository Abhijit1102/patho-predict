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
