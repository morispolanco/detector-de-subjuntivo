
export interface SubjunctiveInstance {
  frase: string;
  verbo: string;
  explicacion: string;
  categoria: string;
}

export interface AnalysisResult {
  fileName: string;
  status: 'fulfilled' | 'rejected';
  data: SubjunctiveInstance[] | null;
  error: string | null;
  originalText: string;
}