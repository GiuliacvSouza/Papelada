import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap } from 'rxjs';

import {
  AppBook,
  GoogleBook,
  GoogleBooksResponse,
  RankedAppBook,
} from '../interfaces/book.interfaces';
import {
  mapGoogleBook,
  rankBookForSearch,
  removeDuplicateBooksById,
} from '../utils/book.utils';
import { environment } from '../../../environments/environment';

/**
 * Servico responsavel por consultar o Google Books e normalizar resultados.
 *
 * Funcionalidades:
 * - Pesquisa simples e avancada de livros
 * - Livros populares e por genero
 * - Cache de conteudo local e resultados por genero
 * - Extracao de generos disponiveis
 */
@Injectable({
  providedIn: 'root',
})
export class GoogleBooksService {
  private readonly apiUrl = 'https://www.googleapis.com/books/v1/volumes';
  private readonly contentUrl = 'assets/data/library-content.json';
  private readonly defaultContent: LibraryContentJson = {
    popularBooksQuery: 'subject:fiction',
    fallbackGenres: [
      'Fiction',
      'Fantasy',
      'Mystery',
      'Romance',
      'Science Fiction',
    ],
    genreSourceQueries: [
      'subject:fiction',
      'subject:juvenile fiction',
      'subject:romance',
      'subject:mystery',
      'subject:fantasy',
    ],
  };
  private readonly booksByGenreCache = new Map<string, Observable<AppBook[]>>();
  private availableGenresCache$?: Observable<string[]>;
  private contentCache$?: Observable<LibraryContentJson>;

  constructor(private readonly http: HttpClient) {}

  /**
   * Pesquisa livros pela query informada.
   */
  searchBooks(query: string, maxResults = 18): Observable<AppBook[]> {
    return this.fetchBooks(query, maxResults);
  }

  /**
   * Pesquisa livros para recomendacao dentro de um comentario.
   */
  searchRecommendedBooks(term: string, maxResults = 12): Observable<AppBook[]> {
    const normalizedTerm = term.trim();

    if (!normalizedTerm) {
      return this.fetchBooks('livros', maxResults);
    }

    return forkJoin([
      this.fetchBooks(`intitle:${normalizedTerm}`, maxResults),
      this.fetchBooks(normalizedTerm, maxResults),
    ]).pipe(
      map(results => this.mergeBookResults(results)),
      map(removeDuplicateBooksById),
      map(books => books.slice(0, maxResults)),
    );
  }

  /**
   * Pesquisa os livros populares configurados no conteudo local.
   */
  searchPopularBooks(maxResults = 40): Observable<AppBook[]> {
    return this.getLibraryContent().pipe(
      switchMap(content => this.fetchBooks(content.popularBooksQuery, maxResults)),
    );
  }

  /**
   * Obtem generos conhecidos a partir do ficheiro local e dos livros da API.
   */
  getAvailableGenres(): Observable<string[]> {
    if (!this.availableGenresCache$) {
      this.availableGenresCache$ = this.getLibraryContent().pipe(
        switchMap(content =>
          forkJoin(
            content.genreSourceQueries.map(query => this.fetchBooks(query, 40)),
          ).pipe(
            map(results => ({
              content,
              books: this.mergeBookResults(results),
            })),
            catchError(() =>
              of({
                content,
                books: [],
              }),
            ),
          ),
        ),
        map(results =>
          Array.from(
            new Set(
              [
                ...results.content.fallbackGenres,
                ...results.books.reduce<string[]>(
                  (categories, book) => [...categories, ...book.categories],
                  [],
                ),
              ]
                .map(category => category.trim())
                .filter(Boolean),
            ),
          ).sort((a, b) => a.localeCompare(b)),
        ),
        shareReplay(1),
      );
    }

    return this.availableGenresCache$;
  }

  /**
   * Obtem livros por genero com cache por genero e limite.
   */
  getBooksByGenre(genre: string, maxResults = 20): Observable<AppBook[]> {
    const normalizedGenre = genre.trim();
    const cacheKey = `${normalizedGenre.toLowerCase()}-${maxResults}`;

    if (!this.booksByGenreCache.has(cacheKey)) {
      const query = `subject:${normalizedGenre}`;
      const request$ = this.fetchBooks(query, maxResults).pipe(shareReplay(1));
      this.booksByGenreCache.set(cacheKey, request$);
    }

    return this.booksByGenreCache.get(cacheKey) as Observable<AppBook[]>;
  }

  /**
   * Executa pesquisa avancada por autor, titulo e termo livre com ranking local.
   */
  searchAdvancedBooks(
    term: string,
    maxResults = 40,
  ): Observable<RankedAppBook[]> {
    const normalizedTerm = term.trim();

    if (!normalizedTerm) {
      return this.searchPopularBooks(maxResults).pipe(
        map(books => books.map(book => ({ ...book, score: 0 }))),
      );
    }

    const queries = [
      `inauthor:${normalizedTerm}`,
      `intitle:${normalizedTerm}`,
      normalizedTerm,
    ];

    return forkJoin(
      queries.map(query => this.fetchBooks(query, maxResults)),
    ).pipe(
      map(results => this.mergeBookResults(results)),
      map(removeDuplicateBooksById),
      map(books =>
        books
          .map(book => ({
            ...book,
            score: rankBookForSearch(book, normalizedTerm),
          }))
          .filter(book => book.score > 0)
          .sort((a, b) => b.score - a.score),
      ),
    );
  }

  /**
   * Obtem os detalhes de um livro pelo id do Google Books.
   */
  getBookById(id: string): Observable<AppBook> {
    const params = new HttpParams().set('key', environment.googleApiKey);
    return this.http
      .get<GoogleBook>(`${this.apiUrl}/${id}`, { params })
      .pipe(map(mapGoogleBook));
  }

  /**
   * Executa uma chamada HTTP ao Google Books com os parametros comuns da app.
   */
  private fetchBooks(query: string, maxResults: number): Observable<AppBook[]> {
    const params = new HttpParams()
      .set('q', query.trim() || 'livros')
      .set('maxResults', maxResults)
      .set('printType', 'books')
      .set('langRestrict', 'pt');

    // Envia a chave configurada no ambiente sem alterar os demais parametros.
    const paramsWithKey = params.set('key', environment.googleApiKey);

    return this.http
      .get<GoogleBooksResponse>(this.apiUrl, { params: paramsWithKey })
      .pipe(map(response => (response.items ?? []).map(mapGoogleBook)));
  }

  /**
   * Carrega e guarda em cache o conteudo local de configuracao da biblioteca.
   */
  private getLibraryContent(): Observable<LibraryContentJson> {
    if (!this.contentCache$) {
      this.contentCache$ = this.http
        .get<LibraryContentJson>(this.contentUrl)
        .pipe(
          map(content => this.normalizeLibraryContent(content)),
          catchError(() => of(this.defaultContent)),
          shareReplay(1),
        );
    }

    return this.contentCache$;
  }

  /**
   * Completa configuracoes ausentes com os valores padrao.
   */
  private normalizeLibraryContent(content: Partial<LibraryContentJson>): LibraryContentJson {
    return {
      popularBooksQuery:
        content.popularBooksQuery?.trim() || this.defaultContent.popularBooksQuery,
      fallbackGenres: this.normalizeStringList(
        content.fallbackGenres,
        this.defaultContent.fallbackGenres,
      ),
      genreSourceQueries: this.normalizeStringList(
        content.genreSourceQueries,
        this.defaultContent.genreSourceQueries,
      ),
    };
  }

  /**
   * Normaliza listas vindas de JSON externo e aplica fallback quando vazias.
   */
  private normalizeStringList(value: unknown, fallback: string[]): string[] {
    if (!Array.isArray(value)) {
      return fallback;
    }

    const items = value
      .filter((item): item is string => typeof item === 'string')
      .map(item => item.trim())
      .filter(Boolean);

    return items.length > 0 ? items : fallback;
  }

  /**
   * Junta listas de resultados preservando a ordem original de cada request.
   */
  private mergeBookResults(results: readonly AppBook[][]): AppBook[] {
    return results.reduce<AppBook[]>(
      (allBooks, books) => allBooks.concat(books),
      [],
    );
  }
}

interface LibraryContentJson {
  popularBooksQuery: string;
  fallbackGenres: string[];
  genreSourceQueries: string[];
}
