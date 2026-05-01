/**
 * ProgressBar Component
 *
 * Features:
 * - Current playback position indicator
 * - Buffering progress overlay
 * - Interactive seeking
 * - Hover tooltip with time preview
 * - Smooth interaction without performance issues
 */

import React, { useState, useRef, useEffect } from 'react';
import './ProgressBar.css';

export const ProgressBar = React.memo(
    ({ currentTime, duration, bufferedPercentage, onSeek, disabled = false }) => {
        const [isHovering, setIsHovering] = useState(false);
        const [hoverTime, setHoverTime] = useState(0);
        const [hoverPosition, setHoverPosition] = useState(0);
        const progressRef = useRef(null);

        const currentPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

        const handleMouseMove = (e) => {
            if (!progressRef.current || disabled) return;

            const rect = progressRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
            const time = (percentage / 100) * duration;

            setHoverPosition(percentage);
            setHoverTime(time);
        };

        const handleClick = (e) => {
            if (!progressRef.current || disabled) return;

            const rect = progressRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
            const time = (percentage / 100) * duration;

            onSeek(time);
        };

        const formatTime = (seconds) => {
            if (!isFinite(seconds)) return '0:00';
            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const secs = Math.floor(seconds % 60);

            if (hours > 0) {
                return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            }
            return `${minutes}:${secs.toString().padStart(2, '0')}`;
        };

        return (
            <div className="progress-bar-container">
                <div
                    className="progress-bar"
                    ref={progressRef}
                    onMouseMove={handleMouseMove}
                    onMouseEnter={() => setIsHovering(true)}
                    onMouseLeave={() => setIsHovering(false)}
                    onClick={handleClick}
                    role="slider"
                    aria-label="Video progress"
                    aria-valuemin="0"
                    aria-valuemax={duration}
                    aria-valuenow={currentTime}
                >
                    {/* Buffered progress */}
                    <div
                        className="progress-buffered"
                        style={{ width: `${bufferedPercentage}%` }}
                    />

                    {/* Current progress */}
                    <div
                        className="progress-current"
                        style={{ width: `${currentPercentage}%` }}
                    />

                    {/* Playhead indicator */}
                    <div
                        className="progress-playhead"
                        style={{ left: `${currentPercentage}%` }}
                    />

                    {/* Hover preview */}
                    {isHovering && (
                        <>
                            <div
                                className="progress-hover-line"
                                style={{ left: `${hoverPosition}%` }}
                            />
                            <div
                                className="progress-hover-tooltip"
                                style={{ left: `${hoverPosition}%` }}
                            >
                                {formatTime(hoverTime)}
                            </div>
                        </>
                    )}
                </div>

                {/* Time display */}
                <div className="progress-time-display">
                    <span className="time-current">{formatTime(currentTime)}</span>
                    <span className="time-separator">/</span>
                    <span className="time-duration">{formatTime(duration)}</span>
                </div>
            </div>
        );
    }
);

ProgressBar.displayName = 'ProgressBar';

export default ProgressBar;
