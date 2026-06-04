import { Component, EventEmitter, Input, Output } from '@angular/core';

import { BookCardData } from '../../interfaces/book.interfaces';

export type BooksGridLayout = 'grid' | 'scroll';

export interface BookSelectionChange {
  book: BookCardData;
  selected: boolean;
}

/**
 * Componente responsavel por exibir livros em grelha ou lista horizontal.
 *
 * Funcionalidades:
 * - Layout em grelha
 * - Layout com scroll horizontal
 * - Encaminhamento do clique no livro
 */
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
  @Input() selectable = false;
  @Input() selectedBookIds: ReadonlyArray<string | number> = [];

  @Output() bookClick = new EventEmitter<BookCardData>();
  @Output() bookSelect = new EventEmitter<BookSelectionChange>();

  /**
   * Reemite o livro selecionado para a pagina dona da lista.
   */
  onBookClick(book: BookCardData): void {
    if (this.selectable) {
      return;
    }

    this.bookClick.emit(book);
  }

  /**
   * Alterna a selecao de um livro quando o grid esta em modo de edicao.
   */
  onSelectionToggle(book: BookCardData): void {
    if (!this.selectable || book.id === undefined || book.id === null) {
      return;
    }

    this.bookSelect.emit({
      book,
      selected: !this.isBookSelected(book),
    });
  }

  /**
   * Indica se o livro esta selecionado no grid.
   */
  isBookSelected(book: BookCardData): boolean {
    if (book.id === undefined || book.id === null) {
      return false;
    }

    const bookId = String(book.id);
    return this.selectedBookIds.some(selectedBookId => String(selectedBookId) === bookId);
  }
}
