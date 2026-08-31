import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const mode = process.argv[2] ?? '--tracked'
if (!new Set(['--tracked', '--staged']).has(mode)) {
  console.error('Usage: node scripts/check-secrets.mjs [--tracked|--staged]')
  process.exit(2)
}

function gitFiles(args) {
  return execFileSync('git', args, { encoding: 'buffer' })
    .toString('utf8')
    .split('\0')
    .filter(Boolean)
}

const files = mode === '--staged'
  ? gitFiles(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'])
  : gitFiles(['ls-files', '-z'])

const patterns = [
  ['Google API key', /\bAIza[0-9A-Za-z_-]{20,}\b/g],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g],
  ['GitLab token', /\bglpat-[A-Za-z0-9_-]{20,}\b/g],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ['private key', /-----BEGIN(?: [A-Z]+)* PRIVATE KEY-----/g],
]

const secretName = /^(?:api[_-]?key|client[_-]?secret|access[_-]?token|auth[_-]?token|password|private[_-]?key)$/i
const placeholder = /^(?:<[^>]+>|\$\{[^}]+\}|your[_-]?.*|replace[_-]?.*|example[_-]?.*|changeme|placeholder|你的.*|\.\.\.)$/i
const findings = []

for (const file of files) {
  let content
  try {
    content = readFileSync(file, 'utf8')
  } catch {
    continue
  }

  for (const [label, pattern] of patterns) {
    pattern.lastIndex = 0
    for (let match = pattern.exec(content); match; match = pattern.exec(content)) {
      findings.push({ file, line: content.slice(0, match.index).split('\n').length, label })
    }
  }

  for (const [index, line] of content.split(/\r?\n/).entries()) {
    const assignment = line.match(/^\s*([A-Za-z][A-Za-z0-9_-]*)\s*[:=]\s*["']?([^"'\s#]+)["']?\s*(?:#.*)?$/)
    if (!assignment || !secretName.test(assignment[1]) || placeholder.test(assignment[2])) continue
    findings.push({ file, line: index + 1, label: `${assignment[1]} assignment` })
  }
}

if (findings.length > 0) {
  console.error('Potential secrets detected. Remove them and rotate the real credential if it was exposed:')
  for (const finding of findings) console.error(`- ${finding.file}:${finding.line} (${finding.label})`)
  process.exit(1)
}

console.log(`Secret scan passed (${mode.replace('--', '')}, ${files.length} files).`)
