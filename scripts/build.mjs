import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

async function main() {
  const packagesDir = join(process.cwd(), 'packages')
  const names = await readdir(packagesDir)

  for (const name of names) {
    const result = spawnSync('pnpm', ['--filter', name, 'run', 'build'], {
      stdio: 'inherit',
      shell: true,
    })
    if (result.status !== 0) process.exit(result.status ?? 1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
