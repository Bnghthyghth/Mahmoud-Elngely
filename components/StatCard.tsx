
import React from 'react';
import type { LucideProps } from 'lucide-react';
import { formatNumber } from '../utils/helpers';

interface StatCardProps {
    icon: React.ElementType<LucideProps>;
    label: string;
    value: number | string;
    className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ icon: Icon, label, value, className }) => {
    const displayValue = typeof value === 'number' ? formatNumber(value) : value;

    return (
        <div className={`bg-gray-800 p-6 rounded-lg shadow-lg flex items-center space-x-4 ${className}`}>
            <div className="bg-gray-700 p-3 rounded-full">
                <Icon className="h-6 w-6 text-red-500" />
            </div>
            <div>
                <p className="text-sm text-gray-400">{label}</p>
                <p className="text-2xl font-bold">{displayValue}</p>
            </div>
        </div>
    );
};
