import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Palmtree, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface PalmTree {
  id: string;
  tree_id: string;
  status: string;
  last_scan_date: string | null;
  location: string | null;
  notes: string | null;
}

const statusColors: Record<string, string> = {
  'Healthy': 'bg-primary/10 text-primary border-primary/20',
  'Infected': 'bg-destructive/10 text-destructive border-destructive/20',
  'Pending Scan': 'bg-warning/10 text-warning border-warning/20',
};

export default function OilPalmAnalytics() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [trees, setTrees] = useState<PalmTree[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ tree_id: '', status: 'Pending Scan', location: '', notes: '' });

  const fetchTrees = async () => {
    if (!user) return;
    const { data } = await supabase.from('oil_palm_trees').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setTrees((data || []) as PalmTree[]);
  };

  useEffect(() => { fetchTrees(); }, [user]);

  const handleSave = async () => {
    if (!user || !form.tree_id) return;
    const { error } = await supabase.from('oil_palm_trees').insert({
      tree_id: form.tree_id,
      status: form.status,
      location: form.location || null,
      notes: form.notes || null,
      user_id: user.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Tree added');
    setOpen(false);
    setForm({ tree_id: '', status: 'Pending Scan', location: '', notes: '' });
    fetchTrees();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('oil_palm_trees').delete().eq('id', id);
    toast.success('Tree removed');
    fetchTrees();
  };

  const counts = {
    healthy: trees.filter((t) => t.status === 'Healthy').length,
    infected: trees.filter((t) => t.status === 'Infected').length,
    pending: trees.filter((t) => t.status === 'Pending Scan').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Palmtree className="h-6 w-6 text-primary" /> {t('healthMonitoring')}
        </h1>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setForm({ tree_id: '', status: 'Pending Scan', location: '', notes: '' }); }}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />{t('addTree')}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('addTree')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t('treeId')}</Label>
                <Input value={form.tree_id} onChange={(e) => setForm({ ...form, tree_id: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('status')}</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Healthy">{t('healthy')}</SelectItem>
                    <SelectItem value="Infected">{t('infected')}</SelectItem>
                    <SelectItem value="Pending Scan">{t('pendingScan')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('location')}</Label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t('notes')}</Label>
                <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                <Button onClick={handleSave}>{t('save')}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="border-primary/20">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-primary">{counts.healthy}</p>
            <p className="text-sm text-muted-foreground">{t('healthy')}</p>
          </CardContent>
        </Card>
        <Card className="border-destructive/20">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-destructive">{counts.infected}</p>
            <p className="text-sm text-muted-foreground">{t('infected')}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="pt-6 text-center">
            <p className="text-3xl font-bold text-muted-foreground">{counts.pending}</p>
            <p className="text-sm text-muted-foreground">{t('pendingScan')}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tree List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {trees.map((tree) => (
          <Card key={tree.id} className="border-border hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-start justify-between pb-2">
              <CardTitle className="text-lg font-semibold text-foreground">{tree.tree_id}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => handleDelete(tree.id)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              <Badge className={statusColors[tree.status] || ''} variant="outline">
                {tree.status === 'Healthy' ? t('healthy') : tree.status === 'Infected' ? t('infected') : t('pendingScan')}
              </Badge>
              {tree.location && <p className="text-sm text-muted-foreground">{t('location')}: {tree.location}</p>}
              {tree.notes && <p className="text-sm text-muted-foreground">{tree.notes}</p>}
            </CardContent>
          </Card>
        ))}
        {trees.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No trees yet. Click "{t('addTree')}" to add one.
          </div>
        )}
      </div>
    </div>
  );
}
