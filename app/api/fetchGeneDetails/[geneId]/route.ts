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
