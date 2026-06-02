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

import { BookCardData } from '../shared/components/book-card/book-card.component';
import { RankedAppBook } from '../shared/models/book.model';
import { GoogleBooksService } from '../shared/services/google-books.service';
import { LibraryDataService } from '../shared/services/library-data.service';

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

  onSearchChange(event: Event): void {
    const searchEvent = event as CustomEvent<{
      value?: string | null;
    }>;

    this.searchTerms.next(searchEvent.detail.value?.trim() || '');
  }

  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate([
        '/book-detail',
        book.id,
      ]);
    }
  }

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
