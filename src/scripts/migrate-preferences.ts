import { supabase } from '../lib/supabase/client';

// Migration script to add preferences column to profiles table
async function addPreferencesColumn() {
  try {
    console.log('Adding preferences column to profiles table...');
    
    // Add preferences column with default value
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{
          "theme": "system",
          "notifications": true,
          "privacy": "private",
          "defaultMood": 3
        }'::jsonb;
        
        CREATE INDEX IF NOT EXISTS idx_profiles_preferences ON profiles USING GIN (preferences);
      `
    });
    
    if (error) {
      console.error('Migration failed:', error);
    } else {
      console.log('Migration completed successfully!');
    }
  } catch (err) {
    console.error('Error running migration:', err);
  }
}

// Run the migration
addPreferencesColumn();