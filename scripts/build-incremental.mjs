import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const ROOT = process.cwd()
const PACKAGES_DIR = join(ROOT, 'packages')
const ROOT_TRIGGER_PREFIXES = ['scripts/', 'packages/index.ts']
const ROOT_TRIGGER_FILES = new Set([
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'vite.config.ts',
])

const parseArgs = () => {
  const args = process.argv.slice(2)
  const map = new Map()
  for (let i = 0; i < args.length; i += 1) {
    if (!args[i].startsWith('--')) continue
    const key = args[i].slice(2)
    const value = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : 'true'
    map.set(key, value)
  }
  return {
    base: map.get('base'),
    head: map.get('head') ?? 'HEAD',
    all: map.get('all') === 'true',
  }
}

const runCommand = (cmd, args) =>
  spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: 'utf8',
  })

const runGit = (args) => runCommand('git', args)

const quoteArg = (arg) =>
  /[\s"&|<>^]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg

const runPnpm = (args, options = {}) => {
  if (process.platform === 'win32') {
    const command = `pnpm ${args.map(quoteArg).join(' ')}`
    return spawnSync(command, {
      ...options,
      shell: true,
    })
  }

  return spawnSync('pnpm', args, options)
}

const isInGitRepo = () => runGit(['rev-parse', '--is-inside-work-tree']).status === 0

const resolveChangedFiles = (base, head) => {
  if (!isInGitRepo()) {
    return {
      files: null,
      reason: 'not-git-repo',
    }
  }

  if (base) {
    const diff = runGit(['diff', '--name-only', `${base}...${head}`])
    if (diff.status === 0) {
      return {
        files: diff.stdout.split(/\r?\n/).filter(Boolean),
        reason: `range:${base}...${head}`,
      }
    }
  }

  const mergeBase = runGit(['merge-base', 'HEAD', 'origin/main'])
  if (mergeBase.status === 0) {
    const hash = mergeBase.stdout.trim()
    const diff = runGit(['diff', '--name-only', `${hash}`, head])
    if (diff.status === 0) {
      return {
        files: diff.stdout.split(/\r?\n/).filter(Boolean),
        reason: `merge-base:${hash}..${head}`,
      }
    }
  }

  const previous = runGit(['rev-parse', 'HEAD~1'])
  if (previous.status === 0) {
    const hash = previous.stdout.trim()
    const diff = runGit(['diff', '--name-only', `${hash}`, head])
    if (diff.status === 0) {
      return {
        files: diff.stdout.split(/\r?\n/).filter(Boolean),
        reason: `fallback:${hash}..${head}`,
      }
    }
  }

  return {
    files: null,
    reason: 'git-diff-unavailable',
  }
}

const loadPackages = async () => {
  const dirs = await readdir(PACKAGES_DIR, { withFileTypes: true })
  const packages = []

  for (const dirent of dirs) {
    if (!dirent.isDirectory()) continue

    const dir = dirent.name
    const pkgJsonPath = join(PACKAGES_DIR, dir, 'package.json')
    try {
      const raw = await readFile(pkgJsonPath, 'utf8')
      const json = JSON.parse(raw)
      packages.push({
        dir,
        name: json.name,
        dependencies: {
          ...(json.dependencies ?? {}),
          ...(json.devDependencies ?? {}),
          ...(json.optionalDependencies ?? {}),
          ...(json.peerDependencies ?? {}),
        },
      })
    } catch {
      // Ignore directories without package.json.
    }
  }

  return packages
}

const detectChangedPackageDirs = (files, packageDirs) => {
  const changed = new Set()
  let shouldBuildAll = false

  for (const file of files) {
    const normalized = file.replace(/\\/g, '/')

    if (ROOT_TRIGGER_FILES.has(normalized)) {
      shouldBuildAll = true
      continue
    }

    if (ROOT_TRIGGER_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
      shouldBuildAll = true
      continue
    }

    const match = normalized.match(/^packages\/([^/]+)\//)
    if (match) {
      if (packageDirs.has(match[1])) {
        changed.add(match[1])
      } else {
        shouldBuildAll = true
      }
      continue
    }

    if (normalized.startsWith('docs/')) {
      continue
    }

    shouldBuildAll = true
  }

  return { changed, shouldBuildAll }
}

const computeAffectedDirs = (changedDirs, packages) => {
  const byDir = new Map(packages.map((pkg) => [pkg.dir, pkg]))
  const byName = new Map(packages.map((pkg) => [pkg.name, pkg]))
  const reverse = new Map(packages.map((pkg) => [pkg.dir, new Set()]))

  for (const pkg of packages) {
    for (const depName of Object.keys(pkg.dependencies)) {
      const depPkg = byName.get(depName)
      if (!depPkg) continue
      reverse.get(depPkg.dir)?.add(pkg.dir)
    }
  }

  const affected = new Set(changedDirs)
  const queue = [...changedDirs]

  while (queue.length) {
    const current = queue.shift()
    if (!current) break
    const dependents = reverse.get(current) ?? new Set()
    for (const dep of dependents) {
      if (affected.has(dep)) continue
      affected.add(dep)
      queue.push(dep)
    }
  }

  // Topological order: local dependencies first.
  const visited = new Set()
  const ordered = []

  const visit = (dir) => {
    if (visited.has(dir)) return
    visited.add(dir)
    const pkg = byDir.get(dir)
    if (!pkg) return
    for (const depName of Object.keys(pkg.dependencies)) {
      const depPkg = byName.get(depName)
      if (!depPkg) continue
      if (affected.has(depPkg.dir)) visit(depPkg.dir)
    }
    ordered.push(dir)
  }

  for (const dir of affected) visit(dir)
  return ordered
}

const buildPackages = (dirs, packages) => {
  const byDir = new Map(packages.map((pkg) => [pkg.dir, pkg]))

  for (const dir of dirs) {
    const pkg = byDir.get(dir)
    if (!pkg) continue
    console.log(`[incremental-build] building ${pkg.name}`)
    const result = runPnpm(['--filter', pkg.name, 'run', 'build'], {
      cwd: ROOT,
      stdio: 'inherit',
    })
    if (result?.error) {
      console.error(result.error)
      process.exit(1)
    }
    if (result.status !== 0) {
      process.exit(result.status ?? 1)
    }
  }
}

async function main() {
  const args = parseArgs()
  const packages = await loadPackages()
  const packageDirs = new Set(packages.map((pkg) => pkg.dir))

  if (!packages.length) {
    console.log('[incremental-build] no packages found')
    return
  }

  if (args.all) {
    console.log('[incremental-build] --all enabled, building all packages')
    buildPackages(packages.map((pkg) => pkg.dir), packages)
    return
  }

  const changed = resolveChangedFiles(args.base, args.head)
  if (!changed.files) {
    console.log(
      `[incremental-build] changed files unavailable (${changed.reason}), fallback to full build`,
    )
    buildPackages(packages.map((pkg) => pkg.dir), packages)
    return
  }

  const { changed: changedDirs, shouldBuildAll } = detectChangedPackageDirs(
    changed.files,
    packageDirs,
  )

  if (shouldBuildAll) {
    console.log(
      `[incremental-build] root-level change detected (${changed.reason}), building all packages`,
    )
    buildPackages(packages.map((pkg) => pkg.dir), packages)
    return
  }

  if (!changedDirs.size) {
    console.log('[incremental-build] no package changes detected, nothing to build')
    return
  }

  const affected = computeAffectedDirs(changedDirs, packages)
  console.log(`[incremental-build] changed: ${[...changedDirs].join(', ')}`)
  console.log(`[incremental-build] affected(build order): ${affected.join(' -> ')}`)
  buildPackages(affected, packages)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
