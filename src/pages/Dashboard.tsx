import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/lib/auth-context';
import { useI18n } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wheat, Bug, Palmtree, Ruler } from 'lucide-react';

export default function Dashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [stats, setStats] = useState({ plots: 0, livestock: 0, healthyTrees: 0, totalArea: 0 });

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [plotsRes, livestockRes, treesRes] = await Promise.all([
        supabase.from('plots').select('area_sqm').eq('user_id', user.id),
        supabase.from('livestock').select('id').eq('user_id', user.id),
        supabase.from('oil_palm_trees').select('status').eq('user_id', user.id),
      ]);

      const plots = plotsRes.data || [];
      const totalArea = plots.reduce((sum, p) => sum + Number(p.area_sqm), 0);
      const healthyTrees = (treesRes.data || []).filter((t) => t.status === 'Healthy').length;

      setStats({
        plots: plots.length,
        livestock: (livestockRes.data || []).length,
        healthyTrees,
        totalArea,
      });
    };
    fetchStats();
  }, [user]);

  const cards = [
    { title: t('totalPlots'), value: stats.plots, icon: Wheat, color: 'text-primary' },
    { title: t('totalLivestock'), value: stats.livestock, icon: Bug, color: 'text-primary' },
    { title: t('healthyTrees'), value: stats.healthyTrees, icon: Palmtree, color: 'text-primary' },
    { title: t('totalArea'), value: `${stats.totalArea.toLocaleString()} ${t('sqm')}`, icon: Ruler, color: 'text-primary' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('welcomeBack')} 👋</h1>
        <p className="text-muted-foreground">{t('dashboardSubtitle')}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
    </div>
  );
}
