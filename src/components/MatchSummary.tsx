import { MatchData } from '../types/cricket';
import { Card } from './ui/card';
import { Calendar, MapPin, Trophy } from 'lucide-react';
import { Badge } from './ui/badge';

interface MatchSummaryProps {
  matchData: MatchData;
}

export function MatchSummary({ matchData }: MatchSummaryProps) {
  const { info } = matchData;
  
  return (
    <Card className="p-6 bg-gradient-to-r from-primary/10 via-primary/5 to-background border-primary/20">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Trophy className="w-5 h-5 text-primary" />
            <h3>{info.event?.name || 'IPL Match'}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>{info.dates?.[0] || 'N/A'}</span>
            </div>
            {info.venue && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{info.venue}</span>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-center">
            <Badge variant="outline" className="mb-1">{info.teams[0]}</Badge>
          </div>
          <div className="px-3 py-1 bg-muted rounded">vs</div>
          <div className="text-center">
            <Badge variant="outline" className="mb-1">{info.teams[1]}</Badge>
          </div>
        </div>
      </div>
    </Card>
  );
}
