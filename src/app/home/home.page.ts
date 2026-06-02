import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, finalize, forkJoin, map, of, switchMap } from 'rxjs';

import { BookCardData } from '../shared/components/book-card/book-card.component';
import { AppBook } from '../shared/models/book.model';
import { GoogleBooksService } from '../shared/services/google-books.service';
import { LibraryDataService } from '../shared/services/library-data.service';
import { UserPreferencesService } from '../shared/services/user-preferences.service';

interface HomeGenreSection {
  genre: string;
  books: AppBook[];
}

@Component({
  selector: 'app-home',
  standalone: false,
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
})
export class HomePage implements OnInit {
  genreSections: HomeGenreSection[] = [];
  errorMessage = '';
  hasPreferredGenres = false;
  isLoading = false;

  private readonly destroyRef = inject(DestroyRef);
  private readonly googleBooksService = inject(GoogleBooksService);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly router = inject(Router);
  private readonly userPreferencesService = inject(UserPreferencesService);

  ngOnInit(): void {
    this.loadHomeBooks();
  }

  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }

  get emptyStateMessage(): string {
    return this.hasPreferredGenres
      ? 'Nenhum livro encontrado para os generos selecionados.'
      : 'Escolha os seus generos preferidos no Perfil.';
  }

  private loadHomeBooks(): void {
    this.userPreferencesService
      .getPreferredGenres()
      .pipe(
        switchMap(genres => {
          this.isLoading = true;
          this.errorMessage = '';
          this.genreSections = [];
          this.hasPreferredGenres = genres.length > 0;

          if (genres.length === 0) {
            return of([]).pipe(
              finalize(() => {
                this.isLoading = false;
              }),
            );
          }

          return forkJoin(
            genres.map(genre =>
              this.googleBooksService.getBooksByGenre(genre, 20).pipe(
                map(books => ({
                  genre,
                  books,
                })),
                catchError(() =>
                  of({
                    genre,
                    books: [],
                  }),
                ),
              ),
            ),
          ).pipe(
            map(sections =>
              sections.filter(
                section => section.books && section.books.length > 0,
              ),
            ),
            catchError(() => {
              this.errorMessage = 'Nao foi possivel carregar sugestoes agora.';
              return of([]);
            }),
            finalize(() => {
              this.isLoading = false;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(sections => {
        this.genreSections = sections;
        this.libraryDataService.saveBooks(
          sections.reduce<AppBook[]>(
            (books, section) => [...books, ...section.books],
            [],
          ),
        );
      });
  }
}
