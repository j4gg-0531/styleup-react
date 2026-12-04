import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const server = fileURLToPath(new URL('../server/', import.meta.url))
const vite = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url))
const children = []
let stopping = false

function stop(code = 0) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of children) child.kill()
}

function start(name, args, cwd) {
  const child = spawn(process.execPath, args, { cwd, stdio: 'inherit' })
  children.push(child)
  child.on('error', (error) => {
    console.error(`No se pudo iniciar ${name}: ${error.message}`)
    stop(1)
  })
  child.on('exit', (code) => {
    if (!stopping) {
      console.error(`${name} se detuvo. Se cerrará el entorno de desarrollo.`)
      stop(code || 1)
    }
  })
}

process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
process.on('exit', () => {
  for (const child of children) child.kill()
})

start('Servidor API', ['src/index.js'], server)
start('Vite', [vite, ...process.argv.slice(2)], root)
