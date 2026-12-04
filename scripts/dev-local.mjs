#!/usr/bin/env node
/* Full local stack, no Cloudflare account or Clerk login needed:
     1. api/.dev.vars gets a DEV_ADMIN_TOKEN (created once, gitignored)
     2. local D1 is migrated + seeded on first run (or with --reset)
     3. `wrangler dev` serves the worker on :8787 (local D1 + R2 simulators)
     4. Vite serves the web app on :5173, proxying /api to the local worker
        and signing in as a fake admin with the same token.
   Usage: npm run dev:local [-- --reset] */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const apiDir = join(root, 'api')
const varsFile = join(apiDir, '.dev.vars')
const stateDir = join(apiDir, '.wrangler', 'state')
const reset = process.argv.includes('--reset')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function readToken() {
  if (existsSync(varsFile)) {
    const m = readFileSync(varsFile, 'utf8').match(/^DEV_ADMIN_TOKEN\s*=\s*"?([^"\n]+)"?/m)
    if (m) return m[1].trim()
  }
  const token = `local-${randomBytes(18).toString('hex')}`
  const prev = existsSync(varsFile) ? readFileSync(varsFile, 'utf8').replace(/\n?$/, '\n') : ''
  writeFileSync(varsFile, `${prev}DEV_ADMIN_TOKEN=${token}\n`)
  console.log('› wrote api/.dev.vars (DEV_ADMIN_TOKEN)')
  return token
}

const token = readToken()

if (reset || !existsSync(stateDir)) {
  console.log(`› ${reset ? 'resetting' : 'creating'} local D1 (migrations + seed)…`)
  const r = spawnSync(npm, ['run', 'db:local', '-w', 'api'], { cwd: root, stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

const children = []
function run(name, args, env = {}) {
  const child = spawn(npm, args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } })
  const tag = name === 'api' ? '\x1b[36m[api]\x1b[0m ' : '\x1b[35m[web]\x1b[0m '
  const pipe = (stream, out) => {
    let buf = ''
    stream.on('data', (chunk) => {
      buf += chunk
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const line of lines) out.write(tag + line + '\n')
    })
  }
  pipe(child.stdout, process.stdout)
  pipe(child.stderr, process.stderr)
  child.on('exit', (code) => {
    console.log(`${tag}exited (${code ?? 'signal'})`)
    shutdown(code ?? 0)
  })
  children.push(child)
}

let closing = false
function shutdown(code) {
  if (closing) return
  closing = true
  for (const c of children) if (!c.killed) c.kill('SIGTERM')
  setTimeout(() => process.exit(code), 300)
}
process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

run('api', ['run', 'dev', '-w', 'api'])
run('web', ['run', 'dev', '-w', 'web'], { API_PROXY: 'http://localhost:8787', VITE_DEV_ADMIN_TOKEN: token })
console.log('› web http://localhost:5173  ·  api http://localhost:8787  ·  Ctrl+C to stop')
