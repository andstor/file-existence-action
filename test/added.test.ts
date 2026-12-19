import {expect} from 'chai'
import {resolve} from 'path'
import {addedFiles} from '../src/added'
import {checkExistence} from '../src/main'

describe('added_in_diff', function () {
  it('matches a glob only when an existing file gains lines', async function () {
    const files = addedFiles(
      'diff --git a/x b/test/resource/test.txt\n--- a/x\n+++ b/test/resource/test.txt\n@@ -1 +1 @@\n-old\n+++counter'
    )
    expect(await checkExistence('test/resource/*.txt', files)).to.equal(true)
    expect(await checkExistence('package.json', files)).to.equal(false)
    expect(
      await checkExistence('absent.txt', new Set([resolve('absent.txt')]))
    ).to.equal(false)
  })
  it('skips removal-only and binary changes', function () {
    expect(
      addedFiles(
        'diff --git a/a b/a\n--- a/a\n+++ b/a\n@@ -1 +0,0 @@\n-old\ndiff --git a/b b/b\nBinary files differ'
      ).size
    ).to.equal(0)
    expect(addedFiles('').size).to.equal(0)
    expect(() => addedFiles('not a patch')).to.throw()
  })
})
