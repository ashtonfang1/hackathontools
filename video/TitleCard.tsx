import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type TitleCardProps = {
  kicker: string;
  title: string;
  tagline: string;
  footnote: string;
  accent: string;
  background: string;
};

const clamp = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

export const TitleCard: React.FC<TitleCardProps> = ({
  kicker,
  title,
  tagline,
  footnote,
  accent,
  background,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width } = useVideoConfig();
  // Lay out on a 1920x1080 canvas and scale uniformly for 1440p and 4K renders.
  const scale = width / 1920;

  const barWidth = interpolate(frame, [0, 24], [0, 180], clamp);
  const kickerOpacity = interpolate(frame, [6, 24], [0, 1], clamp);
  const kickerY = interpolate(frame, [6, 24], [24, 0], clamp);

  const titleSpring = spring({ frame: frame - 10, fps, config: { damping: 200 }, durationInFrames: 40 });
  const titleY = interpolate(titleSpring, [0, 1], [70, 0]);
  const titleOpacity = interpolate(frame, [10, 30], [0, 1], clamp);

  const taglineSpring = spring({ frame: frame - 26, fps, config: { damping: 200 }, durationInFrames: 40 });
  const taglineY = interpolate(taglineSpring, [0, 1], [40, 0]);
  const taglineOpacity = interpolate(frame, [26, 46], [0, 1], clamp);

  const footnoteOpacity = interpolate(frame, [46, 66], [0, 1], clamp);
  const glowScale = interpolate(frame, [0, Math.max(durationInFrames - 1, 1)], [1, 1.15], clamp);

  return (
    <AbsoluteFill style={{ background, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
      <AbsoluteFill
        style={{
          background,
          color: '#F8F5EE',
          fontFamily: '"DejaVu Sans", "Liberation Sans", "Segoe UI", Arial, sans-serif',
          overflow: 'hidden',
        }}
      >
      <div
        style={{
          position: 'absolute',
          width: 1100,
          height: 1100,
          borderRadius: '50%',
          right: -280,
          top: -360,
          background: `radial-gradient(circle, ${accent}55 0%, ${accent}00 68%)`,
          transform: `scale(${glowScale})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 760,
          height: 760,
          borderRadius: '50%',
          left: -240,
          bottom: -380,
          background: 'radial-gradient(circle, #2DD4BF33 0%, #2DD4BF00 70%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
          maskImage: 'linear-gradient(180deg, rgba(0,0,0,0.7), transparent 85%)',
          WebkitMaskImage: 'linear-gradient(180deg, rgba(0,0,0,0.7), transparent 85%)',
        }}
      />

      <div
        style={{
          position: 'relative',
          height: '100%',
          boxSizing: 'border-box',
          padding: '128px 140px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <div style={{ width: barWidth, height: 10, borderRadius: 999, background: accent, marginBottom: 44 }} />
        <div
          style={{
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: 6,
            textTransform: 'uppercase',
            color: accent,
            opacity: kickerOpacity,
            transform: `translateY(${kickerY}px)`,
          }}
        >
          {kicker}
        </div>
        <div
          style={{
            fontSize: title.length > 12 ? 150 : 208,
            fontWeight: 800,
            letterSpacing: -5,
            lineHeight: 0.98,
            marginTop: 28,
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 54,
            fontWeight: 500,
            lineHeight: 1.2,
            color: 'rgba(248,245,238,0.86)',
            marginTop: 38,
            maxWidth: 1500,
            opacity: taglineOpacity,
            transform: `translateY(${taglineY}px)`,
          }}
        >
          {tagline}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 140,
            bottom: 96,
            fontSize: 28,
            color: 'rgba(248,245,238,0.62)',
            opacity: footnoteOpacity,
          }}
        >
          {footnote}
        </div>
      </div>
      </AbsoluteFill>
      </div>
    </AbsoluteFill>
  );
};
