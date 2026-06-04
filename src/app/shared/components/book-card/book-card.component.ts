import { Component, EventEmitter, Input, Output } from '@angular/core';

import { BookCardData } from '../../interfaces/book.interfaces';
import { NO_BOOK_COVER } from '../../constants/app.constants';

export type { BookCardData };

/**
 * Componente responsavel por exibir a capa, titulo e autor de um livro.
 *
 * Funcionalidades:
 * - Suporte a dados por objeto ou propriedades individuais
 * - Fallback de capa quando nao ha imagem
 * - Emissao opcional de clique
 */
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

  /**
   * Titulo exibido no card.
   */
  get displayTitle(): string {
    return this.book?.title ?? this.title;
  }

  /**
   * Autor exibido no card.
   */
  get displayAuthor(): string {
    return this.book?.author ?? this.author;
  }

  /**
   * Escolhe a melhor capa disponivel mantendo a ordem de fallback existente.
   */
  get coverSrc(): string {
    return (
      this.coverUrl ||
      this.book?.thumbnail ||
      this.book?.coverUrl ||
      this.book?.image ||
      this.book?.cover ||
      NO_BOOK_COVER
    );
  }

  /**
   * Emite o livro quando o card esta configurado como clicavel.
   */
  onCardClick(): void {
    if (this.button) {
      this.bookClick.emit(this.book);
    }
  }
}
