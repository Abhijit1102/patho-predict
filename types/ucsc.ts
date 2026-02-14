export interface UcscGenomeInfo {
  description: string;
  nibPath: string;
  organism: string;
  defaultPos: string;
  active: number;
  orderKey: number;
  genome: string;
  scientificName: string;
  htmlPath: string;
  hgNearOk: number;
  hgPbOk: number;
  sourceName: string;
  taxId: number;
}

export interface UcscGenomeApiResponse {
  downloadTime: string;
  downloadTimeStamp: number;
  dataTime: string;
  dataTimeStamp: number;
  ucscGenomes: Record<string, UcscGenomeInfo>;
}

export interface GenomeOption {
  id: string;
  name: string;
  sourceName: string;
  active: boolean;
}

export type OrganizedGenomes = Record<string, GenomeOption[]>;
