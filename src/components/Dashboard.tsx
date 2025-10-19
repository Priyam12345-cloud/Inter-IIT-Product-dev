import { useState, useEffect } from 'react';
import { FileUpload } from './FileUpload';
import { TeamDisplay } from './TeamDisplay';
import { AllPlayersView } from './AllPlayersView';
import { MatchSummary } from './MatchSummary';
import { ConstraintsInfo } from './ConstraintsInfo';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { LogOut, Download, RefreshCw, Loader2 } from 'lucide-react';
import { MatchData, Player, PlayerWithAttribution, Team, TeamConstraints, SolverResult, Role } from '../types/cricket';
import { solveTeamSelection } from '../utils/constraints-solver';
import { generateAttributions } from '../utils/mock-predictor';
import { calculateCredits } from '../utils/credits-calculator';
import { getRole } from '../utils/roles';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface DashboardProps {
  onLogout: () => void;
}

export function Dashboard({ onLogout }: DashboardProps) {
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [selectedXI, setSelectedXI] = useState<Team | null>(null);
  const [playersWithAttribution, setPlayersWithAttribution] = useState<PlayerWithAttribution[]>([]);
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState('team-display');

  useEffect(() => {
    // Reset states when matchData is cleared
    if (!matchData) {
      setSelectedXI(null);
      setPlayersWithAttribution([]);
      setAllPlayers([]);
      setProcessing(false);
      setActiveTab('team-display');
    }
  }, [matchData]);

  const processMatchData = async (data: MatchData) => {
    setProcessing(true);
    try {
      console.log('Processing match data...');
      const { teams, players: squadLists, registry } = data.info;
      
      const allPlayersList: Player[] = teams.flatMap((team) =>
        (squadLists[team] || []).map((playerName) => {
          const playerId = registry.people[playerName];
          if (!playerId) return null;

          const matchDate = data.info.dates?.[0];
          // Dummy history for credit calculation - replace with real history if available
          const role = getRole(playerId, matchDate) || 'BAT'; 
          const credits = calculateCredits([], role as Role);

          return {
            player_id: playerId,
            name: playerName,
            team,
            role: role as Role,
            credits,
            predicted_fp: 0,
          };
        }).filter((p): p is Player => p !== null)
      );

      if (allPlayersList.length === 0) {
        toast.error('No players found in match data');
        setProcessing(false);
        return;
      }

      // Fetch predictions
      const response = await fetch('http://127.0.0.1:8001/predict_batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          allPlayersList.map((p) => ({
            ...p,
            // These are dummy values as the model expects them
            mu_fp_10: 0, 
            std_fp_10: 0,
            last_fp: 0,
            match_date: data.info.dates?.[0] || new Date().toISOString().split('T')[0],
          }))
        ),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const predictions: { player_id: string; predicted_fp: number }[] = await response.json();
      const predictionMap = new Map(predictions.map((p) => [p.player_id, p.predicted_fp]));

      const playersWithPredictions = allPlayersList.map((player) => ({
        ...player,
        predicted_fp: predictionMap.get(player.player_id) || 0,
      }));
      
      setAllPlayers(playersWithPredictions);

      // Solve for the best team
      let result: SolverResult = solveTeamSelection(playersWithPredictions);

      // Retry logic if solver fails
      if (!result.success) {
        const retryBudgets = [105, 110, 115, 120];
        const baseResult = solveTeamSelection([]);
        if (!baseResult.success) {
            for (const b of retryBudgets) {
                const attempt = solveTeamSelection(playersWithPredictions, {
                    ...baseResult.constraints,
                    totalBudget: b 
                });
                if (attempt.success) {
                    result = attempt;
                    toast.warning(`Loaded with relaxed budget: ${b}`);
                    break;
                }
            }
        }
      }
      
      if (!result.success) {
        const lenientConstraints: TeamConstraints = {
            wk: { min: 1, max: 5 }, bat: { min: 2, max: 7 }, ar: { min: 0, max: 5 }, bowl: { min: 2, max: 7 },
            maxFromOneTeam: 8, totalBudget: 120, teamSize: 11,
        };
        const finalAttempt = solveTeamSelection(playersWithPredictions, lenientConstraints);
        if (finalAttempt.success) {
            result = finalAttempt;
            toast.warning('Loaded with lenient role constraints.');
        }
      }

      if (result.success) {
        const xi = result.team;
        setSelectedXI(xi);

        // Fetch real attributions
        const attrResponse = await fetch('http://127.0.0.1:8001/predict_attributions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            xi.players.map((p) => ({
              ...p,
              mu_fp_10: 0, std_fp_10: 0, last_fp: 0, // Dummy values
              match_date: data.info.dates?.[0] || new Date().toISOString().split('T')[0],
            }))
          ),
        });
        
        if (attrResponse.ok) {
          const attributionsData = await attrResponse.json();
          const attributionMap = new Map(attributionsData.map((a: any) => [a.player_id, a.attributions]));
          setPlayersWithAttribution(xi.players.map((player: Player) => ({
            ...player,
            attributions: attributionMap.get(player.player_id) || [],
          })));
        } else {
          // Fallback to mock attributions if API fails
          setPlayersWithAttribution(xi.players.map((player: Player) => ({
            ...player,
            attributions: generateAttributions(player),
          })));
          toast.warning('Could not load real attributions. Using mock data.');
        }

        toast.success('Optimal team selected!');
      } else {
        toast.error(result.error || 'Could not form a valid team.');
        // Fallback to showing all players if team selection fails
        setSelectedXI(null);
        setActiveTab('all-players');
      }
    } catch (error) {
      toast.error(`An unexpected error occurred: ${(error as Error).message}`);
      console.error(error);
    } finally {
      setProcessing(false);
    }
  };

  const handleLoadDemo = async () => {
    try {
      setProcessing(true);
      const response = await fetch('/demo_match.json');
      if (!response.ok) {
        throw new Error('Failed to load demo data');
      }
      const data: MatchData = await response.json();
      setMatchData(data);
      await processMatchData(data);
    } catch (error) {
      toast.error(`Failed to load demo match: ${(error as Error).message}`);
      console.error(error);
      setProcessing(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      const text = await file.text();
      const data: MatchData = JSON.parse(text);
      
      if (!data.info || !data.info.teams || !data.info.players) {
        throw new Error('Invalid match JSON structure');
      }
      setMatchData(data);
      await processMatchData(data);
    } catch (error) {
      toast.error('Failed to parse JSON file. Please check the format.');
      console.error(error);
      setProcessing(false);
    }
  };

  const handleExport = () => {
    if (!selectedXI || !matchData) return;

    const exportData = {
      match_info: {
        teams: matchData.info.teams,
        date: matchData.info.dates?.[0],
        venue: matchData.info.venue,
      },
      recommended_xi: selectedXI.players.map((p: Player) => ({
        player_id: p.player_id, name: p.name, team: p.team, role: p.role,
        credits: p.credits, predicted_fp: p.predicted_fp,
      })),
      total_credits: selectedXI.totalCredits,
      total_predicted_fp: selectedXI.totalPredictedFP,
      role_distribution: selectedXI.roleCounts,
      team_split: selectedXI.teamSplit,
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dream11-prediction-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success('Team exported successfully!');
  };

  const handleReset = () => {
    setMatchData(null);
    toast.info('Ready for new match upload');
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Dream11 Team Builder</h2>
              <p className="text-sm text-muted-foreground">ML-Powered Fantasy Team Selection</p>
            </div>
            <div className="flex items-center gap-2">
              {matchData && (
                <>
                  <Button variant="outline" onClick={handleReset}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    New Match
                  </Button>
                  <Button variant="outline" onClick={handleExport} disabled={!selectedXI}>
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </>
              )}
              <Button variant="outline" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {!matchData ? (
          <div className="max-w-2xl mx-auto">
            <div className="mb-8 text-center">
              <h3 className="text-lg font-semibold mb-2">Welcome to Dream11 Team Builder</h3>
              <p className="text-muted-foreground">
                Upload a Cricsheet-format match JSON file to get ML-powered team recommendations.
              </p>
            </div>
            <FileUpload onFileUpload={handleFileUpload} disabled={processing} />
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">
                  Or
                </span>
              </div>
            </div>
            <div className="text-center">
              <Button onClick={handleLoadDemo} disabled={processing} size="lg">
                Load Demo Match
              </Button>
            </div>
          </div>
        ) : processing ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Processing Match Data</h3>
            <p className="text-muted-foreground">
              Analyzing squads and generating predictions...
            </p>
          </div>
        ) : (
          <>
            <MatchSummary matchData={matchData} />
            {selectedXI && (
              <div className="my-4">
                <ConstraintsInfo 
                  totalCredits={selectedXI.totalCredits}
                  roleCounts={selectedXI.roleCounts}
                  teamSplit={selectedXI.teamSplit}
                  teams={matchData.info.teams}
                />
              </div>
            )}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
              <TabsList>
                <TabsTrigger value="team-display" disabled={!selectedXI}>Recommended XI</TabsTrigger>
                <TabsTrigger value="all-players">All Players ({allPlayers.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="team-display">
                {selectedXI ? (
                  <TeamDisplay team={selectedXI} playersWithAttribution={playersWithAttribution} />
                ) : (
                  <Card className="mt-4 p-8 text-center">
                    <p className="text-muted-foreground">Team selection failed. Try adjusting constraints or check player data.</p>
                  </Card>
                )}
              </TabsContent>
              <TabsContent value="all-players">
                <AllPlayersView players={allPlayers} selectedPlayerIds={new Set(selectedXI?.players.map(p => p.player_id))} teams={matchData.info.teams} />
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  );
}
