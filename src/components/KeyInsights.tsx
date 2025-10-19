import { Team } from '../types/cricket';
import { Card } from './ui/card';
import { TrendingUp, Users, DollarSign, Star } from 'lucide-react';

interface KeyInsightsProps {
  team: Team;
}

export function KeyInsights({ team }: KeyInsightsProps) {
  const { players, totalCredits, totalPredictedFP } = team;
  
  const topScorer = players.reduce((max, p) => p.predicted_fp > max.predicted_fp ? p : max, players[0]);
  const avgPredictedFP = totalPredictedFP / 11;
  const budgetUsagePercent = totalCredits;

  const insights = [
    {
      icon: TrendingUp,
      label: 'Total Predicted Points',
      value: totalPredictedFP.toFixed(1),
      color: 'text-green-500',
      bgColor: 'bg-green-500/10',
    },
    {
      icon: Star,
      label: 'Top Predicted Scorer',
      value: topScorer.name.split(' ').slice(-1)[0],
      subValue: `${topScorer.predicted_fp.toFixed(1)} pts`,
      color: 'text-yellow-500',
      bgColor: 'bg-yellow-500/10',
    },
    {
      icon: Users,
      label: 'Avg Points per Player',
      value: avgPredictedFP.toFixed(1),
      color: 'text-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      icon: DollarSign,
      label: 'Budget Usage',
      value: `${budgetUsagePercent.toFixed(1)}%`,
      color: 'text-purple-500',
      bgColor: 'bg-purple-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {insights.map((insight, index) => {
        const Icon = insight.icon;
        return (
          <Card key={index} className="p-4">
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${insight.bgColor}`}>
                <Icon className={`w-5 h-5 ${insight.color}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-muted-foreground mb-1 truncate">{insight.label}</p>
                <div className="flex items-baseline gap-1">
                  <span className="font-mono">{insight.value}</span>
                  {insight.subValue && (
                    <span className="text-muted-foreground">({insight.subValue})</span>
                  )}
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
