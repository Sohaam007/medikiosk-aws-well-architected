import React from 'react';
import { Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { clockWipe } from '@remotion/transitions/clock-wipe';
import { fade } from '@remotion/transitions/fade';
import { iris } from '@remotion/transitions/iris';
import { slide } from '@remotion/transitions/slide';
import { wipe } from '@remotion/transitions/wipe';
import manifest from './audioManifest.json';
import { Act0Welcome } from './acts/Act0Welcome';
import { Act1Story } from './acts/Act1Story';
import { Act2KioskFeatures } from './acts/Act2KioskFeatures';
import { Act3AwsBaseline } from './acts/Act3AwsBaseline';
import { Act4Hardening } from './acts/Act4Hardening';
import { Act5DeltaFinOps } from './acts/Act5DeltaFinOps';
import { Act6LiveClose } from './acts/Act6LiveClose';
import { ChromeOverlay } from './components/StudioChrome';

export const MediKioskShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const acts = manifest.acts;
  const tFrames = manifest.transitionFrames;
  const timing = linearTiming({ durationInFrames: tFrames });

  let activeIndex = 0;
  for (let i = 0; i < acts.length; i++) {
    if (frame >= acts[i].startFrame) {
      activeIndex = i;
    }
  }
  const activeAct = acts[activeIndex] || acts[0];

  const inVo =
    frame >= activeAct.startFrame + activeAct.voStartOffsetFrames &&
    frame <=
      activeAct.startFrame +
        activeAct.voStartOffsetFrames +
        Math.round(activeAct.voDurationSec * manifest.fps);
  const musicVol = inVo
    ? 0.085
    : interpolate(
        frame,
        [0, 30, manifest.totalFrames - 30, manifest.totalFrames],
        [0.04, 0.16, 0.16, 0.03],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        },
      );

  return (
    <div style={{ width, height, position: 'relative', overflow: 'hidden', background: '#F8FAFC' }}>
      <Audio src={staticFile(manifest.musicFile)} volume={musicVol} loop />

      <TransitionSeries>
        {/* Act 0: Warm Welcome & HITK AWS SBG Lead Opening */}
        <TransitionSeries.Sequence durationInFrames={acts[0].durationFrames}>
          <Act0Welcome />
          <Sequence from={acts[0].voStartOffsetFrames}>
            <Audio src={staticFile(acts[0].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        {/* Act 1: Vishwakarma Puja Origin Story */}
        <TransitionSeries.Sequence durationInFrames={acts[1].durationFrames}>
          <Act1Story actFrames={acts[1].durationFrames} />
          <Sequence from={acts[1].voStartOffsetFrames}>
            <Audio src={staticFile(acts[1].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={iris({ width, height })}
          timing={timing}
        />

        {/* Act 2: Live Patient Kiosk, Community Hub & CardioVision */}
        <TransitionSeries.Sequence durationInFrames={acts[2].durationFrames}>
          <Act2KioskFeatures actFrames={acts[2].durationFrames} />
          <Sequence from={acts[2].voStartOffsetFrames}>
            <Audio src={staticFile(acts[2].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: 'from-right' })}
          timing={timing}
        />

        {/* Act 3: Baseline 2.0 / 5 Audit + Two Hidden Bugs */}
        <TransitionSeries.Sequence durationInFrames={acts[3].durationFrames}>
          <Act3AwsBaseline />
          <Sequence from={acts[3].voStartOffsetFrames}>
            <Audio src={staticFile(acts[3].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: 'from-left' })}
          timing={timing}
        />

        {/* Act 4: 3-Layer V3 Console Hardening */}
        <TransitionSeries.Sequence durationInFrames={acts[4].durationFrames}>
          <Act4Hardening actFrames={acts[4].durationFrames} />
          <Sequence from={acts[4].voStartOffsetFrames}>
            <Audio src={staticFile(acts[4].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={clockWipe({ width, height })}
          timing={timing}
        />

        {/* Act 5: Honest 115-BP Re-Review & Free-Tier FinOps */}
        <TransitionSeries.Sequence durationInFrames={acts[5].durationFrames}>
          <Act5DeltaFinOps />
          <Sequence from={acts[5].voStartOffsetFrames}>
            <Audio src={staticFile(acts[5].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition presentation={fade()} timing={timing} />

        {/* Act 6: Live CloudFront Proof & Vision Close */}
        <TransitionSeries.Sequence durationInFrames={acts[6].durationFrames}>
          <Act6LiveClose />
          <Sequence from={acts[6].voStartOffsetFrames}>
            <Audio src={staticFile(acts[6].audioFile)} volume={1.0} />
          </Sequence>
        </TransitionSeries.Sequence>
      </TransitionSeries>

      {/* Transition Whoosh SFX */}
      {acts.slice(1).map((act) => (
        <Sequence key={`sfx-${act.id}`} from={Math.max(0, act.startFrame - 4)} durationInFrames={24}>
          <Audio src={staticFile(manifest.sfx.whoosh)} volume={0.26} />
        </Sequence>
      ))}

      <ChromeOverlay
        activeIndex={activeIndex}
        totalDurationSec={manifest.totalDurationSec}
        actSubtitle={activeAct.title}
      />
    </div>
  );
};
