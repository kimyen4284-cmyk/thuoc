import type { ClinicalCasePreset } from '../types/interaction';

export const QUICK_ADD_DRUGS: string[] = [
  'Warfarin',
  'Aspirin',
  'Clopidogrel',
  'Omeprazole',
  'Simvastatin',
  'Amiodarone',
  'Metformin',
  'Ibuprofen',
  'Ciprofloxacin',
  'Spironolactone',
];

export const CLINICAL_CASE_PRESETS: ClinicalCasePreset[] = [
  {
    id: 'cardio-anticoag',
    title: 'Tim mạch & Chống huyết khối',
    specialty: 'Nội tim mạch',
    patientNote: 'Bệnh nhân nam 68 tuổi, rung nhĩ kèm bệnh mạch vành mạn và trào ngược dạ dày',
    medicationsText: 'Warfarin, Aspirin, Clopidogrel, Omeprazole, Amiodarone',
  },
  {
    id: 'dyslipidemia-abx',
    title: 'Rối loạn lipid máu & Nhiễm khuẩn',
    specialty: 'Nội tổng quát',
    patientNote: 'Bệnh nhân nữ 59 tuổi đang điều trị mỡ máu cao và tăng huyết áp, mới khởi phát viêm phổi cộng đồng',
    medicationsText: 'Simvastatin, Amlodipine, Clarithromycin, Metformin',
  },
  {
    id: 'renal-nsaid',
    title: 'Tăng huyết áp & Đau khớp mạn',
    specialty: 'Cơ xương khớp · Thận',
    patientNote: 'Bệnh nhân nữ 72 tuổi suy tim nhẹ, eGFR 45 mL/phút/1.73m²',
    medicationsText: 'Enalapril, Furosemide, Ibuprofen, Spironolactone',
  },
  {
    id: 'fq-chelation',
    title: 'Kháng sinh Quinolon & Khoáng chất',
    specialty: 'Truyền nhiễm · Tiêu hóa',
    patientNote: 'Bệnh nhân nam 45 tuổi nhiễm khuẩn tiết niệu, có dùng bổ sung vi chất buổi sáng',
    medicationsText: 'Ciprofloxacin, Canxi carbonat, Sắt sulfat, Theophylline',
  },
];
