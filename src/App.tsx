import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Info,
  Loader2,
  Plus,
  RotateCcw,
  SearchCheck,
  ShieldAlert,
} from 'lucide-react';
import { InteractionCard } from './components/InteractionCard';
import { InteractionMatrix } from './components/InteractionMatrix';
import { CLINICAL_CASE_PRESETS, QUICK_ADD_DRUGS } from './data/presets';
import type {
  ClinicalCasePreset,
  InteractionAnalysisResult,
  SeverityLevel,
} from './types/interaction';

type SeverityFilter = 'Tất cả' | SeverityLevel;

const DEFAULT_DISCLAIMER =
  'Cảnh báo miễn trừ trách nhiệm y khoa: Kết quả phân tích được tạo bởi trí tuệ nhân tạo chỉ nhằm mục đích hỗ trợ học tập, nghiên cứu và tra cứu tham khảo cho sinh viên Dược và người bệnh tìm hiểu thông tin ban đầu. Thông tin này không thay thế chẩn đoán lâm sàng, chỉ định điều trị của bác sĩ, tư vấn chuyên môn của dược sĩ lâm sàng hoặc các hướng dẫn điều trị chính thống. Tuyệt đối không tự ý kê đơn, thay đổi liều hoặc ngừng thuốc khi chưa có ý kiến của bác sĩ hoặc dược sĩ.';

function parseDrugTokens(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function App() {
  const [medicationsText, setMedicationsText] = useState<string>('');
  const [patientContext, setPatientContext] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<InteractionAnalysisResult | null>(null);
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('Tất cả');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const parsedDrugs = useMemo(() => parseDrugTokens(medicationsText), [medicationsText]);

  const filteredInteractions = useMemo(() => {
    if (!result) return [];
    if (severityFilter === 'Tất cả') return result.interactions;
    return result.interactions.filter((item) => item.severity === severityFilter);
  }, [result, severityFilter]);

  async function runAnalysis(medsInput: string, contextInput: string) {
    const tokens = parseDrugTokens(medsInput);
    if (tokens.length < 2) {
      setErrorMsg('Vui lòng nhập ít nhất 2 loại thuốc đang dùng để kiểm tra tương tác.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setSeverityFilter('Tất cả');
    setHighlightedId(null);

    try {
      const response = await fetch('/api/analyze-interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          medicationsText: medsInput,
          patientContext: contextInput,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'Không thể hoàn tất kiểm tra tương tác thuốc. Vui lòng thử lại.',
        );
      }

      setResult(data as InteractionAnalysisResult);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi kết nối máy chủ. Vui lòng thử lại.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runAnalysis(medicationsText, patientContext);
  }

  function handleQuickAddDrug(drugName: string) {
    const existing = parseDrugTokens(medicationsText);
    const alreadyExists = existing.some(
      (item) => item.toLowerCase() === drugName.toLowerCase(),
    );
    if (alreadyExists) {
      textareaRef.current?.focus();
      return;
    }

    const updated =
      existing.length === 0 ? drugName : `${medicationsText.trim().replace(/,\s*$/, '')}, ${drugName}`;
    setMedicationsText(updated);
    setActivePresetId(null);
    setErrorMsg(null);
    textareaRef.current?.focus();
  }

  function handleSelectPreset(preset: ClinicalCasePreset) {
    setMedicationsText(preset.medicationsText);
    setPatientContext(preset.patientNote);
    setActivePresetId(preset.id);
    setErrorMsg(null);
    void runAnalysis(preset.medicationsText, preset.patientNote);
  }

  function handleResetSession() {
    setMedicationsText('');
    setPatientContext('');
    setActivePresetId(null);
    setResult(null);
    setErrorMsg(null);
    setSeverityFilter('Tất cả');
    setHighlightedId(null);
    textareaRef.current?.focus();
  }

  function handleSelectMatrixInteraction(interactionId: string) {
    setSeverityFilter('Tất cả');
    setHighlightedId(interactionId);

    requestAnimationFrame(() => {
      const el = document.getElementById(`interaction-${interactionId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }

  const disclaimerText = result?.disclaimer || DEFAULT_DISCLAIMER;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F7] text-[#1F191A]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-[#E8DFDF] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#workbench"
            className="text-lg font-bold tracking-tight text-[#991B1B] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] rounded-sm"
          >
            Dược Lâm Sàng
          </a>

          <nav
            aria-label="Điều hướng chính"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C4E50]"
          >
            <a
              href="#workbench"
              className="hover:text-[#991B1B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tra cứu thuốc
            </a>
            <a
              href="#case-presets"
              className="hover:text-[#991B1B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Đơn thuốc mẫu
            </a>
            <a
              href="#severity-guide"
              className="hover:text-[#991B1B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Mức độ cảnh báo
            </a>
            <a
              href="#medical-disclaimer"
              className="hover:text-[#991B1B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Miễn trừ y khoa
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleResetSession}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] text-xs font-semibold text-[#3A2F31] bg-[#F5EFEF] hover:bg-rose-50 hover:text-[#991B1B] border border-[#E8DFDF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Làm mới phiên</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Page Heading with Student Identity */}
        <section className="mb-8 max-w-3xl">
          <p className="text-sm font-medium text-[#5C4E50] mb-2">
            <span>
              Sinh viên thực hiện:{' '}
              <strong className="font-semibold text-[#1F191A]">Nguyễn Ngọc Kim Yến</strong>
            </span>
            <span className="mx-2 text-[#D4C6C8]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#991B1B] font-medium">
              MSSV: 26240033
            </span>
          </p>
          <h1
            className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#1F191A] leading-tight"
            style={{ textWrap: 'balance' }}
          >
            Trợ lý Tra cứu & Cảnh báo Tương tác Thuốc
          </h1>
          <p className="mt-2.5 text-[15px] sm:text-base text-[#5C4E50] leading-relaxed">
            Hỗ trợ sinh viên Dược và người bệnh kiểm tra các thuốc dùng chung có nguy cơ tương tác,
            giải thích cơ chế rõ ràng, dễ hiểu và gợi ý hướng xử trí an toàn.
          </p>
        </section>

        {/* Two-Zone Clinical Workbench */}
        <div
          id="workbench"
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left Control Column */}
          <aside className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-[#E8DFDF] rounded-xl p-6 space-y-5"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="medications-input"
                    className="text-[15px] font-semibold text-[#1F191A]"
                  >
                    Danh sách thuốc bệnh nhân đang dùng
                  </label>
                  <span className="text-xs font-mono tabular-nums text-[#645456]">
                    {parsedDrugs.length} thuốc
                  </span>
                </div>
                <p className="text-sm text-[#645456] mb-3 leading-relaxed">
                  Gõ tên thuốc trên bao bì hoặc tên hoạt chất, cách nhau bằng dấu phẩy hoặc xuống dòng.
                </p>

                <textarea
                  ref={textareaRef}
                  id="medications-input"
                  rows={5}
                  value={medicationsText}
                  onChange={(e) => {
                    setMedicationsText(e.target.value);
                    setActivePresetId(null);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Ví dụ: Warfarin, Aspirin, Omeprazole, Clopidogrel..."
                  className="w-full rounded-xl border border-[#DDD0D2] bg-[#FCF9F9] px-4 py-3 text-[15px] text-[#1F191A] placeholder:text-[#9B8C8E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20 focus:border-[#B91C1C] transition-colors resize-y leading-relaxed"
                />

                {medicationsText.trim().length > 0 && (
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setMedicationsText('');
                        setActivePresetId(null);
                        textareaRef.current?.focus();
                      }}
                      className="text-xs font-medium text-[#645456] hover:text-[#991B1B] underline underline-offset-2 cursor-pointer py-1"
                    >
                      Xóa danh sách thuốc
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Add Common Drugs */}
              <div className="pt-4 border-t border-[#F2EBEB]">
                <p className="text-xs font-semibold text-[#5C4E50] mb-2.5">
                  Chọn nhanh thuốc thường gặp:
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_ADD_DRUGS.map((drug) => (
                    <button
                      key={drug}
                      type="button"
                      onClick={() => handleQuickAddDrug(drug)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E8DFDF] bg-[#FAF7F7] hover:bg-rose-50 hover:border-rose-200 hover:text-[#991B1B] text-xs font-medium text-[#3A2F31] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#9B8C8E] shrink-0" aria-hidden="true" />
                      <span>{drug}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Patient Context */}
              <div className="pt-4 border-t border-[#F2EBEB]">
                <label
                  htmlFor="patient-context"
                  className="block text-sm font-semibold text-[#1F191A] mb-1.5"
                >
                  Thông tin thêm về người bệnh (không bắt buộc)
                </label>
                <input
                  id="patient-context"
                  type="text"
                  value={patientContext}
                  onChange={(e) => setPatientContext(e.target.value)}
                  placeholder="Ví dụ: Người lớn tuổi, có bệnh thận, đau dạ dày..."
                  className="w-full min-h-[44px] rounded-xl border border-[#DDD0D2] bg-[#FCF9F9] px-4 py-2.5 text-[15px] text-[#1F191A] placeholder:text-[#9B8C8E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B91C1C]/20 focus:border-[#B91C1C] transition-colors"
                />
              </div>

              {/* Primary CTA */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] disabled:bg-[#B91C1C]/60 text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] focus-visible:ring-offset-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>Đang kiểm tra tương tác thuốc...</span>
                    </>
                  ) : (
                    <>
                      <SearchCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Phân tích</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Clinical Case Presets */}
            <section
              id="case-presets"
              aria-label="Đơn thuốc mẫu để tham khảo"
              className="bg-white border border-[#E8DFDF] rounded-xl p-6"
            >
              <div className="mb-4">
                <h2 className="text-base font-semibold text-[#1F191A]">
                  Đơn thuốc mẫu để thực hành nhanh
                </h2>
                <p className="text-sm text-[#645456] mt-1">
                  Nhấn vào một tình huống bên dưới để xem kết quả phân tích mẫu ngay.
                </p>
              </div>

              <div className="divide-y divide-[#F2EBEB]">
                {CLINICAL_CASE_PRESETS.map((preset) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSelectPreset(preset)}
                      className={`w-full text-left py-3.5 px-3 -mx-3 rounded-lg transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] ${
                        isActive ? 'bg-rose-50/80' : 'hover:bg-[#FAF7F7]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1F191A]">
                          {preset.title}
                        </span>
                        <span className="text-xs text-[#991B1B] font-medium whitespace-nowrap shrink-0">
                          {preset.specialty}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-[#5C4E50] mt-1 truncate">
                        {preset.medicationsText}
                      </p>
                      <p className="text-xs text-[#6E5E60] mt-1 line-clamp-1">
                        {preset.patientNote}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </aside>

          {/* Right Main Stage */}
          <div className="lg:col-span-7 space-y-6">
            {errorMsg && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 rounded-xl p-5 flex items-start gap-3.5"
              >
                <AlertTriangle
                  className="w-5 h-5 text-[#9F1239] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex-1 space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#881337]">
                    Chưa thể thực hiện kiểm tra
                  </h3>
                  <p className="text-sm text-[#9F1239] leading-relaxed">{errorMsg}</p>
                </div>
              </div>
            )}

            {isLoading && (
              <section
                role="status"
                aria-live="polite"
                className="bg-white border border-[#E8DFDF] rounded-xl p-8"
              >
                <div className="flex items-center gap-3.5">
                  <Loader2
                    className="w-5 h-5 text-[#B91C1C] animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="text-base font-semibold text-[#1F191A]">
                      Dược sĩ lâm sàng đang kiểm tra đơn thuốc
                    </h2>
                    <p className="text-sm text-[#645456] mt-0.5 leading-relaxed">
                      Đang đối chiếu hoạt chất, đánh giá tương tác tiềm ẩn và tổng hợp lời khuyên dễ hiểu...
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-[#F2EBEB] space-y-3">
                  <div className="h-4 bg-[#F5EFEF] rounded w-3/4" />
                  <div className="h-4 bg-[#F5EFEF] rounded w-full" />
                  <div className="h-4 bg-[#F5EFEF] rounded w-5/6" />
                </div>
              </section>
            )}

            {!isLoading && !result && (
              <section className="space-y-6">
                <div className="bg-white border border-[#E8DFDF] rounded-xl p-6 lg:p-8">
                  <div className="flex items-center gap-2 text-[#991B1B] mb-3">
                    <ClipboardList className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-semibold tracking-wide">
                      Hướng dẫn sử dụng nhanh
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold text-[#1F191A]">
                    Kiểm tra an toàn khi dùng nhiều thuốc cùng lúc
                  </h2>
                  <p className="text-[15px] text-[#5C4E50] mt-2 leading-relaxed">
                    Hãy nhập danh sách các loại thuốc ở khung bên trái (hoặc chọn một đơn thuốc mẫu)
                    rồi nhấn nút <strong className="font-semibold text-[#991B1B]">Phân tích</strong>.
                    Hệ thống sẽ giải thích rõ thuốc nào có thể ảnh hưởng đến nhau và cần lưu ý gì.
                  </p>

                  <div className="mt-6 pt-6 border-t border-[#F2EBEB] grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div>
                      <span className="text-xs font-mono text-[#991B1B] font-semibold">01.</span>
                      <h3 className="text-sm font-semibold text-[#1F191A] mt-1">
                        Nhập tên thuốc
                      </h3>
                      <p className="text-sm text-[#645456] mt-1 leading-relaxed">
                        Hỗ trợ cả tên biệt dược ngoài vỏ hộp và tên hoạt chất chuyên môn.
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-mono text-[#991B1B] font-semibold">02.</span>
                      <h3 className="text-sm font-semibold text-[#1F191A] mt-1">
                        Xem mức độ cảnh báo
                      </h3>
                      <p className="text-sm text-[#645456] mt-1 leading-relaxed">
                        Phân tách rõ 3 cấp độ: Nhẹ, Trung bình và Nghiêm trọng.
                      </p>
                    </div>
                    <div>
                      <span className="text-xs font-mono text-[#991B1B] font-semibold">03.</span>
                      <h3 className="text-sm font-semibold text-[#1F191A] mt-1">
                        Hiểu cách phòng tránh
                      </h3>
                      <p className="text-sm text-[#645456] mt-1 leading-relaxed">
                        Giải thích cơ chế ngắn gọn kèm gợi ý theo dõi hoặc hỏi lại bác sĩ.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Severity Guide Reference Table */}
                <div
                  id="severity-guide"
                  className="bg-white border border-[#E8DFDF] rounded-xl p-6 lg:p-8"
                >
                  <h2 className="text-base font-semibold text-[#1F191A] mb-4">
                    Cách hiểu 3 mức độ cảnh báo tương tác thuốc
                  </h2>
                  <div className="divide-y divide-[#F2EBEB] text-[15px]">
                    <div className="py-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                      <div className="sm:w-40 shrink-0 inline-flex items-center gap-1.5 font-semibold text-[#9F1239]">
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Nghiêm trọng</span>
                      </div>
                      <p className="text-[#5C4E50] leading-relaxed">
                        Hai thuốc có thể gây tác dụng phụ nguy hiểm hoặc làm mất tác dụng điều trị. Cần trao đổi ngay với bác sĩ hoặc dược sĩ trước khi dùng chung.
                      </p>
                    </div>

                    <div className="py-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                      <div className="sm:w-40 shrink-0 inline-flex items-center gap-1.5 font-semibold text-amber-800">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Trung bình</span>
                      </div>
                      <p className="text-[#5C4E50] leading-relaxed">
                        Có thể làm tăng tác dụng phụ hoặc giảm hiệu quả thuốc. Thường cần uống cách giờ nhau, chỉnh liều hoặc theo dõi sát triệu chứng.
                      </p>
                    </div>

                    <div className="py-4 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6">
                      <div className="sm:w-40 shrink-0 inline-flex items-center gap-1.5 font-semibold text-sky-800">
                        <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Nhẹ</span>
                      </div>
                      <p className="text-[#5C4E50] leading-relaxed">
                        Ảnh hưởng nhẹ và ít gây rủi ro lớn. Đa số vẫn có thể dùng theo đơn, chỉ cần chú ý quan sát các dấu hiệu bất thường nhẹ.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Medical Disclaimer */}
                <MedicalDisclaimerBox text={disclaimerText} />
              </section>
            )}

            {!isLoading && result && (
              <section aria-label="Kết quả phân tích tương tác thuốc" className="space-y-6">
                {/* Summary Strip */}
                <div className="bg-white border border-[#E8DFDF] rounded-xl p-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-[#F2EBEB]">
                    <div>
                      <div className="text-xs font-medium text-[#645456]">
                        Thuốc đã nhận diện
                      </div>
                      <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1F191A]">
                        {result.summary.totalDrugs}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-[#9F1239] inline-flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Nghiêm trọng</span>
                      </div>
                      <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#9F1239]">
                        {result.summary.severeCount}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-amber-800 inline-flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Trung bình</span>
                      </div>
                      <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-amber-800">
                        {result.summary.moderateCount}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-sky-800 inline-flex items-center gap-1">
                        <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Nhẹ</span>
                      </div>
                      <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-sky-800">
                        {result.summary.mildCount}
                      </div>
                    </div>
                  </div>

                  <div className="pt-5">
                    <h2 className="text-xs font-semibold text-[#645456] mb-1.5">
                      Nhận định tổng quan của Dược sĩ lâm sàng
                    </h2>
                    <p className="text-[15px] text-[#1F191A] leading-relaxed">
                      {result.summary.overallAssessment}
                    </p>
                  </div>
                </div>

                {/* Pairwise Interaction Matrix */}
                <InteractionMatrix
                  drugs={result.recognizedDrugs}
                  interactions={result.interactions}
                  onSelectInteraction={handleSelectMatrixInteraction}
                />

                {/* Interaction Filter & Cards */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3 className="text-base font-semibold text-[#1F191A]">
                      Chi tiết các cặp tương tác ({result.interactions.length})
                    </h3>

                    {result.interactions.length > 0 && (
                      <div
                        role="tablist"
                        aria-label="Lọc theo mức độ nghiêm trọng"
                        className="inline-flex items-center gap-1 p-1 bg-[#F5EFEF] border border-[#E8DFDF] rounded-lg overflow-x-auto max-w-full"
                      >
                        {(
                          [
                            { label: 'Tất cả', count: result.interactions.length },
                            { label: 'Nghiêm trọng', count: result.summary.severeCount },
                            { label: 'Trung bình', count: result.summary.moderateCount },
                            { label: 'Nhẹ', count: result.summary.mildCount },
                          ] as Array<{ label: SeverityFilter; count: number }>
                        ).map((tab) => {
                          const active = severityFilter === tab.label;
                          return (
                            <button
                              key={tab.label}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => setSeverityFilter(tab.label)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C] ${
                                active
                                  ? 'bg-white text-[#991B1B] font-semibold shadow-xs'
                                  : 'text-[#5C4E50] hover:text-[#1F191A]'
                              }`}
                            >
                              {tab.label}{' '}
                              <span className="font-mono tabular-nums text-[#8E7B7D] ml-0.5">
                                ({tab.count})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {result.interactions.length === 0 ? (
                    <div className="bg-white border border-emerald-200 rounded-xl p-6 flex items-start gap-3.5">
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <h4 className="text-sm font-semibold text-[#1F191A]">
                          Chưa ghi nhận tương tác thuốc đáng kể
                        </h4>
                        <p className="text-[15px] text-[#5C4E50] mt-1 leading-relaxed">
                          Trong phạm vi các thuốc đã nhập, chưa phát hiện cặp tương tác nguy hiểm nào. Tuy nhiên người bệnh vẫn cần tuân thủ đúng liều lượng và báo cho bác sĩ nếu có tiền sử dị ứng thuốc.
                        </p>
                      </div>
                    </div>
                  ) : filteredInteractions.length === 0 ? (
                    <div className="bg-white border border-[#E8DFDF] rounded-xl p-6 text-sm text-[#5C4E50]">
                      Không có cặp tương tác nào thuộc mức độ{' '}
                      <strong className="font-semibold text-[#1F191A]">{severityFilter}</strong>{' '}
                      trong danh sách thuốc này.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredInteractions.map((interaction, idx) => (
                        <InteractionCard
                          key={interaction.id || `${interaction.drugA}-${interaction.drugB}-${idx}`}
                          interaction={interaction}
                          index={idx}
                          isHighlighted={highlightedId === interaction.id}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Recognized Drugs Pharmacokinetic Reference Table */}
                {result.recognizedDrugs.length > 0 && (
                  <section
                    aria-label="Hồ sơ hoạt chất được nhận diện"
                    className="bg-white border border-[#E8DFDF] rounded-xl p-6"
                  >
                    <h3 className="text-base font-semibold text-[#1F191A] mb-4">
                      Thông tin các thuốc đã nhận diện
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#E8DFDF] text-xs font-semibold text-[#645456]">
                            <th className="py-2.5 pr-4">Tên đã nhập</th>
                            <th className="py-2.5 pr-4">Hoạt chất chuẩn</th>
                            <th className="py-2.5 pr-4">Nhóm thuốc</th>
                            <th className="py-2.5">Chuyển hóa / Thải trừ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F2EBEB]">
                          {result.recognizedDrugs.map((drug, idx) => (
                            <tr key={`${drug.enteredName}-${idx}`}>
                              <td className="py-3 pr-4 font-medium text-[#1F191A]">
                                {drug.enteredName}
                              </td>
                              <td className="py-3 pr-4 text-[#3A2F31]">
                                {drug.activeIngredient}
                              </td>
                              <td className="py-3 pr-4 text-[#5C4E50]">{drug.drugClass}</td>
                              <td className="py-3 font-mono text-xs text-[#645456]">
                                {drug.metabolismOrElimination}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* General Counseling Recommendations */}
                {result.generalRecommendations.length > 0 && (
                  <section
                    aria-label="Lời khuyên dùng thuốc an toàn"
                    className="bg-white border border-[#E8DFDF] rounded-xl p-6"
                  >
                    <h3 className="text-base font-semibold text-[#1F191A] mb-3">
                      Lời khuyên sử dụng thuốc an toàn
                    </h3>
                    <ul className="space-y-2.5 text-[15px] text-[#3A2F31] list-disc pl-5 leading-relaxed">
                      {result.generalRecommendations.map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Mandatory Medical Disclaimer at the bottom of results */}
                <MedicalDisclaimerBox text={disclaimerText} />
              </section>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-[#E8DFDF] bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#645456]">
          <span>
            Trợ lý Tra cứu & Cảnh báo Tương tác Thuốc · Nguyễn Ngọc Kim Yến (MSSV: 26240033)
          </span>
          <span>Chỉ phục vụ mục đích học tập và tham khảo thông tin y dược.</span>
        </div>
      </footer>
    </div>
  );
}

function MedicalDisclaimerBox({ text }: { text: string }) {
  return (
    <aside
      id="medical-disclaimer"
      aria-label="Miễn trừ trách nhiệm y khoa"
      className="bg-rose-50/60 border border-rose-200 rounded-xl p-5 flex items-start gap-3.5"
    >
      <ShieldAlert
        className="w-5 h-5 text-[#991B1B] shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-[#881337]">
          Cảnh báo miễn trừ trách nhiệm y khoa
        </h3>
        <p className="text-sm text-[#4A2529] leading-relaxed">{text}</p>
      </div>
    </aside>
  );
}
