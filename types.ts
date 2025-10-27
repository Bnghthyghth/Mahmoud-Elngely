export interface Channel {
    id: string;
    title: string;
    description: string;
    thumbnailUrl: string;
    subscriberCount: number;
    viewCount: number;
    videoCount: number;
    uploadsPlaylistId: string;
}

export interface Video {
    id: string;
    title: string;
    publishedAt: string;
    thumbnailUrl: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
    description: string;
    tags: string[];
    duration: string;
    categoryId: string;
    channelTitle: string;
    definition: string; // 'hd' or 'sd'
    licensedContent: boolean;
    liveBroadcastContent: string; // 'none', 'upcoming', 'live'
    uploadStatus: string;
    privacyStatus: string;
    license: string;
    embeddable: boolean;
    publicStatsViewable: boolean;
    madeForKids: boolean;
    recordingDate?: string;
    topicCategories?: string[];
}

export interface Comment {
    id: string;
    text: string;
    author: string;
    authorProfileImageUrl: string;
    likeCount: number;
    publishedAt: string;
}

export interface SentimentAnalysisResult {
    positive: number;
    negative: number;
    neutral: number;
}

export interface WordCloudItem {
    text: string;
    value: number;
}