import {defineConfig} from 'vite';
import motionCanvas from '@motion-canvas/vite-plugin';
const mc: any = (motionCanvas as any).default ?? motionCanvas;
export default defineConfig({ plugins: [mc()] });
