import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Alert, AlertDescription } from '../components/ui/alert';
import { ArrowLeft, Edit, Save, Trash2, Star, Smile, Meh, Frown, Heart, Tag, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase/client';

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  mood: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  tags?: { name: string }[];
}

const EntryDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [editData, setEditData] = useState({
    title: '',
    content: '',
    mood: 3,
    is_favorite: false,
    tags: ''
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

  useEffect(() => {
    if (id && user?.id) {
      fetchEntry();
    }
  }, [id, user?.id]);

  const fetchEntry = async () => {
    if (!user?.id) {
      setError('User not authenticated');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Fetch entry with tags
      const { data: entryData, error: entryError } = await supabase
        .from('journal_entries')
        .select(`
          *,
          journal_entry_tags(
            tags(
              name
            )
          )
        `)
        .eq('id', id)
        .eq('user_id', user.id)
        .single();

      if (entryError) throw entryError;

      // Transform the data to include tags
      const transformedEntry = {
        ...entryData,
        tags: entryData.journal_entry_tags?.map((jt: any) => ({ name: jt.tags.name })) || []
      };

      setEntry(transformedEntry);
      setEditData({
        title: transformedEntry.title,
        content: transformedEntry.content,
        mood: transformedEntry.mood,
        is_favorite: transformedEntry.is_favorite,
        tags: transformedEntry.tags.map((tag: any) => tag.name).join(', ')
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load entry');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user?.id) {
      setError('User not authenticated');
      return;
    }

    setSaving(true);
    setError('');

    try {
      // Update journal entry
      const { error: updateError } = await supabase
        .from('journal_entries')
        .update({
          title: editData.title || 'Untitled Entry',
          content: editData.content,
          mood: editData.mood,
          is_favorite: editData.is_favorite,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      // Update mood entry
      const { error: moodUpdateError } = await supabase
        .from('mood_entries')
        .update({
          mood_score: editData.mood,
          updated_at: new Date().toISOString()
        })
        .eq('journal_entry_id', id)
        .eq('user_id', user.id);

      if (moodUpdateError) throw moodUpdateError;

      // Handle tags update
      // First, remove existing tag associations
      await supabase
        .from('journal_entry_tags')
        .delete()
        .eq('journal_entry_id', id);

      // Add new tags if provided
      if (editData.tags.trim()) {
        const tagNames = editData.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
        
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
          await supabase
            .from('journal_entry_tags')
            .insert({
              journal_entry_id: id,
              tag_id: tagId
            });
        }
      }

      setEditMode(false);
      fetchEntry(); // Refresh the entry
    } catch (err: any) {
      setError(err.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user?.id) {
      setError('User not authenticated');
      return;
    }

    if (!confirm('Are you sure you want to delete this entry? This action cannot be undone.')) {
      return;
    }

    try {
      setSaving(true);
      
      // Delete associated records first
      await supabase.from('journal_entry_tags').delete().eq('journal_entry_id', id);
      await supabase.from('mood_entries').delete().eq('journal_entry_id', id);
      
      // Delete the journal entry
      const { error } = await supabase
        .from('journal_entries')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;

      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to delete entry');
      setSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading entry...</p>
        </div>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 dark:text-gray-400">Entry not found</p>
          <Button onClick={() => navigate('/dashboard')} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                {editMode ? (
                  <Input
                    value={editData.title}
                    onChange={(e) => setEditData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Entry title..."
                    className="text-2xl font-bold border-none p-0 h-auto"
                    disabled={saving}
                  />
                ) : (
                  <CardTitle className="text-2xl">{entry.title}</CardTitle>
                )}
                <CardDescription className="flex items-center space-x-4 mt-2">
                  <span className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>{formatDate(entry.created_at)}</span>
                  </span>
                  {entry.updated_at !== entry.created_at && (
                    <span className="text-xs">
                      (Updated: {formatDate(entry.updated_at)})
                    </span>
                  )}
                </CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                {!editMode ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditMode(true)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDelete}
                      disabled={saving}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditMode(false)}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={saving || !editData.content.trim()}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {saving ? 'Saving...' : 'Save'}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-6">
              {/* Mood and Favorite */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium">Mood:</span>
                    {editMode ? (
                      <Select
                        value={editData.mood.toString()}
                        onValueChange={(value) => setEditData(prev => ({ ...prev, mood: parseInt(value) }))}
                        disabled={saving}
                      >
                        <SelectTrigger className="w-40">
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
                    ) : (
                      <div className="flex items-center space-x-2">
                        {moodIcons[entry.mood as keyof typeof moodIcons]}
                        <span className="text-sm">{moodLabels[entry.mood as keyof typeof moodLabels]}</span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {editMode ? (
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editData.is_favorite}
                        onChange={(e) => setEditData(prev => ({ ...prev, is_favorite: e.target.checked }))}
                        disabled={saving}
                        className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                      />
                      <Star className={`h-4 w-4 ${editData.is_favorite ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                      <span className="text-sm">Favorite</span>
                    </label>
                  ) : (
                    entry.is_favorite && (
                      <div className="flex items-center space-x-1">
                        <Star className="h-4 w-4 text-yellow-500 fill-current" />
                        <span className="text-sm text-yellow-600">Favorite</span>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Tags */}
              <div>
                <Label className="text-sm font-medium">Tags</Label>
                {editMode ? (
                  <div className="relative mt-1">
                    <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="work, personal, travel (comma separated)"
                      value={editData.tags}
                      onChange={(e) => setEditData(prev => ({ ...prev, tags: e.target.value }))}
                      disabled={saving}
                      className="pl-10"
                    />
                  </div>
                ) : (
                  <div className="mt-1">
                    {entry.tags && entry.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {entry.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-500">No tags</span>
                    )}
                  </div>
                )}
              </div>

              {/* Content */}
              <div>
                <Label className="text-sm font-medium">Content</Label>
                {editMode ? (
                  <Textarea
                    value={editData.content}
                    onChange={(e) => setEditData(prev => ({ ...prev, content: e.target.value }))}
                    className="min-h-[300px] mt-1"
                    disabled={saving}
                    required
                  />
                ) : (
                  <div className="mt-1 prose prose-sm max-w-none dark:prose-invert">
                    <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                      {entry.content}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EntryDetail;