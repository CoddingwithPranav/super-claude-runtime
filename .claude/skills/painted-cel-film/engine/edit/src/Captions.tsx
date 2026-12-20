import {AbsoluteFill, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import lines from './lines.json';
// moss-keeper restraint: one line at a time, small, a serif, low in the frame, a slow fade — never chips or pop-ins.
// Priya's line (through the door) is italic and a little warmer.
const font = new FontFace('Cinzel', `url(${staticFile('Cinzel.ttf')})`);
font.load().then(f => document.fonts.add(f));
export const Captions = () => {
  const frame = useCurrentFrame(), {fps} = useVideoConfig(), t = frame / fps;
  const cur = (lines as {t: number; d: number; text: string; who: string}[]).filter(l => t >= l.t - .15 && t < l.t + l.d + .6);
  return (
    <AbsoluteFill>
      {cur.map(l => {
        const a = interpolate(t, [l.t - .15, l.t + .2, l.t + l.d + .25, l.t + l.d + .6], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const y = interpolate(t, [l.t - .15, l.t + .5], [8, 0], {extrapolateRight: 'clamp'});
        return <div key={l.t} style={{position: 'absolute', left: 90, right: 90, bottom: 300, textAlign: 'center', opacity: a, transform: `translateY(${y}px)`,
          fontFamily: 'Cinzel, serif', fontSize: 44, lineHeight: 1.35, letterSpacing: 2, color: l.who === 'priya' ? '#ffe2c0' : '#f3ead8',
          fontStyle: l.who === 'priya' ? 'italic' : 'normal', textShadow: '0 2px 18px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.6)'}}>{l.text}</div>;
      })}
    </AbsoluteFill>
  );
};
