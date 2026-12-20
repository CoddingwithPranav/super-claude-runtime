import {Composition} from 'remotion';
import {Captions} from './Captions';
// Z3's edit layer: quiet captions on transparency, composited over the HyperFrames picture by finish.sh
export const Root = () => <Composition id="Z3Captions" component={Captions} durationInFrames={92 * 30} fps={30} width={1080} height={1920} />;
