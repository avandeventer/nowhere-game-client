import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Location } from '../assets/location';
import { getPlayerColor } from '../assets/player-colors';

@Component({
  selector: 'app-location-display',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './location-display.component.html',
  styleUrl: './location-display.component.scss'
})
export class LocationDisplayComponent {
  @Input() location: Location | null = null;
  @Input() players: { authorId: string; displayName: string }[] = [];
  @Input() outcomeDisplay: string[] = [];

  getBubbleColor(index: number): string {
    return getPlayerColor(index);
  }
}
