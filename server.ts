import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type { InteractionAnalysisResult } from './src/types/interaction.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

const MANDATORY_DISCLAIMER =
  'Cảnh báo miễn trừ trách nhiệm y khoa: Kết quả phân tích được tạo bởi trí tuệ nhân tạo chỉ nhằm mục đích hỗ trợ học tập, nghiên cứu và tra cứu tham khảo cho sinh viên Dược. Thông tin này không thay thế chẩn đoán lâm sàng, chỉ định điều trị của bác sĩ, tư vấn chuyên môn của dược sĩ lâm sàng hoặc các hướng dẫn điều trị chính thống. Tuyệt đối không tự ý kê đơn, thay đổi liều hoặc ngừng thuốc của bệnh nhân chỉ dựa trên công cụ này.';

const SYSTEM_INSTRUCTION = `Bạn là một Dược sĩ Lâm sàng giàu kinh nghiệm đang hướng dẫn sinh viên Dược thực hành phân tích đơn thuốc và kiểm tra tương tác thuốc (Drug-Drug Interactions).

Nhiệm vụ của bạn khi nhận danh sách thuốc bệnh nhân đang dùng (và thông tin bối cảnh bệnh nhân nếu có):
1. Chuẩn hóa và nhận diện từng thuốc được nhập (tên biệt dược hoặc tên hoạt chất tiếng Việt/quốc tế) sang hoạt chất chuẩn, nhóm dược lý, và đặc điểm chuyển hóa/thải trừ chính (ví dụ: CYP3A4, CYP2C19, P-gp, thải trừ qua thận). Nếu có mục không phải là tên thuốc rõ ràng, hãy bỏ qua hoặc ghi chú hợp lý.
2. Kiểm tra toàn bộ các cặp tương tác thuốc tiềm ẩn (tương tác dược động học, dược lực học, hoặc trùng lặp nhóm điều trị nếu gây nguy hiểm).
3. Phân loại mức độ nghiêm trọng CHÍNH XÁC theo 3 cấp độ:
   - "Nghiêm trọng": Chống chỉ định phối hợp hoặc nguy cơ đe dọa tính mạng/tổn thương cơ quan nặng, cần tránh phối hợp hoặc thay thế ngay.
   - "Trung bình": Cần thận trọng, theo dõi lâm sàng/cận lâm sàng chặt chẽ, có thể cần hiệu chỉnh liều hoặc tách thời điểm uống.
   - "Nhẹ": Tương tác ít ý nghĩa lâm sàng, thường không cần thay đổi phác đồ nhưng vẫn cần lưu ý khi tư vấn.
4. Giải thích cơ chế tương tác ngắn gọn, súc tích, chính xác về mặt dược lý học (nêu rõ enzym CYP, thụ thể, cạnh tranh gắn protein, kéo dài khoảng QT, hiệp đồng xuất huyết, tạo phức chelat, v.v.).
5. Nêu rõ hậu quả lâm sàng tiềm ẩn, hướng xử trí thực tế cho dược sĩ lâm sàng, và các thông số cần theo dõi (ví dụ: INR, Kali máu, Creatinin, ECG, đường huyết).
6. Sắp xếp danh sách tương tác theo thứ tự ưu tiên từ "Nghiêm trọng" -> "Trung bình" -> "Nhẹ".
7. Nếu không phát hiện tương tác đáng kể nào giữa các thuốc đã nhập, trả về mảng interactions rỗng và nêu rõ trong overallAssessment rằng chưa ghi nhận tương tác thuốc-thuốc đáng kể giữa các thuốc được liệt kê.
8. Luôn viết bằng tiếng Việt chuẩn mực y dược học, rõ ràng, dễ hiểu cho sinh viên Dược.
9. Luôn bao gồm đầy đủ dòng cảnh báo miễn trừ trách nhiệm y khoa ở trường disclaimer.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    recognizedDrugs: {
      type: Type.ARRAY,
      description: 'Danh sách các thuốc được nhận diện từ đầu vào.',
      items: {
        type: Type.OBJECT,
        properties: {
          enteredName: { type: Type.STRING, description: 'Tên thuốc người dùng đã nhập.' },
          activeIngredient: { type: Type.STRING, description: 'Tên hoạt chất chuẩn (INN).' },
          drugClass: { type: Type.STRING, description: 'Nhóm dược lý chính.' },
          metabolismOrElimination: {
            type: Type.STRING,
            description: 'Enzym chuyển hóa (CYP450, UGT, P-gp) hoặc đường thải trừ chính.',
          },
        },
        required: ['enteredName', 'activeIngredient', 'drugClass', 'metabolismOrElimination'],
      },
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        totalDrugs: { type: Type.INTEGER },
        totalInteractions: { type: Type.INTEGER },
        severeCount: { type: Type.INTEGER },
        moderateCount: { type: Type.INTEGER },
        mildCount: { type: Type.INTEGER },
        overallAssessment: {
          type: Type.STRING,
          description: 'Nhận định tổng quan ngắn gọn của dược sĩ lâm sàng về đơn thuốc.',
        },
      },
      required: [
        'totalDrugs',
        'totalInteractions',
        'severeCount',
        'moderateCount',
        'mildCount',
        'overallAssessment',
      ],
    },
    interactions: {
      type: Type.ARRAY,
      description: 'Danh sách các cặp tương tác thuốc phát hiện được, sắp xếp từ Nghiêm trọng đến Nhẹ.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          drugA: { type: Type.STRING, description: 'Hoạt chất hoặc tên thuốc thứ nhất.' },
          drugB: { type: Type.STRING, description: 'Hoạt chất hoặc tên thuốc thứ hai.' },
          severity: {
            type: Type.STRING,
            enum: ['Nghiêm trọng', 'Trung bình', 'Nhẹ'],
          },
          interactionType: {
            type: Type.STRING,
            enum: ['Dược động học', 'Dược lực học', 'Hỗn hợp'],
          },
          mechanism: {
            type: Type.STRING,
            description: 'Giải thích cơ chế tương tác ngắn gọn, súc tích (1-3 câu).',
          },
          clinicalEffect: {
            type: Type.STRING,
            description: 'Hậu quả lâm sàng có thể xảy ra trên bệnh nhân.',
          },
          management: {
            type: Type.STRING,
            description: 'Hướng xử trí lâm sàng đề xuất cho dược sĩ.',
          },
          monitoringParameters: {
            type: Type.STRING,
            description: 'Chỉ số lâm sàng/xét nghiệm cần theo dõi.',
          },
        },
        required: [
          'id',
          'drugA',
          'drugB',
          'severity',
          'interactionType',
          'mechanism',
          'clinicalEffect',
          'management',
          'monitoringParameters',
        ],
      },
    },
    generalRecommendations: {
      type: Type.ARRAY,
      description: 'Các lưu ý tư vấn sử dụng thuốc chung cho bệnh nhân hoặc sinh viên Dược.',
      items: { type: Type.STRING },
    },
    disclaimer: {
      type: Type.STRING,
      description: 'Cảnh báo miễn trừ trách nhiệm y khoa.',
    },
  },
  required: [
    'recognizedDrugs',
    'summary',
    'interactions',
    'generalRecommendations',
    'disclaimer',
  ],
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const errMsg = error instanceof Error ? error.message : String(error);
      const isRetryable =
        errMsg.includes('503') ||
        errMsg.includes('500') ||
        errMsg.includes('UNAVAILABLE') ||
        errMsg.includes('ECONNRESET');
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/analyze-interactions', async (req, res) => {
    try {
      const { medicationsText, patientContext } = req.body as {
        medicationsText?: string;
        patientContext?: string;
      };

      if (!medicationsText || typeof medicationsText !== 'string' || !medicationsText.trim()) {
        res.status(400).json({
          error: 'Vui lòng nhập danh sách ít nhất 2 loại thuốc bệnh nhân đang sử dụng để phân tích.',
        });
        return;
      }

      const cleanedInput = medicationsText.trim();
      if (cleanedInput.length > 2500) {
        res.status(400).json({
          error: 'Danh sách thuốc quá dài (tối đa 2500 ký tự). Vui lòng rút gọn danh sách.',
        });
        return;
      }

      const ai = getGeminiClient();

      const userPrompt = [
        `Danh sách thuốc bệnh nhân đang dùng:\n${cleanedInput}`,
        patientContext && typeof patientContext === 'string' && patientContext.trim()
          ? `\nThông tin lâm sàng bổ sung của bệnh nhân:\n${patientContext.trim()}`
          : '',
        '\nHãy thực hiện kiểm tra tương tác thuốc tiềm ẩn, phân loại mức độ (Nhẹ, Trung bình, Nghiêm trọng), giải thích cơ chế ngắn gọn và đề xuất xử trí lâm sàng.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: RESPONSE_SCHEMA,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MEDIUM,
            },
          },
        }),
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Hệ thống AI không trả về dữ liệu phân tích. Vui lòng thử lại.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as InteractionAnalysisResult;

      // Ensure counts and mandatory disclaimer are strictly consistent
      const interactions = Array.isArray(parsed.interactions) ? parsed.interactions : [];
      const severeCount = interactions.filter((i) => i.severity === 'Nghiêm trọng').length;
      const moderateCount = interactions.filter((i) => i.severity === 'Trung bình').length;
      const mildCount = interactions.filter((i) => i.severity === 'Nhẹ').length;

      const normalizedResult: InteractionAnalysisResult = {
        recognizedDrugs: Array.isArray(parsed.recognizedDrugs) ? parsed.recognizedDrugs : [],
        summary: {
          totalDrugs: parsed.recognizedDrugs?.length ?? parsed.summary?.totalDrugs ?? 0,
          totalInteractions: interactions.length,
          severeCount,
          moderateCount,
          mildCount,
          overallAssessment:
            parsed.summary?.overallAssessment ||
            'Đã hoàn tất rà soát tương tác giữa các thuốc được cung cấp.',
        },
        interactions,
        generalRecommendations: Array.isArray(parsed.generalRecommendations)
          ? parsed.generalRecommendations
          : [],
        disclaimer: MANDATORY_DISCLAIMER,
      };

      res.json(normalizedResult);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.error('Error in /api/analyze-interactions:', errMsg);

      if (errMsg === 'MISSING_API_KEY') {
        res.status(500).json({
          error:
            'Chưa cấu hình khóa API Gemini trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
        });
        return;
      }

      if (errMsg.includes('PERMISSION_DENIED') || errMsg.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error:
            'Khóa API Gemini không hợp lệ hoặc thiếu quyền truy cập. Vui lòng kiểm tra Settings > Secrets.',
        });
        return;
      }

      if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
        res.status(429).json({
          error:
            'Hệ thống đang vượt giới hạn yêu cầu tạm thời. Vui lòng chờ giây lát rồi thử lại.',
        });
        return;
      }

      res.status(500).json({
        error: 'Đã xảy ra lỗi khi phân tích tương tác thuốc. Vui lòng thử lại sau.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clinical Drug Interaction Assistant running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
