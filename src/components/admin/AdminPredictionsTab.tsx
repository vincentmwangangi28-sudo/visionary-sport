import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { Search, Plus, CheckCircle, XCircle, Clock, Sparkles, RefreshCw, Download, Pencil, Trash2, Crown } from 'lucide-react';
import { toast } from 'sonner';
import { logAdminAction } from '@/services/adminAuditService';
import { PRIMARY_ADMIN_EMAIL, PRIMARY_ADMIN_NAME } from '@/hooks/useAdmin';


interface PredictionRow {
  id: string;
  home_team: string;
  away_team: string;
  league: string;
  match_date: string;
  prediction: string;
  confidence: number;
  reasoning: string;
  is_premium: boolean | null;
  result: string | null;
  ai_model: string | null;
}

export function AdminPredictionsTab() {
  const [predictions, setPredictions] = useState<PredictionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedLeague, setSelectedLeague] = useState<string>('all');
  
  // Add & Edit modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingRow, setEditingRow] = useState<PredictionRow | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [formData, setFormData] = useState({
    home_team: '',
    away_team: '',
    league: 'Premier League',
    match_date: new Date().toISOString().slice(0, 16),
    prediction: 'Home Win',
    confidence: 78,
    reasoning: 'Strong expected goal differential and defensive stability in recent outings.',
    is_premium: false,
  });

  const loadPredictions = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('predictions')
        .select('*')
        .order('match_date', { ascending: false })
        .limit(100);

      if (!error && data && data.length > 0) {
        setPredictions(data as PredictionRow[]);
        return;
      }

      // Sync from live server upcoming feed when DB table is empty or unavailable
      const res = await fetch('/api/football?type=upcoming', {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const json = await res.json();
        const fixtures = Array.isArray(json?.fixtures) ? json.fixtures : [];
        if (fixtures.length > 0) {
          setPredictions(
            fixtures.slice(0, 100).map((f: any) => ({
              id: String(f.id || `${f.home_team}-${f.away_team}`),
              home_team: String(f.home_team || ''),
              away_team: String(f.away_team || ''),
              league: String(f.league || 'Football'),
              match_date: String(f.match_date || new Date().toISOString()),
              prediction: String(f.predicted_outcome || f.prediction || 'Home Win'),
              confidence: Number(f.confidence_score || f.confidence || 72),
              reasoning: String(f.reasoning || 'Real-time Poisson & Elo fixture feed.'),
              is_premium: Boolean(f.is_premium),
              result: f.status === 'finished' ? (f.result || 'won') : 'pending',
              ai_model: String(f.ai_model || 'Live ESPN + Poisson Engine'),
            }))
          );
          return;
        }
      }
      setPredictions([]);
    } catch {
      setPredictions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions]);

  const handleUpdateResult = async (id: string, newResult: string) => {
    try {
      const { error } = await supabase
        .from('predictions')
        .update({ result: newResult })
        .eq('id', id);

      if (error) throw error;

      setPredictions(prev => prev.map(p => p.id === id ? { ...p, result: newResult } : p));
      toast.success(`Match result updated to ${newResult.toUpperCase()}`);
    } catch {
      // If updating fails (e.g. offline or fallback id), update locally
      setPredictions(prev => prev.map(p => p.id === id ? { ...p, result: newResult } : p));
      toast.info(`Updated locally: ${newResult.toUpperCase()}`);
    }
  };

  const handleToggleVip = async (row: PredictionRow) => {
    const nextVip = !row.is_premium;
    try {
      const { error } = await supabase
        .from('predictions')
        .update({ is_premium: nextVip })
        .eq('id', row.id);
      if (error) throw error;

      setPredictions(prev => prev.map(p => p.id === row.id ? { ...p, is_premium: nextVip } : p));
      toast.success(`${row.home_team} vs ${row.away_team} set to ${nextVip ? 'VIP Premium' : 'Free Tier'}`);
    } catch {
      setPredictions(prev => prev.map(p => p.id === row.id ? { ...p, is_premium: nextVip } : p));
      toast.info(`Updated locally to ${nextVip ? 'VIP' : 'Free'}`);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;
    setSavingEdit(true);
    try {
      const { error } = await supabase
        .from('predictions')
        .update({
          league: editingRow.league,
          prediction: editingRow.prediction,
          confidence: Number(editingRow.confidence) || 70,
          reasoning: editingRow.reasoning,
          is_premium: Boolean(editingRow.is_premium),
        })
        .eq('id', editingRow.id);
      if (error) throw error;

      setPredictions(prev => prev.map(p => p.id === editingRow.id ? editingRow : p));
      logAdminAction({
        actorName: PRIMARY_ADMIN_NAME,
        actorEmail: PRIMARY_ADMIN_EMAIL,
        category: 'predictions',
        action: 'Updated Prediction Pick',
        details: `${editingRow.home_team} vs ${editingRow.away_team}: ${editingRow.prediction} (${editingRow.confidence}%)`,
        severity: 'info',
        targetId: editingRow.id,
      });
      toast.success('Prediction updated');
      setEditingRow(null);
    } catch (err) {
      toast.error('Failed to update prediction: ' + String(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePrediction = async (row: PredictionRow) => {
    try {
      const { error } = await supabase.from('predictions').delete().eq('id', row.id);
      if (error) throw error;
      setPredictions(prev => prev.filter(p => p.id !== row.id));
      logAdminAction({
        actorName: PRIMARY_ADMIN_NAME,
        actorEmail: PRIMARY_ADMIN_EMAIL,
        category: 'predictions',
        action: 'Deleted Prediction',
        details: `Removed ${row.home_team} vs ${row.away_team} (${row.prediction})`,
        severity: 'warning',
        targetId: row.id,
      });
      toast.success('Prediction removed');
    } catch (err) {
      toast.error('Could not delete prediction: ' + String(err));
    }
  };

  const handleAddPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.home_team || !formData.away_team) {
      toast.error('Please enter both team names');
      return;
    }

    setSubmitting(true);
    try {
      const newPrediction = {
        home_team: formData.home_team,
        away_team: formData.away_team,
        league: formData.league,
        match_date: new Date(formData.match_date).toISOString(),
        prediction: formData.prediction,
        confidence: Number(formData.confidence),
        reasoning: formData.reasoning,
        is_premium: formData.is_premium,
        ai_model: 'PredictPro Analyst Engine',
        match_id: `manual_${Date.now()}`,
      };

      const { data, error } = await supabase
        .from('predictions')
        .insert(newPrediction)
        .select()
        .single();

      if (error) throw error;

      toast.success('Prediction published successfully');
      setAddModalOpen(false);
      if (data) {
        setPredictions(prev => [data as PredictionRow, ...prev]);
      } else {
        loadPredictions();
      }
    } catch (err) {
      toast.error('Failed to create prediction: ' + String(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Filter calculations
  const filtered = predictions.filter(p => {
    const matchesSearch = 
      p.home_team.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.away_team.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.league.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.prediction.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = 
      statusFilter === 'all' ||
      (statusFilter === 'pending' && (!p.result || p.result === 'pending')) ||
      (statusFilter === 'won' && p.result?.toLowerCase() === 'won') ||
      (statusFilter === 'lost' && p.result?.toLowerCase() === 'lost');

    const matchesLeague = selectedLeague === 'all' || p.league === selectedLeague;

    return matchesSearch && matchesStatus && matchesLeague;
  });

  const uniqueLeagues = Array.from(new Set(predictions.map(p => p.league))).filter(Boolean);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Prediction Engine & Fixtures Management
              </CardTitle>
              <CardDescription className="text-xs">
                Review, verify match outcomes, and publish manual predictions.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => {
                  const headers = ['ID', 'Match Date', 'League', 'Home Team', 'Away Team', 'Prediction', 'Confidence', 'VIP', 'Result', 'AI Model'];
                  const rows = filtered.map(p => [
                    `"${p.id}"`,
                    `"${p.match_date}"`,
                    `"${p.league.replace(/"/g, '""')}"`,
                    `"${p.home_team.replace(/"/g, '""')}"`,
                    `"${p.away_team.replace(/"/g, '""')}"`,
                    `"${p.prediction.replace(/"/g, '""')}"`,
                    `"${p.confidence}%"`,
                    `"${p.is_premium ? 'VIP' : 'Free'}"`,
                    `"${p.result || 'pending'}"`,
                    `"${p.ai_model || 'Gemini'}"`
                  ]);
                  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `predictpro_fixtures_${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  toast.success(`Exported ${filtered.length} predictions as CSV`);
                }}
                className="h-8 gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <Button variant="outline" size="sm" onClick={loadPredictions} disabled={loading} className="h-8 gap-1.5 text-xs">
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button size="sm" onClick={() => setAddModalOpen(true)} className="h-8 gap-1.5 text-xs">
                <Plus className="h-3.5 w-3.5" />
                Add Prediction
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search teams, leagues, or predictions..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36 h-9 text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Outcomes</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="won">Won</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedLeague} onValueChange={setSelectedLeague}>
                <SelectTrigger className="w-44 h-9 text-xs">
                  <SelectValue placeholder="League" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Leagues</SelectItem>
                  {uniqueLeagues.map(lg => (
                    <SelectItem key={lg} value={lg}>{lg}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Predictions Table */}
          <div className="rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 border-b text-muted-foreground uppercase font-medium">
                  <tr>
                    <th className="px-4 py-3">Fixture</th>
                    <th className="px-4 py-3">League</th>
                    <th className="px-4 py-3">Pick & Confidence</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                        Loading predictions database...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground">
                        No match predictions match the current search filters.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => {
                      const isWon = item.result?.toLowerCase() === 'won';
                      const isLost = item.result?.toLowerCase() === 'lost';

                      return (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-semibold">
                            <div className="flex items-center gap-1.5">
                              <span>{item.home_team}</span>
                              <span className="text-muted-foreground font-normal">vs</span>
                              <span>{item.away_team}</span>
                              {item.is_premium && (
                                <Badge variant="secondary" className="text-[10px] bg-amber-500/10 text-amber-500 border-amber-500/20 px-1 py-0">
                                  VIP
                                </Badge>
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                              {item.reasoning}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                            {item.league}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="font-semibold text-foreground">{item.prediction}</div>
                            <div className="text-[11px] text-emerald-500 font-medium">{item.confidence}% confidence</div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                            {new Date(item.match_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {isWon ? (
                              <Badge variant="outline" className="text-emerald-500 border-emerald-500/30 gap-1 bg-emerald-500/5">
                                <CheckCircle className="h-3 w-3" /> Won
                              </Badge>
                            ) : isLost ? (
                              <Badge variant="outline" className="text-rose-500 border-rose-500/30 gap-1 bg-rose-500/5">
                                <XCircle className="h-3 w-3" /> Lost
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-amber-500 border-amber-500/30 gap-1 bg-amber-500/5">
                                <Clock className="h-3 w-3" /> Pending
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant={isWon ? 'default' : 'outline'}
                                onClick={() => handleUpdateResult(item.id, 'won')}
                                className="h-7 px-2 text-[11px] text-emerald-500 hover:text-emerald-600 border-emerald-500/30"
                              >
                                Won
                              </Button>
                              <Button
                                size="sm"
                                variant={isLost ? 'default' : 'outline'}
                                onClick={() => handleUpdateResult(item.id, 'lost')}
                                className="h-7 px-2 text-[11px] text-rose-500 hover:text-rose-600 border-rose-500/30"
                              >
                                Lost
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleUpdateResult(item.id, 'pending')}
                                className="h-7 px-2 text-[11px] text-muted-foreground"
                              >
                                Reset
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleToggleVip(item)}
                                title={item.is_premium ? 'Switch to Free' : 'Promote to VIP'}
                                className={`h-7 px-2 text-[11px] ${item.is_premium ? 'text-amber-500' : 'text-muted-foreground'}`}
                              >
                                <Crown className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingRow(item)}
                                title="Edit prediction"
                                className="h-7 px-2 text-[11px]"
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDeletePrediction(item)}
                                title="Delete prediction"
                                className="h-7 px-2 text-[11px] text-rose-500"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Prediction Dialog */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Publish Match Prediction</DialogTitle>
            <DialogDescription className="text-xs">
              Directly input an upcoming fixture analysis into the prediction catalog.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={handleAddPrediction}
            toolname="publish_match_prediction"
            tooldescription="Publish a new football match prediction into the PredictPro catalog"
            className="space-y-3 py-2"
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Home Team</Label>
                <Input
                  required
                  placeholder="Arsenal"
                  value={formData.home_team}
                  onChange={e => setFormData({ ...formData, home_team: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Away Team</Label>
                <Input
                  required
                  placeholder="Chelsea"
                  value={formData.away_team}
                  onChange={e => setFormData({ ...formData, away_team: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">League</Label>
                <Input
                  value={formData.league}
                  onChange={e => setFormData({ ...formData, league: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Match Date & Time</Label>
                <Input
                  type="datetime-local"
                  value={formData.match_date}
                  onChange={e => setFormData({ ...formData, match_date: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Suggested Pick</Label>
                <Input
                  placeholder="e.g. Over 2.5 Goals / Home Win"
                  value={formData.prediction}
                  onChange={e => setFormData({ ...formData, prediction: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Confidence (%)</Label>
                <Input
                  type="number"
                  min={50}
                  max={99}
                  value={formData.confidence}
                  onChange={e => setFormData({ ...formData, confidence: Number(e.target.value) })}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Strategic Reasoning</Label>
              <Input
                value={formData.reasoning}
                onChange={e => setFormData({ ...formData, reasoning: e.target.value })}
                className="h-8 text-xs"
                placeholder="Tactical edge, expected goals, recent form..."
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="is_vip"
                checked={formData.is_premium}
                onChange={e => setFormData({ ...formData, is_premium: e.target.checked })}
                className="rounded border-border"
              />
              <Label htmlFor="is_vip" className="text-xs cursor-pointer">Mark as VIP Premium Pick</Label>
            </div>

            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish Prediction'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Prediction Dialog */}
      <Dialog open={!!editingRow} onOpenChange={(open) => !open && setEditingRow(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Edit Match Prediction</DialogTitle>
            <DialogDescription className="text-xs">
              {editingRow ? `${editingRow.home_team} vs ${editingRow.away_team}` : ''}
            </DialogDescription>
          </DialogHeader>
          {editingRow && (
            <form onSubmit={handleSaveEdit} className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">League</Label>
                  <Input
                    value={editingRow.league}
                    onChange={(e) => setEditingRow({ ...editingRow, league: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Confidence (%)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={99}
                    value={editingRow.confidence}
                    onChange={(e) => setEditingRow({ ...editingRow, confidence: Number(e.target.value) })}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Suggested Pick</Label>
                <Input
                  value={editingRow.prediction}
                  onChange={(e) => setEditingRow({ ...editingRow, prediction: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Reasoning</Label>
                <Input
                  value={editingRow.reasoning}
                  onChange={(e) => setEditingRow({ ...editingRow, reasoning: e.target.value })}
                  className="h-8 text-xs"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="edit_is_vip"
                  checked={Boolean(editingRow.is_premium)}
                  onChange={(e) => setEditingRow({ ...editingRow, is_premium: e.target.checked })}
                  className="rounded border-border"
                />
                <Label htmlFor="edit_is_vip" className="text-xs cursor-pointer">
                  Mark as VIP Premium Pick
                </Label>
              </div>
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditingRow(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
