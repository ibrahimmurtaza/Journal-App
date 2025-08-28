export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string
  preferences?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface JournalEntry {
  id: string
  user_id: string
  title: string
  content: string
  mood: 'happy' | 'neutral' | 'sad' | 'frustrated' | 'excited' | 'anxious'
  entry_date: string
  created_at: string
  updated_at: string
  tags?: Tag[]
}

export interface Tag {
  id: string
  name: string
  color: string
  created_at: string
}

export interface EntryTag {
  id: string
  entry_id: string
  tag_id: string
  created_at: string
}

export interface AISummary {
  id: string
  user_id: string
  summary_content: string
  metadata: Record<string, any>
  week_ending: string
  created_at: string
}

export interface MoodTrendData {
  date: string
  mood_score: number
  entry_count: number
}

export interface WeeklySummaryResponse {
  summary: string
  mood_trend: string
  highlights: string[]
  blockers: string[]
  entry_count: number
  generated_at: string
}