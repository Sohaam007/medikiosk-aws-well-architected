import React from 'react';
import { Composition } from 'remotion';
import manifest from './audioManifest.json';
import { MediKioskShowcase } from './MediKioskShowcase';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MediKioskHackathonShowcase"
      component={MediKioskShowcase}
      durationInFrames={manifest.totalFrames}
      fps={manifest.fps}
      width={manifest.width}
      height={manifest.height}
    />
  );
};
