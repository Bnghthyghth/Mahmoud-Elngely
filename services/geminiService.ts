
import { GoogleGenAI, Type } from "@google/genai";
import type { SentimentAnalysisResult, WordCloudItem } from '../types';
import { getGeminiApiKey, rotateGeminiApiKey, getGeminiKeyCount, resetGeminiKeyIndex } from './apiKeyManager';

const performGeminiRequest = async (requestFunction: (ai: GoogleGenAI) => Promise<any>) => {
    const totalKeys = getGeminiKeyCount();
    if (totalKeys === 0) throw new Error("No Gemini API keys available.");

    let lastError: any = null;

    for (let i = 0; i < totalKeys; i++) {
        const apiKey = getGeminiApiKey();
        try {
            const ai = new GoogleGenAI({ apiKey });
            return await requestFunction(ai);
        } catch (error: any) {
            console.error("Gemini API Error:", error);
            lastError = error;
             // Check for common quota-related errors in the message
            if (error.message && (error.message.includes('429') || /quota/i.test(error.message))) {
                console.warn("Gemini quota error detected, trying next key.");
                rotateGeminiApiKey();
                continue;
            }
            // For other errors, we could break early, but retrying might help with transient issues.
            rotateGeminiApiKey();
        }
    }
    resetGeminiKeyIndex();
    throw new Error(`All Gemini API keys failed. Last error: ${lastError?.message || 'Unknown Gemini error'}`);
};


export const analyzeCommentSentiment = async (comments: string[]): Promise<SentimentAnalysisResult> => {
    if (comments.length === 0) {
        return { positive: 0, negative: 0, neutral: 0 };
    }

    const response = await performGeminiRequest(async (ai) => {
        const prompt = `Analyze the sentiment of the following YouTube comments. Classify each as 'positive', 'negative', or 'neutral'. Return a single JSON object with counts for each category. Example: { "positive": 10, "negative": 2, "neutral": 5 }. Comments: ${JSON.stringify(comments)}`;
        return ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        positive: { type: Type.INTEGER },
                        negative: { type: Type.INTEGER },
                        neutral: { type: Type.INTEGER }
                    },
                    required: ["positive", "negative", "neutral"]
                }
            }
        });
    });
    
    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);

    return {
        positive: result.positive || 0,
        negative: result.negative || 0,
        neutral: result.neutral || 0,
    };
};

export const generateWordCloudData = async (comments: string[]): Promise<WordCloudItem[]> => {
    if (comments.length === 0) return [];
    
    const response = await performGeminiRequest(async (ai) => {
        const prompt = `Analyze the following YouTube comments and identify the 30 most common and meaningful words (excluding common stop words like 'the', 'a', 'is', 'I', 'and'). Return a JSON array of objects, where each object has a "text" (the word) and a "value" (its frequency). Example: [{"text": "awesome", "value": 15}, {"text": "video", "value": 12}]. Comments: ${JSON.stringify(comments.slice(0, 500))}`;
        return ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            text: { type: Type.STRING },
                            value: { type: Type.INTEGER }
                        },
                        required: ["text", "value"]
                    }
                }
            }
        });
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText);
};

export const analyzeVideoTitles = async (titles: string[]): Promise<string> => {
    if (titles.length === 0) return "No titles to analyze.";
    
    const response = await performGeminiRequest(async (ai) => {
        const prompt = `You are a YouTube strategy expert. Analyze the following titles from a channel's top-performing videos. Provide a concise analysis in Markdown format. Identify common patterns, successful keywords, title structures (e.g., lists, questions), and offer 2-3 actionable suggestions for future video titles. Titles: ${JSON.stringify(titles)}`;
        return ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
    });

    return response.text;
};
