import { Router } from 'express';
import type { Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { authenticateUser } from '../middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateUser);

// GET /api/analytics/mood-trends - Get mood trend data
router.get('/mood-trends', async (req: Request, res: Response) => {
  try {
    const { period = 'month', start_date, end_date } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Calculate date range based on period
    let startDate: string;
    let endDate: string = new Date().toISOString().split('T')[0];

    if (start_date && end_date) {
      startDate = start_date as string;
      endDate = end_date as string;
    } else {
      const now = new Date();
      switch (period) {
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      }
    }

    // Fetch mood data with aggregation
    const { data: moodData, error } = await supabase
      .from('mood_entries')
      .select('mood_score, created_at')
      .eq('user_id', userId)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: true }) as {
        data: Array<{ mood_score: number; created_at: string }> | null;
        error: any;
      };

    if (error) {
      console.error('Error fetching mood trends:', error);
      return res.status(500).json({ error: 'Failed to fetch mood trends' });
    }

    // Group data by date and calculate averages
    const dailyData: { [key: string]: { scores: number[], count: number } } = {};
    
    moodData?.forEach(entry => {
      const date = entry.created_at.split('T')[0];
      if (!dailyData[date]) {
        dailyData[date] = { scores: [], count: 0 };
      }
      dailyData[date].scores.push(entry.mood_score);
      dailyData[date].count++;
    });

    // Calculate daily averages
    const trendData = Object.entries(dailyData).map(([date, data]) => ({
      date,
      mood_score: data.scores.reduce((sum, score) => sum + score, 0) / data.scores.length,
      entry_count: data.count
    })).sort((a, b) => a.date.localeCompare(b.date));

    // Calculate overall average and trend direction
    const allScores = Object.values(dailyData).flatMap(data => data.scores);
    const averageMood = allScores.length > 0 
      ? allScores.reduce((sum, score) => sum + score, 0) / allScores.length 
      : 0;

    // Determine trend direction
    let trendDirection: 'improving' | 'declining' | 'stable' = 'stable';
    if (trendData.length >= 2) {
      const firstHalf = trendData.slice(0, Math.ceil(trendData.length / 2));
      const secondHalf = trendData.slice(Math.floor(trendData.length / 2));
      
      const firstAvg = firstHalf.reduce((sum, d) => sum + d.mood_score, 0) / firstHalf.length;
      const secondAvg = secondHalf.reduce((sum, d) => sum + d.mood_score, 0) / secondHalf.length;
      
      if (secondAvg > firstAvg + 0.2) {
        trendDirection = 'improving';
      } else if (secondAvg < firstAvg - 0.2) {
        trendDirection = 'declining';
      }
    }
    
    const response = {
      data: trendData,
      average_mood: Math.round(averageMood * 100) / 100,
      trend_direction: trendDirection
    };
    
    res.json(response);
  } catch (error) {
    console.error('Error fetching mood trends:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/productivity - Get productivity metrics
router.get('/productivity', async (req: Request, res: Response) => {
  try {
    const { period = 'month' } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Calculate date range
    const now = new Date();
    let startDate: string;
    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    }
    const endDate = now.toISOString().split('T')[0];

    // Fetch journal entries for the period
    const { data: entries, error } = await supabase
      .from('journal_entries')
      .select('id, title, content, created_at')
      .eq('user_id', userId)
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .order('created_at', { ascending: true }) as {
        data: Array<{ id: string; title: string; content: string; created_at: string }> | null;
        error: any;
      };

    if (error) {
      console.error('Error fetching productivity metrics:', error);
      return res.status(500).json({ error: 'Failed to fetch productivity metrics' });
    }

    // Calculate metrics
    const totalEntries = entries?.length || 0;
    const daysDiff = Math.max(1, Math.ceil((now.getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)));
    const entriesPerDay = totalEntries / daysDiff;

    // Calculate average words per entry
    const totalWords = entries?.reduce((sum, entry) => {
      const wordCount = (entry.title + ' ' + entry.content).split(/\s+/).filter(word => word.length > 0).length;
      return sum + wordCount;
    }, 0) || 0;
    const wordsPerEntry = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0;

    // Calculate current streak
    let streakDays = 0;
    if (entries && entries.length > 0) {
      const today = new Date();
      let currentDate = new Date(today);
      const entryDates = new Set(entries.map(entry => entry.created_at.split('T')[0]));
      
      // Check if there's an entry today or yesterday to start counting
      const todayStr = today.toISOString().split('T')[0];
      const yesterdayStr = new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      if (entryDates.has(todayStr)) {
        currentDate = today;
      } else if (entryDates.has(yesterdayStr)) {
        currentDate = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      } else {
        streakDays = 0;
      }
      
      if (streakDays === 0 && (entryDates.has(todayStr) || entryDates.has(yesterdayStr))) {
        while (entryDates.has(currentDate.toISOString().split('T')[0])) {
          streakDays++;
          currentDate = new Date(currentDate.getTime() - 24 * 60 * 60 * 1000);
        }
      }
    }

    // Find most productive time (hour of day)
    const hourCounts: { [hour: number]: number } = {};
    entries?.forEach(entry => {
      const hour = new Date(entry.created_at).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });
    
    const mostProductiveHour = Object.entries(hourCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || '12';
    const mostProductiveTime = `${mostProductiveHour.padStart(2, '0')}:00`;

    // Calculate weekly pattern
    const weeklyPattern = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      .map((day, index) => {
        const dayEntries = entries?.filter(entry => 
          new Date(entry.created_at).getDay() === index
        ).length || 0;
        return { day, entries: dayEntries };
      });
    
    const productivityData = {
      entries_per_day: Math.round(entriesPerDay * 100) / 100,
      words_per_entry: wordsPerEntry,
      streak_days: streakDays,
      most_productive_time: mostProductiveTime,
      weekly_pattern: weeklyPattern
    };
    
    res.json(productivityData);
  } catch (error) {
    console.error('Error fetching productivity metrics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/tags - Get tag usage statistics
router.get('/tags', async (req: Request, res: Response) => {
  try {
    const { limit = 10 } = req.query;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Fetch tag usage data with counts
    const { data: tagData, error } = await supabase
      .from('journal_entry_tags')
      .select(`
        tags(id, name),
        journal_entries!inner(user_id)
      `)
      .eq('journal_entries.user_id', userId) as {
        data: Array<{ tags: { id: string; name: string }; journal_entries: { user_id: string } }> | null;
        error: any;
      };

    if (error) {
      console.error('Error fetching tag usage:', error);
      return res.status(500).json({ error: 'Failed to fetch tag usage' });
    }

    // Count tag occurrences
    const tagCounts: { [tagName: string]: number } = {};
    tagData?.forEach(entry => {
      const tagName = entry.tags.name;
      tagCounts[tagName] = (tagCounts[tagName] || 0) + 1;
    });

    // Calculate total for percentages
    const totalUsage = Object.values(tagCounts).reduce((sum, count) => sum + count, 0);

    // Sort and format the data
    const tagUsageData = Object.entries(tagCounts)
      .map(([tag, count]) => ({
        tag,
        count,
        percentage: totalUsage > 0 ? Math.round((count / totalUsage) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, parseInt(limit as string));
    
    res.json(tagUsageData);
  } catch (error) {
    console.error('Error fetching tag usage:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/analytics/overview - Get analytics overview
router.get('/overview', async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Get current month dates
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const monthEnd = now.toISOString().split('T')[0];

    // Fetch total entries
    const { count: totalEntries, error: entriesError } = await supabase
      .from('journal_entries')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (entriesError) {
      console.error('Error fetching total entries:', entriesError);
      return res.status(500).json({ error: 'Failed to fetch analytics overview' });
    }

    // Fetch entries this month
    const { count: entriesThisMonth, error: monthError } = await supabase
      .from('journal_entries')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', monthStart)
      .lte('created_at', monthEnd);

    if (monthError) {
      console.error('Error fetching monthly entries:', monthError);
      return res.status(500).json({ error: 'Failed to fetch analytics overview' });
    }

    // Fetch recent entries for streak calculation
    const { data: recentEntries, error: recentError } = await supabase
      .from('journal_entries')
      .select('created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100) as {
        data: Array<{ created_at: string }> | null;
        error: any;
      }; // Get enough entries to calculate streak

    if (recentError) {
      console.error('Error fetching recent entries:', recentError);
      return res.status(500).json({ error: 'Failed to fetch analytics overview' });
    }

    // Calculate current streak
    let currentStreak = 0;
    if (recentEntries && recentEntries.length > 0) {
      const today = new Date();
      const entryDates = new Set(recentEntries.map(entry => entry.created_at.split('T')[0]));
      
      const todayStr = today.toISOString().split('T')[0];
      const yesterdayStr = new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      
      let currentDate = new Date(today);
      if (entryDates.has(todayStr)) {
        currentDate = today;
      } else if (entryDates.has(yesterdayStr)) {
        currentDate = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      } else {
        currentStreak = 0;
      }
      
      if (currentStreak === 0 && (entryDates.has(todayStr) || entryDates.has(yesterdayStr))) {
        while (entryDates.has(currentDate.toISOString().split('T')[0])) {
          currentStreak++;
          currentDate = new Date(currentDate.getTime() - 24 * 60 * 60 * 1000);
        }
      }
    }

    // Fetch average mood
    const { data: moodData, error: moodError } = await supabase
      .from('mood_entries')
      .select('mood_score')
      .eq('user_id', userId) as {
        data: Array<{ mood_score: number }> | null;
        error: any;
      };

    if (moodError) {
      console.error('Error fetching mood data:', moodError);
      return res.status(500).json({ error: 'Failed to fetch analytics overview' });
    }

    const averageMood = moodData && moodData.length > 0
      ? moodData.reduce((sum, entry) => sum + entry.mood_score, 0) / moodData.length
      : 0;

    // Fetch most used tag
    const { data: tagData, error: tagError } = await supabase
      .from('journal_entry_tags')
      .select(`
        tags(name),
        journal_entries!inner(user_id)
      `)
      .eq('journal_entries.user_id', userId) as {
        data: Array<{ tags: { name: string }; journal_entries: { user_id: string } }> | null;
        error: any;
      };

    if (tagError) {
      console.error('Error fetching tag data:', tagError);
      return res.status(500).json({ error: 'Failed to fetch analytics overview' });
    }

    let mostUsedTag = 'None';
    if (tagData && tagData.length > 0) {
      const tagCounts: { [tagName: string]: number } = {};
      tagData.forEach(entry => {
        const tagName = entry.tags.name;
        tagCounts[tagName] = (tagCounts[tagName] || 0) + 1;
      });
      
      const sortedTags = Object.entries(tagCounts).sort(([,a], [,b]) => b - a);
      if (sortedTags.length > 0) {
        mostUsedTag = sortedTags[0][0];
      }
    }

    // Calculate mood trend (simple comparison of recent vs older entries)
    let moodTrend: 'improving' | 'declining' | 'stable' = 'stable';
    if (moodData && moodData.length >= 4) {
      const recentMoods = moodData.slice(-Math.ceil(moodData.length / 2));
      const olderMoods = moodData.slice(0, Math.floor(moodData.length / 2));
      
      const recentAvg = recentMoods.reduce((sum, entry) => sum + entry.mood_score, 0) / recentMoods.length;
      const olderAvg = olderMoods.reduce((sum, entry) => sum + entry.mood_score, 0) / olderMoods.length;
      
      if (recentAvg > olderAvg + 0.2) {
        moodTrend = 'improving';
      } else if (recentAvg < olderAvg - 0.2) {
        moodTrend = 'declining';
      }
    }

    // Calculate productivity score (based on consistency and engagement)
    let productivityScore = 0;
    if (totalEntries && totalEntries > 0) {
      const streakScore = Math.min(currentStreak * 10, 40); // Max 40 points for streak
      const volumeScore = Math.min((totalEntries || 0) * 2, 30); // Max 30 points for volume
      const consistencyScore = Math.min((entriesThisMonth || 0) * 3, 30); // Max 30 points for monthly consistency
      productivityScore = Math.round(streakScore + volumeScore + consistencyScore);
    }
    
    const overviewData = {
      total_entries: totalEntries || 0,
      current_streak: currentStreak,
      average_mood: Math.round(averageMood * 100) / 100,
      most_used_tag: mostUsedTag,
      entries_this_month: entriesThisMonth || 0,
      mood_trend: moodTrend,
      productivity_score: Math.min(productivityScore, 100)
    };
    
    res.json(overviewData);
  } catch (error) {
    console.error('Error fetching analytics overview:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;