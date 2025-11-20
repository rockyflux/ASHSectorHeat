import { GoogleGenAI } from "@google/genai";
import { Sector } from "../types";
import { formatMoney } from "../utils/formatters";

const getAiClient = () => {
    // Assuming API Key is available in process.env.API_KEY
    // In a real Vite/Webpack app, this might be import.meta.env.VITE_API_KEY
    // For this snippet, we adhere to the prompt instructions.
    if (!process.env.API_KEY) {
        console.warn("API_KEY is missing. Gemini features will be disabled.");
        return null;
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeMarketData = async (sectors: Sector[]): Promise<string> => {
    const ai = getAiClient();
    if (!ai) return "API Key missing. Cannot generate analysis.";

    // Prepare a summary of the data for the model
    // We extract today's data (index 0) for top movers
    const todayData = sectors.map(s => ({
        name: s.name,
        flow: s.history[0].netInflow,
        formattedFlow: formatMoney(s.history[0].netInflow)
    }));

    // Sort by flow to find top winners and losers
    todayData.sort((a, b) => b.flow - a.flow);
    
    const top3 = todayData.slice(0, 3);
    const bottom3 = todayData.slice(todayData.length - 3, todayData.length);

    const prompt = `
    你是一位资深的A股金融分析师。基于以下今日（${new Date().toISOString().split('T')[0]}）的A股板块指数及资金流向数据，请生成一段简短的市场点评（150字左右）。
    
    数据概览：
    资金净流入前三指数板块：${top3.map(s => `${s.name} (${s.formattedFlow})`).join(', ')}
    资金净流出前三指数板块：${bottom3.map(s => `${s.name} (${s.formattedFlow})`).join(', ')}

    要求：
    1. 语气专业、客观。
    2. 分析指数板块资金抱团的方向。
    3. 给出简短的操作建议（例如：关注高位风险或低吸机会）。
    4. 不要使用Markdown格式，直接输出纯文本。
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        
        return response.text || "分析生成失败。";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "暂时无法连接到AI分析服务。";
    }
};