import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';
import { ArrowLeft, Save, Smile, Meh, Frown, Heart, Star, Tag } from 'lucide-react';
import { supabase } from '../lib/supabase/client';

const NewEntry: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [entry, setEntry] = useState({
    title: '',
    content: '',
    mood: 3,
    tags: '',
    is_favorite: false
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) {
      setError('User not authenticated');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      // Insert journal entry
      const { data: entryData, error: entryError } = await supabase
        .from('journal_entries')
        .insert({
          user_id: user.id,
          title: entry.title || 'Untitled Entry',
          content: entry.content,
          mood: entry.mood,
          is_favorite: entry.is_favorite
        })
        .select()
        .single();

      if (entryError) throw entryError;

      // Insert mood entry
      const { error: moodError } = await supabase
        .from('mood_entries')
        .insert({
          user_id: user.id,
          journal_entry_id: entryData.id,
          mood_score: entry.mood,
          notes: `Mood from journal entry: ${entry.title || 'Untitled Entry'}`
        });

      if (moodError) throw moodError;

      // Handle tags if provided
      if (entry.tags.trim()) {
        const tagNames = entry.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        
        for (const tagName of tagNames) {
          // Insert or get existing tag
          const { data: existingTag } = await supabase
            .from('tags')
            .select('id')
            .eq('user_id', user.id)
            .eq('name', tagName)
            .single();

          let tagId;
          if (existingTag) {
            tagId = existingTag.id;
          } else {
            const { data: newTag, error: tagError } = await supabase
              .from('tags')
              .insert({
                user_id: user.id,
                name: tagName
              })
              .select('id')
              .single();

            if (tagError) throw tagError;
            tagId = newTag.id;
          }

          // Link tag to journal entry
          const { error: linkError } = await supabase
            .from('journal_entry_tags')
            .insert({
              journal_entry_id: entryData.id,
              tag_id: tagId
            });

          if (linkError) throw linkError;
        }
      }

      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to save entry');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={handleCancel}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>New Journal Entry</CardTitle>
            <CardDescription>
              Capture your thoughts, feelings, and experiences
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="Give your entry a title..."
                  value={entry.title}
                  onChange={(e) => setEntry(prev => ({ ...prev, title: e.target.value }))}
                  disabled={loading}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  placeholder="Write your thoughts here... What happened today? How are you feeling? What are you grateful for?"
                  value={entry.content}
                  onChange={(e) => setEntry(prev => ({ ...prev, content: e.target.value }))}
                  className="min-h-[300px] mt-1"
                  required
                  disabled={loading}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="mood">Mood</Label>
                  <Select
                    value={entry.mood.toString()}
                    onValueChange={(value) => setEntry(prev => ({ ...prev, mood: parseInt(value) }))}
                    disabled={loading}
                  >
                    <SelectTrigger className="mt-1">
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

                <div>
                  <Label htmlFor="tags">Tags</Label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="tags"
                      placeholder="work, personal, travel (comma separated)"
                      value={entry.tags}
                      onChange={(e) => setEntry(prev => ({ ...prev, tags: e.target.value }))}
                      disabled={loading}
                      className="pl-10 mt-1"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Separate multiple tags with commas
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="favorite"
                  checked={entry.is_favorite}
                  onChange={(e) => setEntry(prev => ({ ...prev, is_favorite: e.target.checked }))}
                  disabled={loading}
                  className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                />
                <Label htmlFor="favorite" className="flex items-center space-x-2 cursor-pointer">
                  <Star className={`h-4 w-4 ${entry.is_favorite ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                  <span>Mark as favorite</span>
                </Label>
              </div>

              <div className="flex justify-end space-x-4 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading || !entry.content.trim()}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {loading ? 'Saving...' : 'Save Entry'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default NewEntry;