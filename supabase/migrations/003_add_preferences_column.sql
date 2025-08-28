-- Add preferences column to profiles table
ALTER TABLE profiles ADD COLUMN preferences JSONB DEFAULT '{
  "theme": "system",
  "notifications": true,
  "privacy": "private",
  "defaultMood": 3
}'::jsonb;

-- Create index for preferences column for better performance
CREATE INDEX idx_profiles_preferences ON profiles USING GIN (preferences);