import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wheat, Palmtree, Ruler, MapPin, Loader2 } from 'lucide-react';

const SIMULATED_LAND_RATES: Record<string, { perAcre: number; perBigha: number; region: string }> = {
  'default': { perAcre: 1200000, perBigha: 480000, region: 'Central India' },
  'north': { perAcre: 1500000, perBigha: 600000, region: 'North India (Punjab/Haryana)' },
  'south': { perAcre: 2000000, perBigha: 800000, region: 'South India (Kerala/Karnataka)' },
  'east': { perAcre: 800000, perBigha: 320000, region: 'East India (Bihar/Jharkhand)' },
  'west': { perAcre: 1800000, perBigha: 720000, region: 'West India (Maharashtra/Gujarat)' },
};

function getRegionFromCoords(lat: number, _lng: number): string {
  if (lat > 28) return 'north';
  if (lat < 15) return 'south';
  if (lat < 23) return 'east';
  return 'west';
}

export default function Dashboard() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const [stats, setStats] = useState({ plots: 0, healthyTrees: 0, totalArea: 0 });
  const [landData, setLandData] = useState<{ perAcre: number; perBigha: number; region: string } | null>(null);
  const [detectingLocation, setDetectingLocation] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [plotsRes, treesRes] = await Promise.all([
        supabase.from('plots').select('area_sqm').eq('user_id', user.id),
        supabase.from('oil_palm_trees').select('status').eq('user_id', user.id),
      ]);

      const plots = plotsRes.data || [];
      const totalArea = plots.reduce((sum, p) => sum + Number(p.area_sqm), 0);
      const healthyTrees = (treesRes.data || []).filter((t) => t.status === 'Healthy').length;

      setStats({ plots: plots.length, healthyTrees, totalArea });
    };
    fetchStats();
  }, [user]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const region = getRegionFromCoords(pos.coords.latitude, pos.coords.longitude);
          setLandData(SIMULATED_LAND_RATES[region]);
          setDetectingLocation(false);
        },
        () => {
          setLandData(SIMULATED_LAND_RATES['default']);
          setDetectingLocation(false);
        },
        { timeout: 5000 }
      );
    } else {
      setLandData(SIMULATED_LAND_RATES['default']);
      setDetectingLocation(false);
    }
  }, []);

  const cards = [
    { title: t('totalPlots'), value: stats.plots, icon: Wheat, color: 'text-primary' },
    { title: t('healthyTrees'), value: stats.healthyTrees, icon: Palmtree, color: 'text-primary' },
    { title: t('totalArea'), value: `${stats.totalArea.toLocaleString()} ${t('sqm')}`, icon: Ruler, color: 'text-primary' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('welcomeBack')} 👋</h1>
        <p className="text-muted-foreground">{t('dashboardSubtitle')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => (
          <Card key={card.title} className="border-border hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
              <card.icon className={`h-5 w-5 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-foreground">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Local Land Value Widget */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" /> {t('localLandValue')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {detectingLocation ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> {t('detectingLocation')}
            </div>
          ) : landData ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">{t('landRatePerAcre')}</p>
                <p className="text-2xl font-bold text-primary">₹{landData.perAcre.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t('landRatePerBigha')}</p>
                <p className="text-2xl font-bold text-primary">₹{landData.perBigha.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{t('estimatedLocation')}</p>
                <p className="text-lg font-medium text-foreground">{landData.region}</p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}