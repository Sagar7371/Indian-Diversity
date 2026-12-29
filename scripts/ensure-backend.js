import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
dotenv.config({ path:fileURLToPath(new URL('../.env', import.meta.url)), quiet:true });
const port = Number(process.env.PORT || 5000);
const origin = `http://localhost:${port}`;
const healthUrl = origin + '/api/health';
const children = [];
let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = exitCode;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill();
  }
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

async function health() {
  try {
    const response = await fetch(healthUrl, { signal:AbortSignal.timeout(800), cache:'no-store' });
    if (!response.ok) return null;
    return await response.json();
  } catch { return null; }
}

const isCurrent = (data) => data?.service === 'indian-diversity' && data.membershipApiVersion === 2 && data.passportApiVersion === 1;

function launch(args, env = process.env) {
  const child = spawn(process.execPath, args, { cwd:projectRoot, stdio:'inherit', env });
  children.push(child);
  child.on('error', (error) => { console.error(error.message); stop(1); });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`Development process stopped (${code ?? signal}).`);
      stop(code || 1);
    }
  });
  return child;
}

function reportStale() {
  console.error(`\nAn outdated backend is still running at ${origin}. Stop that backend before starting development again.`);
  console.error(`Windows: netstat -ano | findstr :${port}`);
  console.error('Find the LISTENING PID, verify it belongs to this project, and stop it with: Stop-Process -Id PID');
  console.error('Then run npm run dev again. No existing process has been terminated automatically.');
}

async function start() {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port.');
  const existing = await health();
  if (existing && !isCurrent(existing)) {
    reportStale();
    process.exitCode = 1;
    return;
  }
  if (!existing) {
    console.log('Starting the Indian Diversity API in watch mode…');
    launch(['--watch','backend/server.js']);
    let ready = false;
    for (let attempt = 0; attempt < 60 && !stopping; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const current = await health();
      if (isCurrent(current)) { ready = true; break; }
      if (current) { reportStale(); stop(1); return; }
    }
    if (!ready || stopping) {
      if (!stopping) { console.error('Backend did not start. Check the error above and ensure the port is available.'); stop(1); }
      return;
    }
  } else {
    console.log('Latest Indian Diversity API is already running.');
  }

  // Local development must never accidentally use an older deployed API.
  // Production builds retain their own VITE_API_BASE_URL configuration.
  launch(['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], { ...process.env, VITE_API_BASE_URL:origin });
}
start().catch((error) => { console.error(error.message); stop(1); });
