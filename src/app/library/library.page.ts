import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { BookCardData } from '../shared/interfaces/book.interfaces';
import {
  LibraryBook,
  LibraryDataService,
  ReadingStatus,
} from '../shared/services/library-data.service';

export type BookStatus = ReadingStatus;

/**
 * Pagina responsavel pela biblioteca do utilizador.
 *
 * Funcionalidades:
 * - Listagem de leituras guardadas
 * - Filtro por estado de leitura
 * - Navegacao para detalhes do livro
 */
@Component({
  selector: 'app-library',
  standalone: false,
  templateUrl: './library.page.html',
  styleUrls: ['./library.page.scss'],
})
export class LibraryPage implements OnInit {
  selectedSegment: BookStatus = 'concluidas';
  books: LibraryBook[] = [];

  private readonly destroyRef = inject(DestroyRef);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly router = inject(Router);

  /**
   * Observa as leituras persistidas do utilizador ativo.
   */
  ngOnInit(): void {
    this.libraryDataService
      .getReadings()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(books => {
        this.books = books;
      });
  }

  /**
   * Devolve apenas os livros do segmento selecionado.
   */
  get filteredBooks(): LibraryBook[] {
    return this.books.filter(book => book.status === this.selectedSegment);
  }

  /**
   * Atualiza o segmento selecionado pelo ion-segment.
   */
  onSegmentChange(event: CustomEvent): void {
    this.selectedSegment = event.detail.value as BookStatus;
  }

  /**
   * Navega para o detalhe do livro selecionado.
   */
  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }
}
