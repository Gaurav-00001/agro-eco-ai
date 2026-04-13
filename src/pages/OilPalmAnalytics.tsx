import { useEffect, useState, useRef } from 'react';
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
import { Plus, Palmtree, Trash2, Camera, Sparkles, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';

interface PalmTree {
  id: string;
  tree_id: string;
  status: string;
  last_scan_date: string | null;
  location: string | null;
  notes: string | null;
  photo_url: string | null;
}

const statusColors: Record<string, string> = {
  'Healthy': 'bg-primary/10 text-primary border-primary/20',
  'Infected': 'bg-destructive/10 text-destructive border-destructive/20',
  'Pending Scan': 'bg-warning/10 text-warning border-warning/20',
};

export default function OilPalmAnalytics() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const [trees, setTrees] = useState<PalmTree[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ tree_id: '', status: 'Pending Scan', location: '', notes: '' });
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [viewAnalysis, setViewAnalysis] = useState<{ tree: PalmTree; analysis: string } | null>(null);
  const [analyzingTreeId, setAnalyzingTreeId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTrees = async () => {
    if (!user) return;
    const { data } = await supabase.from('oil_palm_trees').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setTrees((data || []) as PalmTree[]);
  };

  useEffect(() => { fetchTrees(); }, [user]);

  const startCamera = async () => {
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      toast.error('Unable to access camera');
      setCameraOpen(false);
    }
  };

  const captureImage = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setCapturedPhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const analyzeImage = async (imageBase64: string) => {
    setAnalyzing(true);
    setAiResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-image', {
        body: { imageBase64, type: 'tree', language },
      });
      if (error) throw error;
      setAiResult(data.analysis);
    } catch (err: any) {
      toast.error(err.message || 'AI analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const analyzeExistingTree = async (tree: PalmTree) => {
    if (!tree.photo_url) return;
    setAnalyzingTreeId(tree.id);
    try {
      const response = await fetch(tree.photo_url);
      const blob = await response.blob();
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
      const { data, error } = await supabase.functions.invoke('analyze-image', {
        body: { imageBase64: base64, type: 'tree', language },
      });
      if (error) throw error;
      setViewAnalysis({ tree, analysis: data.analysis });
    } catch (err: any) {
      toast.error(err.message || 'AI analysis failed');
    } finally {
      setAnalyzingTreeId(null);
    }
  };

  const handleSave = async () => {
    if (!user || !form.tree_id) return;

    let photoUrl: string | null = null;
    if (capturedPhoto) {
      const blob = await fetch(capturedPhoto).then((r) => r.blob());
      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { error: uploadErr } = await supabase.storage.from('palm-tree-photos').upload(fileName, blob, { contentType: 'image/jpeg' });
      if (uploadErr) { toast.error(uploadErr.message); return; }
      const { data: urlData } = supabase.storage.from('palm-tree-photos').getPublicUrl(fileName);
      photoUrl = urlData.publicUrl;
    }

    const { error } = await supabase.from('oil_palm_trees').insert({
      tree_id: form.tree_id,
      status: form.status,
      location: form.location || null,
      notes: form.notes || (aiResult || null),
      photo_url: photoUrl,
      user_id: user.id,
    } as any);
    if (error) { toast.error(error.message); return; }
    toast.success('Tree added');
    setOpen(false);
    setForm({ tree_id: '', status: 'Pending Scan', location: '', notes: '' });
    setCapturedPhoto(null);
    setAiResult(null);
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
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { stopCamera(); setCapturedPhoto(null); setAiResult(null); setForm({ tree_id: '', status: 'Pending Scan', location: '', notes: '' }); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />{t('addTree')}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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

              {/* Photo Section */}
              <div className="space-y-2">
                <Label>{t('photo')}</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                {cameraOpen ? (
                  <div className="space-y-2">
                    <video ref={videoRef} autoPlay playsInline className="w-full rounded-lg border border-border" />
                    <div className="flex gap-2">
                      <Button onClick={captureImage} className="flex-1"><Camera className="mr-2 h-4 w-4" />{t('capturePhoto')}</Button>
                      <Button variant="outline" onClick={stopCamera}>{t('cancel')}</Button>
                    </div>
                  </div>
                ) : capturedPhoto ? (
                  <div className="space-y-2">
                    <img src={capturedPhoto} alt="Captured" className="w-full rounded-lg border border-border" />
                    <div className="flex gap-2">
                      <Button variant="outline" onClick={() => { setCapturedPhoto(null); setAiResult(null); }}>{t('retake')}</Button>
                      <Button onClick={() => analyzeImage(capturedPhoto)} disabled={analyzing} className="flex-1">
                        {analyzing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('analyzing')}</> : <><Sparkles className="mr-2 h-4 w-4" />{t('analyzeWithAI')}</>}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={startCamera} className="flex-1">
                      <Camera className="mr-2 h-4 w-4" /> {t('capturePhoto')}
                    </Button>
                    <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1">
                      <Upload className="mr-2 h-4 w-4" /> {t('uploadFromGallery')}
                    </Button>
                  </div>
                )}
              </div>

              {/* AI Result */}
              {aiResult && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-1">
                  <p className="text-sm font-semibold text-primary flex items-center gap-1"><Sparkles className="h-4 w-4" /> {t('aiAnalysis')}</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{aiResult}</p>
                </div>
              )}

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
              {tree.photo_url && (
                <img src={tree.photo_url} alt={tree.tree_id} className="w-full h-32 rounded-lg object-cover border border-border" />
              )}
              <Badge className={statusColors[tree.status] || ''} variant="outline">
                {tree.status === 'Healthy' ? t('healthy') : tree.status === 'Infected' ? t('infected') : t('pendingScan')}
              </Badge>
              {tree.location && <p className="text-sm text-muted-foreground">{t('location')}: {tree.location}</p>}
              {tree.notes && <p className="text-sm text-muted-foreground">{tree.notes}</p>}
              {tree.photo_url && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => analyzeExistingTree(tree)}
                  disabled={analyzingTreeId === tree.id}
                >
                  {analyzingTreeId === tree.id ? (
                    <><Loader2 className="mr-2 h-3 w-3 animate-spin" />{t('analyzing')}</>
                  ) : (
                    <><Sparkles className="mr-2 h-3 w-3" />{t('analyzeWithAI')}</>
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
        {trees.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No trees yet. Click "{t('addTree')}" to add one.
          </div>
        )}
      </div>

      {/* Analysis Dialog */}
      <Dialog open={!!viewAnalysis} onOpenChange={() => setViewAnalysis(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> {t('aiAnalysis')} — {viewAnalysis?.tree.tree_id}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {viewAnalysis?.tree.photo_url && (
              <img src={viewAnalysis.tree.photo_url} alt={viewAnalysis.tree.tree_id} className="w-full h-48 rounded-lg object-cover" />
            )}
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="text-sm text-foreground whitespace-pre-wrap">{viewAnalysis?.analysis}</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}