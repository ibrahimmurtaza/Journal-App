import { Router } from 'express';
import type { Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { authenticateUser } from '../middleware/auth';
import type { JournalEntry, MoodEntry, Tag } from '../../shared/types/database';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser);

// GET /api/journal - List user's journal entries
router.get('/', async (req: Request, res: Response) => {
  try {
    const { limit = 20, offset = 0, start_date, end_date, search } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    let query = supabase
      .from('journal_entries')
      .select(`
        *,
        mood_entries(*),
        journal_entry_tags(
          tags(*)
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false }) as any;

    // Apply date filters
    if (start_date) {
      query = query.gte('created_at', start_date as string);
    }
    if (end_date) {
      query = query.lte('created_at', end_date as string);
    }

    // Apply search filter
    if (search) {
      query = query.or(`title.ilike.%${search}%,content.ilike.%${search}%`);
    }

    // Apply pagination
    const from = parseInt(offset as string) || 0;
    const to = from + (parseInt(limit as string) || 20) - 1;
    query = query.range(from, to);

    const { data: entries, error, count } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ error: 'Failed to fetch journal entries' });
    }

    // Transform the data to include mood and tags
    const transformedEntries = entries?.map(entry => ({
      ...entry,
      mood: entry.mood_entries?.[0]?.mood || null,
      mood_score: entry.mood_entries?.[0]?.mood_score || null,
      tags: entry.journal_entry_tags?.map(jet => jet.tags).filter(Boolean) || []
    })) || [];

    res.json({
      entries: transformedEntries,
      total: count || 0,
      has_more: (count || 0) > from + transformedEntries.length
    });
  } catch (error) {
    console.error('Error fetching journal entries:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/journal/:id - Get specific journal entry
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { data: entry, error } = await supabase
      .from('journal_entries')
      .select(`
        *,
        mood_entries(*),
        journal_entry_tags(
          tags(*)
        )
      `)
      .eq('id', id)
      .eq('user_id', userId)
      .single() as {
        data: {
          id: string;
          title: string;
          content: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          is_favorite: boolean;
          mood_entries: Array<{ mood: string; mood_score: number }>;
          journal_entry_tags: Array<{ tags: { id: string; name: string } }>;
        } | null;
        error: any;
      };

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({ error: 'Journal entry not found' });
      }
      console.error('Supabase error:', error);
      return res.status(500).json({ error: 'Failed to fetch journal entry' });
    }

    // Transform the data
    const transformedEntry = {
      ...entry,
      mood: entry.mood_entries?.[0]?.mood || null,
      mood_score: entry.mood_entries?.[0]?.mood_score || null,
      tags: entry.journal_entry_tags?.map(jet => jet.tags).filter(Boolean) || []
    };

    res.json(transformedEntry);
  } catch (error) {
    console.error('Error fetching journal entry:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/journal - Create new journal entry
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, content, mood, tags, is_favorite = false } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }
    
    // Validate required fields
    if (!title || !content || !mood) {
      return res.status(400).json({ error: 'Title, content, and mood are required' });
    }
    
    // Validate mood
    const validMoods = ['happy', 'neutral', 'sad', 'frustrated', 'excited', 'anxious'];
    if (!validMoods.includes(mood)) {
      return res.status(400).json({ error: 'Invalid mood value' });
    }

    // Calculate mood score
    const moodScores = {
      'excited': 5,
      'happy': 4,
      'neutral': 3,
      'sad': 2,
      'frustrated': 1,
      'anxious': 1
    };
    const moodScore = moodScores[mood as keyof typeof moodScores];
    
    // Create journal entry
    const { data: newEntry, error: entryError } = await (supabase as any)
      .from('journal_entries')
      .insert({
        user_id: userId,
        title,
        content,
        is_favorite
      })
      .select()
      .single();

    if (entryError) {
      console.error('Error creating journal entry:', entryError);
      return res.status(500).json({ error: 'Failed to create journal entry' });
    }

    // Create mood entry
    const { error: moodError } = await (supabase as any)
      .from('mood_entries')
      .insert({
        user_id: userId,
        journal_entry_id: newEntry.id,
        mood,
        mood_score: moodScore
      });

    if (moodError) {
      console.error('Error creating mood entry:', moodError);
      // Don't fail the request, just log the error
    }

    // Handle tags if provided
    if (tags && Array.isArray(tags) && tags.length > 0) {
      for (const tagName of tags) {
        if (typeof tagName === 'string' && tagName.trim()) {
          // Find or create tag
          let { data: existingTag } = await supabase
            .from('tags')
            .select('id')
            .eq('user_id', userId)
            .eq('name', tagName.trim())
            .single() as { data: { id: string } | null; error: any };

          let tagId;
          if (!existingTag) {
            const { data: newTag, error: tagError } = await (supabase as any)
              .from('tags')
              .insert({
                user_id: userId,
                name: tagName.trim()
              })
              .select('id')
              .single() as { data: { id: string } | null; error: any };

            if (tagError) {
              console.error('Error creating tag:', tagError);
              continue;
            }
            tagId = newTag.id;
          } else {
            tagId = existingTag.id;
          }

          // Link tag to journal entry
          await (supabase as any)
            .from('journal_entry_tags')
            .insert({
              journal_entry_id: newEntry.id,
              tag_id: tagId
            });
        }
      }
    }

    // Return the created entry with mood and tags
    const response = {
      ...newEntry,
      mood,
      mood_score: moodScore,
      tags: tags || []
    };
    
    res.status(201).json(response);
  } catch (error) {
    console.error('Error creating journal entry:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/journal/:id - Update journal entry
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, content, mood, tags, is_favorite } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }
    
    // Validate mood if provided
    if (mood) {
      const validMoods = ['happy', 'neutral', 'sad', 'frustrated', 'excited', 'anxious'];
      if (!validMoods.includes(mood)) {
        return res.status(400).json({ error: 'Invalid mood value' });
      }
    }

    // Check if entry exists and belongs to user
    const { data: existingEntry, error: fetchError } = await supabase
      .from('journal_entries')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingEntry) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    // Prepare update data
    const updateData: {
      title?: string;
      content?: string;
      is_favorite?: boolean;
      updated_at: string;
    } = {
      updated_at: new Date().toISOString()
    };
    if (title !== undefined) updateData.title = title;
    if (content !== undefined) updateData.content = content;
    if (is_favorite !== undefined) updateData.is_favorite = is_favorite;
    
    // Update journal entry
    const { data: updatedEntry, error: updateError } = await (supabase as any)
      .from('journal_entries')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single() as {
        data: {
          id: string;
          title: string;
          content: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          is_favorite: boolean;
        } | null;
        error: any;
      };

    if (updateError) {
      console.error('Error updating journal entry:', updateError);
      return res.status(500).json({ error: 'Failed to update journal entry' });
    }

    // Update mood if provided
    if (mood) {
      const moodScores = {
        'excited': 5,
        'happy': 4,
        'neutral': 3,
        'sad': 2,
        'frustrated': 1,
        'anxious': 1
      };
      const moodScore = moodScores[mood as keyof typeof moodScores];

      // Update or create mood entry
      const { error: moodError } = await (supabase as any)
        .from('mood_entries')
        .upsert({
          user_id: userId,
          journal_entry_id: id,
          mood,
          mood_score: moodScore
        }, {
          onConflict: 'journal_entry_id'
        });

      if (moodError) {
        console.error('Error updating mood entry:', moodError);
      }
    }

    // Update tags if provided
    if (tags !== undefined && Array.isArray(tags)) {
      // Remove existing tag associations
      await (supabase as any)
        .from('journal_entry_tags')
        .delete()
        .eq('journal_entry_id', id);

      // Add new tag associations
      if (tags.length > 0) {
        for (const tagName of tags) {
          if (typeof tagName === 'string' && tagName.trim()) {
            // Find or create tag
            let { data: existingTag } = await supabase
              .from('tags')
              .select('id')
              .eq('user_id', userId)
              .eq('name', tagName.trim())
              .single() as { data: { id: string } | null; error: any };

            let tagId;
            if (!existingTag) {
              const { data: newTag, error: tagError } = await (supabase as any)
                .from('tags')
                .insert({
                  user_id: userId,
                  name: tagName.trim()
                })
                .select('id')
                .single();

              if (tagError) {
                console.error('Error creating tag:', tagError);
                continue;
              }
              tagId = newTag.id;
            } else {
              tagId = existingTag.id;
            }

            // Link tag to journal entry
            await (supabase as any)
              .from('journal_entry_tags')
              .insert({
                journal_entry_id: id,
                tag_id: tagId
              });
          }
        }
      }
    }

    // Fetch the complete updated entry
    const { data: completeEntry, error: fetchCompleteError } = await supabase
      .from('journal_entries')
      .select(`
        *,
        mood_entries(*),
        journal_entry_tags(
          tags(*)
        )
      `)
      .eq('id', id)
      .eq('user_id', userId)
      .single() as {
        data: {
          id: string;
          title: string;
          content: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          is_favorite: boolean;
          mood_entries: Array<{ mood: string; mood_score: number }>;
          journal_entry_tags: Array<{ tags: { id: string; name: string } }>;
        } | null;
        error: any;
      };

    if (fetchCompleteError) {
      console.error('Error fetching updated entry:', fetchCompleteError);
      return res.status(500).json({ error: 'Failed to fetch updated entry' });
    }

    // Transform the data
    const response = {
      ...completeEntry,
      mood: completeEntry.mood_entries?.[0]?.mood || null,
      mood_score: completeEntry.mood_entries?.[0]?.mood_score || null,
      tags: completeEntry.journal_entry_tags?.map(jet => jet.tags).filter(Boolean) || []
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error updating journal entry:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/journal/:id - Delete journal entry
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Check if entry exists and belongs to user
    const { data: existingEntry, error: fetchError } = await supabase
      .from('journal_entries')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (fetchError || !existingEntry) {
      return res.status(404).json({ error: 'Journal entry not found' });
    }

    // Delete associated records first (due to foreign key constraints)
    // Delete mood entries
    await (supabase
      .from('mood_entries')
      .delete()
      .eq('journal_entry_id', id) as any);

    // Delete tag associations
    await (supabase
      .from('journal_entry_tags')
      .delete()
      .eq('journal_entry_id', id) as any);

    // Delete the journal entry
    const { error: deleteError } = await (supabase
      .from('journal_entries')
      .delete()
      .eq('id', id)
      .eq('user_id', userId) as any);

    if (deleteError) {
      console.error('Error deleting journal entry:', deleteError);
      return res.status(500).json({ error: 'Failed to delete journal entry' });
    }
    
    res.json({
      success: true,
      message: 'Journal entry deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting journal entry:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;