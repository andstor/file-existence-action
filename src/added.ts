/// <reference path="./throng.d.ts" />
// The legacy ESLint resolver does not follow ESM package exports.
// eslint-disable-next-line import/no-unresolved
import {patchCoordinates} from '@mattbusel/throng-review/coordinates'
import {resolve} from 'path'

export function addedFiles(diff: string): Set<string> {
  const paths = new Set<string>()
  if (!diff.trim()) return paths
  if (!diff.startsWith('diff --git ')) throw new Error('Expected a Git patch')
  for (const patch of diff.split(/^diff --git /m)) {
    const hunk = patch.indexOf('\n@@ ')
    if (hunk < 0) continue
    const name = /^\+\+\+ (.+)$/m
      .exec(patch.slice(0, hunk))?.[1]
      .replace(/\t$/, '')
    if (name === '/dev/null') continue
    if (!name?.startsWith('b/'))
      throw new Error('Expected an unquoted b/ path in the Git patch')
    for (const row of patchCoordinates(patch)) {
      if (row.type === 'added') {
        paths.add(resolve(name.slice(2)))
        break
      }
    }
  }
  return paths
}
