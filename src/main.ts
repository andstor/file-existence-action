import * as core from '@actions/core'
import {resolve as fullPath} from 'path'
import {readFile} from 'fs/promises'
import {addedFiles} from './added'
import glob from 'glob'

export async function checkExistence(
  pattern: string,
  added?: Set<string>
): Promise<boolean> {
  const globOptions = {
    follow: !(
      (core.getInput('follow_symlinks') || 'true').toUpperCase() === 'FALSE'
    ),
    nocase: (core.getInput('ignore_case') || 'false').toUpperCase() === 'TRUE'
  }
  return new Promise((resolve, reject) => {
    glob(pattern, globOptions, (err: unknown, files: string[]) => {
      if (err) {
        reject(err)
      } else {
        resolve(
          added
            ? files.some(file => added.has(fullPath(file)))
            : files.length > 0
        )
      }
    })
  })
}

async function run(): Promise<void> {
  try {
    const files: string = core.getInput('files', {required: true})
    const allow_failure: boolean =
      (core.getInput('allow_failure') || 'false').toUpperCase() === 'TRUE'
    if (core.getInput('allow_failure')) {
      core.warning(
        `❗The "allow_failure" variable is deprecated in favor of "fail"`
      )
    }
    const failure: boolean =
      (core.getInput('fail') || 'false').toUpperCase() === 'TRUE' ||
      allow_failure
    const verbose: boolean =
      (core.getInput('verbose') || 'false').toUpperCase() === 'TRUE'
    const fileList: string[] = files
      .split(',')
      .map((item: string) => item.trim())
    const missingFiles: string[] = []

    const diff = core.getInput('added_in_diff')
    const added = diff ? addedFiles(await readFile(diff, 'utf8')) : undefined
    const problem = added
      ? 'No existing file with added lines for'
      : "These files don't exist"

    // Check in parallel
    await Promise.all(
      fileList.map(async (file: string) => {
        const isPresent = await checkExistence(file, added)
        if (!isPresent) {
          missingFiles.push(file)
        }
      })
    )

    if (missingFiles.length > 0) {
      if (failure) {
        core.setFailed(`${problem}: ${missingFiles.join(', ')}`)
      } else if (verbose) {
        core.info(`${problem}: ${missingFiles.join(', ')}`)
      }
      core.setOutput('files_exists', 'false')
    } else {
      if (verbose) {
        core.info('🎉 All files exist')
      }
      core.setOutput('files_exists', 'true')
    }
  } catch (error) {
    if (!(error instanceof Error)) {
      throw error
    }
    core.setFailed(error.message)
  }
}

run()
