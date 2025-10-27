import React, { useState } from 'react';
import type { Video } from '../types';
import { Spinner } from './Spinner';
import { Download } from 'lucide-react';
import { parseISO8601Duration } from '../utils/helpers';

interface DataExportProps {
    videos: Video[];
    channelTitle: string;
}

const exportOptions = [
    { id: 'title', label: 'Video Title' },
    { id: 'url', label: 'Video URL' },
    { id: 'id', label: 'Video ID' },
    { id: 'thumbnailUrl', label: 'Thumbnail URL' },
    { id: 'duration', label: 'Duration' },
    { id: 'viewCount', label: 'Views' },
    { id: 'likeCount', label: 'Likes' },
    { id: 'commentCount', label: 'Comment Count' },
    { id: 'publishedAt', label: 'Publication Date' },
    { id: 'description', label: 'Description' },
    { id: 'tags', label: 'Tags' },
    { id: 'categoryId', label: 'Category ID' },
    { id: 'channelTitle', label: 'Channel Title' },
    { id: 'definition', label: 'Video Definition' },
    { id: 'licensedContent', label: 'Licensed Content' },
    { id: 'liveBroadcastContent', label: 'Live Status' },
    { id: 'privacyStatus', label: 'Privacy Status' },
    { id: 'license', label: 'License' },
    { id: 'embeddable', label: 'Embeddable' },
    { id: 'publicStatsViewable', label: 'Public Stats' },
    { id: 'madeForKids', label: 'Made for Kids' },
    { id: 'uploadStatus', label: 'Upload Status' },
    { id: 'recordingDate', label: 'Recording Date' },
    { id: 'topicCategories', label: 'Topic Categories' },
];

export const DataExport: React.FC<DataExportProps> = ({ videos, channelTitle }) => {
    const [selectedFields, setSelectedFields] = useState<Record<string, boolean>>({
        title: true,
        url: true,
        id: false,
        thumbnailUrl: false,
        duration: false,
        viewCount: true,
        likeCount: false,
        commentCount: true,
        publishedAt: false,
        description: false,
        tags: false,
        categoryId: false,
        channelTitle: false,
        definition: false,
        licensedContent: false,
        liveBroadcastContent: false,
        privacyStatus: false,
        license: false,
        embeddable: false,
        publicStatsViewable: false,
        madeForKids: false,
        uploadStatus: false,
        recordingDate: false,
        topicCategories: false,
    });
    const [isExporting, setIsExporting] = useState(false);

    const handleCheckboxChange = (field: string) => {
        setSelectedFields(prev => ({ ...prev, [field]: !prev[field] }));
    };

    const formatCsvField = (field: string | number): string => {
        const str = String(field).replace(/"/g, '""');
        // If the string contains a comma, newline, or double quote, enclose it in double quotes
        if (str.includes(',') || str.includes('\n') || str.includes('"')) {
            return `"${str}"`;
        }
        return str;
    };
    
    const handleExport = () => {
        setIsExporting(true);

        const headers: string[] = [];
        const activeFields: string[] = [];

        exportOptions.forEach(opt => {
            if (selectedFields[opt.id]) {
                headers.push(opt.label);
                activeFields.push(opt.id);
            }
        });

        if (activeFields.length === 0) {
            setIsExporting(false);
            return; // Safeguard, button should be disabled
        }

        const csvRows = [headers.join(',')];

        videos.forEach(video => {
            const row = activeFields.map(field => {
                let value: any = ''; // Use any to simplify property access and boolean checks
                switch(field) {
                    case 'title':
                        value = video.title;
                        break;
                    case 'url':
                        value = `https://www.youtube.com/watch?v=${video.id}`;
                        break;
                    case 'publishedAt':
                        value = new Date(video.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
                        break;
                    case 'recordingDate':
                        value = video.recordingDate ? new Date(video.recordingDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '';
                        break;
                    case 'duration':
                        value = parseISO8601Duration(video.duration);
                        break;
                    case 'tags':
                        value = video.tags.join(' | ');
                        break;
                    case 'topicCategories':
                         value = video.topicCategories?.join(' | ') ?? '';
                         break;
                    case 'definition':
                        value = video.definition.toUpperCase();
                        break;
                    case 'licensedContent':
                    case 'embeddable':
                    case 'publicStatsViewable':
                    case 'madeForKids':
                        value = video[field as keyof Video] ? 'Yes' : 'No';
                        break;
                    default:
                        // Covers all other fields from the Video type
                        value = video[field as keyof Video] ?? '';
                }
                return formatCsvField(String(value));
            });
            csvRows.push(row.join(','));
        });

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        const safeChannelTitle = channelTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        link.setAttribute('download', `${safeChannelTitle}_video_export.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        // Give a bit of time for the download to start
        setTimeout(() => {
            setIsExporting(false);
        }, 1000);
    };

    const hasSelectedFields = Object.values(selectedFields).some(isSelected => isSelected);

    return (
        <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-2xl font-bold mb-4">Export Video Data</h3>
            <p className="text-gray-400 mb-4">Select the data fields you want to export for all {videos.length} videos.</p>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
                {exportOptions.map(option => (
                    <label key={option.id} className="flex items-center space-x-3 bg-gray-700 p-3 rounded-md cursor-pointer hover:bg-gray-600">
                        <input
                            type="checkbox"
                            checked={selectedFields[option.id] || false}
                            onChange={() => handleCheckboxChange(option.id)}
                            className="h-5 w-5 rounded bg-gray-900 border-gray-600 text-red-600 focus:ring-red-500"
                        />
                        <span className="text-white text-sm">{option.label}</span>
                    </label>
                ))}
            </div>

            <button
                onClick={handleExport}
                disabled={isExporting || !hasSelectedFields}
                className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-6 rounded-md disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center"
            >
                {isExporting ? (
                    <>
                        <Spinner size="sm" />
                        <span className="ml-2">Exporting...</span>
                    </>
                ) : (
                    <>
                        <Download size={18} className="mr-2" />
                        <span>Export as CSV</span>
                    </>
                )}
            </button>
        </div>
    );
};