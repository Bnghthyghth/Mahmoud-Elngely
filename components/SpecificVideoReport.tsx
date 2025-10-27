
import React, { useState, useEffect } from 'react';
import { fetchVideoComments } from '../services/youtubeService';
import { analyzeCommentSentiment, generateWordCloudData } from '../services/geminiService';
import type { Video, Comment, SentimentAnalysisResult, WordCloudItem } from '../types';
import { Spinner } from './Spinner';
import { StatCard } from './StatCard';
import { ThumbsUp, MessageSquare, BarChart, ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface SpecificVideoReportProps {
    video: Video;
    onBack: () => void;
}

const SentimentPieChart = ({ data }: { data: SentimentAnalysisResult }) => {
    const total = data.positive + data.negative + data.neutral;
    if (total === 0) return <p className="text-gray-400">No sentiment data to display.</p>;

    const positivePercent = (data.positive / total) * 100;
    const negativePercent = (data.negative / total) * 100;
    const neutralPercent = (data.neutral / total) * 100;

    return (
        <div>
            <div className="flex h-8 w-full rounded-full overflow-hidden bg-gray-700">
                <div className="bg-green-500" title={`Positive: ${positivePercent.toFixed(1)}%`} style={{ width: `${positivePercent}%` }}></div>
                <div className="bg-red-500" title={`Negative: ${negativePercent.toFixed(1)}%`} style={{ width: `${negativePercent}%` }}></div>
                <div className="bg-gray-500" title={`Neutral: ${neutralPercent.toFixed(1)}%`} style={{ width: `${neutralPercent}%` }}></div>
            </div>
            <div className="flex justify-around mt-4 text-sm">
                <div className="text-center">
                    <p className="font-bold text-green-400">{positivePercent.toFixed(1)}%</p>
                    <p className="text-gray-300">Positive</p>
                </div>
                <div className="text-center">
                    <p className="font-bold text-red-400">{negativePercent.toFixed(1)}%</p>
                    <p className="text-gray-300">Negative</p>
                </div>
                 <div className="text-center">
                    <p className="font-bold text-gray-400">{neutralPercent.toFixed(1)}%</p>
                    <p className="text-gray-300">Neutral</p>
                </div>
            </div>
        </div>
    );
};

const WordCloudDisplay = ({ data }: { data: WordCloudItem[] }) => {
    if (data.length === 0) return <p className="text-gray-400">No word cloud data.</p>;
    const maxFreq = Math.max(...data.map(d => d.value), 1);
    
    return (
        <div className="flex flex-wrap gap-x-4 gap-y-2 items-center justify-center p-4">
            {data.map(word => (
                <span 
                    key={word.text} 
                    style={{ 
                        fontSize: `${0.8 + (word.value / maxFreq) * 1.25}rem`,
                        opacity: `${0.6 + (word.value / maxFreq) * 0.4}`
                    }}
                    className="font-semibold"
                >
                    {word.text}
                </span>
            ))}
        </div>
    );
};


export const SpecificVideoReport: React.FC<SpecificVideoReportProps> = ({ video, onBack }) => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [sentiment, setSentiment] = useState<SentimentAnalysisResult | null>(null);
    const [wordCloud, setWordCloud] = useState<WordCloudItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const analyzeVideo = async () => {
            try {
                setLoading(true);
                setError('');

                const fetchedComments = await fetchVideoComments(video.id);
                setComments(fetchedComments);

                const commentTexts = fetchedComments.map(c => c.text);
                
                if (commentTexts.length > 5) { // Require a minimum number of comments for analysis
                    const [sentimentResult, wordCloudResult] = await Promise.all([
                        analyzeCommentSentiment(commentTexts),
                        generateWordCloudData(commentTexts)
                    ]);
                    setSentiment(sentimentResult);
                    setWordCloud(wordCloudResult);
                } else {
                    setSentiment({ positive: 0, negative: 0, neutral: 0 });
                    setWordCloud([]);
                }

            } catch (err) {
                setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            } finally {
                setLoading(false);
            }
        };

        analyzeVideo();
    }, [video]);

    return (
        <div className="space-y-6">
            <button onClick={onBack} className="flex items-center space-x-2 text-red-400 hover:text-red-300 transition-colors">
                <ArrowLeft size={20} />
                <span>Back to Channel Dashboard</span>
            </button>

            <div className="flex flex-col md:flex-row gap-6 items-start bg-gray-800 p-6 rounded-lg">
                <img src={video.thumbnailUrl} alt={video.title} className="w-full md:w-80 rounded-lg shadow-lg" />
                <div className="flex-1">
                    <h2 className="text-3xl font-bold">{video.title}</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                        <StatCard icon={BarChart} label="Views" value={video.viewCount} />
                        <StatCard icon={ThumbsUp} label="Likes" value={video.likeCount} />
                        <StatCard icon={MessageSquare} label="Comments" value={video.commentCount} />
                    </div>
                </div>
            </div>
            
            {loading && (
                 <div className="text-center p-8">
                    <Spinner size="lg" />
                    <p className="mt-4 text-lg">Analyzing comments with Gemini...</p>
                </div>
            )}
            
            {error && <p className="text-red-400 text-center text-lg bg-red-900/20 p-4 rounded-md">Error: {error}</p>}

            {!loading && !error && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-gray-800 p-6 rounded-lg">
                        <h3 className="text-xl font-bold mb-4">Comment Sentiment Analysis</h3>
                        {sentiment ? <SentimentPieChart data={sentiment} /> : <p>No sentiment data available.</p>}
                    </div>
                     <div className="bg-gray-800 p-6 rounded-lg">
                        <h3 className="text-xl font-bold mb-4">Comment Word Cloud</h3>
                        {wordCloud.length > 0 ? <WordCloudDisplay data={wordCloud} /> : <p className="text-gray-400">Not enough comment data to generate a word cloud.</p>}
                    </div>
                </div>
            )}

             {!loading && !error && comments.length > 0 && (
                <div className="bg-gray-800 p-6 rounded-lg">
                    <h3 className="text-xl font-bold mb-4">Recent Comments</h3>
                    <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                        {comments.slice(0, 10).map(comment => (
                             <div key={comment.id} className="flex items-start space-x-3 p-3 bg-gray-700/50 rounded-md">
                                 <img src={comment.authorProfileImageUrl} alt={comment.author} className="w-10 h-10 rounded-full" />
                                 <div className="flex-1">
                                     <p className="font-semibold text-red-400">{comment.author}</p>
                                     <div className="text-gray-300 text-sm prose prose-invert max-w-none prose-p:my-1"><ReactMarkdown>{comment.text}</ReactMarkdown></div>
                                 </div>
                             </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
