// src/components/ChartzeeLogo.jsx
import React from 'react';

export default function ChartzeeLogo({
  size = 38,
  showWordmark = true,
  showTagline = false,
  className = ''
}) {
  const isLarge = size >= 36;

  return (
    <div
      className={`chartzee-brand-lockup ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isLarge ? '12px' : '9px'
      }}
    >
      {/* Approved Enhanced App Icon Glyph */}
      <div
        className="brand-glyph-container"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${Math.round(size * 0.26)}px`,
          flexShrink: 0
        }}
      >
        <img
          src="/logoEnhanced.png"
          alt="Chartzee Icon"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>

      {/* Brand Typography Wordmark */}
      {showWordmark && (
        <div className="brand-wordmark-block" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div
            className="brand-title-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              letterSpacing: '-0.3px',
              lineHeight: 1.05
            }}
          >
            <span
              className="brand-wordmark-chart"
              style={{ fontSize: isLarge ? '19px' : '15px' }}
            >
              CHART
            </span>
            <span
              className="brand-wordmark-zee"
              style={{ fontSize: isLarge ? '19px' : '15px' }}
            >
              ZEE
            </span>
          </div>
          {showTagline && (
            <span className="brand-tagline-text">
              TURN DATA INTO CLARITY
            </span>
          )}
        </div>
      )}
    </div>
  );
}
