
let youtubeApiKeys: string[] = [];
let geminiApiKeys: string[] = [];
let currentYoutubeIndex = 0;
let currentGeminiIndex = 0;

export const initApiKeys = (youtubeKeys: string[], geminiKeys: string[]) => {
    youtubeApiKeys = youtubeKeys;
    geminiApiKeys = geminiKeys;
    currentYoutubeIndex = 0;
    currentGeminiIndex = 0;
};

export const getYouTubeApiKey = (): string => {
    if (youtubeApiKeys.length === 0) throw new Error("YouTube API Key is not configured.");
    return youtubeApiKeys[currentYoutubeIndex];
};

export const getGeminiApiKey = (): string => {
    if (geminiApiKeys.length === 0) throw new Error("Gemini API Key is not configured.");
    return geminiApiKeys[currentGeminiIndex];
};

export const rotateYouTubeApiKey = (): boolean => {
    if (youtubeApiKeys.length <= 1) return false; // No other keys to rotate to
    currentYoutubeIndex = (currentYoutubeIndex + 1) % youtubeApiKeys.length;
    return true;
};

export const rotateGeminiApiKey = (): boolean => {
    if (geminiApiKeys.length <= 1) return false; // No other keys to rotate to
    currentGeminiIndex = (currentGeminiIndex + 1) % geminiApiKeys.length;
    return true;
};

export const getYoutubeKeyCount = () => youtubeApiKeys.length;
export const getGeminiKeyCount = () => geminiApiKeys.length;

export const resetYoutubeKeyIndex = () => {
    currentYoutubeIndex = 0;
};

export const resetGeminiKeyIndex = () => {
    currentGeminiIndex = 0;
};
