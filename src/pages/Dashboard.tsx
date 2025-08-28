import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';
import { PlusCircle, Smile, Meh, Frown, Heart, Star } from 'lucide-react';
import { supabase } from '../lib/supabase/client';

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: number;
  created_at: string;
  is_favorite: boolean;
}

const Dashboard: React.FC = () => {
  const { user, signOut } = useAuth();
  const [quickEntry, setQuickEntry] = useState({ title: '', content: '', mood: 3 });
  const [recentEntries, setRecentEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

  useEffect(() => {
    fetchRecentEntries();
  }, []);

  const fetchRecentEntries = async () => {
    try {
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentEntries(data || []);
    } catch (err) {
      console.error('Error fetching entries:', err);
    }
  };

  const handleQuickEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) {
      setError('User not authenticated');
      return;
    }
    
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const { error } = await supabase
        .from('journal_entries')
        .insert({
          user_id: user.id,
          title: quickEntry.title || 'Quick Entry',
          content: quickEntry.content,
          mood: quickEntry.mood
        });

      if (error) throw error;

      setSuccess('Entry saved successfully!');
      setQuickEntry({ title: '', content: '', mood: 3 });
      fetchRecentEntries();
    } catch (err: any) {
      setError(err.message || 'Failed to save entry');
    } finally {
      setLoading(false);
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Quick Entry Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <PlusCircle className="h-5 w-5" />
                  <span>Quick Entry</span>
                </CardTitle>
                <CardDescription>
                  Capture your thoughts and mood quickly
                </CardDescription>
              </CardHeader>
              <CardContent>
                {error && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                
                {success && (
                  <Alert className="mb-4 border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400">
                    <AlertDescription>{success}</AlertDescription>
                  </Alert>
                )}
                
                <form onSubmit={handleQuickEntry} className="space-y-4">
                  <div>
                    <Label htmlFor="title">Title (Optional)</Label>
                    <Input
                      id="title"
                      placeholder="What's on your mind?"
                      value={quickEntry.title}
                      onChange={(e) => setQuickEntry(prev => ({ ...prev, title: e.target.value }))}
                      disabled={loading}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="content">Content</Label>
                    <Textarea
                      id="content"
                      placeholder="Write your thoughts here..."
                      value={quickEntry.content}
                      onChange={(e) => setQuickEntry(prev => ({ ...prev, content: e.target.value }))}
                      className="min-h-[120px]"
                      required
                      disabled={loading}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="mood">Mood</Label>
                    <Select
                      value={quickEntry.mood.toString()}
                      onValueChange={(value) => setQuickEntry(prev => ({ ...prev, mood: parseInt(value) }))}
                      disabled={loading}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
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
                  </div>
                  
                  <Button type="submit" disabled={loading || !quickEntry.content}>
                    {loading ? 'Saving...' : 'Save Entry'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Recent Entries */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Recent Entries</CardTitle>
                <CardDescription>
                  Your latest journal entries
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recentEntries.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No entries yet. Create your first entry!
                  </p>
                ) : (
                  <div className="space-y-4">
                    {recentEntries.map((entry) => (
                      <Link
                        key={entry.id}
                        to={`/entry/${entry.id}`}
                        className="block p-3 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{entry.title}</h4>
                            <p className="text-xs text-gray-500 mt-1">
                              {entry.content.substring(0, 60)}...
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
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
      </div>
    </div>
  );
};

export default Dashboard;