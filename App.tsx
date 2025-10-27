
import React, { useState, useEffect } from 'react';
import { ChannelDashboard } from './components/ChannelDashboard';
import { SpecificVideoReport } from './components/SpecificVideoReport';
import { SettingsModal } from './components/SettingsModal';
import { getChannelIdFromVideoId } from './services/youtubeService';
import { extractVideoIdFromUrl } from './utils/helpers';
import { Settings } from 'lucide-react';
import { Spinner } from './components/Spinner';
import type { Video } from './types';
import { initApiKeys } from './services/apiKeyManager';

const App: React.FC = () => {
    const [channelIdentifier, setChannelIdentifier] = useState<string>('');
    const [submittedIdentifier, setSubmittedIdentifier] = useState<string>('');
    const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
    const [error, setError] = useState<string>('');
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isLoadingFromUrl, setIsLoadingFromUrl] = useState(false);

    const [youtubeApiKeys, setYoutubeApiKeys] = useState<string[]>([]);
    const [geminiApiKeys, setGeminiApiKeys] = useState<string[]>([]);

    useEffect(() => {
        try {
            const storedYoutubeKeys = JSON.parse(localStorage.getItem('youtubeApiKeys') || '[]');
            const storedGeminiKeys = JSON.parse(localStorage.getItem('geminiApiKeys') || '[]');
            setYoutubeApiKeys(storedYoutubeKeys);
            setGeminiApiKeys(storedGeminiKeys);
            initApiKeys(storedYoutubeKeys, storedGeminiKeys);
        } catch (e) {
            console.error("Failed to parse API keys from localStorage", e);
            localStorage.removeItem('youtubeApiKeys');
            localStorage.removeItem('geminiApiKeys');
        }
    }, []);

    const handleSaveKeys = (keys: { youtube: string[]; gemini: string[] }) => {
        setYoutubeApiKeys(keys.youtube);
        setGeminiApiKeys(keys.gemini);
        localStorage.setItem('youtubeApiKeys', JSON.stringify(keys.youtube));
        localStorage.setItem('geminiApiKeys', JSON.stringify(keys.gemini));
        initApiKeys(keys.youtube, keys.gemini);
        setIsSettingsOpen(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSelectedVideo(null);
        setSubmittedIdentifier('');

        if (youtubeApiKeys.length === 0 || geminiApiKeys.length === 0) {
            setError('Please configure your YouTube and Gemini API keys in the settings.');
            setIsSettingsOpen(true);
            return;
        }

        if (!channelIdentifier.trim()) {
            setError('Please enter a YouTube Channel ID, @handle, or a video URL.');
            return;
        }

        const videoId = extractVideoIdFromUrl(channelIdentifier);
        if (videoId) {
            try {
                setIsLoadingFromUrl(true);
                const channelId = await getChannelIdFromVideoId(videoId);
                setSubmittedIdentifier(channelId);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Could not fetch channel from video URL.');
            } finally {
                setIsLoadingFromUrl(false);
            }
        } else {
            setSubmittedIdentifier(channelIdentifier);
        }
    };

    const handleBack = () => {
        setSelectedVideo(null);
    };

    const handleAnalyzeVideo = (video: Video) => {
        setSelectedVideo(video);
    };

    const handleClearSearch = () => {
        setSubmittedIdentifier('');
        setChannelIdentifier('');
        setSelectedVideo(null);
        setError('');
    }

    return (
        <div className="bg-gray-900 text-white min-h-screen font-sans">
            <SettingsModal 
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                onSave={handleSaveKeys}
                initialYoutubeKeys={youtubeApiKeys}
                initialGeminiKeys={geminiApiKeys}
            />
            <header className="bg-gray-800 shadow-md p-4">
                <div className="container mx-auto flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-red-500">YouTube Insight</h1>
                        <p className="text-gray-400">بصيرة يوتيوب - Powered by Gemini</p>
                    </div>
                    <button onClick={() => setIsSettingsOpen(true)} className="p-2 rounded-full hover:bg-gray-700" aria-label="Settings">
                        <Settings className="text-white" />
                    </button>
                </div>
            </header>

            <main className="container mx-auto p-4 md:p-8">
                {!submittedIdentifier ? (
                    <div className="max-w-xl mx-auto bg-gray-800 p-8 rounded-lg shadow-xl">
                        <form onSubmit={handleSubmit}>
                            <h2 className="text-2xl font-semibold mb-4">Analyze a Channel</h2>
                            <p className="text-gray-400 mb-6">Enter a YouTube Channel ID, @handle, or a URL to any video from the channel.</p>
                            <input
                                type="text"
                                value={channelIdentifier}
                                onChange={(e) => setChannelIdentifier(e.target.value)}
                                placeholder="e.g., @GoogleforDevelopers or a video URL"
                                className="w-full bg-gray-700 text-white px-4 py-2 rounded-md border border-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                                disabled={isLoadingFromUrl}
                            />
                            <button
                                type="submit"
                                className="mt-4 w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md transition duration-300 flex justify-center items-center disabled:bg-red-800 disabled:cursor-not-allowed"
                                disabled={isLoadingFromUrl}
                            >
                                {isLoadingFromUrl ? <Spinner size="sm"/> : "Analyze Channel"}
                            </button>
                             {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
                        </form>
                    </div>
                ) : selectedVideo ? (
                    <SpecificVideoReport 
                        video={selectedVideo}
                        onBack={handleBack}
                    />
                ) : (
                     <ChannelDashboard
                        channelIdentifier={submittedIdentifier}
                        onAnalyzeVideo={handleAnalyzeVideo}
                        onClearSearch={handleClearSearch}
                    />
                )}
            </main>
        </div>
    );
};

export default App;
