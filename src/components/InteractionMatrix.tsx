import type { DrugInteractionItem, RecognizedDrug, SeverityLevel } from '../types/interaction';

interface InteractionMatrixProps {
  drugs: RecognizedDrug[];
  interactions: DrugInteractionItem[];
  onSelectInteraction: (interactionId: string) => void;
}

function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9à-ỹ]/gi, '');
}

function findPairInteraction(
  drugA: RecognizedDrug,
  drugB: RecognizedDrug,
  interactions: DrugInteractionItem[],
): DrugInteractionItem | undefined {
  const aCandidates = [normalizeName(drugA.activeIngredient), normalizeName(drugA.enteredName)];
  const bCandidates = [normalizeName(drugB.activeIngredient), normalizeName(drugB.enteredName)];

  return interactions.find((item) => {
    const itemA = normalizeName(item.drugA);
    const itemB = normalizeName(item.drugB);

    const matchForward =
      aCandidates.some((c) => c && (itemA.includes(c) || c.includes(itemA))) &&
      bCandidates.some((c) => c && (itemB.includes(c) || c.includes(itemB)));

    const matchReverse =
      bCandidates.some((c) => c && (itemA.includes(c) || c.includes(itemA))) &&
      aCandidates.some((c) => c && (itemB.includes(c) || c.includes(itemB)));

    return matchForward || matchReverse;
  });
}

function getCellStyle(severity: SeverityLevel | null): {
  bg: string;
  text: string;
  symbol: string;
  label: string;
} {
  if (severity === 'Nghiêm trọng') {
    return {
      bg: 'bg-rose-50 hover:bg-rose-100 border-rose-200',
      text: 'text-[#9F1239]',
      symbol: '✖',
      label: 'Nghiêm trọng',
    };
  }
  if (severity === 'Trung bình') {
    return {
      bg: 'bg-amber-50 hover:bg-amber-100 border-amber-200',
      text: 'text-amber-800',
      symbol: '▲',
      label: 'Trung bình',
    };
  }
  if (severity === 'Nhẹ') {
    return {
      bg: 'bg-sky-50 hover:bg-sky-100 border-sky-200',
      text: 'text-sky-800',
      symbol: '●',
      label: 'Nhẹ',
    };
  }
  return {
    bg: 'bg-[#FAF7F7] border-[#EFE8E8]',
    text: 'text-[#9B8C8E]',
    symbol: '—',
    label: 'Không ghi nhận',
  };
}

export function InteractionMatrix({
  drugs,
  interactions,
  onSelectInteraction,
}: InteractionMatrixProps) {
  if (drugs.length < 2 || drugs.length > 10) {
    return null;
  }

  return (
    <section
      aria-label="Ma trận tương tác cặp thuốc"
      className="bg-white border border-[#E8DFDF] rounded-xl p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-[#1F191A]">
            Bảng đối chiếu nhanh các cặp thuốc
          </h3>
          <p className="text-sm text-[#645456] mt-1">
            Chạm vào ô có ký hiệu cảnh báo để xem giải thích dễ hiểu bên dưới.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#544648]">
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono text-[#9F1239] font-semibold">✖</span>
            <span>Nghiêm trọng</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono text-amber-800 font-semibold">▲</span>
            <span>Trung bình</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono text-sky-800 font-semibold">●</span>
            <span>Nhẹ</span>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2.5 text-left font-medium text-[#645456] border-b border-[#E8DFDF] min-w-[120px]">
                Hoạt chất
              </th>
              {drugs.map((colDrug, colIdx) => (
                <th
                  key={`col-${colDrug.activeIngredient}-${colIdx}`}
                  className="p-2.5 text-center font-medium text-[#3A2F31] border-b border-[#E8DFDF] min-w-[84px] max-w-[110px] truncate"
                  title={colDrug.activeIngredient}
                >
                  {colDrug.activeIngredient}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {drugs.map((rowDrug, rowIdx) => (
              <tr key={`row-${rowDrug.activeIngredient}-${rowIdx}`}>
                <th
                  scope="row"
                  className="p-2.5 text-left font-medium text-[#1F191A] border-b border-[#F2EBEB] max-w-[150px] truncate"
                  title={rowDrug.activeIngredient}
                >
                  {rowDrug.activeIngredient}
                </th>
                {drugs.map((colDrug, colIdx) => {
                  if (rowIdx === colIdx) {
                    return (
                      <td
                        key={`cell-${rowIdx}-${colIdx}`}
                        className="p-1.5 border-b border-[#F2EBEB] text-center"
                      >
                        <div className="h-10 rounded-lg bg-[#F5EFEF] flex items-center justify-center text-[#BEB0B2] font-mono">
                          ·
                        </div>
                      </td>
                    );
                  }

                  const match = findPairInteraction(rowDrug, colDrug, interactions);
                  const style = getCellStyle(match ? match.severity : null);

                  if (!match) {
                    return (
                      <td
                        key={`cell-${rowIdx}-${colIdx}`}
                        className="p-1.5 border-b border-[#F2EBEB] text-center"
                      >
                        <div
                          className={`h-10 rounded-lg border flex items-center justify-center font-mono ${style.bg} ${style.text}`}
                          title={`${rowDrug.activeIngredient} + ${colDrug.activeIngredient}: Chưa ghi nhận tương tác`}
                        >
                          {style.symbol}
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td
                      key={`cell-${rowIdx}-${colIdx}`}
                      className="p-1.5 border-b border-[#F2EBEB] text-center"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectInteraction(match.id)}
                        className={`w-full h-10 rounded-lg border flex items-center justify-center gap-1 font-mono font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] ${style.bg} ${style.text}`}
                        title={`${match.drugA} × ${match.drugB}: ${match.severity}`}
                        aria-label={`${match.drugA} và ${match.drugB}: mức độ ${match.severity}`}
                      >
                        <span aria-hidden="true">{style.symbol}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
