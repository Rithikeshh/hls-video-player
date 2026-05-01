/**
 * PlayerContainer - Main Orchestrator Component
 *
 * Responsibilities:
 * - Coordinate all player components
 * - Manage player lifecycle
 * - Handle keyboard shortcuts
 * - Hide/show controls on mouse movement
 * - Expose player API to parent components
 */
import React, { useRef, useState, useCallback, useEffect } from 'react';
import ProgressBar from '../controls/ProgressBar';
import VolumeControl from '../controls/VolumeControl';
import QualityMenu from '../controls/QualityMenu';
import './PlayerContainer.css';
import useHLSPlayer from '../../hooks/useHLSPlayer';
import PlaybackControls from '../controls/PlaybackControls';

export const PlayerContainer = React.forwardRef(({ streamUrl, onReady }, ref) => {
    const videoRef = useRef(null);
    const playerRef = useRef(null);
    const containerRef = useRef(null);
    const controlsTimeoutRef = useRef(null);

    // Player hook
    const player = useHLSPlayer(videoRef);

    // Debug logging
    useEffect(() => {
        console.log('🎬 PlayerContainer mounted', {
            videoRef: videoRef.current,
            playerInitialized: !!player,
            playerState: player?.playerState,
        });
    }, []);

    // Local UI state
    const [showControls, setShowControls] = useState(true);
    const [isHovering, setIsHovering] = useState(false);

    // Expose player API to parent
    useEffect(() => {
        if (ref) {
            ref.current = playerRef.current;
        }
    }, [ref]);

    // Auto-hide controls on video area (but not on controls)
    const handleMouseMove = useCallback(() => {
        setShowControls(true);

        // Clear existing timeout
        if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
        }

        // Hide controls after 3 seconds of inactivity (only if playing and not hovering)
        if (player.isPlaying && !isHovering) {
            controlsTimeoutRef.current = setTimeout(() => {
                setShowControls(false);
            }, 3000);
        }
    }, [player.isPlaying, isHovering]);

    const handleMouseLeave = useCallback(() => {
        setIsHovering(false);
        if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
        }
        if (player.isPlaying) {
            setShowControls(false);
        }
    }, [player.isPlaying]);

    const handleControlsHover = useCallback(() => {
        setIsHovering(true);
        if (controlsTimeoutRef.current) {
            clearTimeout(controlsTimeoutRef.current);
        }
    }, []);

    // Handle keyboard navigation
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!videoRef.current) return;

            switch (e.key) {
                case 'f':
                case 'F':
                    if (player.isFullscreen) {
                        player.exitFullscreen();
                    } else {
                        player.enterFullscreen();
                    }
                    break;

                case 'ArrowRight':
                    e.preventDefault();
                    player.seek(Math.min(player.duration, player.currentTime + 5));
                    break;

                case 'ArrowLeft':
                    e.preventDefault();
                    player.seek(Math.max(0, player.currentTime - 5));
                    break;

                case 'ArrowUp':
                    e.preventDefault();
                    player.setVolume(Math.min(1, player.volume + 0.1));
                    break;

                case 'ArrowDown':
                    e.preventDefault();
                    player.setVolume(Math.max(0, player.volume - 0.1));
                    break;

                case 'm':
                case 'M':
                    player.setMuted(!player.isMuted);
                    break;

                case '0':
                case '1':
                case '2':
                case '3':
                case '4':
                case '5':
                case '6':
                case '7':
                case '8':
                case '9':
                    // Seek to percentage (0-9 corresponds to 0-90%)
                    const percentage = parseInt(e.key) / 10;
                    player.seek(player.duration * percentage);
                    break;

                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [player]);

    // Load stream on URL change
    useEffect(() => {
        if (streamUrl && player.loadStream) {
            console.log('📺 Loading stream:', streamUrl);
            console.log('📊 Player API available:', {
                loadStream: !!player.loadStream,
                play: !!player.play,
                videoRef: !!videoRef.current,
            });

            player.loadStream(streamUrl);

            // Notify parent that player is ready
            if (onReady) {
                onReady({
                    play: player.play,
                    pause: player.pause,
                    seek: player.seek,
                    setVolume: player.setVolume,
                    setQualityLevel: player.setQualityLevel,
                    enableAutoQuality: player.enableAutoQuality,
                    getAnalytics: player.getAnalytics,
                });
            }
        }
    }, [streamUrl, player, onReady]);

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (controlsTimeoutRef.current) {
                clearTimeout(controlsTimeoutRef.current);
            }
        };
    }, []);

    // Store API reference
    playerRef.current = {
        play: player.play,
        pause: player.pause,
        seek: player.seek,
        setVolume: player.setVolume,
        setMuted: player.setMuted,
        setPlaybackRate: player.setPlaybackRate,
        setQualityLevel: player.setQualityLevel,
        enableAutoQuality: player.enableAutoQuality,
        enterFullscreen: player.enterFullscreen,
        exitFullscreen: player.exitFullscreen,
        getAnalytics: player.getAnalytics,
        resetAnalytics: player.resetAnalytics,
        state: {
            isPlaying: player.isPlaying,
            currentTime: player.currentTime,
            duration: player.duration,
            isFullscreen: player.isFullscreen,
            error: player.error,
            playerState: player.playerState,
        },
    };

    return (
        <div
            ref={containerRef}
            className="player-container"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
        >
            {/* Video element - no native controls */}
            <video
                ref={videoRef}
                className="video-element"
                crossOrigin="anonymous"
                playsInline
                muted
            />

            {/* Error overlay */}
            {player.error && (
                <div className="error-overlay">
                    <div className="error-content">
                        <h3>Playback Error</h3>
                        <p>{player.error.message}</p>
                        {player.error.retryCount && (
                            <p className="retry-info">
                                Retry attempt {player.error.retryCount} / {player.error.maxRetries}
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* Loading/Buffering indicator */}
            {player.isBuffering && !player.error && (
                <div className="buffering-indicator">
                    <div className="spinner" />
                    <p>Buffering...</p>
                </div>
            )}

            {/* Controls overlay */}
            <div
                className={`controls-overlay ${showControls ? 'visible' : ''} ${player.isPlaying ? 'autohide' : ''}`}
                onMouseEnter={handleControlsHover}
                onMouseLeave={handleMouseLeave}
            >
                {/* Progress bar */}
                <div className="progress-section">
                    <ProgressBar
                        currentTime={player.currentTime}
                        duration={player.duration}
                        bufferedPercentage={player.bufferedPercentage}
                        onSeek={player.seek}
                        disabled={player.error !== null}
                    />
                </div>

                {/* Controls toolbar */}
                <div className="controls-toolbar">
                    <div className="controls-left">
                        <PlaybackControls
                            isPlaying={player.isPlaying}
                            playbackRate={player.playbackRate}
                            onPlayPause={player.isPlaying ? player.pause : player.play}
                            onPlaybackRateChange={player.setPlaybackRate}
                        />
                    </div>

                    <div className="controls-right">
                        <QualityMenu
                            qualityLevels={player.qualityLevels}
                            currentQuality={player.currentQuality}
                            isAutoQuality={player.isAutoQuality}
                            onQualityChange={player.setQualityLevel}
                            onAutoQuality={player.enableAutoQuality}
                        />

                        <VolumeControl
                            volume={player.volume}
                            isMuted={player.isMuted}
                            onVolumeChange={player.setVolume}
                            onMuteToggle={player.setMuted}
                        />

                        <button
                            className="fullscreen-button"
                            onClick={
                                player.isFullscreen ? player.exitFullscreen : player.enterFullscreen
                            }
                            title={player.isFullscreen ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}
                            aria-label={player.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                        >
                            {player.isFullscreen ? (
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
                                </svg>
                            ) : (
                                <svg viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Big play button (visible when paused) */}
            {!player.isPlaying && !player.error && !player.isBuffering && (
                <button
                    className="big-play-button"
                    onClick={player.play}
                    title="Play"
                    aria-label="Play"
                >
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z" />
                    </svg>
                </button>
            )}
        </div>
    );
});

PlayerContainer.displayName = 'PlayerContainer';

export default PlayerContainer;
