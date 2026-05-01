/**
 * PlaybackControls Component
 *
 * Features:
 * - Play/Pause toggle
 * - Playback speed control
 * - Keyboard shortcut support
 * - Responsive button layout
 * - Accessibility support
 */

import React, { useEffect } from 'react';
import './PlaybackControls.css';

export const PlaybackControls = React.memo(
    ({ isPlaying, playbackRate, onPlayPause, onPlaybackRateChange }) => {
        // Handle keyboard shortcuts
        useEffect(() => {
            const handleKeyDown = (e) => {
                // Space for play/pause
                if (e.key === ' ') {
                    e.preventDefault();
                    onPlayPause();
                }

                // Keyboard shortcuts for speed (disabled in input fields)
                if (e.target.tagName === 'INPUT') return;

                // < and > for speed control
                if (e.key === '<' || e.key === ',') {
                    e.preventDefault();
                    const newRate = Math.max(0.25, playbackRate - 0.25);
                    onPlaybackRateChange(newRate);
                } else if (e.key === '>' || e.key === '.') {
                    e.preventDefault();
                    const newRate = Math.min(2, playbackRate + 0.25);
                    onPlaybackRateChange(newRate);
                }
            };

            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }, [isPlaying, playbackRate, onPlayPause, onPlaybackRateChange]);

        const playbackRates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

        return (
            <div className="playback-controls">
                <button
                    className="play-pause-button"
                    onClick={onPlayPause}
                    title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                    {isPlaying ? (
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>

                <div className="playback-rate-menu">
                    <button className="playback-rate-button" title="Playback speed">
                        {playbackRate}x
                    </button>

                    <div className="playback-rate-options">
                        {playbackRates.map((rate) => (
                            <button
                                key={rate}
                                className={`playback-rate-option ${playbackRate === rate ? 'active' : ''}`}
                                onClick={() => onPlaybackRateChange(rate)}
                                title={`${rate}x speed`}
                            >
                                {rate}x
                                {playbackRate === rate && <span className="checkmark">✓</span>}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        );
    }
);

PlaybackControls.displayName = 'PlaybackControls';

export default PlaybackControls;
