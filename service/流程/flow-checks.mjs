/**
 * Deterministic structural gate checks for a Blueprint Flow run.
 *
 * These checks deliberately do not judge semantic quality. They establish
 * that a concrete artifact exists, is non-empty, and can be bound to the exact
 * version the reviewer/human sees. Semantic quality belongs to an independent
 * reviewer node.
 */
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { createHash } from 'node:crypto'
import { TASK_TYPES, stagesFor } from './flow-engine.mjs'

export const ARTIFACT_CONTRACTS = Object.freeze({
  requirement: Object.freeze([{ file: 'requirement.md', minBytes: 40 }]),
  design: Object.freeze([
    { file: 'design.md', minBytes: 80 },
    { file: 'test-matrix.yaml', minBytes: 20 },
  ]),
  develop: Object.freeze([
    { file: 'checklist.md', minBytes: 40 },
    { file: 'commit.md', minBytes: 20 },
  ]),
  test: Object.freeze([
    { file: 'test-record.md', minBytes: 40 },
    { file: 'test-result.json', minBytes: 16 },
  ]),
  summary: Object.freeze([{ file: 'summary.md', minBytes: 40 }]),
  'data-review': Object.freeze([{ file: 'data-review.md', minBytes: 40 }]),
})

const sha256 = data => createHash('sha256').update(data).digest('hex')
const isInside = (parent, child) => {
  const rel = relative(resolve(parent), resolve(child))
  return rel !== '' && !rel.startsWith('..') && !rel.startsWith(sep)
}

export function contractForStage(taskType, stageId) {
  const stage = stagesFor(taskType).find(s => s.id === stageId)
  if (!stage) throw new Error(`Stage ${stageId} is not in route ${taskType}`)
  const contract = [...(ARTIFACT_CONTRACTS[stageId] || [])]
  if (stageId === 'develop' && TASK_TYPES[taskType]?.quick) {
    contract.push({ file: 'smoke-test.md', minBytes: 20 })
  }
  return contract
}

/**
 * Inspect one stage's artifacts. Returns deterministic evidence suitable for
 * display at a gate or for binding an approval to a version.
 */
export function runStageChecks({ taskDir, taskType, stageId }) {
  const root = resolve(taskDir)
  const contract = contractForStage(taskType, stageId)
  const checks = []
  const artifacts = []
  if (!existsSync(root)) {
    return {
      ok: false, stageId, checks: [{ name: 'task-dir', ok: false, detail: '任务目录不存在' }],
      artifacts: [], artifactHash: sha256(`missing:${root}`), checkedAt: new Date().toISOString(),
    }
  }
  for (const item of contract) {
    const path = resolve(root, item.file)
    const name = item.file
    try {
      if (!isInside(root, path)) {
        checks.push({ name, ok: false, detail: '产物路径越出任务目录' })
        continue
      }
      if (!existsSync(path)) {
        checks.push({ name, ok: false, detail: '文件不存在' })
        continue
      }
      const stat = lstatSync(path)
      if (!stat.isFile()) {
        checks.push({ name, ok: false, detail: '不是普通文件' })
        continue
      }
      if (stat.size < item.minBytes) {
        checks.push({ name, ok: false, detail: `内容过短 (${stat.size} < ${item.minBytes} bytes)` })
        continue
      }
      const text = readFileSync(path, 'utf8')
      if (!text.trim()) {
        checks.push({ name, ok: false, detail: '文件只有空白' })
        continue
      }
      checks.push({ name, ok: true, detail: `${stat.size} bytes` })
      artifacts.push({ name, path: relative(root, path).replaceAll('\\', '/'), bytes: stat.size, sha256: sha256(text) })
    } catch (error) {
      checks.push({ name, ok: false, detail: `读取失败: ${error?.message || error}` })
    }
  }

  const ok = checks.length > 0 && checks.every(c => c.ok)
  const artifactHash = sha256(artifacts.map(a => `${a.name}:${a.sha256}`).join('|') || 'empty')
  return {
    ok,
    stageId,
    taskType,
    checks,
    artifacts,
    artifactHash,
    checkedAt: new Date().toISOString(),
  }
}

export function artifactDigestForFiles(files) {
  const list = [...files].sort((a, b) => a.name.localeCompare(b.name))
  return sha256(list.map(a => `${a.name}:${a.sha256}`).join('|') || 'empty')
}

export function listTaskArtifacts(taskDir) {
  if (!existsSync(taskDir)) return []
  return readdirSync(taskDir, { withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => e.name)
    .sort()
}
