import { cpSync } from 'node:fs';

// Monaco's loader needs its workers, themes and language modules at the same URL root.
cpSync('node_modules/monaco-editor/min/vs', 'public/monaco/vs', { recursive: true });
