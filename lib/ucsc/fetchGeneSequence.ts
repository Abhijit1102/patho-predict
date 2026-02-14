export async function fetchGeneSequence(
  chrom: string,
  start: number,
  end: number,
  genomeId: string,
): Promise<{
  sequence: string;
  actualRange: { start: number; end: number };
  error?: string;
}> {
  try {
    if (!start || !end || start >= end) {
      return {
        sequence: "",
        actualRange: { start, end },
        error: "Invalid genomic range",
      };
    }

    const chromosome = chrom.startsWith("chr") ? chrom : `chr${chrom}`;

    // UCSC API is 0-based start
    const apiStart = start - 1;
    const apiEnd = end;

    const apiUrl =
      `https://api.genome.ucsc.edu/getData/sequence` +
      `?genome=${genomeId};chrom=${chromosome};start=${apiStart};end=${apiEnd}`;

    const response = await fetch(apiUrl, {
      headers: {
        "User-Agent": "evo2-genome-browser",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return {
        sequence: "",
        actualRange: { start, end },
        error: "UCSC API request failed",
      };
    }

    const data = await response.json();
    const actualRange = { start, end };

    if (data.error || !data.dna) {
      return {
        sequence: "",
        actualRange,
        error: data.error || "Sequence not found",
      };
    }

    const sequence = data.dna.toUpperCase();

    return { sequence, actualRange };
  } catch (err) {
    return {
      sequence: "",
      actualRange: { start, end },
      error: "Internal error in fetch gene sequence",
    };
  }
}
