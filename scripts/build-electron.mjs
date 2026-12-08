import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

function run(entry, args, env, nodeFlags = []) {
  const result = spawnSync(process.execPath, [...nodeFlags, entry, ...args], { env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const env = { ...process.env, AETHER_ASSETS: 'full' };
run(process.env.npm_execpath, ['run', 'build', '--', '--outDir', 'dist'], env);
const extractor = fileURLToPath(new URL('./nsis-linux.cjs', import.meta.url));
run(require.resolve('electron-builder/out/cli/cli.js'), ['--win', '--x64', ...process.argv.slice(2)], env, ['--require', extractor]);
