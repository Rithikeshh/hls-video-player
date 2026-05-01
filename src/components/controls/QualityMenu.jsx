/**
 * QualityMenu Component
 *
 * Features:
 * - Display available quality levels
 * - Manual quality selection
 * - Auto quality indication
 * - Quality information display (resolution, bitrate)
 * - Keyboard navigation support
 */

import React, { useState, useRef, useEffect } from 'react';
import './QualityMenu.css';

export const QualityMenu = React.memo(
    ({ qualityLevels, currentQuality, isAutoQuality, onQualityChange, onAutoQuality }) => {
        const [isOpen, setIsOpen] = useState(false);
        const menuRef = useRef(null);

        // Close menu when clicking outside
        useEffect(() => {
            const handleClickOutside = (event) => {
                if (menuRef.current && !menuRef.current.contains(event.target)) {
                    setIsOpen(false);
                }
            };

            document.addEventListener('mousedown', handleClickOutside);
            return () => {
                document.removeEventListener('mousedown', handleClickOutside);
            };
        }, []);

        // Handle keyboard navigation
        const handleKeyDown = (e, isAutoOption = false) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (isAutoOption) {
                    onAutoQuality();
                    setIsOpen(false);
                }
            } else if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        const handleQualitySelect = (levelIndex) => {
            onQualityChange(levelIndex);
            setIsOpen(false);
        };

        const getCurrentQualityLabel = () => {
            if (isAutoQuality) {
                return 'Auto';
            }
            return currentQuality?.name || 'Quality';
        };

        const getQualityInfo = (level) => {
            return `${level.name} (${Math.round(level.bitrate / 1000)}kbps)`;
        };

        if (qualityLevels.length === 0) {
            return null;
        }

        return (
            <div className="quality-menu-wrapper" ref={menuRef}>
                <button
                    className="quality-button"
                    onClick={() => setIsOpen(!isOpen)}
                    title="Quality settings"
                    aria-label="Quality settings"
                    aria-haspopup="menu"
                    aria-expanded={isOpen}
                >
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l1.72-1.35c.15-.12.19-.34.1-.51l-1.64-2.84c-.1-.17-.29-.23-.45-.12l-2.03 1.59c-.42-.32-.9-.6-1.44-.78l-.3-2.55c-.02-.2-.2-.35-.4-.35h-3.28c-.2 0-.37.15-.39.35l-.3 2.55c-.54.18-1.02.46-1.44.78l-2.03-1.59c-.16-.12-.35-.05-.45.12L2.7 6.7c-.1.17-.06.39.1.51l1.72 1.35c-.05.3-.07.62-.07.94s.02.64.07.94l-1.72 1.35c-.15.12-.19.34-.1.51l1.64 2.84c.1.17.29.23.45.12l2.03-1.59c.42.32.9.6 1.44.78l.3 2.55c.02.2.2.35.4.35h3.28c.2 0 .37-.15.39-.35l.3-2.55c.54-.18 1.02-.46 1.44-.78l2.03 1.59c.16.12.35.05.45-.12l1.64-2.84c.1-.17.06-.39-.1-.51l-1.72-1.35zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
                    </svg>
                    <span className="quality-label">{getCurrentQualityLabel()}</span>
                </button>

                {isOpen && (
                    <div className="quality-menu" role="menu">
                        <button
                            className={`quality-option ${isAutoQuality ? 'active' : ''}`}
                            onClick={() => {
                                onAutoQuality();
                                setIsOpen(false);
                            }}
                            onKeyDown={(e) => handleKeyDown(e, true)}
                            role="menuitem"
                            title="Automatic quality selection"
                        >
                            <span className="quality-option-label">Auto</span>
                            {isAutoQuality && <span className="quality-option-indicator">✓</span>}
                        </button>

                        <div className="quality-divider" />

                        {qualityLevels.map((level) => (
                            <button
                                key={level.index}
                                className={`quality-option ${currentQuality?.index === level.index && !isAutoQuality ? 'active' : ''}`}
                                onClick={() => handleQualitySelect(level.index)}
                                onKeyDown={(e) => handleKeyDown(e, false)}
                                role="menuitem"
                                title={getQualityInfo(level)}
                            >
                                <span className="quality-option-label">{level.name}</span>
                                <span className="quality-option-bitrate">{Math.round(level.bitrate / 1000)}kbps</span>
                                {currentQuality?.index === level.index && !isAutoQuality && (
                                    <span className="quality-option-indicator">✓</span>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        );
    }
);

QualityMenu.displayName = 'QualityMenu';

export default QualityMenu;
