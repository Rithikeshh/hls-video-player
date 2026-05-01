/**
 * PlayerCore - HLS.js Wrapper & Abstraction Layer
 *
 * Responsibilities:
 * - Initialize and manage HLS.js instance
 * - Handle media source attachment
 * - Emit normalized player events
 * - Support quality switching and ABR
 * - Implement retry and error recovery
 * - DRM-ready architecture (placeholder for encrypted streams)
 */

import Hls from 'hls.js';

// Player event constants
export const PLAYER_EVENTS = {
    PLAY: 'play',
    PAUSE: 'pause',
    PLAYING: 'playing',
    ENDED: 'ended',
    TIME_UPDATE: 'timeupdate',
    DURATION_CHANGE: 'durationchange',
    BUFFERING: 'buffering',
    BUFFERED: 'buffered',
    QUALITY_CHANGE: 'qualitychange',
    LEVELS_AVAILABLE: 'levelsavailable',
    ERROR: 'error',
    RECOVERED: 'recovered',
    METADATA_LOADED: 'metadataloaded',
};

// Player states
export const PLAYER_STATES = {
    IDLE: 'idle',
    LOADING: 'loading',
    PLAYING: 'playing',
    PAUSED: 'paused',
    BUFFERING: 'buffering',
    ERROR: 'error',
    ENDED: 'ended',
};

export class PlayerCore {
    constructor(videoElement, onEvent = () => { }) {
        this.video = videoElement;
        this.onEvent = onEvent;
        this.hls = null;
        this.currentState = PLAYER_STATES.IDLE;
        this.retryCount = 0;
        this.maxRetries = 3;
        this.retryDelay = 2000;
        this.isManualQualitySelected = false;
        this.selectedQualityIndex = -1;

        // Initialize HLS if supported
        this.initializeHLS();

        // Bind video element events
        this.attachVideoElementListeners();
    }

    /**
     * Initialize HLS.js with configuration
     */
    initializeHLS() {
        if (!Hls.isSupported()) {
            this.emit(PLAYER_EVENTS.ERROR, {
                type: 'hlsNotSupported',
                message: 'HLS.js is not supported in this browser',
                critical: true,
            });
            return;
        }

        const hlsConfig = {
            // Performance tuning
            debug: false,
            maxBufferLength: 30,
            maxBufferSize: 60 * 1024 * 1024, // 60MB
            maxLoadingDelay: 4,
            maxFragLookUpTolerance: 0.25,
            startLevel: -1, // Auto-select initial level

            // ABR configuration
            abrEwmaFastLive: 3,
            abrEwmaSlowLive: 9,
            abrEwmaFastVoD: 3,
            abrEwmaSlowVoD: 9,
            abrBandwidthFactor: 0.95,
            abrBandwidthSafetyFactor: 0.9,

            // Network retry
            fetchSetup: undefined,
            resizerPresent: false,
            testBandwidth: true,
            progressive: false,

            // Streaming
            enableWorker: true,
            enableSoftwareAES: true,

            // DRM placeholder - can be extended later
            drmSystemIds: [],
            emeEnabled: false,
        };

        this.hls = new Hls(hlsConfig);
        this.attachHLSListeners();
    }

    /**
     * Attach HLS.js event listeners
     */
    attachHLSListeners() {
        if (!this.hls) return;

        // Manifest parsing
        this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
            this.handleManifestParsed();
        });

        // Level switching (quality)
        this.hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
            this.handleLevelSwitched(data);
        });

        this.hls.on(Hls.Events.LEVELS_UPDATED, (event, data) => {
            this.handleLevelsUpdated(data);
        });

        // Buffering events
        this.hls.on(Hls.Events.BUFFER_APPENDED, () => {
            this.handleBufferAppended();
        });

        // Fragment events
        this.hls.on(Hls.Events.FRAG_LOADED, () => {
            this.retryCount = 0; // Reset retry on success
        });

        // Error handling
        this.hls.on(Hls.Events.ERROR, (event, data) => {
            console.error('❌ HLS Error:', data);
            this.handleHLSError(data);
        });

        // Metadata
        this.hls.on(Hls.Events.INIT_PTS_FOUND, () => {
            this.emit(PLAYER_EVENTS.METADATA_LOADED);
        });
    }

    /**
     * Attach video element listeners
     */
    attachVideoElementListeners() {
        if (!this.video) return;

        this.video.addEventListener('play', () => {
            this.currentState = PLAYER_STATES.PLAYING;
            this.emit(PLAYER_EVENTS.PLAY);
        });

        this.video.addEventListener('pause', () => {
            if (this.currentState !== PLAYER_STATES.ENDED) {
                this.currentState = PLAYER_STATES.PAUSED;
            }
            this.emit(PLAYER_EVENTS.PAUSE);
        });

        this.video.addEventListener('playing', () => {
            this.currentState = PLAYER_STATES.PLAYING;
            this.emit(PLAYER_EVENTS.PLAYING);
        });

        this.video.addEventListener('ended', () => {
            this.currentState = PLAYER_STATES.ENDED;
            this.emit(PLAYER_EVENTS.ENDED);
        });

        this.video.addEventListener('timeupdate', () => {
            this.emit(PLAYER_EVENTS.TIME_UPDATE, {
                currentTime: this.video.currentTime,
                duration: this.video.duration,
            });
        });

        this.video.addEventListener('durationchange', () => {
            this.emit(PLAYER_EVENTS.DURATION_CHANGE, {
                duration: this.video.duration,
            });
        });

        this.video.addEventListener('progress', () => {
            const buffered = this.getBufferedPercentage();
            this.emit(PLAYER_EVENTS.BUFFERED, {
                buffered,
                bufferedBytes: this.getBufferedBytes(),
            });
        });

        // Buffering detection
        this.video.addEventListener('waiting', () => {
            this.currentState = PLAYER_STATES.BUFFERING;
            this.emit(PLAYER_EVENTS.BUFFERING, {
                timestamp: Date.now(),
            });
        });

        this.video.addEventListener('canplay', () => {
            if (this.currentState === PLAYER_STATES.BUFFERING) {
                this.currentState = PLAYER_STATES.PLAYING;
                this.emit(PLAYER_EVENTS.BUFFERED);
            }
        });

        this.video.addEventListener('error', (event) => {
            this.handleVideoElementError(event);
        });
    }

    /**
     * Load HLS stream
     */
    loadStream(url) {
        if (!this.hls || !this.video) {
            this.emit(PLAYER_EVENTS.ERROR, {
                type: 'playerNotInitialized',
                message: 'Player not properly initialized',
                critical: true,
            });
            return;
        }

        try {
            this.currentState = PLAYER_STATES.LOADING;
            this.retryCount = 0;
            this.isManualQualitySelected = false;

            // Validate URL
            if (!this.isValidUrl(url)) {
                throw new Error('Invalid HLS URL provided');
            }

            // Attach stream to HLS
            this.hls.attachMedia(this.video);
            this.hls.loadSource(url);
            this.hls.currentLevel = -1; // FORCE ABR

            this.emit(PLAYER_EVENTS.BUFFERING, {
                timestamp: Date.now(),
            });
        } catch (error) {
            this.emit(PLAYER_EVENTS.ERROR, {
                type: 'loadStreamError',
                message: error.message,
                critical: true,
            });
        }
    }

    /**
     * Handle manifest parsed
     */
    handleManifestParsed() {
        const levels = this.hls.levels.map((level, index) => ({
            index,
            height: level.height,
            width: level.width,
            bitrate: level.bitrate,
            name: this.getLevelName(level),
        }));

        this.emit(PLAYER_EVENTS.LEVELS_AVAILABLE, { levels });

        // 🔥 CRITICAL FIX: start playback
        this.video
            .play()
            .then(() => {
                console.log('▶️ Playback started');
            })
            .catch((err) => {
                console.warn('⚠️ Autoplay blocked:', err);
            });
    }
    // handleManifestParsed() {
    //     const levels = this.hls.levels.map((level, index) => ({
    //         index,
    //         height: level.height,
    //         width: level.width,
    //         bitrate: level.bitrate,
    //         name: this.getLevelName(level),
    //     }));

    //     this.emit(PLAYER_EVENTS.LEVELS_AVAILABLE, { levels });
    // }

    /**
     * Handle level switched
     */
    handleLevelSwitched(data) {
        const level = this.hls.levels[data.level];
        if (!level) return;

        this.emit(PLAYER_EVENTS.QUALITY_CHANGE, {
            level: data.level,
            height: level.height,
            width: level.width,
            bitrate: level.bitrate,
            name: this.getLevelName(level),
            isAutomatic: !this.isManualQualitySelected,
        });
    }

    /**
     * Handle levels updated
     */
    handleLevelsUpdated(data) {
        // Re-validate manual selection if levels change
        if (
            this.isManualQualitySelected &&
            this.selectedQualityIndex >= this.hls.levels.length
        ) {
            this.isManualQualitySelected = false;
            this.selectedQualityIndex = -1;
            this.hls.currentLevel = -1; // Back to auto
        }
    }

    /**
     * Handle buffer appended
     */
    handleBufferAppended() {
        if (this.currentState === PLAYER_STATES.BUFFERING) {
            this.currentState = PLAYER_STATES.PLAYING;
            this.emit(PLAYER_EVENTS.BUFFERED);
        }
    }

    /**
     * Handle HLS.js errors
     */
    handleHLSError(data) {
        const { type, details, fatal } = data;

        if (fatal) {
            switch (type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                    this.handleNetworkError(details);
                    break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                    this.handleMediaError(details);
                    break;
                default:
                    this.handleFatalError(type, details);
            }
        } else {
            // Non-fatal errors - log and continue
            console.warn('HLS.js non-fatal error:', type, details);
        }
    }

    /**
     * Handle network errors with retry logic
     */
    handleNetworkError(details) {
        if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            const delay = this.retryDelay * this.retryCount;

            this.emit(PLAYER_EVENTS.ERROR, {
                type: 'networkError',
                details,
                message: `Network error. Retrying... (${this.retryCount}/${this.maxRetries})`,
                retryCount: this.retryCount,
                maxRetries: this.maxRetries,
            });

            setTimeout(() => {
                this.hls.startLoad();
            }, delay);
        } else {
            this.currentState = PLAYER_STATES.ERROR;
            this.emit(PLAYER_EVENTS.ERROR, {
                type: 'networkError',
                details,
                message: 'Network error: Max retries exceeded',
                critical: true,
                retryCount: this.retryCount,
            });
        }
    }

    /**
     * Handle media errors
     */
    handleMediaError(details) {
        if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            console.log('Attempting to recover from media error...');

            // Try to recover by reloading
            this.hls.recoverMediaError();
            return;
        }

        this.currentState = PLAYER_STATES.ERROR;
        this.emit(PLAYER_EVENTS.ERROR, {
            type: 'mediaError',
            details,
            message: 'Media error: Unable to recover',
            critical: true,
        });
    }

    /**
     * Handle fatal errors
     */
    handleFatalError(type, details) {
        this.currentState = PLAYER_STATES.ERROR;
        this.emit(PLAYER_EVENTS.ERROR, {
            type,
            details,
            message: `Fatal error: ${type}`,
            critical: true,
        });
    }

    /**
     * Handle video element errors
     */
    handleVideoElementError(event) {
        const video = event.target;
        const errorCode = video.error?.code;
        const errorMessages = {
            1: 'MEDIA_ERR_ABORTED',
            2: 'MEDIA_ERR_NETWORK',
            3: 'MEDIA_ERR_DECODE',
            4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
        };

        this.emit(PLAYER_EVENTS.ERROR, {
            type: 'mediaElementError',
            code: errorCode,
            message: errorMessages[errorCode] || 'Unknown media error',
        });
    }

    /**
     * Set quality level (manual selection)
     */
    setQualityLevel(levelIndex) {
        if (!this.hls || levelIndex < 0 || levelIndex >= this.hls.levels.length) {
            return;
        }

        this.isManualQualitySelected = true;
        this.selectedQualityIndex = levelIndex;
        this.hls.currentLevel = levelIndex;
    }

    /**
     * Enable automatic quality selection (ABR)
     */
    enableAutoQuality() {
        if (!this.hls) return;

        this.isManualQualitySelected = false;
        this.selectedQualityIndex = -1;
        this.hls.currentLevel = -1;
    }

    /**
     * Get current quality level
     */
    getCurrentQualityLevel() {
        if (!this.hls) return null;

        const currentLevelIndex = this.hls.currentLevel;
        if (currentLevelIndex < 0) {
            // Return auto selection info
            const autoLevelIndex = this.hls.autoLevelCapping;
            if (autoLevelIndex >= 0 && autoLevelIndex < this.hls.levels.length) {
                const level = this.hls.levels[autoLevelIndex];
                return {
                    index: autoLevelIndex,
                    height: level.height,
                    width: level.width,
                    bitrate: level.bitrate,
                    name: this.getLevelName(level),
                    isAutomatic: true,
                };
            }
            return null;
        }

        const level = this.hls.levels[currentLevelIndex];
        return {
            index: currentLevelIndex,
            height: level.height,
            width: level.width,
            bitrate: level.bitrate,
            name: this.getLevelName(level),
            isAutomatic: false,
        };
    }

    /**
     * Get all available quality levels
     */
    getQualityLevels() {
        if (!this.hls) return [];

        return this.hls.levels.map((level, index) => ({
            index,
            height: level.height,
            width: level.width,
            bitrate: level.bitrate,
            name: this.getLevelName(level),
        }));
    }

    /**
     * Generate human-readable level name
     */
    getLevelName(level) {
        const height = level.height;
        if (!height) return 'Auto';
        if (height <= 144) return '144p';
        if (height <= 240) return '240p';
        if (height <= 360) return '360p';
        if (height <= 480) return '480p';
        if (height <= 720) return '720p';
        if (height <= 1080) return '1080p';
        return `${height}p`;
    }

    /**
     * Playback control methods
     */
    play() {
        this.video?.play();
    }

    pause() {
        this.video?.pause();
    }

    seek(time) {
        if (this.video) {
            this.video.currentTime = time;
        }
    }

    setVolume(value) {
        if (this.video) {
            this.video.volume = Math.max(0, Math.min(1, value));
        }
    }

    setMuted(muted) {
        if (this.video) {
            this.video.muted = muted;
        }
    }

    setPlaybackRate(rate) {
        if (this.video) {
            this.video.playbackRate = Math.max(0.25, Math.min(2, rate));
        }
    }

    /**
     * Get buffered percentage
     */
    getBufferedPercentage() {
        if (!this.video || this.video.duration === 0) return 0;

        const buffered = this.video.buffered;
        if (buffered.length === 0) return 0;

        const bufferedEnd = buffered.end(buffered.length - 1);
        return (bufferedEnd / this.video.duration) * 100;
    }

    /**
     * Get buffered bytes
     */
    getBufferedBytes() {
        if (!this.video) return 0;

        const buffered = this.video.buffered;
        let total = 0;

        for (let i = 0; i < buffered.length; i++) {
            total += buffered.end(i) - buffered.start(i);
        }

        return total;
    }

    /**
     * Validate URL
     */
    isValidUrl(url) {
        try {
            new URL(url);
            return url.includes('.m3u8') || url.includes('m3u8');
        } catch {
            return false;
        }
    }

    /**
     * Emit event to listeners
     */
    emit(eventName, data = {}) {
        this.onEvent(eventName, data);
    }

    /**
     * Fullscreen control
     */
    enterFullscreen() {
        if (this.video?.requestFullscreen) {
            this.video.requestFullscreen();
        } else if (this.video?.webkitRequestFullscreen) {
            this.video.webkitRequestFullscreen();
        } else if (this.video?.mozRequestFullScreen) {
            this.video.mozRequestFullScreen();
        } else if (this.video?.msRequestFullscreen) {
            this.video.msRequestFullscreen();
        }
    }

    exitFullscreen() {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else if (document.webkitFullscreenElement) {
            document.webkitExitFullscreen();
        } else if (document.mozFullScreenElement) {
            document.mozCancelFullScreen();
        } else if (document.msFullscreenElement) {
            document.msExitFullscreen();
        }
    }

    isFullscreen() {
        return !!(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            document.mozFullScreenElement ||
            document.msFullscreenElement
        );
    }

    /**
     * Destroy player and cleanup
     */
    destroy() {
        if (this.video) {
            this.video.pause();
            this.video.src = '';
            this.video.removeAttribute('src');
        }

        if (this.hls) {
            this.hls.destroy();
            this.hls = null;
        }

        this.currentState = PLAYER_STATES.IDLE;
    }
}

export default PlayerCore;
