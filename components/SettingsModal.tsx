
import React, { useState, useEffect } from 'react';
import { X, KeyRound } from 'lucide-react';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (keys: { youtube: string[]; gemini: string[] }) => void;
    initialYoutubeKeys: string[];
    initialGeminiKeys: string[];
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onSave, initialYoutubeKeys, initialGeminiKeys }) => {
    const [youtubeKeys, setYoutubeKeys] = useState('');
    const [geminiKeys, setGeminiKeys] = useState('');

    useEffect(() => {
        if (isOpen) {
            setYoutubeKeys(initialYoutubeKeys.join('\n'));
            setGeminiKeys(initialGeminiKeys.join('\n'));
        }
    }, [isOpen, initialYoutubeKeys, initialGeminiKeys]);

    if (!isOpen) return null;

    const handleSave = () => {
        const youtube = youtubeKeys.split('\n').map(k => k.trim()).filter(Boolean);
        const gemini = geminiKeys.split('\n').map(k => k.trim()).filter(Boolean);
        onSave({ youtube, gemini });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50" onClick={onClose}>
            <div className="bg-gray-800 rounded-lg shadow-xl p-8 w-full max-w-lg relative" onClick={(e) => e.stopPropagation()}>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white">
                    <X size={24} />
                </button>
                <h2 className="text-2xl font-bold mb-6 flex items-center"><KeyRound className="mr-3 text-red-500"/> API Key Settings</h2>

                <div className="space-y-6">
                    <div>
                        <label htmlFor="youtubeKey" className="block text-sm font-medium text-gray-300 mb-2">YouTube Data API Keys (one per line)</label>
                        <textarea
                            id="youtubeKey"
                            value={youtubeKeys}
                            onChange={(e) => setYoutubeKeys(e.target.value)}
                            placeholder="Enter your YouTube API Keys, one on each line"
                            className="w-full bg-gray-700 text-white px-4 py-2 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                            rows={4}
                        />
                         <a href="https://developers.google.com/youtube/v3/getting-started" target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:underline mt-1">How to get a YouTube API key?</a>
                    </div>
                     <div>
                        <label htmlFor="geminiKey" className="block text-sm font-medium text-gray-300 mb-2">Google Gemini API Keys (one per line)</label>
                        <textarea
                            id="geminiKey"
                            value={geminiKeys}
                            onChange={(e) => setGeminiKeys(e.target.value)}
                            placeholder="Enter your Gemini API Keys, one on each line"
                            className="w-full bg-gray-700 text-white px-4 py-2 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                            rows={4}
                        />
                         <a href="https://ai.google.dev/gemini-api/docs/api-key" target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:underline mt-1">How to get a Gemini API key?</a>
                    </div>
                </div>

                <div className="mt-8 text-xs text-gray-500 bg-gray-900 p-3 rounded-md">
                   <strong>Security Note:</strong> Your API keys are saved only in your browser's local storage. They are never sent to any server other than Google's. However, for maximum security, it's recommended to use keys with appropriate restrictions.
                </div>


                <div className="mt-8 flex justify-end space-x-4">
                    <button onClick={onClose} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition duration-300">
                        Cancel
                    </button>
                    <button onClick={handleSave} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-300">
                        Save Keys
                    </button>
                </div>
            </div>
        </div>
    );
};
