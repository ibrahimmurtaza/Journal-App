import { Router } from 'express';
import type { Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser);

// GET /api/summary/weekly - Generate weekly summary
router.get('/weekly', async (req: Request, res: Response) => {
  try {
    const { week_start } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Calculate week dates
    let startDate: string;
    let endDate: string;
    
    if (week_start) {
      startDate = week_start as string;
      const start = new Date(startDate);
      const end = new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
      endDate = end.toISOString().split('T')[0];
    } else {
      // Default to current week (Monday to Sunday)
      const now = new Date();
      const dayOfWeek = now.getDay();
      const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(now.getTime() + mondayOffset * 24 * 60 * 60 * 1000);
      const sunday = new Date(monday.getTime() + 6 * 24 * 60 * 60 * 1000);
      
      startDate = monday.toISOString().split('T')[0];
      endDate = sunday.toISOString().split('T')[0];
    }

    // Fetch journal entries for the week
    const { data: entries, error: entriesError } = await supabase
      .from('journal_entries')
      .select(`
        id,
        title,
        content,
        created_at,
        mood_entries(
          mood,
          mood_score
        ),
        journal_entry_tags(
          tags(
            name
          )
        )
      `)
      .eq('user_id', userId)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: true }) as {
        data: Array<{
          id: string;
          title: string;
          content: string;
          created_at: string;
          mood_entries: Array<{ mood: string; mood_score: number }>;
          journal_entry_tags: Array<{ tags: { name: string } }>;
        }> | null;
        error: any;
      };

    if (entriesError) {
      console.error('Error fetching weekly entries:', entriesError);
      return res.status(500).json({ error: 'Failed to fetch weekly entries' });
    }

    // Calculate statistics
    const totalEntries = entries?.length || 0;
    const moods = entries?.flatMap(entry => entry.mood_entries) || [];
    const averageMood = moods.length > 0 
      ? moods.reduce((sum, mood) => sum + mood.mood_score, 0) / moods.length 
      : 0;
    
    // Find most common mood
    const moodCounts: { [mood: string]: number } = {};
    moods.forEach(mood => {
      moodCounts[mood.mood] = (moodCounts[mood.mood] || 0) + 1;
    });
    const mostCommonMood = Object.entries(moodCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'neutral';

    // Calculate total word count
    const wordCount = entries?.reduce((total, entry) => {
      const words = (entry.title + ' ' + entry.content).split(/\s+/).filter(word => word.length > 0);
      return total + words.length;
    }, 0) || 0;

    // Extract themes (tags)
    const allTags = entries?.flatMap(entry => 
      entry.journal_entry_tags.map(jt => jt.tags.name)
    ) || [];
    const tagCounts: { [tag: string]: number } = {};
    allTags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
    const themes = Object.entries(tagCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([tag]) => tag);

    // Generate highlights based on data
    const highlights: string[] = [];
    if (totalEntries >= 5) {
      highlights.push('You maintained excellent consistency with daily journaling this week.');
    } else if (totalEntries >= 3) {
      highlights.push('You had a good week of journaling with regular entries.');
    } else if (totalEntries > 0) {
      highlights.push('You made some progress with journaling this week.');
    }

    if (averageMood >= 4) {
      highlights.push('Your mood was consistently positive throughout the week.');
    } else if (averageMood >= 3) {
      highlights.push('You maintained a balanced emotional state this week.');
    }

    if (themes.length > 0) {
      highlights.push(`Your main focus areas were: ${themes.slice(0, 3).join(', ')}.`);
    }

    // Simple AI insights based on patterns
    let aiInsights = 'This week provided valuable insights into your thoughts and emotions. ';
    if (averageMood >= 4) {
      aiInsights += 'Your positive mindset and consistent journaling suggest strong emotional well-being. ';
    }
    if (totalEntries >= 5) {
      aiInsights += 'Your commitment to daily reflection shows dedication to personal growth.';
    } else {
      aiInsights += 'Consider maintaining more regular journaling to deepen your self-reflection practice.';
    }
    
    const weeklySummary = {
      period: {
        start: startDate,
        end: endDate
      },
      stats: {
        total_entries: totalEntries,
        average_mood: Math.round(averageMood * 100) / 100,
        most_common_mood: mostCommonMood,
        word_count: wordCount
      },
      highlights,
      themes,
      ai_insights: aiInsights
    };
    
    res.json(weeklySummary);
  } catch (error) {
    console.error('Error generating weekly summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/summary/monthly - Generate monthly summary
router.get('/monthly', async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Calculate month dates
    const now = new Date();
    const targetYear = year ? parseInt(year as string) : now.getFullYear();
    const targetMonth = month ? parseInt(month as string) - 1 : now.getMonth();
    
    const startDate = new Date(targetYear, targetMonth, 1).toISOString().split('T')[0];
    const endDate = new Date(targetYear, targetMonth + 1, 0).toISOString().split('T')[0];
    const monthName = new Date(targetYear, targetMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    // Fetch journal entries for the month
    const { data: entries, error: entriesError } = await supabase
      .from('journal_entries')
      .select(`
        id,
        title,
        content,
        created_at,
        mood_entries(
          mood,
          mood_score
        ),
        journal_entry_tags(
          tags(
            name
          )
        )
      `)
      .eq('user_id', userId)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: true }) as {
        data: Array<{
          id: string;
          title: string;
          content: string;
          created_at: string;
          mood_entries: Array<{ mood: string; mood_score: number }>;
          journal_entry_tags: Array<{ tags: { name: string } }>;
        }> | null;
        error: any;
      };

    if (entriesError) {
      console.error('Error fetching monthly entries:', entriesError);
      return res.status(500).json({ error: 'Failed to fetch monthly entries' });
    }

    // Calculate statistics
    const totalEntries = entries?.length || 0;
    const moods = entries?.flatMap(entry => entry.mood_entries) || [];
    const averageMood = moods.length > 0 
      ? moods.reduce((sum, mood) => sum + mood.mood_score, 0) / moods.length 
      : 0;

    // Calculate total word count
    const totalWords = entries?.reduce((total, entry) => {
      const words = (entry.title + ' ' + entry.content).split(/\s+/).filter(word => word.length > 0);
      return total + words.length;
    }, 0) || 0;

    // Calculate streak days
    let streakDays = 0;
    if (entries && entries.length > 0) {
      const entryDates = new Set(entries.map(entry => entry.created_at.split('T')[0]));
      const today = new Date();
      let currentDate = new Date(Math.min(today.getTime(), new Date(endDate).getTime()));
      
      while (entryDates.has(currentDate.toISOString().split('T')[0]) && currentDate >= new Date(startDate)) {
        streakDays++;
        currentDate = new Date(currentDate.getTime() - 24 * 60 * 60 * 1000);
      }
    }

    // Find most productive week
    const weeklyEntries: { [week: string]: number } = {};
    entries?.forEach(entry => {
      const date = new Date(entry.created_at);
      const weekStart = new Date(date.getTime() - (date.getDay() * 24 * 60 * 60 * 1000));
      const weekKey = `Week ${Math.ceil(date.getDate() / 7)}`;
      weeklyEntries[weekKey] = (weeklyEntries[weekKey] || 0) + 1;
    });
    const mostProductiveWeek = Object.entries(weeklyEntries)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'Week 1';

    // Analyze mood trends
    const firstHalfMoods = moods.slice(0, Math.ceil(moods.length / 2));
    const secondHalfMoods = moods.slice(Math.floor(moods.length / 2));
    
    let moodTrend: 'improving' | 'declining' | 'stable' = 'stable';
    if (firstHalfMoods.length > 0 && secondHalfMoods.length > 0) {
      const firstAvg = firstHalfMoods.reduce((sum, mood) => sum + mood.mood_score, 0) / firstHalfMoods.length;
      const secondAvg = secondHalfMoods.reduce((sum, mood) => sum + mood.mood_score, 0) / secondHalfMoods.length;
      
      if (secondAvg > firstAvg + 0.3) {
        moodTrend = 'improving';
      } else if (secondAvg < firstAvg - 0.3) {
        moodTrend = 'declining';
      }
    }

    // Find best and challenging days
    const dailyMoods: { [date: string]: number[] } = {};
    entries?.forEach(entry => {
      const date = entry.created_at.split('T')[0];
      if (!dailyMoods[date]) dailyMoods[date] = [];
      entry.mood_entries.forEach(mood => {
        dailyMoods[date].push(mood.mood_score);
      });
    });

    const dailyAverages = Object.entries(dailyMoods).map(([date, scores]) => ({
      date,
      average: scores.reduce((sum, score) => sum + score, 0) / scores.length
    }));

    const bestDay = dailyAverages.sort((a, b) => b.average - a.average)[0]?.date || startDate;
    const worstDay = dailyAverages.sort((a, b) => a.average - b.average)[0]?.date || startDate;

    // Extract top themes
    const allTags = entries?.flatMap(entry => 
      entry.journal_entry_tags.map(jt => jt.tags.name)
    ) || [];
    const tagCounts: { [tag: string]: number } = {};
    allTags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
    const topThemes = Object.entries(tagCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 4)
      .map(([tag]) => tag);

    // Generate achievements
    const achievements: string[] = [];
    if (streakDays >= 7) {
      achievements.push(`Maintained a ${streakDays}-day journaling streak`);
    }
    if (moodTrend === 'improving') {
      achievements.push('Showed consistent mood improvement throughout the month');
    }
    if (totalEntries >= 20) {
      achievements.push('Demonstrated exceptional commitment to daily reflection');
    }
    if (topThemes.length >= 3) {
      achievements.push('Explored diverse topics and themes in your entries');
    }

    // Generate AI insights
    let aiInsights = `${monthName} was a significant period in your journaling journey. `;
    if (moodTrend === 'improving') {
      aiInsights += 'Your emotional growth and positive trajectory suggest effective self-reflection practices. ';
    }
    if (totalEntries >= 15) {
      aiInsights += 'Your consistent writing habit demonstrates strong commitment to personal development.';
    }
    if (topThemes.length > 0) {
      aiInsights += ` Your focus on ${topThemes.slice(0, 2).join(' and ')} shows intentional growth in these areas.`;
    }
    
    const monthlySummary = {
      period: {
        month: targetMonth + 1,
        year: targetYear,
        name: monthName
      },
      stats: {
        total_entries: totalEntries,
        average_mood: Math.round(averageMood * 100) / 100,
        most_productive_week: mostProductiveWeek,
        total_words: totalWords,
        streak_days: streakDays
      },
      mood_trends: {
        trend: moodTrend,
        best_day: bestDay,
        challenging_period: worstDay
      },
      top_themes: topThemes,
      achievements,
      ai_insights: aiInsights
    };
    
    res.json(monthlySummary);
  } catch (error) {
    console.error('Error generating monthly summary:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;