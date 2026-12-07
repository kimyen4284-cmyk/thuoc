import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import type { DrugInteractionItem, SeverityLevel } from '../types/interaction';

interface InteractionCardProps {
  interaction: DrugInteractionItem;
  index: number;
  isHighlighted: boolean;
}

function getSeverityDisplay(severity: SeverityLevel) {
  switch (severity) {
    case 'Nghiêm trọng':
      return {
        icon: AlertTriangle,
        textClass: 'text-[#9F1239]',
        surfaceClass: 'bg-rose-50 border-rose-200',
        cardBorderClass: 'border-rose-200',
        label: 'Nghiêm trọng',
      };
    case 'Trung bình':
      return {
        icon: AlertCircle,
        textClass: 'text-amber-800',
        surfaceClass: 'bg-amber-50 border-amber-200',
        cardBorderClass: 'border-[#E8DFDF]',
        label: 'Trung bình',
      };
    case 'Nhẹ':
    default:
      return {
        icon: Info,
        textClass: 'text-sky-800',
        surfaceClass: 'bg-sky-50 border-sky-200',
        cardBorderClass: 'border-[#E8DFDF]',
        label: 'Nhẹ',
      };
  }
}

export function InteractionCard({
  interaction,
  index,
  isHighlighted,
}: InteractionCardProps) {
  const sev = getSeverityDisplay(interaction.severity);
  const SeverityIcon = sev.icon;

  return (
    <article
      id={`interaction-${interaction.id}`}
      className={`bg-white border rounded-xl p-6 transition-all duration-200 ${
        isHighlighted
          ? 'border-[#B91C1C] ring-2 ring-[#B91C1C]/15'
          : sev.cardBorderClass
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5E60]">
            <span className="font-mono tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{interaction.interactionType}</span>
          </div>
          <h4 className="text-lg font-semibold text-[#1F191A] tracking-tight">
            {interaction.drugA}{' '}
            <span className="text-[#9E8E90] font-normal mx-1" aria-hidden="true">
              ×
            </span>{' '}
            {interaction.drugB}
          </h4>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${sev.surfaceClass} ${sev.textClass}`}
        >
          <SeverityIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Mức độ: {sev.label}</span>
        </div>
      </div>

      <div className="mt-5 pt-5 border-t border-[#F2EBEB] grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
        <div>
          <h5 className="text-xs font-semibold text-[#645456] mb-1.5">
            Cơ chế tương tác
          </h5>
          <p className="text-[15px] text-[#2A2223] leading-relaxed">
            {interaction.mechanism}
          </p>
        </div>

        <div>
          <h5 className="text-xs font-semibold text-[#645456] mb-1.5">
            Ảnh hưởng có thể gặp ở bệnh nhân
          </h5>
          <p className="text-[15px] text-[#2A2223] leading-relaxed">
            {interaction.clinicalEffect}
          </p>
        </div>

        <div>
          <h5 className="text-xs font-semibold text-[#645456] mb-1.5">
            Hướng xử trí & lời khuyên
          </h5>
          <p className="text-[15px] text-[#2A2223] leading-relaxed">
            {interaction.management}
          </p>
        </div>

        <div>
          <h5 className="text-xs font-semibold text-[#645456] mb-1.5">
            Chỉ số cần theo dõi
          </h5>
          <p className="text-sm font-mono text-[#4A3D3F] leading-relaxed">
            {interaction.monitoringParameters}
          </p>
        </div>
      </div>
    </article>
  );
}
