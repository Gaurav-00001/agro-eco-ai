import { useI18n } from '@/lib/i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';

export default function MarketInsights() {
  const { t } = useI18n();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
        <TrendingUp className="h-6 w-6 text-primary" /> {t('marketOverview')}
      </h1>
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">{t('comingSoon')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{t('marketDesc')}</p>
        </CardContent>
      </Card>
    </div>
  );
}
