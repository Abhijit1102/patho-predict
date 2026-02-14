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
