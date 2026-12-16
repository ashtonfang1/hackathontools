import React from 'react';
import { Composition } from 'remotion';
import { TitleCard, type TitleCardProps } from './TitleCard';

const titleCardDefaults: TitleCardProps = {
  kicker: 'ConstructEd 2026',
  title: 'Unstuck',
  tagline: 'The Algebra Coach That Finds the Step',
  footnote: 'Live demo',
  accent: '#FF6B3D',
  background: '#0B1220',
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="TitleCard"
      component={TitleCard}
      durationInFrames={150}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={titleCardDefaults}
    />
    <Composition
      id="TitleCard1440p"
      component={TitleCard}
      durationInFrames={150}
      fps={30}
      width={2560}
      height={1440}
      defaultProps={titleCardDefaults}
    />
    <Composition
      id="TitleCard4K"
      component={TitleCard}
      durationInFrames={150}
      fps={30}
      width={3840}
      height={2160}
      defaultProps={titleCardDefaults}
    />
  </>
);
