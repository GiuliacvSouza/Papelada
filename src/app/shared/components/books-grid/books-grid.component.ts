import { Component, EventEmitter, Input, Output } from '@angular/core';

import { BookCardData } from '../book-card/book-card.component';

export type BooksGridLayout = 'grid' | 'scroll';

@Component({
  selector: 'app-books-grid',
  standalone: false,
  templateUrl: './books-grid.component.html',
  styleUrls: ['./books-grid.component.scss'],
})
export class BooksGridComponent {
  @Input() books: readonly BookCardData[] = [];
  @Input() button = false;
  @Input() layout: BooksGridLayout = 'grid';

  @Output() bookClick = new EventEmitter<any>();

  onBookClick(book: BookCardData): void {
    this.bookClick.emit(book);
  }
}
