import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('angle'); // o 3D (core/gl.ts) usa a placa de vídeo
Config.setConcurrency(null); // usa metade dos núcleos por padrão
