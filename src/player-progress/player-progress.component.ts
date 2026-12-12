import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameService } from '../services/game-session.service';
import { Player } from '../assets/player';
import { getPlayerColor } from '../assets/player-colors';

/**
 * Bubbles plus "X of Y players <statusLabel>" for whichever per-player flag map the parent passes:
 * ActiveGameStateSession.isPlayerDone ("completed") or ActivePlayerSession.isPlayerReadyToWrite
 * ("are ready"). The two never apply at the same time, so one instance serves both.
 */
@Component({
  selector: 'app-player-progress',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './player-progress.component.html',
  styleUrl: './player-progress.component.scss'
})
export class PlayerProgressComponent implements OnInit, OnChanges {
  @Input() gameCode: string = '';
  @Input() playerFlags: Map<string, boolean> = new Map();
  @Input() statusLabel: string = 'completed';

  players: Player[] = [];
  completedPlayers: string[] = [];
  isVisible = false;

  constructor(private gameService: GameService) {}

  ngOnInit() {
    if (this.gameCode) {
      this.loadPlayers();
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['playerFlags'] && this.playerFlags) {
      this.updateCompletedPlayers();
    }

    if (changes['gameState']) {
      this.loadPlayers();
    }
  }

  private loadPlayers() {
    console.log('Loading players for game code:', this.gameCode);
    this.gameService.getPlayers(this.gameCode).subscribe({
      next: (players) => {
        this.players = players;
        this.updateCompletedPlayers();
      },
      error: (error) => {
        console.error('Error loading players:', error);
      }
    });
  }

  private updateCompletedPlayers() {
    if (!this.playerFlags || !this.players.length) {
      return;
    }

    const newCompletedPlayers: string[] = [];

    this.players.forEach(player => {
      if (this.playerFlags.get(player.authorId) === true) {
        newCompletedPlayers.push(player.authorId);
      }
    });

    // Update visibility based on whether any players have the flag set
    this.isVisible = newCompletedPlayers.length > 0;

    this.completedPlayers = newCompletedPlayers;
  }

  getPlayerName(playerId: string): string {
    const player = this.players.find(p => p.authorId === playerId);
    return player ? player.userName : 'Unknown Player';
  }

  getPlayerClass(playerId: string): string {
    const player = this.players.find(p => p.authorId === playerId);
    return player && player.playerClass ? ` - ${player.playerClass.name}` : '';
  }

  getPlayerProgress(): number {
    if (!this.players.length) return 0;
    return (this.completedPlayers.length / this.players.length) * 100;
  }


  getBubbleColor(index: number): string {
    return getPlayerColor(index);
  }
}
