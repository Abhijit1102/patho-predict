import { GeneFromSearch, GeneDetailsFromSearch, GeneBounds, ClinvarVariant } from "@/types/genome";
import { Button } from "../ui/button";
import { ArrowLeft } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { GeneInformation } from "./gene-infomation";
import { GeneSequence } from "./gene-sequence";
import KnownVariant from "./known-variants";
import { VariantComparisonModal } from "./variant-comparison-modal";
import VariantAnalysis, { VariantAnalysisHandle } from "./variant-analysis";

export default function GeneViewer({
  gene,
  genomeId,
  onClose,
}: {
  gene: GeneFromSearch;
  genomeId: string;
  onClose: () => void;
}) {

  const [geneSequence, setGeneSequence] = useState("");
  const [geneDetail, setGeneDetail] = useState<GeneDetailsFromSearch | null>(null);
  const [geneBounds, setGeneBounds] = useState<GeneBounds | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingSequence, setIsLoadingSequence] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [startPosition, setStartPosition] = useState<string>("");
  const [endPosition, setEndPosition] = useState<string>("");

  const [actualRange, setActualRange] = useState<{ start: number; end: number } | null>(null);

  const [clinvarVariants, setClinvarVariants] = useState<ClinvarVariant[]>([]);
  const [isLoadingClinvar, setIsLoadingClinvar] = useState(false);
  const [clinvarError, setClinvarError] = useState<string | null>(null);

  // prevents strict-mode double execution
  const hasInitialized = useRef(false);

  const [comparisonVariant, setComparisonVariant] = useState<ClinvarVariant | null>(null);
  const [activeSequencePosition, setActiveSequencePosition] = useState<
    number | null
  >(null);
  const [activeReferenceNucleotide, setActiveReferenceNucleotide] = useState<
    string | null
  >(null);
  const variantAnalysisRef = useRef<VariantAnalysisHandle>(null);

  /* ------------------------------------------------------ */
  /* 1️⃣ Fetch gene details ONLY (no sequence here)          */
  /* ------------------------------------------------------ */

  useEffect(() => {
    if (!gene?.gene_id || !genomeId) return;
    if (hasInitialized.current) return;

    hasInitialized.current = true;

    const loadGeneDetails = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const res = await fetch(`/api/fetchGeneDetails/${gene.gene_id}`);
        if (!res.ok) throw new Error();

        const data = await res.json();

        const {
          geneDetails,
          geneBounds: fetchedBounds,
          initialRange,
        } = data;

        setGeneDetail(geneDetails);
        setGeneBounds(fetchedBounds);

        if (initialRange) {
          setStartPosition(String(initialRange.start));
          setEndPosition(String(initialRange.end));
        }

      } catch {
        setError("Failed to load gene information.");
      } finally {
        setIsLoading(false);
      }
    };

    loadGeneDetails();
  }, [gene?.gene_id, genomeId]);

  /* ------------------------------------------------------ */
  /* 2️⃣ Fetch sequence (separate effect — VERY important)  */
  /* ------------------------------------------------------ */

  const fetchGeneSequence = useCallback(
    async (chrom: string, start: number, end: number) => {
      if (!genomeId) return;

      try {
        setIsLoadingSequence(true);
        setError(null);

        const chromosome = chrom.startsWith("chr") ? chrom : `chr${chrom}`;

        const res = await fetch(
          `/api/fetchGeneSequence?chrom=${chromosome}&start=${start}&end=${end}&genome=${genomeId}`
        );

        if (!res.ok) {
          setError("Failed to fetch sequence");
          return;
        }

        const data = await res.json();

        if (data.error) {
          setError(data.error);
          return;
        }

        setGeneSequence(data.sequence);
        setActualRange(data.actualRange);

      } catch {
        setError("Failed to load sequence data");
      } finally {
        setIsLoadingSequence(false);
      }
    },
    [genomeId]
  );

  /* AUTO load sequence once bounds + range are ready */

  useEffect(() => {
    if (!geneBounds) return;
    if (!startPosition || !endPosition) return;
    if (!genomeId) return;

    const start = Number(startPosition);
    const end = Number(endPosition);

    if (isNaN(start) || isNaN(end)) return;
    if (start >= end) return;

    fetchGeneSequence(gene.chrom, start, end);
  }, [geneBounds, startPosition, endPosition, genomeId, fetchGeneSequence, gene.chrom]);

  /* ------------------------------------------------------ */
  /* 3️⃣ Manual load button                                 */
  /* ------------------------------------------------------ */

  const handleLoadSequence = useCallback(() => {
    if (!geneBounds) return;

    const start = Number(startPosition);
    const end = Number(endPosition);

    let validationError: string | null = null;

    if (isNaN(start) || isNaN(end)) {
      validationError = "Please enter valid start and end positions";
    } else if (start >= end) {
      validationError = "Start position must be less than end position";
    } else {
      const minBound = Math.min(geneBounds.min, geneBounds.max);
      const maxBound = Math.max(geneBounds.min, geneBounds.max);

      if (start < minBound) {
        validationError = `Start below minimum (${minBound.toLocaleString()})`;
      } else if (end > maxBound) {
        validationError = `End exceeds maximum (${maxBound.toLocaleString()})`;
      } else if (end - start > 10000) {
        validationError = "Selected range exceeds 10,000 bp view limit";
      }
    }

    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    fetchGeneSequence(gene.chrom, start, end);

  }, [startPosition, endPosition, geneBounds, fetchGeneSequence, gene.chrom]);
  
  // fetching clinical variants
  const hasFetchedClinvar = useRef(false);

  const fetchClinicalVariants = useCallback(async () => {
    if (!gene.chrom || !geneBounds) return;

    setIsLoadingClinvar(true);
    setClinvarError(null);

    try {
      const response = await fetch(
        `/api/fetchClinvarVariants?chrom=${gene.chrom}&min=${geneBounds.min}&max=${geneBounds.max}&genomeId=${genomeId}`
      );
      const data = await response.json();
      setClinvarVariants(data.variants ?? []);
    } catch {
      setClinvarError("Failed to fetch ClinVar variants");
      setClinvarVariants([]);
    } finally {
      setIsLoadingClinvar(false);
    }
  }, [gene.chrom, geneBounds, genomeId]); // ✅ stable, only changes when inputs actually change

  useEffect(() => {
    if (!geneBounds || hasFetchedClinvar.current) return;
    hasFetchedClinvar.current = true;
    fetchClinicalVariants();
  }, [geneBounds, fetchClinicalVariants]);

  const updatedClinvarVariant = (clinvar_id: string, updatedClinvarVariant: ClinvarVariant) =>{
    setClinvarVariants((currentVariants) => 
      clinvarVariants.map((v) => 
        v.clinvar_id == clinvar_id ? updatedClinvarVariant : v))
  }

  const showComparison = (variant: ClinvarVariant) => {
    if (variant.evo2Result) {
      setComparisonVariant(variant);
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-800"></div>
      </div>
    );
  }

  /* ------------------------------------------------------ */
  /* UI                                                     */
  /* ------------------------------------------------------ */

  return (
    <div className="space-y-6">
      <Button
        className="cursor-pointer text-white hover:bg-black/70"
        size="sm"
        onClick={onClose}
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to results
      </Button>

      <GeneInformation
        gene={gene}
        geneDetail={geneDetail}
        geneBounds={geneBounds}
      />
      
      <GeneSequence
        geneBounds={geneBounds}
        geneDetail={geneDetail}
        startPosition={startPosition}
        endPosition={endPosition}
        onStartPositionChange={setStartPosition}
        onEndPositionChange={setEndPosition}
        sequenceData={geneSequence}
        sequenceRange={actualRange}
        isLoading={isLoadingSequence}
        error={error}
        onSequenceLoadRequest={handleLoadSequence}
        onSequenceClick={() => {}}
        maxViewRange={10000}
      />

       <VariantAnalysis
        ref={variantAnalysisRef}
        gene={gene}
        genomeId={genomeId}
        chromosome={gene.chrom}
        clinvarVariants={clinvarVariants}
        referenceSequence={activeReferenceNucleotide}
        sequencePosition={activeSequencePosition}
        geneBounds={geneBounds}
      />

      <KnownVariant 
       refreshVariants={fetchClinicalVariants}
       showComparison={showComparison}
       updateClinvarVariant={updatedClinvarVariant}
       clinvarVariants={clinvarVariants}
       isLoadingClinvar={isLoadingClinvar}
       clinvarError={clinvarError}
       genomeId={genomeId}
       gene={gene}
      />

      <VariantComparisonModal
        comparisonVariant={comparisonVariant}
        onClose={() => setComparisonVariant(null)}
      />
    </div>
  );
}
