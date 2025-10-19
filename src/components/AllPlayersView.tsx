import { Player } from '../types/cricket';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { TrendingUp } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface AllPlayersViewProps {
  players: Player[];
  selectedPlayerIds?: Set<string>;
  teams?: string[];
}

export function AllPlayersView({ players = [], selectedPlayerIds = new Set(), teams = [] }: AllPlayersViewProps) {
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'WK': return 'bg-blue-500 text-white';
      case 'BAT': return 'bg-green-500 text-white';
      case 'AR': return 'bg-purple-500 text-white';
      case 'BOWL': return 'bg-orange-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getSortedPlayers = (team: string) => {
    return players
      .filter(p => p.team === team)
      .sort((a, b) => b.predicted_fp - a.predicted_fp);
  };

  const renderTable = (team: string) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Player</TableHead>
          <TableHead className="text-right">Predicted FP</TableHead>
          <TableHead className="text-right">Credits</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {getSortedPlayers(team).map(player => {
          const isSelected = selectedPlayerIds.has(player.player_id);
          return (
            <TableRow key={player.player_id} className={isSelected ? 'bg-primary/10' : ''}>
              <TableCell>
                <div className="font-medium">{player.name}</div>
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <Badge variant="secondary" className={getRoleBadgeColor(player.role)}>
                    {player.role}
                  </Badge>
                  <span>{player.team}</span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end">
                  <TrendingUp className="w-4 h-4 mr-1 text-green-500" />
                  {player.predicted_fp.toFixed(2)}
                </div>
              </TableCell>
              <TableCell className="text-right">{player.credits.toFixed(1)}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );

  const renderTeamStats = (team: string) => {
    const teamPlayers = players.filter(p => p.team === team);
    const selectedCount = teamPlayers.filter(p => selectedPlayerIds.has(p.player_id)).length;
    return (
      <div className="text-xs text-muted-foreground">
        {selectedCount} / {teamPlayers.length} selected
      </div>
    );
  };

  return (
    <Card className="mt-4 p-4 sm:p-6">
      <h3 className="text-lg font-semibold mb-2">All Players Analysis</h3>
      <p className="text-sm text-muted-foreground mb-4">
        View all {players.length} players with predictions. Selected players are highlighted.
      </p>
      
      {teams.length > 0 ? (
      <Tabs defaultValue={teams[0]} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          {teams.map(team => (
            <TabsTrigger key={team} value={team}>
              <div className="flex flex-col items-center gap-1">
                <span className="text-sm font-medium">{team}</span>
                {renderTeamStats(team)}
              </div>
            </TabsTrigger>
          ))}
        </TabsList>
        {teams.map(team => (
          <TabsContent key={team} value={team} className="mt-4">
            {renderTable(team)}
          </TabsContent>
        ))}
      </Tabs>
      ) : (
        players.length > 0 && renderTable(players[0].team)
      )}
    </Card>
  );
}

