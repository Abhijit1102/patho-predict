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
