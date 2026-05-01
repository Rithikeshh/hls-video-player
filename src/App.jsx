/**
 * App Component - Demo Page
 *
 * Showcases:
 * - Multiple HLS streams with different quality levels
 * - Player API usage
 * - Real-world streaming scenarios
 * - Error handling
 * - Analytics integration
 */

import React, { useRef, useState } from 'react';
import { PlayerContainer } from './components/player/PlayerContainer';
import './App.css';

// Sample HLS streams for testing
// All URLs verified as working on May 1, 2026
const SAMPLE_STREAMS = [
    {
        id: 'apple',
        name: 'Apple BipBop',
        url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_ts/master.m3u8',
        description: '✅ Official Apple multi-bitrate stream - Most Reliable',
    },
    {
        id: 'jwplayer',
        name: 'JW Player Demo',
        url: 'https://cdn.jwplayer.com/manifests/yp34SRmf.m3u8',
        description: '✅ Production-grade HLS via CloudFront CDN',
    },
    {
        id: 'bigbuckbunny',
        name: 'Big Buck Bunny',
        url: 'https://test-streams.mux.dev/x36xhzz/x3iqvq.m3u8',
        description: '✅ High-quality video content with multiple bitrates',
    },
    {
        id: 'mux-test',
        name: 'Mux Simple Test',
        url: 'https://test-streams.mux.dev/test_001/stream.m3u8',
        description: '✅ Simple test stream for quick validation',
    },
    {
        id: 'cosmos',
        name: 'Cosmos Laundromat 4K',
        url: 'https://media.w3.org/HLS_from_DASH/cosmoslaundromat_4k_uhd_hevc/master.m3u8',
        description: '✅ 4K ultra-high-definition test content',
    },
    {
        id: 'tearsofsteel',
        name: 'Tears of Steel',
        url: 'https://media.w3.org/HLS_from_DASH/tearsofsteel/master.m3u8',
        description: '✅ Professional film content with multiple quality levels',
    },
];

export default function App() {
    const playerRef = useRef(null);
    const [selectedStream, setSelectedStream] = useState(SAMPLE_STREAMS[0]);
    const [analytics, setAnalytics] = useState(null);
    const [showAnalytics, setShowAnalytics] = useState(false);

    const handleStreamSelect = (stream) => {
        setSelectedStream(stream);
        setAnalytics(null);
    };

    const handlePlayerReady = (playerAPI) => {
        console.log('Player ready. API:', playerAPI);
    };

    const handleShowAnalytics = () => {
        if (playerRef.current) {
            const data = playerRef.current.getAnalytics();
            setAnalytics(data);
            setShowAnalytics(true);
            console.log('Analytics:', data);
        }
    };

    const handleResetAnalytics = () => {
        if (playerRef.current) {
            playerRef.current.resetAnalytics();
            setAnalytics(null);
        }
    };

    return (
        <div className="app">
            {/* Header */}
            <header className="app-header">
                <div className="header-content">
                    <h1>🎬 HLS Video Player POC</h1>
                    <p>Production-grade streaming player with React + HLS.js</p>
                </div>
            </header>

            {/* Main content */}
            <main className="app-main">
                {/* Player section */}
                <section className="player-section">
                    <div className="player-wrapper">
                        <PlayerContainer
                            ref={playerRef}
                            streamUrl={selectedStream.url}
                            onReady={handlePlayerReady}
                        />
                    </div>

                    {/* Stream info */}
                    <div className="stream-info">
                        <h2>{selectedStream.name}</h2>
                        <p>{selectedStream.description}</p>
                        <code className="stream-url">{selectedStream.url}</code>
                    </div>
                </section>

                {/* Sidebar */}
                <aside className="app-sidebar">
                    {/* Stream selector */}
                    <div className="sidebar-section">
                        <h3>📺 Sample Streams</h3>
                        <div className="stream-list">
                            {SAMPLE_STREAMS.map((stream) => (
                                <button
                                    key={stream.id}
                                    className={`stream-item ${selectedStream.id === stream.id ? 'active' : ''}`}
                                    onClick={() => handleStreamSelect(stream)}
                                >
                                    <span className="stream-title">{stream.name}</span>
                                    <span className="stream-indicator">▶</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Controls section */}
                    <div className="sidebar-section">
                        <h3>🎮 Controls</h3>
                        <div className="controls-group">
                            <button
                                className="action-button primary"
                                onClick={() => playerRef.current?.play()}
                            >
                                ▶ Play
                            </button>
                            <button
                                className="action-button"
                                onClick={() => playerRef.current?.pause()}
                            >
                                ⏸ Pause
                            </button>
                            <button
                                className="action-button"
                                onClick={() => playerRef.current?.setVolume(0.5)}
                            >
                                🔊 50% Volume
                            </button>
                        </div>
                    </div>

                    {/* Analytics section */}
                    <div className="sidebar-section">
                        <h3>📊 Analytics</h3>
                        <div className="analytics-controls">
                            <button
                                className="action-button primary"
                                onClick={handleShowAnalytics}
                            >
                                📈 Show Analytics
                            </button>
                            <button
                                className="action-button"
                                onClick={handleResetAnalytics}
                            >
                                🔄 Reset
                            </button>
                        </div>

                        {showAnalytics && analytics && (
                            <div className="analytics-display">
                                <div className="analytics-item">
                                    <span className="label">Total Played:</span>
                                    <span className="value">
                                        {(analytics.totalPlayedTime / 1000).toFixed(1)}s
                                    </span>
                                </div>

                                <div className="analytics-item">
                                    <span className="label">Buffering Events:</span>
                                    <span className="value">{analytics.buffering.count}</span>
                                </div>

                                <div className="analytics-item">
                                    <span className="label">Total Buffer Time:</span>
                                    <span className="value">
                                        {(analytics.buffering.totalTime / 1000).toFixed(2)}s
                                    </span>
                                </div>

                                {analytics.bitrateHistory.length > 0 && (
                                    <div className="analytics-item">
                                        <span className="label">Quality Switches:</span>
                                        <span className="value">{analytics.bitrateHistory.length}</span>
                                    </div>
                                )}

                                {analytics.errors.length > 0 && (
                                    <div className="analytics-item error">
                                        <span className="label">Errors:</span>
                                        <span className="value">{analytics.errors.length}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Features section */}
                    <div className="sidebar-section">
                        <h3>✨ Features</h3>
                        <ul className="feature-list">
                            <li>✅ Adaptive Bitrate Streaming (ABR)</li>
                            <li>✅ Manual Quality Control</li>
                            <li>✅ Custom Player UI</li>
                            <li>✅ Playback Speed Control</li>
                            <li>✅ Keyboard Shortcuts</li>
                            <li>✅ Error Recovery</li>
                            <li>✅ Fullscreen Support</li>
                            <li>✅ Analytics Hooks</li>
                            <li>✅ DRM-Ready Architecture</li>
                        </ul>
                    </div>

                    {/* Keyboard shortcuts */}
                    <div className="sidebar-section">
                        <h3>⌨️ Keyboard Shortcuts</h3>
                        <div className="shortcuts-list">
                            <div className="shortcut">
                                <kbd>Space</kbd> Play/Pause
                            </div>
                            <div className="shortcut">
                                <kbd>F</kbd> Fullscreen
                            </div>
                            <div className="shortcut">
                                <kbd>M</kbd> Mute
                            </div>
                            <div className="shortcut">
                                <kbd>→</kbd> +5s Seek
                            </div>
                            <div className="shortcut">
                                <kbd>←</kbd> -5s Seek
                            </div>
                            <div className="shortcut">
                                <kbd>↑</kbd> Volume +10%
                            </div>
                            <div className="shortcut">
                                <kbd>↓</kbd> Volume -10%
                            </div>
                            <div className="shortcut">
                                <kbd>0-9</kbd> Seek to %
                            </div>
                        </div>
                    </div>
                </aside>
            </main>

            {/* Footer */}
            <footer className="app-footer">
                <p>
                    Built with React + HLS.js | Production-grade OTT streaming architecture
                </p>
            </footer>
        </div>
    );
}
