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
