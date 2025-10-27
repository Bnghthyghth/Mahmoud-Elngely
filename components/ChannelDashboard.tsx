import React, { useState, useEffect, useMemo } from 'react';
import { BarChart, Users, Video as VideoIcon } from 'lucide-react';
import { fetchChannelData, fetchAllChannelVideos } from '../services/youtubeService';
import { analyzeVideoTitles } from '../services/geminiService';
import type { Channel, Video } from '../types';
import { StatCard } from './StatCard';
import { Spinner } from './Spinner';
import { formatDate } from '../utils/helpers';
import ReactMarkdown from 'react-markdown';
import { DataExport } from './DataExport';

interface ChannelDashboardProps {
    channelIdentifier: string;
    onAnalyzeVideo: (video: Video) => void;
    onClearSearch: () => void;
}

export const ChannelDashboard: React.FC<ChannelDashboardProps> = ({ channelIdentifier, onAnalyzeVideo, onClearSearch }) => {
    const [channel, setChannel] = useState<Channel | null>(null);
    const [videos, setVideos] = useState<Video[]>([]);
    const [titleAnalysis, setTitleAnalysis] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [loadingAnalysis, setLoadingAnalysis] = useState(false);
    const [error, setError] = useState<string>('');
    const [videoLoadProgress, setVideoLoadProgress] = useState(0);
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);


    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                setError('');
                setChannel(null);
                setVideos([]);
                setTitleAnalysis('');
                setVideoLoadProgress(0);
                setIsDescriptionExpanded(false);

                const channelData = await fetchChannelData(channelIdentifier);
                setChannel(channelData);

                const allVideos = await fetchAllChannelVideos(channelData.uploadsPlaylistId, (progress) => {
                    setVideoLoadProgress(Math.round(progress * 100));
                });
                setVideos(allVideos);

            } catch (err) {
                setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [channelIdentifier]);

    const topVideos = useMemo(() => {
        return [...videos]
            .sort((a, b) => b.viewCount - a.viewCount)
            .slice(0, 10);
    }, [videos]);

    const handleAnalyzeTitles = async () => {
        if (topVideos.length === 0) return;
        setLoadingAnalysis(true);
        setTitleAnalysis('');
        setError(''); // Clear previous errors
        try {
            const titles = topVideos.map(v => v.title);
            const analysisResult = await analyzeVideoTitles(titles);
            setTitleAnalysis(analysisResult);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to analyze titles.');
        } finally {
            setLoadingAnalysis(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center p-8">
                <Spinner size="lg" />
                <p className="mt-4 text-lg">Fetching channel data...</p>
                {videoLoadProgress > 0 && 
                    <div className="w-full bg-gray-700 rounded-full h-2.5 mt-2">
                        <div className="bg-red-600 h-2.5 rounded-full" style={{width: `${videoLoadProgress}%`}}></div>
                    </div>
                }
            </div>
        );
    }

    if (error && !channel) {
        return (
            <div className="text-center bg-gray-800 p-8 rounded-lg">
                <p className="text-red-400 text-xl mb-4">Error: {error}</p>
                 <button onClick={onClearSearch} className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-4 rounded-md">
                    Try Again
                </button>
            </div>
        );
    }
    
    if (!channel) return null;

    const TRUNCATE_LENGTH = 150;
    const needsTruncation = channel.description.length > TRUNCATE_LENGTH;

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div className="flex items-center space-x-4">
                    <img src={channel.thumbnailUrl} alt={channel.title} className="w-24 h-24 rounded-full" />
                    <div>
                        <h2 className="text-4xl font-bold">{channel.title}</h2>
                         <p className="text-gray-400 mt-1 max-w-2xl whitespace-pre-wrap">
                            {isDescriptionExpanded ? channel.description : channel.description.substring(0, TRUNCATE_LENGTH)}
                            {!isDescriptionExpanded && needsTruncation && '...'}
                        </p>
                        {needsTruncation && (
                            <button
                                onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                                className="text-red-400 hover:text-red-300 font-semibold text-sm mt-1"
                            >
                                {isDescriptionExpanded ? 'عرض أقل' : 'المزيد'}
                            </button>
                        )}
                    </div>
                </div>
                 <button onClick={onClearSearch} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-md flex-shrink-0">
                    New Search
                </button>
            </div>
           

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <StatCard icon={Users} label="Subscribers" value={channel.subscriberCount} />
                <StatCard icon={BarChart} label="Total Views" value={channel.viewCount} />
                <StatCard icon={VideoIcon} label="Total Videos" value={channel.videoCount} />
            </div>

            <div className="bg-gray-800 p-6 rounded-lg">
                <h3 className="text-2xl font-bold mb-4">Top 10 Videos by Views</h3>
                <div className="space-y-4">
                    {topVideos.map(video => (
                        <div key={video.id} className="flex items-center justify-between p-3 bg-gray-700 rounded-md hover:bg-gray-600 transition-colors">
                            <div className="flex items-center space-x-4 overflow-hidden">
                               <img src={video.thumbnailUrl} alt={video.title} className="w-20 h-12 object-cover rounded flex-shrink-0" />
                                <div className="overflow-hidden">
                                    <p className="font-semibold truncate">{video.title}</p>
                                    <p className="text-sm text-gray-400">{formatDate(video.publishedAt)}</p>
                                </div>
                            </div>
                             <button onClick={() => onAnalyzeVideo(video)} className="bg-red-600 hover:bg-red-700 text-white text-sm font-bold py-1 px-3 rounded-md ml-4 flex-shrink-0">
                                Analyze
                            </button>
                        </div>
                    ))}
                </div>
                 <div className="mt-6">
                    <button onClick={handleAnalyzeTitles} disabled={loadingAnalysis || topVideos.length === 0} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center">
                        {loadingAnalysis ? <Spinner size="sm" /> : "Analyze Top 10 Titles with Gemini"}
                    </button>
                    {titleAnalysis && (
                        <div className="mt-4 bg-gray-700 p-4 rounded-md prose prose-invert max-w-none">
                             <ReactMarkdown>{titleAnalysis}</ReactMarkdown>
                        </div>
                    )}
                    {error && !loading && <p className="text-red-400 mt-4">{error}</p>}
                 </div>
            </div>

            {videos.length > 0 && (
                <DataExport videos={videos} channelTitle={channel.title} />
            )}
        </div>
    );
};