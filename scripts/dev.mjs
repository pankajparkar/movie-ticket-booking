import { spawn } from 'node:child_process';

const processes = [];

function launch(label, command, args) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: process.env,
  });
  processes.push(child);
  child.on('exit', (code, signal) => {
    if (signal) return;
    if (code && code !== 0) {
      console.error(`[${label}] exited with code ${code}`);
      shutdown(code);
    }
  });
  return child;
}

function shutdown(exitCode = 0) {
  for (const proc of processes) {
    if (!proc.killed) {
      proc.kill('SIGTERM');
    }
  }
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

launch('mock-api', process.execPath, ['--watch', 'server/mock-backend.mjs']);
launch('angular', './node_modules/.bin/ng', ['serve', '--proxy-config', 'proxy.conf.json']);
