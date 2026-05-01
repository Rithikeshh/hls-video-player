/**
 * useHLSPlayer - Custom React Hook for HLS Player Management
 *
 * Responsibilities:
 * - Manage player lifecycle (init, cleanup)
 * - Handle state management for playback
 * - Sync React state with HLS.js events
 * - Provide clean API for components
 * - Performance optimization (memoization, cleanup)
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { PlayerCore, PLAYER_EVENTS, PLAYER_STATES } from '../core/PlayerCore';
const useHLSPlayer = (videoRef) => {
    console.log('🎣 useHLSPlayer hook: Initializing with videoRef', {
        videoRefExists: !!videoRef,
        videoRefCurrent: !!videoRef?.current,
        isHTMLVideoElement: videoRef?.current instanceof HTMLVideoElement,
    });
    // Player state
    const playerCoreRef = useRef(null);
    const [playerState, setPlayerState] = useState(PLAYER_STATES.IDLE);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [bufferedPercentage, setBufferedPercentage] = useState(0);
    const [playbackRate, setPlaybackRate] = useState(1);

    // Quality and ABR state
    const [qualityLevels, setQualityLevels] = useState([]);
    const [currentQuality, setCurrentQuality] = useState(null);
    const [isAutoQuality, setIsAutoQuality] = useState(true);

    // Error and loading state
    const [error, setError] = useState(null);
    const [isBuffering, setIsBuffering] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Analytics state
    const analyticsRef = useRef({
        playbackStartTime: null,
        totalPlayedTime: 0,
        buffering: {
            count: 0,
            totalTime: 0,
            startTime: null,
        },
        bitrateHistory: [],
        errors: [],
    });

    /**
     * Handle player core events
     */
    const handlePlayerEvent = useCallback((eventName, data) => {
        switch (eventName) {
            case PLAYER_EVENTS.PLAY:
                setIsPlaying(true);
                analyticsRef.current.playbackStartTime = Date.now();
                break;

            case PLAYER_EVENTS.PAUSE:
                setIsPlaying(false);
                if (analyticsRef.current.playbackStartTime) {
                    analyticsRef.current.totalPlayedTime +=
                        Date.now() - analyticsRef.current.playbackStartTime;
                    analyticsRef.current.playbackStartTime = null;
                }
                break;

            case PLAYER_EVENTS.PLAYING:
                setIsPlaying(true);
                setPlayerState(PLAYER_STATES.PLAYING);
                break;

            case PLAYER_EVENTS.TIME_UPDATE:
                setCurrentTime(data.currentTime);
                setDuration(data.duration);
                break;

            case PLAYER_EVENTS.BUFFERING:
                setIsBuffering(true);
                setPlayerState(PLAYER_STATES.BUFFERING);
                analyticsRef.current.buffering.count++;
                analyticsRef.current.buffering.startTime = Date.now();
                break;

            case PLAYER_EVENTS.BUFFERED:
                setIsBuffering(false);
                if (analyticsRef.current.buffering.startTime) {
                    analyticsRef.current.buffering.totalTime +=
                        Date.now() - analyticsRef.current.buffering.startTime;
                    analyticsRef.current.buffering.startTime = null;
                }
                break;

            case PLAYER_EVENTS.ENDED:
                setIsPlaying(false);
                setPlayerState(PLAYER_STATES.ENDED);
                break;

            case PLAYER_EVENTS.BUFFERED:
                setBufferedPercentage(data.buffered || 0);
                break;

            case PLAYER_EVENTS.QUALITY_CHANGE:
                setCurrentQuality(data);
                setIsAutoQuality(data.isAutomatic);
                analyticsRef.current.bitrateHistory.push({
                    timestamp: Date.now(),
                    bitrate: data.bitrate,
                    height: data.height,
                });
                break;

            case PLAYER_EVENTS.LEVELS_AVAILABLE:
                setQualityLevels(data.levels);
                break;

            case PLAYER_EVENTS.ERROR:
                setError(data);
                setPlayerState(PLAYER_STATES.ERROR);
                analyticsRef.current.errors.push({
                    timestamp: Date.now(),
                    ...data,
                });
                break;

            default:
                break;
        }
    }, []);

    /**
     * Initialize player on component mount
     */
    useEffect(() => {
        if (!videoRef?.current) {
            console.error('❌ VideoRef not available in useHLSPlayer');
            return;
        }

        console.log('✅ Creating PlayerCore instance');
        playerCoreRef.current = new PlayerCore(videoRef.current, handlePlayerEvent);
        console.log('✅ PlayerCore created successfully', playerCoreRef.current);

        return () => {
            console.log('🧹 Cleaning up PlayerCore');
            if (playerCoreRef.current) {
                playerCoreRef.current.destroy();
                playerCoreRef.current = null;
            }
        };
    }, [videoRef, handlePlayerEvent]);

    /**
     * Sync video element volume with state
     */
    useEffect(() => {
        if (videoRef?.current) {
            videoRef.current.volume = volume;
        }
    }, [volume, videoRef]);

    /**
     * Sync video element muted state
     */
    useEffect(() => {
        if (videoRef?.current) {
            videoRef.current.muted = isMuted;
        }
    }, [isMuted, videoRef]);

    /**
     * Fullscreen change listener
     */
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(
                !!(
                    document.fullscreenElement ||
                    document.webkitFullscreenElement ||
                    document.mozFullScreenElement ||
                    document.msFullscreenElement
                )
            );
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, []);

    /**
     * Public API methods
     */
    const api = {
        // Playback control
        play: useCallback(() => playerCoreRef.current?.play(), []),
        pause: useCallback(() => playerCoreRef.current?.pause(), []),
        seek: useCallback((time) => playerCoreRef.current?.seek(time), []),
        setVolume: useCallback((value) => {
            setVolume(value);
            playerCoreRef.current?.setVolume(value);
        }, []),
        setMuted: useCallback((muted) => {
            setIsMuted(muted);
            playerCoreRef.current?.setMuted(muted);
        }, []),
        setPlaybackRate: useCallback((rate) => {
            setPlaybackRate(rate);
            playerCoreRef.current?.setPlaybackRate(rate);
        }, []),

        // Stream loading
        loadStream: useCallback((url) => playerCoreRef.current?.loadStream(url), []),

        // Quality control
        setQualityLevel: useCallback((levelIndex) => {
            playerCoreRef.current?.setQualityLevel(levelIndex);
        }, []),
        enableAutoQuality: useCallback(() => {
            playerCoreRef.current?.enableAutoQuality();
            setIsAutoQuality(true);
        }, []),

        // Fullscreen
        enterFullscreen: useCallback(() => {
            playerCoreRef.current?.enterFullscreen();
        }, []),
        exitFullscreen: useCallback(() => {
            playerCoreRef.current?.exitFullscreen();
        }, []),

        // Analytics
        getAnalytics: useCallback(() => ({
            playbackStartTime: analyticsRef.current.playbackStartTime,
            totalPlayedTime: analyticsRef.current.totalPlayedTime,
            buffering: analyticsRef.current.buffering,
            bitrateHistory: analyticsRef.current.bitrateHistory,
            errors: analyticsRef.current.errors,
        }), []),

        resetAnalytics: useCallback(() => {
            analyticsRef.current = {
                playbackStartTime: null,
                totalPlayedTime: 0,
                buffering: {
                    count: 0,
                    totalTime: 0,
                    startTime: null,
                },
                bitrateHistory: [],
                errors: [],
            };
        }, []),
    };

    return {
        // State
        playerState,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        bufferedPercentage,
        playbackRate,
        qualityLevels,
        currentQuality,
        isAutoQuality,
        error,
        isBuffering,
        isFullscreen,

        // API
        ...api,
    };
};
export default useHLSPlayer;
