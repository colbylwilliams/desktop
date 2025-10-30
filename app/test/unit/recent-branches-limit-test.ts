import assert from 'node:assert'
import { describe, it } from 'node:test'
import { Branch, BranchType } from '../../src/models/branch'
import { CommitIdentity } from '../../src/models/commit-identity'
import { groupBranches } from '../../src/ui/branches'

describe('Recent branches limit', () => {
  const author = new CommitIdentity('Hubot', 'hubot@github.com', new Date())

  const branchTip = {
    sha: '300acef',
    author,
  }

  const defaultBranch = new Branch(
    'main',
    null,
    branchTip,
    BranchType.Local,
    ''
  )

  const currentBranch = new Branch(
    'feature-1',
    null,
    branchTip,
    BranchType.Local,
    ''
  )

  // Create more recent branches than the typical limit
  const createRecentBranches = (count: number) => {
    const branches: Branch[] = []
    for (let i = 1; i <= count; i++) {
      branches.push(
        new Branch(`recent-${i}`, null, branchTip, BranchType.Local, '')
      )
    }
    return branches
  }

  it('should respect the recent branches limit when set to 5', () => {
    const recentBranches = createRecentBranches(5)
    const allBranches = [defaultBranch, currentBranch, ...recentBranches]

    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.ok(recentGroup, 'Recent group should exist')
    assert.equal(
      recentGroup.items.length,
      5,
      'Should show exactly 5 recent branches'
    )
  })

  it('should respect the recent branches limit when set to 10', () => {
    const recentBranches = createRecentBranches(10)
    const allBranches = [defaultBranch, currentBranch, ...recentBranches]

    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.ok(recentGroup, 'Recent group should exist')
    assert.equal(
      recentGroup.items.length,
      10,
      'Should show exactly 10 recent branches'
    )
  })

  it('should respect the recent branches limit when set to 1', () => {
    const recentBranches = createRecentBranches(1)
    const allBranches = [defaultBranch, currentBranch, ...recentBranches]

    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.ok(recentGroup, 'Recent group should exist')
    assert.equal(
      recentGroup.items.length,
      1,
      'Should show exactly 1 recent branch'
    )
  })

  it('should not show recent branches group when limit is 0 or no recent branches exist', () => {
    const recentBranches: Branch[] = []
    const allBranches = [defaultBranch, currentBranch]

    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.equal(
      recentGroup,
      undefined,
      'Recent group should not exist when no recent branches'
    )
  })

  it('should handle when fewer recent branches exist than the limit', () => {
    const recentBranches = createRecentBranches(3)
    const allBranches = [defaultBranch, currentBranch, ...recentBranches]

    // Even though the UI might request 5, only 3 exist
    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.ok(recentGroup, 'Recent group should exist')
    assert.equal(
      recentGroup.items.length,
      3,
      'Should show all 3 available recent branches'
    )
  })

  it('should exclude the default branch from recent branches', () => {
    // When default branch is also in the recent branches list
    const recentBranches = [
      defaultBranch, // This should be filtered out
      new Branch('recent-1', null, branchTip, BranchType.Local, ''),
      new Branch('recent-2', null, branchTip, BranchType.Local, ''),
    ]
    const allBranches = [defaultBranch, currentBranch, ...recentBranches]

    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.ok(recentGroup, 'Recent group should exist')
    assert.equal(
      recentGroup.items.length,
      2,
      'Should exclude default branch from recent'
    )

    // Verify default branch is not in the recent group
    const hasDefaultBranch = recentGroup.items.some(
      item => item.branch.name === defaultBranch.name
    )
    assert.equal(hasDefaultBranch, false, 'Default branch should be excluded')
  })

  it('should maintain the correct order of recent branches', () => {
    const recentBranches = [
      new Branch('recent-1', null, branchTip, BranchType.Local, ''),
      new Branch('recent-2', null, branchTip, BranchType.Local, ''),
      new Branch('recent-3', null, branchTip, BranchType.Local, ''),
    ]
    const allBranches = [defaultBranch, currentBranch, ...recentBranches]

    const groups = groupBranches(
      defaultBranch,
      currentBranch,
      allBranches,
      recentBranches
    )

    const recentGroup = groups.find(g => g.identifier === 'recent')
    assert.ok(recentGroup, 'Recent group should exist')

    // Verify order is preserved
    assert.equal(recentGroup.items[0].branch.name, 'recent-1')
    assert.equal(recentGroup.items[1].branch.name, 'recent-2')
    assert.equal(recentGroup.items[2].branch.name, 'recent-3')
  })
})
