import React from 'react';
import {Composition} from 'remotion';
import {Coffee} from './Coffee';
export const Root: React.FC = () => (
  <Composition id="Coffee" component={Coffee} durationInFrames={480} fps={30} width={1080} height={1920} />
);
