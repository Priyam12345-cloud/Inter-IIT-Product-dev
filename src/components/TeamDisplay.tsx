import { PlayerWithAttribution, Team } from '../types/cricket';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Trophy, User, DollarSign, TrendingUp } from 'lucide-react';
import { Progress } from './ui/progress';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from './ui/accordion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { KeyInsights } from './KeyInsights';

interface TeamDisplayProps {
  team: Team;
  playersWithAttribution: PlayerWithAttribution[];
}

export function TeamDisplay({ team, playersWithAttribution }: TeamDisplayProps) {
  const { players, totalCredits, totalPredictedFP, roleCounts, teamSplit } = team;

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'WK': return 'bg-blue-500 text-white';
      case 'BAT': return 'bg-green-500 text-white';
      case 'AR': return 'bg-purple-500 text-white';
      case 'BOWL': return 'bg-orange-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="space-y-6">
      <KeyInsights team={team} />

      <Card className="p-6 bg-gradient-to-r from-primary/5 to-primary/10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-5 h-5 text-primary" />
              <h4 className="font-semibold">Budget</h4>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Credits Used</span>
                <span className="font-mono">{totalCredits.toFixed(2)} / 100</span>
              </div>
              <Progress value={totalCredits} max={100} />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <User className="w-5 h-5 text-primary" />
              <h4 className="font-semibold">Role Distribution</h4>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {Object.entries(roleCounts).map(([role, count]) => (
                <div key={role} className="flex items-center justify-between">
                  <Badge className={`${getRoleBadgeColor(role)}`}>
                    {role}
                  </Badge>
                  <span className="font-mono">{count as number}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-primary" />
              <h4 className="font-semibold">Team Split</h4>
            </div>
            <div className="space-y-1">
              {Object.entries(teamSplit).map(([teamName, count]) => (
                <div key={teamName} className="flex justify-between items-center">
                  <span className="text-muted-foreground truncate">{teamName}</span>
                  <span className="font-mono">{count as number}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold">Recommended XI</h3>
            <p className="text-muted-foreground">
              Total Predicted Points: <span className="font-bold text-primary">{totalPredictedFP.toFixed(1)}</span>
            </p>
          </div>
        </div>

        <Accordion type="single" collapsible className="space-y-2">
          {playersWithAttribution.map((player) => (
            <AccordionItem value={player.player_id} key={player.player_id}>
              <AccordionTrigger>
                <div className="flex items-center justify-between w-full pr-4">
                  <div className="flex items-center gap-3">
                    <Badge className={`${getRoleBadgeColor(player.role)}`}>{player.role}</Badge>
                    <div>
                      <p className="font-semibold">{player.name}</p>
                      <p className="text-sm text-muted-foreground">{player.team}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 font-semibold">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      {player.predicted_fp.toFixed(1)}
                    </div>
                    <p className="text-sm text-muted-foreground">{player.credits} Cr</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="p-4 bg-muted/50 rounded-md">
                  <h5 className="font-semibold mb-2">Prediction Factors</h5>
                  <ResponsiveContainer width="100%" height={150}>
                    <BarChart data={player.attributions} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="feature" width={80} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="attribution">
                        {player.attributions.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.attribution > 0 ? '#22c55e' : '#ef4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
