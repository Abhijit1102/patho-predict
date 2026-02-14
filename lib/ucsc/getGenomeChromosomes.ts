import type { ChromosomeFromSearch } from "@/types/genome";

export async function getGenomeChromosomes(genomeId: string) {
  const apiUrl = `https://api.genome.ucsc.edu/list/chromosomes?genome=${genomeId}`;

  const response = await fetch(apiUrl, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Failed to fetch chromosome list from UCSC API");
  }

  const chromosomeData = await response.json();

  if (!chromosomeData.chromosomes) {
    throw new Error("UCSC API error: missing chromosomes");
  }

  const chromosomes: ChromosomeFromSearch[] = [];

  for (const chromId in chromosomeData.chromosomes) {
    if (
      chromId.includes("_") ||
      chromId.includes("Un") ||
      chromId.includes("random")
    )
      continue;

    chromosomes.push({
      name: chromId,
      size: chromosomeData.chromosomes[chromId].size, // ⭐ FIX
    });
  }

  // chr1 → chr22 → chrX → chrY
  chromosomes.sort((a, b) => {
    const anum = a.name.replace("chr", "");
    const bnum = b.name.replace("chr", "");

    const isNumA = /^\d+$/.test(anum);
    const isNumB = /^\d+$/.test(bnum);

    if (isNumA && isNumB) return Number(anum) - Number(bnum);
    if (isNumA) return -1;
    if (isNumB) return 1;

    return anum.localeCompare(bnum);
  });

  return chromosomes;
}
