import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:asset-manifest';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

function walk(dir: string, root: string, out: string[]): string[] {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, root, out);
    else out.push(path.relative(root, full).split(path.sep).join('/'));
  }
  return out;
}

/**
 * Exposes the list of files in public/ as `virtual:asset-manifest`, so the app can pick an
 * interior source and fall back to placeholders without probing the network for missing files.
 */
export function assetManifest(): Plugin {
  let publicDir = 'public';
  return {
    name: 'asset-manifest',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const files = publicDir ? walk(publicDir, publicDir, []) : [];
      return `export default ${JSON.stringify(files.sort())};`;
    },
    configureServer(server) {
      // A new or removed asset changes which source is used: reload with a fresh manifest.
      const refresh = (file: string) => {
        if (!path.resolve(file).startsWith(path.resolve(publicDir))) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', refresh);
      server.watcher.on('unlink', refresh);
    },
  };
}
