# Recent Branches Limit Configuration

## Overview

The number of recent branches displayed in the GitHub Desktop UI is now configurable by users through the Preferences dialog. Previously, this was a hard-coded constant value of 5.

## Configuration

Users can modify the recent branches limit through:

**Preferences → Advanced → Branches**

- **Minimum value**: 1
- **Maximum value**: 20
- **Default value**: 5

The setting accepts only integer values within this range. Invalid values are automatically clamped to the allowed range.

## Implementation Details

### Storage

The preference is persisted in local storage using the key `'recentBranchesLimit'`. The value is read on application startup and can be modified at runtime through the preferences UI.

### Architecture

The implementation follows a callback pattern to avoid tight coupling between the GitStore and AppStore:

1. **AppStore** (`app/src/lib/stores/app-store.ts`)
   - Stores the user preference value
   - Validates input (1-20 range, integer only)
   - Persists to local storage
   - Provides a callback function to GitStoreCache

2. **GitStoreCache** (`app/src/lib/stores/git-store-cache.ts`)
   - Receives the callback from AppStore
   - Passes it to each GitStore instance it creates

3. **GitStore** (`app/src/lib/stores/git-store.ts`)
   - Accepts an optional callback parameter in its constructor
   - Calls the callback (if provided) when loading branches
   - Falls back to the default constant if no callback is provided

### UI Components

**Advanced Preferences Tab** (`app/src/ui/preferences/advanced.tsx`)
- Displays a text input field for the limit
- Shows validation errors for invalid input
- Provides descriptive help text
- Validates input in real-time (numbers only, 1-20 range)

**Preferences Dialog** (`app/src/ui/preferences/preferences.tsx`)
- Coordinates state between the Advanced tab and AppStore
- Handles user confirmation/cancellation
- Resets to previous value on cancel

### Constants

The following constants are exported from `app-store.ts`:

```typescript
export const recentBranchesLimitDefault = 5  // Default value
export const recentBranchesLimitMax = 20     // Maximum allowed
export const recentBranchesLimitMin = 1      // Minimum allowed
```

### Validation

Input validation occurs at multiple levels:

1. **UI Level** (`advanced.tsx`)
   - Checks if input is a valid number
   - Validates range (1-20)
   - Displays error messages to the user

2. **Store Level** (`app-store.ts`)
   - Clamps value to valid range using `Math.max()` and `Math.min()`
   - Floors non-integer values using `Math.floor()`
   - Validates against NaN

### Git Operations

The limit affects the following git operations in `GitStore`:

1. **loadBranches()** - Loads all branches for a repository
2. **refreshRecentBranches()** - Updates the recent branches list

Both methods use `getRecentBranchesLimitValue()` which:
- Returns the callback result if available
- Falls back to the `RecentBranchesLimit` constant (5) if no callback provided

## Testing

Comprehensive unit tests are available in `app/test/unit/recent-branches-limit-test.ts`:

1. **Custom limit test** - Verifies that a custom limit (3) is respected
2. **Default limit test** - Confirms default value (5) is used when no callback provided
3. **Minimum limit test** - Tests boundary condition with limit of 1
4. **Maximum limit test** - Tests boundary condition with limit of 20
5. **Default branch exclusion test** - Ensures the default branch is not included in recent branches

All tests create real git repositories and validate the actual branch loading behavior.

## User Impact

### Benefits

- Users with fewer branches can reduce UI clutter by setting a lower limit
- Users working with many branches can see more recent branches at once
- Provides flexibility for different workflows and team sizes

### UI Changes

Users will see a new "Branches" section in the Advanced preferences tab with:
- A text input field labeled "Recent branches limit"
- Descriptive text: "Maximum number of recent branches to display (1-20)"
- Real-time validation feedback if invalid values are entered

### Backward Compatibility

- Existing users will automatically use the default value of 5 (no change in behavior)
- The setting is opt-in; users are not required to configure it
- Invalid or missing values fall back to the default

## Related Files

### Modified Files
- `app/src/lib/stores/app-store.ts` - State management and validation
- `app/src/lib/stores/git-store-cache.ts` - Callback passing
- `app/src/lib/stores/git-store.ts` - Branch loading logic
- `app/src/lib/app-state.ts` - State interface
- `app/src/ui/dispatcher/dispatcher.ts` - Action dispatching
- `app/src/ui/preferences/advanced.tsx` - UI component
- `app/src/ui/preferences/preferences.tsx` - Dialog coordination
- `app/src/ui/app.tsx` - Root component wiring

### New Files
- `app/test/unit/recent-branches-limit-test.ts` - Unit tests

## Future Enhancements

Potential improvements for future consideration:

1. Add a visual indicator in the UI showing how many total branches exist vs. how many are displayed
2. Add a "Show all branches" toggle to temporarily override the limit
3. Provide preset options (5, 10, 15, 20) in addition to manual input
4. Per-repository limits for users with different workflows across projects
