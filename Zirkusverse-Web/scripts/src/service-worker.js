import { build, files, prerendered, version } from '$service-worker';
import { install } from '../../lib/sw.js';

install({ build, files, prerendered, version });
