export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          content: string;
          is_favorite: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          content: string;
          is_favorite?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          content?: string;
          is_favorite?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      mood_entries: {
        Row: {
          id: string;
          user_id: string;
          journal_entry_id: string;
          mood: 'happy' | 'excited' | 'neutral' | 'sad' | 'frustrated' | 'anxious';
          mood_score: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          journal_entry_id: string;
          mood: 'happy' | 'excited' | 'neutral' | 'sad' | 'frustrated' | 'anxious';
          mood_score: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          journal_entry_id?: string;
          mood?: 'happy' | 'excited' | 'neutral' | 'sad' | 'frustrated' | 'anxious';
          mood_score?: number;
          created_at?: string;
        };
      };
      tags: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          color?: string | null;
          created_at?: string;
        };
      };
      journal_entry_tags: {
        Row: {
          journal_entry_id: string;
          tag_id: string;
          created_at: string;
        };
        Insert: {
          journal_entry_id: string;
          tag_id: string;
          created_at?: string;
        };
        Update: {
          journal_entry_id?: string;
          tag_id?: string;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      mood_type: 'happy' | 'excited' | 'neutral' | 'sad' | 'frustrated' | 'anxious';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type MoodType = Database['public']['Enums']['mood_type'];
export type JournalEntry = Database['public']['Tables']['journal_entries']['Row'];
export type MoodEntry = Database['public']['Tables']['mood_entries']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Tag = Database['public']['Tables']['tags']['Row'];
export type JournalEntryTag = Database['public']['Tables']['journal_entry_tags']['Row'];