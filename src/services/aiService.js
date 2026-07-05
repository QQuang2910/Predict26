import { GoogleGenerativeAI } from '@google/generative-ai';

// Khởi tạo Gemini AI SDK với API Key từ biến môi trường
const genAI = new GoogleGenerativeAI(process.env.EXPO_PUBLIC_GEMINI_API_KEY);

/**
 * Gọi Gemini AI để phân tích trận đấu dựa trên dữ liệu thống kê
 * @param {Object} matchData - Thông tin trận đấu từ API
 * @returns {Promise<string>} - Đoạn văn bản phân tích từ chuyên gia AI
 */
export const analyzeMatch = async (matchData) => {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json"
      }
    });

    const prompt = `Bạn là một chuyên gia phân tích bóng đá hàng đầu thế giới. Hãy phân tích trận đấu giữa ${matchData.homeTeam} và ${matchData.awayTeam}. Lưu ý đây là tính chất của Vòng 16 đội (Vòng Knockout) căng thẳng.
Yêu cầu bắt buộc: Trả về JSON hợp lệ. Trường "fullAnalysis" phải là một chuỗi (string) duy nhất dùng "\\n" để xuống dòng.
Cấu trúc JSON:
{
  "predictedWinner": "<Tên đội chiến thắng dự kiến, hoặc 'Draw'>",
  "confidence": <Số nguyên 0-100>,
  "homeProbability": <Số nguyên 0-100>,
  "drawProbability": <Số nguyên 0-100>,
  "awayProbability": <Số nguyên 0-100>,
  "recommendedBet": "<Cược đề xuất, ví dụ: ${matchData.homeTeam} Win hoặc Draw>",
  "riskLevel": "<Mức độ rủi ro: Low, Medium, High>",
  "reason": "<Lý do cược ngắn gọn 1 câu>",
  "summary": [
    "<Gạch đầu dòng 1: Điểm nhấn đáng chú ý, ngắn gọn>",
    "<Gạch đầu dòng 2: ...>",
    "<Gạch đầu dòng 3: ...>",
    "<Gạch đầu dòng 4: ...>",
    "<Gạch đầu dòng 5: ...>"
  ],
  "fullAnalysis": "<Bài phân tích đầy đủ và chi tiết. Dùng \\n để xuống dòng đoạn văn.>"
}
Lưu ý: Tổng của homeProbability + drawProbability + awayProbability phải bằng 100.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini AI Error:", error.message || error);
    return {
      predictedWinner: "Unknown",
      confidence: 0,
      homeProbability: 33,
      drawProbability: 34,
      awayProbability: 33,
      recommendedBet: "None",
      riskLevel: "High",
      reason: "Hệ thống AI hiện đang bận. Vui lòng thử lại sau.",
      summary: ["Dữ liệu phân tích đang bảo trì.", "Vui lòng kiểm tra lại sau."],
      fullAnalysis: "Hệ thống AI hiện đang bận. Vui lòng thử lại sau."
    };
  }
};

/**
 * Lấy dự đoán nhanh cho màn hình Home
 */
export const getShortAnalysis = async (matchData) => {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" }
    });

    const prompt = `Phân tích siêu nhanh trận ${matchData.homeTeam} vs ${matchData.awayTeam}. Trả về JSON:
{
  "aiPick": "<Tên đội thắng hoặc Draw>",
  "confidence": <Số nguyên 0-100>,
  "bestValue": "<Ví dụ: Home Win, Away Win, Draw>"
}`;

    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text().trim());
  } catch (error) {
    return { aiPick: "TBD", confidence: 0, bestValue: "None" };
  }
};

/**
 * Chat với AI về trận đấu
 */
export const askGeminiQuestion = async (matchData, question) => {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const prompt = `Bạn là chuyên gia bóng đá đang tư vấn cho người dùng về trận đấu giữa ${matchData.homeTeam} và ${matchData.awayTeam}.
Người dùng hỏi: "${question}"
Hãy trả lời ngắn gọn, súc tích, đi thẳng vào vấn đề (tối đa 3-4 câu). Dùng ngôn từ tự nhiên, dễ hiểu.`;

    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (error) {
    return "Xin lỗi, hiện tại tôi không thể trả lời câu hỏi này. Vui lòng thử lại sau.";
  }
};
