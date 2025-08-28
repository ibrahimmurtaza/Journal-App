import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ArrowLeft, TrendingUp, Calendar, BarChart3, PieChart, Smile, Meh, Frown, Heart, Star } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { supabase } from '../lib/supabase';

interface MoodData {
  date: string;
  mood: number;
  count: number;
}

interface MoodStats {
  averageMood: number;
  totalEntries: number;
  moodDistribution: { mood: number; count: number; percentage: number }[];
  weeklyTrend: { week: string; averageMood: number }[];
  monthlyData: { month: string; averageMood: number; entryCount: number }[];
}

const Analytics: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState('30'); // days
  const [moodStats, setMoodStats] = useState<MoodStats | null>(null);
  const [moodData, setMoodData] = useState<MoodData[]>([]);

  const moodIcons = {
    1: <Frown className="h-5 w-5 text-red-500" />,
    2: <Meh className="h-5 w-5 text-orange-500" />,
    3: <Smile className="h-5 w-5 text-yellow-500" />,
    4: <Smile className="h-5 w-5 text-green-500" />,
    5: <Heart className="h-5 w-5 text-pink-500" />
  };

  const moodLabels = {
    1: 'Very Bad',
    2: 'Bad',
    3: 'Neutral',
    4: 'Good',
    5: 'Excellent'
  };

  const moodColors = {
    1: '#ef4444', // red-500
    2: '#f97316', // orange-500
    3: '#eab308', // yellow-500
    4: '#22c55e', // green-500
    5: '#ec4899'  // pink-500
  };



  useEffect(() => {
    if (!authLoading && user?.id) {
      fetchAnalytics();
    }
  }, [timeRange, user?.id, authLoading]);

  useEffect(() => {
    // Reset loading state when user changes
    if (!authLoading && !user) {
      setLoading(false);
    }
  }, [authLoading, user]);

  const fetchAnalytics = async () => {
    if (!user?.id) {
      console.warn('No user ID available for analytics');
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      setError(null);
      
      const days = parseInt(timeRange);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      // Fetch mood entries for the selected time range
      const { data: moodEntries, error: moodError } = await supabase
        .from('mood_entries')
        .select('mood_score, created_at')
        .eq('user_id', user.id)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

      if (moodError) {
        console.error('Mood entries error:', moodError);
        throw moodError;
      }

      // Fetch journal entries for additional stats
      const { data: journalEntries, error: journalError } = await supabase
        .from('journal_entries')
        .select('mood, created_at, is_favorite')
        .eq('user_id', user.id)
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

      if (journalError) {
        console.error('Journal entries error:', journalError);
        throw journalError;
      }

      // Process the data
      const processedData = processMoodData(moodEntries || [], journalEntries || []);
      setMoodStats(processedData.stats);
      setMoodData(processedData.dailyData);
    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError('Failed to load analytics data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const processMoodData = (moodEntries: any[], journalEntries: any[]) => {
    // Combine mood data from both sources
    const allMoodData = [
      ...moodEntries.map(entry => ({
        mood: entry.mood_score,
        date: entry.created_at
      })),
      ...journalEntries.map(entry => ({
        mood: entry.mood,
        date: entry.created_at
      }))
    ];

    // Calculate daily averages
    const dailyMoods: { [key: string]: number[] } = {};
    allMoodData.forEach(entry => {
      const date = new Date(entry.date).toISOString().split('T')[0];
      if (!dailyMoods[date]) {
        dailyMoods[date] = [];
      }
      dailyMoods[date].push(entry.mood);
    });

    const dailyData: MoodData[] = Object.entries(dailyMoods).map(([date, moods]) => ({
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      mood: moods.reduce((sum, mood) => sum + mood, 0) / moods.length,
      count: moods.length
    }));

    // Calculate mood distribution
    const moodCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    allMoodData.forEach(entry => {
      moodCounts[entry.mood as keyof typeof moodCounts]++;
    });

    const totalMoods = allMoodData.length;
    const moodDistribution = Object.entries(moodCounts).map(([mood, count]) => ({
      mood: parseInt(mood),
      count,
      percentage: totalMoods > 0 ? (count / totalMoods) * 100 : 0
    }));

    // Calculate average mood
    const averageMood = totalMoods > 0 
      ? allMoodData.reduce((sum, entry) => sum + entry.mood, 0) / totalMoods 
      : 0;

    // Calculate weekly trends
    const weeklyData: { [key: string]: number[] } = {};
    allMoodData.forEach(entry => {
      const date = new Date(entry.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!weeklyData[weekKey]) {
        weeklyData[weekKey] = [];
      }
      weeklyData[weekKey].push(entry.mood);
    });

    const weeklyTrend = Object.entries(weeklyData).map(([week, moods]) => ({
      week: new Date(week).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      averageMood: moods.reduce((sum, mood) => sum + mood, 0) / moods.length
    }));

    // Calculate monthly data
    const monthlyData: { [key: string]: { moods: number[], entries: number } } = {};
    allMoodData.forEach(entry => {
      const date = new Date(entry.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { moods: [], entries: 0 };
      }
      monthlyData[monthKey].moods.push(entry.mood);
      monthlyData[monthKey].entries++;
    });

    const monthlyStats = Object.entries(monthlyData).map(([month, data]) => {
      const [year, monthIndex] = month.split('-');
      const monthName = new Date(parseInt(year), parseInt(monthIndex)).toLocaleDateString('en-US', { month: 'short' });
      
      return {
        month: monthName,
        averageMood: data.moods.reduce((sum, mood) => sum + mood, 0) / data.moods.length,
        entryCount: data.entries
      };
    });

    return {
      stats: {
        averageMood,
        totalEntries: journalEntries.length,
        moodDistribution,
        weeklyTrend,
        monthlyData: monthlyStats
      },
      dailyData
    };
  };

  const getMoodEmoji = (mood: number) => {
    if (mood >= 4.5) return '😄';
    if (mood >= 3.5) return '😊';
    if (mood >= 2.5) return '😐';
    if (mood >= 1.5) return '😔';
    return '😢';
  };

  const getMoodDescription = (mood: number) => {
    if (mood >= 4.5) return 'Excellent';
    if (mood >= 3.5) return 'Good';
    if (mood >= 2.5) return 'Neutral';
    if (mood >= 1.5) return 'Bad';
    return 'Very Bad';
  };

  // Show loading state while authenticating
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show error state if user is not authenticated
  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please log in to view analytics.</p>
          <Button onClick={() => navigate('/login')}>
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Dashboard
              </Button>
              <TrendingUp className="h-6 w-6 text-blue-600" />
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Analytics</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 3 months</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error State */}
        {error && (
          <Card className="mb-8 border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                <span>{error}</span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={fetchAnalytics}
                  className="ml-auto"
                >
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Mood</CardTitle>
              <div className="text-2xl">{getMoodEmoji(moodStats?.averageMood || 0)}</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {moodStats?.averageMood.toFixed(1) || '0.0'}/5
              </div>
              <p className="text-xs text-muted-foreground">
                {getMoodDescription(moodStats?.averageMood || 0)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{moodStats?.totalEntries || 0}</div>
              <p className="text-xs text-muted-foreground">
                Journal entries in the last {timeRange} days
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Most Common Mood</CardTitle>
              <PieChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {moodStats?.moodDistribution && (
                <>
                  <div className="text-2xl font-bold flex items-center space-x-2">
                    {(() => {
                      const mostCommon = moodStats.moodDistribution.reduce((prev, current) => 
                        prev.count > current.count ? prev : current
                      );
                      return (
                        <>
                          {moodIcons[mostCommon.mood as keyof typeof moodIcons]}
                          <span>{moodLabels[mostCommon.mood as keyof typeof moodLabels]}</span>
                        </>
                      );
                    })()} 
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {moodStats.moodDistribution.reduce((prev, current) => 
                      prev.count > current.count ? prev : current
                    ).percentage.toFixed(1)}% of entries
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Mood Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Mood Trend</CardTitle>
              <CardDescription>
                Daily mood averages over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={moodData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[1, 5]} />
                    <Tooltip 
                      formatter={(value: number) => [value.toFixed(1), 'Mood']}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="mood" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Mood Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Mood Distribution</CardTitle>
              <CardDescription>
                Breakdown of your mood entries
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={moodStats?.moodDistribution.filter(item => item.count > 0)}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="count"
                      label={({ mood, percentage }) => `${moodLabels[mood as keyof typeof moodLabels]} (${percentage.toFixed(1)}%)`}
                    >
                      {moodStats?.moodDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={moodColors[entry.mood as keyof typeof moodColors]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number, name) => [value, 'Entries']}
                    />
                    <Legend />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Trend */}
        {moodStats?.weeklyTrend && moodStats.weeklyTrend.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Weekly Mood Trend</CardTitle>
              <CardDescription>
                Average mood by week
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={moodStats.weeklyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis domain={[1, 5]} />
                    <Tooltip 
                      formatter={(value: number) => [value.toFixed(1), 'Average Mood']}
                      labelFormatter={(label) => `Week of ${label}`}
                    />
                    <Bar dataKey="averageMood" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Insights */}
        <Card>
          <CardHeader>
            <CardTitle>Insights</CardTitle>
            <CardDescription>
              Key observations from your journal data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {moodStats && (
                <>
                  <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100">
                      Mood Summary
                    </h4>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                      Your average mood over the last {timeRange} days is {moodStats.averageMood.toFixed(1)}/5, 
                      which is considered {getMoodDescription(moodStats.averageMood)}.
                    </p>
                  </div>
                  
                  {moodStats.totalEntries > 0 && (
                    <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <h4 className="font-medium text-green-900 dark:text-green-100">
                        Journaling Consistency
                      </h4>
                      <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                        You've created {moodStats.totalEntries} journal entries in the last {timeRange} days. 
                        That's an average of {(moodStats.totalEntries / parseInt(timeRange)).toFixed(1)} entries per day!
                      </p>
                    </div>
                  )}
                  
                  {moodStats.moodDistribution.length > 0 && (
                    <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                      <h4 className="font-medium text-purple-900 dark:text-purple-100">
                        Mood Pattern
                      </h4>
                      <p className="text-sm text-purple-700 dark:text-purple-300 mt-1">
                        Your most frequent mood is {moodLabels[moodStats.moodDistribution.reduce((prev, current) => 
                          prev.count > current.count ? prev : current
                        ).mood as keyof typeof moodLabels].toLowerCase()}, 
                        appearing in {moodStats.moodDistribution.reduce((prev, current) => 
                          prev.count > current.count ? prev : current
                        ).percentage.toFixed(1)}% of your entries.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Analytics;