export type SeverityLevel = 'Nghiêm trọng' | 'Trung bình' | 'Nhẹ';

export type InteractionMechanismType = 'Dược động học' | 'Dược lực học' | 'Hỗn hợp';

export interface RecognizedDrug {
  enteredName: string;
  activeIngredient: string;
  drugClass: string;
  metabolismOrElimination: string;
}

export interface DrugInteractionItem {
  id: string;
  drugA: string;
  drugB: string;
  severity: SeverityLevel;
  interactionType: InteractionMechanismType;
  mechanism: string;
  clinicalEffect: string;
  management: string;
  monitoringParameters: string;
}

export interface AnalysisSummary {
  totalDrugs: number;
  totalInteractions: number;
  severeCount: number;
  moderateCount: number;
  mildCount: number;
  overallAssessment: string;
}

export interface InteractionAnalysisResult {
  recognizedDrugs: RecognizedDrug[];
  summary: AnalysisSummary;
  interactions: DrugInteractionItem[];
  generalRecommendations: string[];
  disclaimer: string;
}

export interface ClinicalCasePreset {
  id: string;
  title: string;
  specialty: string;
  patientNote: string;
  medicationsText: string;
}
