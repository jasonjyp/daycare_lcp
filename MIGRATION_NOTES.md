# Database Migration Notes

## Changes Made

1. **Removed 'late' status from attendance** - Only 'present' and 'absent' are now valid
2. **Added UNIQUE constraint on activity names** - Prevents duplicate activities from being added
3. **Made participation_type nullable** - Only recreational activities require active/passive selection

## For Existing Databases

If you have an existing database, you may need to:

1. **Delete the database file** (`server/database.db`) and let it recreate on next startup, OR
2. **Manually update** the database:

```sql
-- Remove 'late' status (convert to 'present')
UPDATE attendance SET status = 'present' WHERE status = 'late';

-- Add UNIQUE constraint to activity names (requires table recreation)
-- This is complex, so it's easier to delete and recreate

-- Make participation_type nullable (requires table recreation)
-- This is complex, so it's easier to delete and recreate
```

**Recommended**: Delete `server/database.db` and restart the server to let it recreate with the new schema. You'll need to re-add any custom clients, but the default activities will be properly seeded.

