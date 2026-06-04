import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, finalize, forkJoin, map, of, switchMap } from 'rxjs';

import { BookCardData } from '../shared/interfaces/book.interfaces';
import { AppBook } from '../shared/interfaces/book.interfaces';
import { GoogleBooksService } from '../shared/services/google-books.service';
import { LibraryDataService } from '../shared/services/library-data.service';
import { UserPreferencesService } from '../shared/services/user-preferences.service';

interface HomeGenreSection {
  genre: string;
  books: AppBook[];
}

/**
 * Pagina responsavel pela home personalizada por generos preferidos.
 *
 * Funcionalidades:
 * - Carregamento de generos preferidos
 * - Sugestoes de livros por genero
 * - Navegacao para detalhes do livro
 */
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

  /**
   * Inicia o carregamento das secoes da home.
   */
  ngOnInit(): void {
    this.loadHomeBooks();
  }

  /**
   * Navega para o detalhe do livro selecionado.
   */
  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }

  /**
   * Mensagem exibida quando nao ha livros para mostrar.
   */
  get emptyStateMessage(): string {
    return this.hasPreferredGenres
      ? 'Nenhum livro encontrado para os generos selecionados.'
      : 'Escolha os seus generos preferidos no Perfil.';
  }

  /**
   * Carrega livros por genero preferido evitando chamadas quando nao ha generos.
   */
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
        this.libraryDataService.saveBooks(this.getSectionBooks(sections));
      });
  }

  /**
   * Junta os livros das secoes mantendo a ordem de exibicao.
   */
  private getSectionBooks(sections: readonly HomeGenreSection[]): AppBook[] {
    return sections.reduce<AppBook[]>(
      (books, section) => books.concat(section.books),
      [],
    );
  }
}
