"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useState } from "react";
import { ChromosomeFromSearch, GeneFromSearch, GenomeAssemblyFromSearch } from "@/types/genome";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { Mode } from "@/types/constant"
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import GeneViewer from "@/components/custom-ui/gene-viewer";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [genomes, setGenomes] = useState<GenomeAssemblyFromSearch[]>([]);
  const [selectedGenome, setSelectedGenome] = useState<string>("");
  const [chromosomes, setChromosomes] = useState<ChromosomeFromSearch[]>([]);
  const [selectedChromosome, setSelectedChromosome] = useState<string>("chr1");
  const [selectedGene, setSelectedGene] = useState<GeneFromSearch | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeneFromSearch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mode, SetMode] = useState<Mode>("search");

  useEffect(() => {
    const fetchGenomes = async () => {
      try {
        setIsLoading(true);

        const res = await fetch("/api/getAvailableGenomes");
        const data = await res.json();

        const humanGenomes = data?.genomes?.Human ?? [];

        setGenomes(humanGenomes);

        if (humanGenomes.length > 0) {
          setSelectedGenome(humanGenomes[0].id);
        }

      } catch (error) {
        console.error(error);
        setError("Failed to load genome data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchGenomes();
  }, []);

  useEffect(() => {
    if (!selectedGenome) return;

    const fetchChromosomes = async () => {
      try {
        setIsLoading(true);

        const res = await fetch(`/api/getGenomeChromosomes?genome=${selectedGenome}`);

        if (!res.ok) throw new Error("Failed request");

        const data = await res.json();
        console.log(data.chromosomes);
        setChromosomes(data.chromosomes);

      } catch (error) {
        console.error(error);
        setError("Failed to load chromosome data");
      } finally {
        setIsLoading(false);
      }
    };

    fetchChromosomes();
  }, [selectedGenome]);

  const performGeneSearch = async (query: string, genome: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const res = await fetch(
        `/api/searchGenes?query=${encodeURIComponent(query)}&genome=${genome}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (!res.ok) {
        throw new Error("Gene search request failed");
      }

      const data = await res.json();
      console.log("Search results:", data);

      setSearchResults(data.results ?? []);
    } catch (err) {
      console.error(err);
      setError("Failed to search genes");
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedChromosome || mode !== "browse") return;
    performGeneSearch(selectedChromosome, selectedGenome);
  }, [selectedChromosome, selectedGenome, mode]);

  const handleGenomeChange = (value: string) => {
    setSelectedGenome(value);
    setSearchResults([]);
    setSelectedGene(null);
  };

  const switchMode = (newMode: Mode) => {
    if (newMode === mode) return;

    setSearchResults([]);
    setSelectedGene(null);
    setError(null);

    if (newMode === "browse" && selectedChromosome) {
      performGeneSearch(selectedChromosome, selectedGenome);
    }

    SetMode(newMode);
  };

  const loadBRCA1Example = () => {
    SetMode("search");
    setSearchQuery("BRCA1");
    performGeneSearch("BRCA1", selectedGenome);
  };

  const handleSearch = async (e?: React.SyntheticEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    performGeneSearch(searchQuery, selectedGenome);
  };

  return (
    <div className="min-h-screen bg-[#e9eeea]">
      <header className="border-b border-[#3c4f3d]/10 bg-white">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">

          {/* LEFT — Brand */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <h1 className="text-xl tracking-wide text-[#2f3e30] font-semibold">
                Patho<span className="text-[#de8246]">Predict</span>
              </h1>
              <div className="absolute -bottom-1 left-0 h-[2px] w-full bg-[#de8246]"></div>
            </div>

            {/* Scientific descriptor */}
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-medium text-[#3c4f3e]">
                Protein Impact Predictor
              </span>
              <span className="text-xs text-[#3c4f3d]/70">
                Knowledge-Based In-Silico Variant Interpretation
              </span>
            </div>
          </div>

          {/* RIGHT — method badges */}
          <div className="hidden md:flex items-center gap-2 text-xs text-[#3c4f3d]/70">
            <span className="px-2 py-1 border border-[#3c4f3d]/20 rounded-md">
              Missense Mutation Analysis
            </span>
            <span className="px-2 py-1 border border-[#3c4f3d]/20 rounded-md">
              Heuristic Model
            </span>
          </div>

        </div>

          </div>
        </header>


      <main className="container mx-auto px-6 py-6">
        {
          selectedGene ? (
            <GeneViewer gene={selectedGene} genomeId={selectedGenome} onClose={() => setSelectedGene(null) }/>
          ) : (
            <>
                <Card className="mb-6 gap-6 border-none bg-white py-0 shadow-sm">
                  <CardHeader className="pt-4 pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-normal text-[#3c4f3d]/70">
                        Genome Assembly
                      </CardTitle>
                      <div>
                        Organism: <span className="text-xs text-[#3c4f3d]/60">Human</span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-4">
                    <Select 
                      value={selectedGenome} 
                      onValueChange={handleGenomeChange}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="h-9 w-full border-[#3c4f4d]/10">
                        <SelectValue placeholder="Select genome assembly" />
                      </SelectTrigger>

                      <SelectContent position="popper">
                        {genomes.map((genome) => (
                          <SelectItem key={genome.id} value={genome.id}>
                            {genome.id} - {genome.name} {genome.active ? "(active)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {selectedGenome && (
                      <p className="mt-2 text-xs text-[#3c4f3d]/60">
                        {genomes.find((genome) => genome.id === selectedGenome)?.sourceName}
                      </p>
                    )}
                  </CardContent>
                </Card>

                {/* Search */}
                <Card className="mt-6 gap-0 border-none bg-white py-0 shadow-sm">
                  <CardHeader className="pt-4">
                    <CardTitle className="text-sm font-normal text-[#3c4f3d]/70">
                      Browse
                    </CardTitle>
                  </CardHeader> 
                  <CardContent className="pb-4">
                    <Tabs value={mode} onValueChange={(value) => switchMode(value as Mode)}>
                      <TabsList className="mb-4 bg-[#e9eeea]">
                        <TabsTrigger className="data-[state=active]:bg-white data-[state=active]:text-[#3c4f3d]" value="search">
                          Search Genes
                        </TabsTrigger>
                        <TabsTrigger className="data-[state=active]:bg-white data-[state=active]:text-[#3c4f3d]" value="browse">
                          Browse Chromosomes
                        </TabsTrigger>
                      </TabsList>
                      
                      <TabsContent value="search" className="mt-0">
                        <div className="space-y-4">
                          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative w-full">
                              <Input
                                type="text"
                                placeholder="Enter gene symbol or name"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="h-9 pr-10"
                              />

                              <Button
                                type="submit"
                                className="absolute top-0 right-0 h-full cursor-pointer rounded-l-none bg-black text-white hover:bg-[#3c4f3d]/90"
                                size="icon"
                                disabled={isLoading || !searchQuery.trim()}
                              >
                                <Search className="h-4 w-4" />
                                <span className="sr-only">Search</span>
                              </Button>
                            </div>
                          </form>
                          <Button 
                            variant="link"
                            className="h-auto cursor-pointer p-0 text-[#de8246] hover:text-[#de8246]/80"
                            onClick={loadBRCA1Example}
                          >
                            Try BRCA1 example
                          </Button>
                        </div>
                      </TabsContent>
                      
                      <TabsContent value="browse" className="mt-0">
                        <div className="max-h-[150px] overflow-y-auto pr-1">
                          <div className="flex flex-wrap gap-2">
                            {chromosomes.length === 0 ? (
                              <p className="text-sm text-muted-foreground">
                                No chromosomes found
                              </p>
                            ) : (
                              chromosomes.map((chromosome) => (
                                <Button 
                                  key={chromosome.name} 
                                  size="sm"
                                  className={`h-8 cursor-pointer border-[#3c4f3d]/10 hover:bg-[#e9eeea] hover:text-[#3c4f3d] ${selectedChromosome === chromosome.name ? "bg-[#e9eeea] text-[#3c4f3d]" : ""}`}
                                  onClick={() => setSelectedChromosome(chromosome.name)}
                                >
                                  {chromosome.name}
                                </Button>
                              ))
                            )}
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>

                    {isLoading && (
                      <div className="flex justify-center py-4">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#3c4f3d]/30 border-t-[#de8246]"></div>
                      </div>
                    )}

                    {error && (
                      <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                      </div>
                    )}

                    {/* Search Results */}
                    {searchResults.length > 0 && !isLoading && (
                      <div className="mt-6 rounded-xl border border-[#d7e0d5] bg-[#f7faf6] p-4 shadow-sm">
                        
                        <div className="flex items-center justify-between">
                          
                          <h4 className="text-sm font-semibold text-[#2f3e2f]">
                            {mode === "search" ? (
                              <>
                                Search Results
                                <span className="ml-2 rounded-md bg-[#e4efe2] px-2 py-0.5 text-xs font-medium text-[#2f5a2f]">
                                  {searchResults.length} genes
                                </span>
                              </>
                            ) : (
                              <>
                                Chromosome {selectedChromosome}
                                <span className="ml-2 rounded-md bg-[#e4efe2] px-2 py-0.5 text-xs font-medium text-[#2f5a2f]">
                                  {searchResults.length} found
                                </span>
                              </>
                            )}
                          </h4>

                          {/* optional status */}
                          <span className="text-xs text-[#6b7c6a]">
                            {mode === "search" ? `Query: "${searchQuery}"` : "Browsing"}
                          </span>
                        </div>
                        
                      </div>
                    )}
                    {/* Gene Table */}
                      {searchResults.length > 0 && !isLoading && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-[#3c4f3d]/20 bg-white shadow-sm">

                          <Table>
                            <TableHeader>
                              <TableRow className="bg-[#e9eeea]/50 hover:bg-[#e9eeea]/70">
                                <TableHead className="text-xs font-semibold tracking-wide text-[#3c4f3d]">
                                  Symbol
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-[#3c4f3d]">
                                  Name
                                </TableHead>
                                <TableHead className="text-xs font-semibold tracking-wide text-[#3c4f3d]">
                                  Location
                                </TableHead>
                              </TableRow>
                            </TableHeader>

                            <TableBody>
                              {searchResults.map((gene, index) => (
                                <TableRow
                                  key={`${gene.symbol}-${index}`}
                                  className="hover:bg-[#f6faf5] transition-colors"
                                  onClick={() => setSelectedGene(gene)}
                                >
                                  <TableCell className="py-2 font-medium text-[#2f3e2f]">
                                    {gene.symbol}
                                  </TableCell>

                                  <TableCell className="py-2 text-[#3c4f3d]/90">
                                    {gene.name || "—"}
                                  </TableCell>

                                  <TableCell className="py-2 font-mono text-[#3c4f3d]">
                                    {gene.chrom}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>

                          </Table>

                        </div>
                      )}
                      {/* No Gene Found */}
                      {
                        !isLoading && !error && searchResults.length === 0 && (
                          <div className="flex h-48 flex-col items-center justify-center text-center text-gray-400">
                            <Search className="mb-4 h-10 w-10 text-gray-400"/>
                            <p className="text-sm leading-relaxed">{ mode === "search" ? "Enter a gene or Symbols and click search" : selectedChromosome ? "No gene found on this chromosomes" : "Selected a chromosome to view genes" } </p>
                          </div>
                        )
                      }
                  </CardContent>
                </Card>
            </>
          )
        }
      </main>
    </div>
  );
}