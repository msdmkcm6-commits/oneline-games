import React from 'react';
import {Composition} from 'remotion';
import {Episode, EpisodeProps} from './Episode';
import sample from '../episode.sample.json';
export const Root: React.FC = () => (
  <Composition
    id="Episode"
    component={Episode as any}
    fps={30}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={sample as unknown as EpisodeProps}
    calculateMetadata={({props}) => ({durationInFrames: Math.round((props as EpisodeProps).duration * 30)})}
  />
);
