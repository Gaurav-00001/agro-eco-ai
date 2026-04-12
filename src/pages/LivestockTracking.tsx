import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Camera, Trash2, Bug } from 'lucide-react';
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
  const { t } = useI18n();
  const { user } = useAuth();
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ tag_id: '', species: '', health_score: '', notes: '' });
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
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
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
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
      notes: form.notes || null,
      photo_url: photoUrl,
      user_id: user.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success('Animal added');
    setOpen(false);
    setForm({ tag_id: '', species: '', health_score: '', notes: '' });
    setCapturedPhoto(null);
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
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { stopCamera(); setCapturedPhoto(null); setForm({ tag_id: '', species: '', health_score: '', notes: '' }); } }}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" />{t('addAnimal')}</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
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
                    <Button variant="outline" onClick={() => { setCapturedPhoto(null); startCamera(); }}>Retake</Button>
                  </div>
                ) : (
                  <Button variant="outline" onClick={startCamera} className="w-full">
                    <Camera className="mr-2 h-4 w-4" /> {t('capturePhoto')}
                  </Button>
                )}
              </div>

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
                <TableCell className="text-muted-foreground">{animal.notes || '—'}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(animal.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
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
    </div>
  );
}
