import {startUpdates} from './updates.js';
await startUpdates({bootstrap: true, reload: () => location.replace(new URL('./', location.href))});
