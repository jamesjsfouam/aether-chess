import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function run(entry, args, env) {
  const result = spawnSync(process.execPath, [entry, ...args], { env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const env = { ...process.env, AETHER_ASSETS: 'full' };
run(process.env.npm_execpath, ['run', 'build', '--', '--outDir', 'dist'], env);
const hostOptions = process.platform === 'linux' ? ['-c.toolsets.wine=1.0.1'] : [];
run(require.resolve('electron-builder/out/cli/cli.js'), ['--win', '--x64', ...hostOptions, ...process.argv.slice(2)], env);
