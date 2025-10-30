import { exec } from 'dugite'
import * as FSE from 'fs-extra'
import assert from 'node:assert'
import { describe, it } from 'node:test'
import * as Path from 'path'

import { GitStore } from '../../src/lib/stores'
import { setupEmptyRepository } from '../helpers/repositories'
import { shell } from '../helpers/test-app-shell'
import { TestStatsStore } from '../helpers/test-stats-store'

/**
 * Helper function to create a commit with a file change
 */
async function createCommit(
  repoPath: string,
  fileName: string,
  message: string
) {
  const filePath = Path.join(repoPath, fileName)
  await FSE.writeFile(filePath, `Content for ${fileName}\n`)
  await exec(['add', fileName], repoPath)
  await exec(['commit', '-m', message], repoPath)
}

describe('Recent Branches Limit', () => {
  it('respects custom recent branches limit when loading branches', async t => {
    const repository = await setupEmptyRepository(t)
    const customLimit = 3
    const getRecentBranchesLimit = () => customLimit

    const gitStore = new GitStore(
      repository,
      shell,
      new TestStatsStore(),
      getRecentBranchesLimit
    )

    // Create initial commit on main
    await createCommit(repository.path, 'README.md', 'initial commit')

    // Create and checkout multiple branches
    const branchNames = ['branch-1', 'branch-2', 'branch-3', 'branch-4', 'branch-5']

    for (const branchName of branchNames) {
      await exec(['checkout', '-b', branchName], repository.path)
      await createCommit(repository.path, `${branchName}.txt`, `commit on ${branchName}`)
    }

    // Switch back to main to populate reflog with branch switches
    await exec(['checkout', 'main'], repository.path)

    // Load branches
    await gitStore.loadBranches()

    const recentBranches = gitStore.recentBranches

    // Should respect the custom limit of 3
    assert.equal(
      recentBranches.length,
      customLimit,
      `Expected ${customLimit} recent branches, got ${recentBranches.length}`
    )
  })

  it('uses default limit when no custom limit is provided', async t => {
    const repository = await setupEmptyRepository(t)
    // No custom limit provided
    const gitStore = new GitStore(repository, shell, new TestStatsStore())

    // Create initial commit on main
    await createCommit(repository.path, 'README.md', 'initial commit')

    // Create and checkout multiple branches (more than default limit of 5)
    const branchNames = [
      'branch-1',
      'branch-2',
      'branch-3',
      'branch-4',
      'branch-5',
      'branch-6',
      'branch-7',
    ]

    for (const branchName of branchNames) {
      await exec(['checkout', '-b', branchName], repository.path)
      await createCommit(repository.path, `${branchName}.txt`, `commit on ${branchName}`)
    }

    // Switch back to main
    await exec(['checkout', 'main'], repository.path)

    // Load branches
    await gitStore.loadBranches()

    const recentBranches = gitStore.recentBranches

    // Should use default limit of 5
    assert.equal(
      recentBranches.length,
      5,
      `Expected 5 recent branches (default), got ${recentBranches.length}`
    )
  })

  it('handles limit of 1 correctly', async t => {
    const repository = await setupEmptyRepository(t)
    const customLimit = 1
    const getRecentBranchesLimit = () => customLimit

    const gitStore = new GitStore(
      repository,
      shell,
      new TestStatsStore(),
      getRecentBranchesLimit
    )

    // Create initial commit on main
    await createCommit(repository.path, 'README.md', 'initial commit')

    // Create and checkout multiple branches
    const branchNames = ['branch-1', 'branch-2', 'branch-3']

    for (const branchName of branchNames) {
      await exec(['checkout', '-b', branchName], repository.path)
      await createCommit(repository.path, `${branchName}.txt`, `commit on ${branchName}`)
    }

    // Switch back to main
    await exec(['checkout', 'main'], repository.path)

    // Load branches
    await gitStore.loadBranches()

    const recentBranches = gitStore.recentBranches

    // Should respect the custom limit of 1
    assert.equal(
      recentBranches.length,
      customLimit,
      `Expected ${customLimit} recent branch, got ${recentBranches.length}`
    )
  })

  it('handles limit at maximum (20) correctly', async t => {
    const repository = await setupEmptyRepository(t)
    const customLimit = 20
    const getRecentBranchesLimit = () => customLimit

    const gitStore = new GitStore(
      repository,
      shell,
      new TestStatsStore(),
      getRecentBranchesLimit
    )

    // Create initial commit on main
    await createCommit(repository.path, 'README.md', 'initial commit')

    // Create and checkout many branches (25 to test the limit)
    for (let i = 1; i <= 25; i++) {
      await exec(['checkout', '-b', `branch-${i}`], repository.path)
      await createCommit(repository.path, `branch-${i}.txt`, `commit on branch-${i}`)
    }

    // Switch back to main
    await exec(['checkout', 'main'], repository.path)

    // Load branches
    await gitStore.loadBranches()

    const recentBranches = gitStore.recentBranches

    // Should respect the custom limit of 20, not exceed it
    assert.equal(
      recentBranches.length,
      customLimit,
      `Expected ${customLimit} recent branches (max), got ${recentBranches.length}`
    )
  })

  it('excludes default branch from recent branches list', async t => {
    const repository = await setupEmptyRepository(t)
    const customLimit = 5
    const getRecentBranchesLimit = () => customLimit

    const gitStore = new GitStore(
      repository,
      shell,
      new TestStatsStore(),
      getRecentBranchesLimit
    )

    // Create initial commit on main
    await createCommit(repository.path, 'README.md', 'initial commit')

    // Create and checkout other branches
    const branchNames = ['branch-1', 'branch-2']

    for (const branchName of branchNames) {
      await exec(['checkout', '-b', branchName], repository.path)
      await createCommit(repository.path, `${branchName}.txt`, `commit on ${branchName}`)
    }

    // Switch back to main (this will be in reflog but should be excluded)
    await exec(['checkout', 'main'], repository.path)

    // Load branches
    await gitStore.loadBranches()

    const recentBranches = gitStore.recentBranches

    // Recent branches should not include the default branch (main)
    const hasDefaultBranch = recentBranches.some(b => b.name === 'main')
    assert.equal(
      hasDefaultBranch,
      false,
      'Default branch should not appear in recent branches list'
    )
  })
})
