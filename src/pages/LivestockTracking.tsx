import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Camera, Trash2, Bug, Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface Animal {
  id: string;
  tag_id: string;
  photo_url: string | null;
  health_score: number | null;
  species: string | null;
  notes: string | null;
}

export default function LivestockTracking() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ tag_id: '', species: '', health_score: '', notes: '' });
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [viewAnalysis, setViewAnalysis] = useState<{ animal: Animal; analysis: string } | null>(null);
  const [analyzingAnimalId, setAnalyzingAnimalId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const fetchAnimals = async () => {
    if (!user) return;
    const { data } = await supabase.from('livestock').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setAnimals((data || []) as Animal[]);
  };

  useEffect(() => { fetchAnimals(); }, [user]);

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

  const analyzeImage = async (imageBase64: string) => {
    setAnalyzing(true);
    setAiResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-image', {
        body: { imageBase64, type: 'animal', language },
      });
      if (error) throw error;
      setAiResult(data.analysis);
    } catch (err: any) {
      toast.error(err.message || 'AI analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const analyzeExistingAnimal = async (animal: Animal) => {
    if (!animal.photo_url) return;
    setAnalyzingAnimalId(animal.id);
    try {
      const response = await fetch(animal.photo_url);
      const blob = await response.blob();
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
      const { data, error } = await supabase.functions.invoke('analyze-image', {
        body: { imageBase64: base64, type: 'animal', language },
      });
      if (error) throw error;
      setViewAnalysis({ animal, analysis: data.analysis });
    } catch (err: any) {
      toast.error(err.message || 'AI analysis failed');
    } finally {
      setAnalyzingAnimalId(null);
    }
  };

  const handleSave = async () => {
    if (!user || !form.tag_id) return;

    let photoUrl: string | null = null;
    if (capturedPhoto) {
      const blob = await fetch(capturedPhoto).then((r) => r.blob());
      const fileName = `${user.id}/${Date.now()}.jpg`;
      const { error: uploadErr } = await supabase.storage.from('livestock-photos').upload(fileName, blob, { contentType: 'image/jpeg' });
      if (uploadErr) { toast.error(uploadErr.message); return; }
      const { data: urlData } = supabase.storage.from('livestock-photos').getPublicUrl(fileName);
      photoUrl = urlData.publicUrl;
    }

    const { error } = await supabase.from('livestock').insert({
      tag_id: form.tag_id,
      species: form.species || null,
      health_score: form.health_score ? parseFloat(form.health_score) : null,
      notes: form.notes || (aiResult || null),
      photo_url: photoUrl,
      user_id: user.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Animal added');
    setOpen(false);
    setForm({ tag_id: '', species: '', health_score: '', notes: '' });
    setCapturedPhoto(null);
    setAiResult(null);
    fetchAnimals();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('livestock').delete().eq('id', id);
    toast.success('Animal removed');
    fetchAnimals();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Bug className="h-6 w-6 text-primary" /> {t('animalManagement')}
        </h1>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { stopCamera(); setCapturedPhoto(null); setAiResult(null); setForm({ tag_id: '', species: '', health_score: '', notes: '' }); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />{t('addAnimal')}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t('addAnimal')}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('tagId')}</Label>
                  <Input value={form.tag_id} onChange={(e) => setForm({ ...form, tag_id: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>{t('species')}</Label>
                  <Input value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('healthScore')}</Label>
                  <Input type="number" min="0" max="100" value={form.health_score} onChange={(e) => setForm({ ...form, health_score: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>{t('notes')}</Label>
                  <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>

              {/* Camera Section */}
              <div className="space-y-2">
                <Label>{t('photo')}</Label>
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
                      <Button variant="outline" onClick={() => { setCapturedPhoto(null); setAiResult(null); startCamera(); }}>{t('retake')}</Button>
                      <Button onClick={() => analyzeImage(capturedPhoto)} disabled={analyzing} className="flex-1">
                        {analyzing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('analyzing')}</> : <><Sparkles className="mr-2 h-4 w-4" />{t('analyzeWithAI')}</>}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button variant="outline" onClick={startCamera} className="w-full">
                    <Camera className="mr-2 h-4 w-4" /> {t('captureAndAnalyze')}
                  </Button>
                )}
              </div>

              {/* AI Result */}
              {aiResult && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-1">
                  <p className="text-sm font-semibold text-primary flex items-center gap-1"><Sparkles className="h-4 w-4" /> {t('aiAnalysis')}</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap">{aiResult}</p>
                </div>
              )}

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                <Button onClick={handleSave}>{t('save')}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('photo')}</TableHead>
              <TableHead>{t('tagId')}</TableHead>
              <TableHead>{t('species')}</TableHead>
              <TableHead>{t('healthScore')}</TableHead>
              <TableHead>{t('notes')}</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {animals.map((animal) => (
              <TableRow key={animal.id}>
                <TableCell>
                  {animal.photo_url ? (
                    <img src={animal.photo_url} alt={animal.tag_id} className="w-12 h-12 rounded-lg object-cover" />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                      <Camera className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                </TableCell>
                <TableCell className="font-medium">{animal.tag_id}</TableCell>
                <TableCell>{animal.species || '—'}</TableCell>
                <TableCell>{animal.health_score != null ? animal.health_score : '—'}</TableCell>
                <TableCell className="text-muted-foreground max-w-[200px] truncate">{animal.notes || '—'}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {animal.photo_url && (
                      <Button variant="ghost" size="icon" onClick={() => analyzeExistingAnimal(animal)} disabled={analyzingAnimalId === animal.id}>
                        {analyzingAnimalId === animal.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-primary" />}
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(animal.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {animals.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                  No animals yet. Click "{t('addAnimal')}" to add one.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Analysis Dialog */}
      <Dialog open={!!viewAnalysis} onOpenChange={() => setViewAnalysis(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> {t('aiAnalysis')} — {viewAnalysis?.animal.tag_id}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {viewAnalysis?.animal.photo_url && (
              <img src={viewAnalysis.animal.photo_url} alt={viewAnalysis.animal.tag_id} className="w-full h-48 rounded-lg object-cover" />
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
