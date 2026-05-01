/**
 * VolumeControl Component
 *
 * Features:
 * - Volume slider with visual feedback
 * - Mute/Unmute toggle
 * - Volume level indicator
 * - Responsive and accessible
 */

import React, { useState, useRef } from 'react';
import './VolumeControl.css';

export const VolumeControl = React.memo(({ volume, isMuted, onVolumeChange, onMuteToggle }) => {
    const [isHoveringVolume, setIsHoveringVolume] = useState(false);
    const volumeSliderRef = useRef(null);

    const displayVolume = isMuted ? 0 : volume;
    const volumePercentage = displayVolume * 100;

    const handleVolumeClick = () => {
        onMuteToggle(!isMuted);
    };

    const handleVolumeSliderChange = (e) => {
        const newVolume = parseFloat(e.target.value);
        onVolumeChange(newVolume);
        if (isMuted) {
            onMuteToggle(false);
        }
    };

    const handleVolumeContainerMouseMove = (e) => {
        if (!volumeSliderRef.current) return;

        const rect = volumeSliderRef.current.getBoundingClientRect();
        const y = rect.bottom - e.clientY;
        const percentage = Math.max(0, Math.min(100, (y / rect.height) * 100));
        const newVolume = percentage / 100;

        if (!isMuted) {
            onVolumeChange(newVolume);
        }
    };

    const getVolumeIcon = () => {
        if (isMuted || displayVolume === 0) {
            return (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M16.5 12c0-1.77-1.02-3.3-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C23.16 14.17 24 12.22 24 10c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                </svg>
            );
        }

        if (displayVolume < 0.5) {
            return (
                <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M7 9v6h4l5 5V4l-5 5H7z" />
                </svg>
            );
        }

        return (
            <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.3-2.5-4.03v8.05c1.48-.73 2.5-2.26 2.5-4.02z" />
            </svg>
        );
    };

    return (
        <div className="volume-control">
            <button
                className="volume-button"
                onClick={handleVolumeClick}
                title={isMuted ? 'Unmute' : 'Mute'}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
                {getVolumeIcon()}
            </button>

            <div
                className="volume-slider-container"
                onMouseEnter={() => setIsHoveringVolume(true)}
                onMouseLeave={() => setIsHoveringVolume(false)}
                onMouseMove={handleVolumeContainerMouseMove}
            >
                <input
                    ref={volumeSliderRef}
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={displayVolume}
                    onChange={handleVolumeSliderChange}
                    className="volume-slider"
                    title="Volume"
                    aria-label="Volume"
                />
                <div className="volume-track">
                    <div className="volume-level" style={{ height: `${volumePercentage}%` }} />
                </div>
            </div>

            {isHoveringVolume && (
                <div className="volume-percentage" title={`${Math.round(volumePercentage)}%`}>
                    {Math.round(volumePercentage)}%
                </div>
            )}
        </div>
    );
});

VolumeControl.displayName = 'VolumeControl';

export default VolumeControl;
