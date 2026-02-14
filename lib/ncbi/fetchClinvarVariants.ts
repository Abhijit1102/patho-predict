import { GeneBounds, ClinvarVariant } from "@/types/genome";

const SUPPORTED_GENOMES = new Set(["hg19", "hg38"]);

export async function fetchClinvarVariants(
  chrom: string,
  geneBound: GeneBounds,
  genomeId: string,
): Promise<ClinvarVariant[]> {

  // ClinVar only supports hg19 (GRCh37) and hg38 (GRCh38)
  if (!SUPPORTED_GENOMES.has(genomeId)) {
    return [];
  }

  const chromFormatted = chrom.replace(/^chr/i, "");

  const minBound = Math.min(geneBound.min, geneBound.max);
  const maxBound = Math.max(geneBound.min, geneBound.max);

  const positionField = genomeId === "hg19" ? "chrpos37" : "chrpos38";
  const searchTerm = `${chromFormatted}[chromosome] AND ${minBound}:${maxBound}[${positionField}]`;

  /* -------------------- STEP 1: ESEARCH -------------------- */

  const searchParams = new URLSearchParams({
    db: "clinvar",
    term: searchTerm,
    retmode: "json",
    retmax: "20",
  });

  const searchResponse = await fetch(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?${searchParams}`,
    {
      headers: { "User-Agent": "evo2-genome-browser" },
      cache: "no-store",
    }
  );

  if (!searchResponse.ok) {
    throw new Error("ClinVar search failed");
  }

  const searchData = await searchResponse.json();

  // No results is valid — not an error
  if (!searchData?.esearchresult?.idlist?.length) {
    return [];
  }

  const variantIds: string[] = searchData.esearchresult.idlist;

  /* -------------------- STEP 2: ESUMMARY -------------------- */

  const summaryParams = new URLSearchParams({
    db: "clinvar",
    id: variantIds.join(","),
    retmode: "json",
  });

  const summaryResponse = await fetch(
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?${summaryParams}`,
    {
      headers: { "User-Agent": "evo2-genome-browser" },
      cache: "no-store",
    }
  );

  if (!summaryResponse.ok) {
    const body = await summaryResponse.text();
    throw new Error(`Failed to fetch variant details: ${summaryResponse.status} — ${body}`);
  }

  const summaryData = await summaryResponse.json();
  const variants: ClinvarVariant[] = [];

  if (summaryData?.result?.uids) {
    for (const id of summaryData.result.uids) {
      const variant = summaryData.result[id];
      if (!variant) continue; 

      variants.push({
        clinvar_id: id,
        title: variant.title,
        variation_type: (variant.obj_type || "Unknown")
          .split(" ")
          .map(
            (word: string) =>
              word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
          )
          .join(" "),
        classification:
          variant.germline_classification?.description || "Unknown",
        gene_sort: variant.gene_sort || "",
        chromosome: chromFormatted,
        location: variant.location_sort
          ? parseInt(variant.location_sort).toLocaleString()
          : "Unknown",
      });
    }
  }

  return variants;
}