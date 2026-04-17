import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { useActivity } from '@/lib/activity-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Wheat, Scan } from 'lucide-react';
import { toast } from 'sonner';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import WheatPathogenDetector from './WheatPathogenDetector';

interface Plot {
  id: string;
  name: string;
  length_m: number;
  breadth_m: number;
  area_sqm: number;
}

export default function WheatManagement() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { addActivity } = useActivity();
  const [plots, setPlots] = useState<Plot[]>([]);
  const [open, setOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<Plot | null>(null);
  const [form, setForm] = useState({ name: '', length_m: '', breadth_m: '' });

  const fetchPlots = async () => {
    if (!user) return;
    const { data } = await supabase.from('plots').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setPlots((data || []) as Plot[]);
  };

  useEffect(() => { fetchPlots(); }, [user]);

  const length = parseFloat(form.length_m) || 0;
  const breadth = parseFloat(form.breadth_m) || 0;
  const area = length * breadth;

  const handleSave = async () => {
    if (!user || !form.name) return;
    const payload = { name: form.name, length_m: length, breadth_m: breadth, area_sqm: area, user_id: user.id };

    if (editingPlot) {
      const { error } = await supabase.from('plots').update(payload).eq('id', editingPlot.id);
      if (error) { toast.error(error.message); return; }
      addActivity(`Wheat Plot "${form.name}" updated`, `गेहूं भूखंड "${form.name}" अपडेट किया`, '✏️');
    } else {
      const { error } = await supabase.from('plots').insert(payload);
      if (error) { toast.error(error.message); return; }
      addActivity(`Wheat Plot "${form.name}" added`, `गेहूं भूखंड "${form.name}" जोड़ा गया`, '🌾');
    }
    toast.success(editingPlot ? 'Plot updated' : 'Plot added');
    setOpen(false);
    setEditingPlot(null);
    setForm({ name: '', length_m: '', breadth_m: '' });
    fetchPlots();
  };

  const handleDelete = async (id: string) => {
    const plot = plots.find(p => p.id === id);
    await supabase.from('plots').delete().eq('id', id);
    if (plot) addActivity(`Wheat Plot "${plot.name}" deleted`, `गेहूं भूखंड "${plot.name}" हटाया`, '🗑️');
    toast.success('Plot deleted');
    fetchPlots();
  };

  const openEdit = (plot: Plot) => {
    setEditingPlot(plot);
    setForm({ name: plot.name, length_m: String(plot.length_m), breadth_m: String(plot.breadth_m) });
    setOpen(true);
  };


  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
        <Wheat className="h-6 w-6 text-primary" /> {t('wheatManagement')}
      </h1>

      <Tabs defaultValue="plots" className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-md">
          <TabsTrigger value="plots"><Wheat className="h-4 w-4 mr-2" />{t('wheatPlots')}</TabsTrigger>
          <TabsTrigger value="detector"><Scan className="h-4 w-4 mr-2" />{language === 'hi' ? 'पैथोजन डिटेक्टर' : 'Pathogen Detector'}</TabsTrigger>
        </TabsList>

        <TabsContent value="plots" className="space-y-6 mt-4">
      <div className="flex items-center justify-between">
        <div />
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditingPlot(null); setForm({ name: '', length_m: '', breadth_m: '' }); } }}>
          <DialogTrigger asChild>
            <Button className="hover:scale-[1.02] transition-transform"><Plus className="mr-2 h-4 w-4" />{t('addPlot')}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingPlot ? t('edit') : t('addPlot')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{t('plotName')}</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('length')}</Label>
                  <Input type="number" value={form.length_m} onChange={(e) => setForm({ ...form, length_m: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>{t('breadth')}</Label>
                  <Input type="number" value={form.breadth_m} onChange={(e) => setForm({ ...form, breadth_m: e.target.value })} />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-accent text-accent-foreground font-medium">
                {t('area')}: {area.toLocaleString()} {t('sqm')}
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                <Button onClick={handleSave}>{t('save')}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Total Plots Summary */}
      {plots.length > 0 && (
        <Card className="border-primary/30 bg-gradient-to-r from-primary/10 to-primary/5">
          <CardContent className="pt-5 pb-4 flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/20">
              <Wheat className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{t('totalPlots')}</p>
              <p className="text-2xl font-bold text-primary">{plots.length}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {plots.map((plot) => (
          <Card key={plot.id} className="border-border bg-gradient-to-br from-primary/5 to-transparent hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
            <CardHeader className="flex flex-row items-start justify-between pb-2">
              <CardTitle className="text-lg font-semibold text-foreground">{plot.name}</CardTitle>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(plot)}>
                  <Pencil className="h-4 w-4 text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(plot.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-muted-foreground">
              <p>{t('length')}: <span className="font-medium text-foreground">{plot.length_m} m</span></p>
              <p>{t('breadth')}: <span className="font-medium text-foreground">{plot.breadth_m} m</span></p>
              <div className="mt-2 p-2 rounded bg-accent text-accent-foreground font-semibold">
                {t('area')}: {Number(plot.area_sqm).toLocaleString()} {t('sqm')}
              </div>
            </CardContent>
          </Card>
        ))}
        {plots.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No plots yet. Click "{t('addPlot')}" to create one.
          </div>
        )}
      </div>
        </TabsContent>

        <TabsContent value="detector" className="mt-4">
          <WheatPathogenDetector />
        </TabsContent>
      </Tabs>
    </div>
  );
}
