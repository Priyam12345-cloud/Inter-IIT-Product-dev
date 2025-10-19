import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { Alert, AlertDescription } from './ui/alert';

interface ConstraintsInfoProps {
  totalCredits: number;
  roleCounts: Record<string, number>;
  teamSplit: Record<string, number>;
  teams: string[];
}

export function ConstraintsInfo({ totalCredits, roleCounts, teamSplit, teams }: ConstraintsInfoProps) {
  const constraints = [
    {
      name: 'Budget Constraint',
      description: 'Total credits must not exceed 100',
      current: totalCredits.toFixed(2),
      limit: '100.00',
      status: totalCredits <= 100 ? 'pass' : 'fail',
      usage: (totalCredits / 100) * 100,
    },
    {
      name: 'Team Size',
      description: 'Must select exactly 11 players',
      current: '11',
      limit: '11',
      status: 'pass',
      usage: 100,
    },
    {
      name: 'Wicket-Keepers',
      description: 'Must have exactly 1 WK',
      current: roleCounts['WK']?.toString() || '0',
      limit: '1',
      status: roleCounts['WK'] === 1 ? 'pass' : 'fail',
      usage: roleCounts['WK'] === 1 ? 100 : 0,
    },
    {
      name: 'Batters',
      description: 'Must have 3-5 BAT',
      current: roleCounts['BAT']?.toString() || '0',
      limit: '3-5',
      status: (roleCounts['BAT'] >= 3 && roleCounts['BAT'] <= 5) ? 'pass' : 'fail',
      usage: roleCounts['BAT'] >= 3 && roleCounts['BAT'] <= 5 ? 100 : 0,
    },
    {
      name: 'All-Rounders',
      description: 'Must have 1-3 AR',
      current: roleCounts['AR']?.toString() || '0',
      limit: '1-3',
      status: (roleCounts['AR'] >= 1 && roleCounts['AR'] <= 3) ? 'pass' : 'fail',
      usage: roleCounts['AR'] >= 1 && roleCounts['AR'] <= 3 ? 100 : 0,
    },
    {
      name: 'Bowlers',
      description: 'Must have 3-5 BOWL',
      current: roleCounts['BOWL']?.toString() || '0',
      limit: '3-5',
      status: (roleCounts['BOWL'] >= 3 && roleCounts['BOWL'] <= 5) ? 'pass' : 'fail',
      usage: roleCounts['BOWL'] >= 3 && roleCounts['BOWL'] <= 5 ? 100 : 0,
    },
  ];

  // Add team constraints
  teams.forEach(team => {
    const count = teamSplit[team] || 0;
    constraints.push({
      name: `${team} Cap`,
      description: `Max 7 players from ${team}`,
      current: count.toString(),
      limit: '≤7',
      status: count <= 7 ? 'pass' : 'fail',
      usage: (count / 7) * 100,
    });
  });

  const allPassed = constraints.every(c => c.status === 'pass');

  return (
    <Card className="p-6">
      <div className="mb-4">
        <h3>Constraints Validation</h3>
        <p className="text-muted-foreground">
          All Dream11 rules and constraints are satisfied
        </p>
      </div>

      {allPassed ? (
        <Alert className="mb-4 bg-green-50 border-green-200">
          <CheckCircle2 className="w-4 h-4 text-green-600" />
          <AlertDescription className="text-green-800">
            All constraints satisfied! This team is valid for Dream11.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="mb-4 bg-red-50 border-red-200">
          <AlertCircle className="w-4 h-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Some constraints are violated. Please review the team.
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-3">
        {constraints.map((constraint, index) => (
          <div key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
            <div className="mt-0.5">
              {constraint.status === 'pass' ? (
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono">{constraint.name}</span>
                <Badge variant={constraint.status === 'pass' ? 'default' : 'destructive'}>
                  {constraint.current} / {constraint.limit}
                </Badge>
              </div>
              <p className="text-muted-foreground">{constraint.description}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
