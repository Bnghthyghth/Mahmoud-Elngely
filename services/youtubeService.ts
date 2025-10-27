
import type { Channel, Video, Comment } from '../types';
import { getYouTubeApiKey, rotateYouTubeApiKey, getYoutubeKeyCount, resetYoutubeKeyIndex } from './apiKeyManager';

const BASE_URL = 'https://www.googleapis.com/youtube/v3';

const isQuotaError = (errorData: any): boolean => {
    if (errorData.error && Array.isArray(errorData.error.errors)) {
        return errorData.error.errors.some((err: any) => err.reason === 'quotaExceeded' || err.reason === 'rateLimitExceeded');
    }
    return false;
};

const fetchWithRetry = async (urlBuilder: (apiKey: string) => string) => {
    const totalKeys = getYoutubeKeyCount();
    if (totalKeys === 0) throw new Error("No YouTube API keys available.");

    let lastError: any = null;

    for (let i = 0; i < totalKeys; i++) {
        const apiKey = getYouTubeApiKey();
        const url = urlBuilder(apiKey);
        
        try {
            const response = await fetch(url);
            if (!response.ok) {
                const errorData = await response.json();
                console.error('YouTube API Error Response:', errorData);

                if (isQuotaError(errorData)) {
                    lastError = new Error('Quota exceeded on this key. Trying next key...');
                    console.warn(lastError.message);
                    rotateYouTubeApiKey();
                    continue; // Try the next key
                }
                
                let errorMessage = errorData.error?.message || 'An unknown API error occurred.';
                throw new Error(errorMessage);
            }
            return await response.json();
        } catch (error) {
            if (error instanceof Error && (error.message.includes('Quota exceeded') || error.name === 'AbortError' || error.message.includes('network error'))) {
                 lastError = error;
                 console.warn('Network or quota error, trying next key...');
                 rotateYouTubeApiKey();
                 continue;
            }
            lastError = error;
            // For non-quota errors, we might not want to retry, but for simplicity, we'll let it try all keys.
            // If it's a "channel not found" type of error, it will fail on all of them anyway.
            rotateYouTubeApiKey();
        }
    }
    resetYoutubeKeyIndex();
    throw new Error(`All YouTube API keys failed. Last error: ${lastError?.message || 'Unknown error'}`);
};

export const getChannelIdFromVideoId = async (videoId: string): Promise<string> => {
    const urlBuilder = (apiKey: string) => `${BASE_URL}/videos?part=snippet&id=${videoId}&key=${apiKey}&fields=items(snippet/channelId)`;
    const data = await fetchWithRetry(urlBuilder);
    if (data.items.length === 0) {
        throw new Error('Video not found or could not retrieve channel ID.');
    }
    return data.items[0].snippet.channelId;
};


const getChannelIdByUsername = async (username: string): Promise<string> => {
    const urlBuilder = (apiKey: string) => `${BASE_URL}/search?part=snippet&q=${encodeURIComponent(username)}&type=channel&key=${apiKey}&fields=items(id/channelId)`;
    const data = await fetchWithRetry(urlBuilder);
    if (data.items.length === 0) {
        throw new Error(`Channel with handle ${username} not found.`);
    }
    return data.items[0].id.channelId;
};

export const fetchChannelData = async (channelIdentifier: string): Promise<Channel> => {
    let channelId = channelIdentifier;
    if (channelIdentifier.startsWith('@')) {
        channelId = await getChannelIdByUsername(channelIdentifier);
    }
    const urlBuilder = (apiKey: string) => `${BASE_URL}/channels?part=snippet,statistics,contentDetails&id=${channelId}&key=${apiKey}&fields=items(id,snippet(title,description,thumbnails/default/url),statistics(viewCount,subscriberCount,videoCount),contentDetails/relatedPlaylists/uploads)`;
    const data = await fetchWithRetry(urlBuilder);
    if (data.items.length === 0) {
        throw new Error('Channel not found.');
    }
    const item = data.items[0];
    return {
        id: item.id,
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnailUrl: item.snippet.thumbnails.default.url,
        subscriberCount: parseInt(item.statistics.subscriberCount, 10),
        viewCount: parseInt(item.statistics.viewCount, 10),
        videoCount: parseInt(item.statistics.videoCount, 10),
        uploadsPlaylistId: item.contentDetails.relatedPlaylists.uploads,
    };
};

export const fetchAllChannelVideos = async (playlistId: string, onProgress: (progress: number) => void): Promise<Video[]> => {
    let allVideos: Video[] = [];
    let videoIds: string[] = [];
    let nextPageToken: string | undefined = undefined;

    // 1. Fetch all video IDs from the uploads playlist
    do {
        const playlistUrlBuilder = (apiKey: string) => `${BASE_URL}/playlistItems?part=contentDetails&playlistId=${playlistId}&maxResults=50&key=${apiKey}&pageToken=${nextPageToken || ''}&fields=nextPageToken,items(contentDetails/videoId)`;
        const playlistData = await fetchWithRetry(playlistUrlBuilder);
        videoIds.push(...playlistData.items.map((item: any) => item.contentDetails.videoId));
        nextPageToken = playlistData.nextPageToken;
    } while (nextPageToken);
    
    // 2. Fetch details for all videos in batches of 50
    const totalVideos = videoIds.length;
    for (let i = 0; i < totalVideos; i += 50) {
        const batchIds = videoIds.slice(i, i + 50).join(',');
        const videosUrlBuilder = (apiKey: string) => `${BASE_URL}/videos?part=snippet,statistics,contentDetails,status,recordingDetails,topicDetails&id=${batchIds}&key=${apiKey}&fields=items(id,snippet(title,publishedAt,thumbnails/medium/url,description,tags,categoryId,channelTitle,liveBroadcastContent),statistics(viewCount,likeCount,commentCount),contentDetails(duration,definition,licensedContent),status(uploadStatus,privacyStatus,license,embeddable,publicStatsViewable,madeForKids),recordingDetails(recordingDate),topicDetails(topicCategories))`;
        const videosData = await fetchWithRetry(videosUrlBuilder);

        const batchVideos = videosData.items.map((item: any): Video => ({
            id: item.id,
            title: item.snippet.title,
            publishedAt: item.snippet.publishedAt,
            thumbnailUrl: item.snippet.thumbnails.medium.url,
            description: item.snippet.description || '',
            viewCount: parseInt(item.statistics.viewCount || '0', 10),
            likeCount: parseInt(item.statistics.likeCount || '0', 10),
            commentCount: parseInt(item.statistics.commentCount || '0', 10),
            tags: item.snippet.tags || [],
            duration: item.contentDetails.duration || 'PT0S',
            categoryId: item.snippet.categoryId || '',
            channelTitle: item.snippet.channelTitle || '',
            definition: item.contentDetails.definition || 'unknown',
            licensedContent: item.contentDetails.licensedContent || false,
            liveBroadcastContent: item.snippet.liveBroadcastContent || 'none',
            uploadStatus: item.status?.uploadStatus || 'unknown',
            privacyStatus: item.status?.privacyStatus || 'unknown',
            license: item.status?.license || 'unknown',
            embeddable: item.status?.embeddable || false,
            publicStatsViewable: item.status?.publicStatsViewable || false,
            madeForKids: item.status?.madeForKids || false,
            recordingDate: item.recordingDetails?.recordingDate,
            topicCategories: item.topicDetails?.topicCategories?.map((url: string) => 
                url.substring(url.lastIndexOf('/') + 1).replace(/_/g, ' ')
            ) || [],
        }));
        allVideos.push(...batchVideos);
        onProgress(Math.min(i + 50, totalVideos) / totalVideos);
    }
    
    return allVideos;
};

export const fetchVideoComments = async (videoId: string): Promise<Comment[]> => {
    let allComments: Comment[] = [];
    let nextPageToken: string | undefined = undefined;

    do {
        const urlBuilder = (apiKey: string) => `${BASE_URL}/commentThreads?part=snippet&videoId=${videoId}&maxResults=100&textFormat=plainText&key=${apiKey}&pageToken=${nextPageToken || ''}&fields=nextPageToken,items(snippet/topLevelComment(id,snippet(authorDisplayName,authorProfileImageUrl,textDisplay,likeCount,publishedAt)))`;
        const data = await fetchWithRetry(urlBuilder);
        
        const pageComments = data.items.map((item: any): Comment => ({
            id: item.snippet.topLevelComment.id,
            text: item.snippet.topLevelComment.snippet.textDisplay,
            author: item.snippet.topLevelComment.snippet.authorDisplayName,
            authorProfileImageUrl: item.snippet.topLevelComment.snippet.authorProfileImageUrl,
            likeCount: item.snippet.topLevelComment.snippet.likeCount,
            publishedAt: item.snippet.topLevelComment.snippet.publishedAt,
        }));
        allComments.push(...pageComments);
        nextPageToken = data.nextPageToken;
    } while (nextPageToken && allComments.length < 500); // Limit to 500 comments to avoid excessive API usage
    
    return allComments;
};
