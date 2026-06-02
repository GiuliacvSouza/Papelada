import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-rating-stars',
  standalone: false,
  templateUrl: './rating-stars.component.html',
  styleUrls: ['./rating-stars.component.scss'],
})
export class RatingStarsComponent {
  @Input() rating = 0;
  @Input() readonly = false;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';

  @Output() ratingChange = new EventEmitter<number>();

  readonly starValues = [1, 2, 3, 4, 5];

  getStarIcon(value: number): string {
    const fullStars = Math.floor(this.rating);

    if (value <= fullStars) {
      return 'star';
    }

    if (this.readonly && value === fullStars + 1 && this.rating % 1 >= 0.5) {
      return 'star-half';
    }

    return 'star-outline';
  }

  selectRating(value: number): void {
    if (this.readonly) {
      return;
    }

    this.ratingChange.emit(value);
  }
}
