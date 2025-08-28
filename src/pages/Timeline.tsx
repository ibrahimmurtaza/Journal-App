import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ArrowLeft, ArrowRight, Calendar, Plus, Smile, Meh, Frown, Heart, Star, Filter } from 'lucide-react';
import { supabase } from '../lib/supabase/client';

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: number;
  is_favorite: boolean;
  created_at: string;
  tags?: { name: string }[];
}

const Timeline: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [favoriteFilter, setFavoriteFilter] = useState(false);

  const moodIcons = {
    1: <Frown className="h-4 w-4 text-red-500" />,
    2: <Meh className="h-4 w-4 text-orange-500" />,
    3: <Smile className="h-4 w-4 text-yellow-500" />,
    4: <Smile className="h-4 w-4 text-green-500" />,
    5: <Heart className="h-4 w-4 text-pink-500" />
  };

  const moodLabels = {
    1: 'Very Bad',
    2: 'Bad',
    3: 'Neutral',
    4: 'Good',
    5: 'Excellent'
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  useEffect(() => {
    if (!user?.id) {
      return;
    }
    fetchEntries();
  }, [selectedMonth, selectedYear, moodFilter, favoriteFilter, user]);

  const fetchEntries = async () => {
    if (!user?.id) {
      console.warn('No user ID available for fetching entries');
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      
      const startDate = new Date(selectedYear, selectedMonth, 1);
      const endDate = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59);
      
      let query = supabase
        .from('journal_entries')
        .select(`
          *,
          journal_entry_tags(
            tags(
              name
            )
          )
        `)
        .eq('user_id', user.id)
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())
        .order('created_at', { ascending: false });

      if (moodFilter !== 'all') {
        query = query.eq('mood', parseInt(moodFilter));
      }

      if (favoriteFilter) {
        query = query.eq('is_favorite', true);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transform the data to include tags
      const transformedEntries = data?.map(entry => ({
        ...entry,
        tags: entry.journal_entry_tags?.map((jt: any) => ({ name: jt.tags.name })) || []
      })) || [];

      setEntries(transformedEntries);
    } catch (err) {
      console.error('Error fetching entries:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (month: number, year: number) => {
    return new Date(year, month, 1).getDay();
  };

  const getEntriesForDate = (date: number) => {
    const targetDate = new Date(selectedYear, selectedMonth, date);
    return entries.filter(entry => {
      const entryDate = new Date(entry.created_at);
      return entryDate.getDate() === date &&
             entryDate.getMonth() === selectedMonth &&
             entryDate.getFullYear() === selectedYear;
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      if (selectedMonth === 0) {
        setSelectedMonth(11);
        setSelectedYear(selectedYear - 1);
      } else {
        setSelectedMonth(selectedMonth - 1);
      }
    } else {
      if (selectedMonth === 11) {
        setSelectedMonth(0);
        setSelectedYear(selectedYear + 1);
      } else {
        setSelectedMonth(selectedMonth + 1);
      }
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
    const firstDay = getFirstDayOfMonth(selectedMonth, selectedYear);
    const days = [];

    // Empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(
        <div key={`empty-${i}`} className="h-24 border border-gray-200 dark:border-gray-700"></div>
      );
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dayEntries = getEntriesForDate(day);
      const isToday = new Date().getDate() === day &&
                     new Date().getMonth() === selectedMonth &&
                     new Date().getFullYear() === selectedYear;

      days.push(
        <div
          key={day}
          className={`h-24 border border-gray-200 dark:border-gray-700 p-1 overflow-hidden ${
            isToday ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-white dark:bg-gray-800'
          }`}
        >
          <div className={`text-sm font-medium mb-1 ${
            isToday ? 'text-blue-600 dark:text-blue-400' : 'text-gray-900 dark:text-gray-100'
          }`}>
            {day}
          </div>
          <div className="space-y-1">
            {dayEntries.slice(0, 2).map((entry) => (
              <Link
                key={entry.id}
                to={`/entry/${entry.id}`}
                className="block text-xs p-1 rounded bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <div className="flex items-center space-x-1">
                  {moodIcons[entry.mood as keyof typeof moodIcons]}
                  <span className="truncate flex-1">{entry.title}</span>
                  {entry.is_favorite && (
                    <Star className="h-3 w-3 text-yellow-500 fill-current" />
                  )}
                </div>
              </Link>
            ))}
            {dayEntries.length > 2 && (
              <div className="text-xs text-gray-500 text-center">
                +{dayEntries.length - 2} more
              </div>
            )}
          </div>
        </div>
      );
    }

    return days;
  };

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
              <Calendar className="h-6 w-6 text-blue-600" />
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Timeline</h1>
            </div>
            <Button onClick={() => navigate('/new-entry')}>
              <Plus className="h-4 w-4 mr-2" />
              New Entry
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Controls */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Calendar View</CardTitle>
              <CardDescription>
                View and manage your journal entries by date
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-center gap-4">
                {/* Month/Year Navigation */}
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateMonth('prev')}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  
                  <Select
                    value={selectedMonth.toString()}
                    onValueChange={(value) => setSelectedMonth(parseInt(value))}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map((month, index) => (
                        <SelectItem key={index} value={index.toString()}>
                          {month}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select
                    value={selectedYear.toString()}
                    onValueChange={(value) => setSelectedYear(parseInt(value))}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigateMonth('next')}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                {/* Filters */}
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-gray-500" />
                  <Select
                    value={moodFilter}
                    onValueChange={setMoodFilter}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="All moods" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All moods</SelectItem>
                      {Object.entries(moodLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          <div className="flex items-center space-x-2">
                            {moodIcons[parseInt(value) as keyof typeof moodIcons]}
                            <span>{label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={favoriteFilter}
                      onChange={(e) => setFavoriteFilter(e.target.checked)}
                      className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                    />
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span className="text-sm">Favorites only</span>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Calendar */}
        <Card>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <>
                {/* Calendar Header */}
                <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div
                      key={day}
                      className="p-3 text-center text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800"
                    >
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* Calendar Grid */}
                <div className="grid grid-cols-7">
                  {renderCalendar()}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Entry List for Mobile */}
        <div className="mt-8 lg:hidden">
          <Card>
            <CardHeader>
              <CardTitle>Entries for {months[selectedMonth]} {selectedYear}</CardTitle>
            </CardHeader>
            <CardContent>
              {entries.length === 0 ? (
                <p className="text-gray-500 text-center py-4">
                  No entries found for the selected period.
                </p>
              ) : (
                <div className="space-y-4">
                  {entries.map((entry) => (
                    <Link
                      key={entry.id}
                      to={`/entry/${entry.id}`}
                      className="block p-4 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium">{entry.title}</h4>
                          <p className="text-sm text-gray-500 mt-1">
                            {entry.content.substring(0, 100)}...
                          </p>
                          <div className="flex items-center space-x-2 mt-2">
                            {moodIcons[entry.mood as keyof typeof moodIcons]}
                            <span className="text-xs text-gray-400">
                              {formatDate(entry.created_at)}
                            </span>
                            {entry.is_favorite && (
                              <Star className="h-3 w-3 text-yellow-500 fill-current" />
                            )}
                          </div>
                          {entry.tags && entry.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {entry.tags.map((tag, index) => (
                                <span
                                  key={index}
                                  className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                >
                                  {tag.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Timeline;