import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NO_BOOK_COVER } from '../../models/book.model';

export interface BookCardData {
  id?: string | number;
  title: string;
  author: string;
  thumbnail?: string;
  coverUrl?: string;
  image?: string;
  cover?: string;
}

@Component({
  selector: 'app-book-card',
  standalone: false,
  templateUrl: './book-card.component.html',
  styleUrls: ['./book-card.component.scss'],
})
export class BookCardComponent {
  @Input() book?: BookCardData;
  @Input() title = '';
  @Input() author = '';
  @Input() coverUrl = '';
  @Input() button = false;

  @Output() bookClick = new EventEmitter<BookCardData | undefined>();

  get displayTitle(): string {
    return this.book?.title ?? this.title;
  }

  get displayAuthor(): string {
    return this.book?.author ?? this.author;
  }

  get coverSrc(): string {
    return this.coverUrl || this.book?.thumbnail || this.book?.coverUrl || this.book?.image || this.book?.cover || NO_BOOK_COVER;
  }

  onCardClick(): void {
    if (this.button) {
      this.bookClick.emit(this.book);
    }
  }

}
