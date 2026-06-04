import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import {
  Observable,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';

import { BookCardData } from '../shared/interfaces/book.interfaces';
import { RankedAppBook } from '../shared/interfaces/book.interfaces';
import { GoogleBooksService } from '../shared/services/google-books.service';
import { LibraryDataService } from '../shared/services/library-data.service';

/**
 * Pagina responsavel pela pesquisa de livros.
 *
 * Funcionalidades:
 * - Pesquisa por termo com debounce
 * - Exibicao de livros populares quando a pesquisa esta vazia
 * - Ranking local dos resultados
 */
@Component({
  selector: 'app-search',
  standalone: false,
  templateUrl: './search.page.html',
  styleUrls: ['./search.page.scss'],
})
export class SearchPage implements OnInit {
  books: RankedAppBook[] = [];
  errorMessage = '';
  isLoading = false;
  sectionTitle = 'Mais Populares';

  private readonly destroyRef = inject(DestroyRef);
  private readonly googleBooksService = inject(GoogleBooksService);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly router = inject(Router);
  private readonly searchTerms = new Subject<string>();

  /**
   * Configura o fluxo de pesquisa e evita chamadas repetidas durante a digitacao.
   */
  ngOnInit(): void {
    this.searchTerms
      .pipe(
        startWith(''),
        map(term => term.trim()),
        debounceTime(400),
        distinctUntilChanged(),
        switchMap(term => this.loadBooks(term)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(books => {
        this.books = books;
        this.libraryDataService.saveBooks(books);
      });
  }

  /**
   * Envia alteracoes do ion-searchbar para o fluxo de pesquisa.
   */
  onSearchChange(event: Event): void {
    const searchEvent = event as CustomEvent<{
      value?: string | null;
    }>;

    this.searchTerms.next(searchEvent.detail.value?.trim() || '');
  }

  /**
   * Navega para o detalhe do livro selecionado.
   */
  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate([
        '/book-detail',
        book.id,
      ]);
    }
  }

  /**
   * Carrega livros pelo termo atual e atualiza os estados da pagina.
   */
  private loadBooks(query: string): Observable<RankedAppBook[]> {
    const trimmedQuery = query.trim();

    this.isLoading = true;
    this.errorMessage = '';
    this.sectionTitle = trimmedQuery ? 'Resultados' : 'Mais Populares';

    return this.googleBooksService
      .searchAdvancedBooks(trimmedQuery, 40)
      .pipe(
        catchError(() => {
          this.errorMessage =
            'Nao foi possivel carregar os livros agora.';

          return of([]);
        }),

        finalize(() => {
          this.isLoading = false;
        }),
      );
  }
}
