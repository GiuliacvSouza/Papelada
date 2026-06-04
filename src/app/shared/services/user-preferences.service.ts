import { Injectable, inject } from '@angular/core';
import { Observable, distinctUntilChanged, map, shareReplay } from 'rxjs';

import { LibraryDataService } from './library-data.service';

/**
 * Servico responsavel pelas preferencias de leitura do utilizador.
 *
 * Funcionalidades:
 * - Observacao de generos preferidos
 * - Persistencia de preferencias no perfil
 * - Normalizacao de listas de generos
 */
@Injectable({
  providedIn: 'root',
})
export class UserPreferencesService {
  private readonly libraryDataService = inject(LibraryDataService);

  readonly preferredGenres$ = this.libraryDataService.getProfile().pipe(
    map(profile => profile.favoriteGenres),
    distinctUntilChanged((previousGenres, currentGenres) =>
      this.areGenresEqual(previousGenres, currentGenres),
    ),
    shareReplay(1),
  );

  /**
   * Observa a lista normalizada de generos preferidos.
   */
  getPreferredGenres(): Observable<string[]> {
    return this.preferredGenres$;
  }

  /**
   * Guarda os generos preferidos no perfil do utilizador.
   */
  savePreferredGenres(genres: readonly string[]): void {
    this.libraryDataService.updateProfile({
      favoriteGenres: this.normalizeGenres(genres),
    });
  }

  /**
   * Remove todos os generos preferidos.
   */
  clearPreferredGenres(): void {
    this.libraryDataService.updateProfile({
      favoriteGenres: [],
    });
  }

  /**
   * Remove espacos, entradas vazias e duplicados.
   */
  private normalizeGenres(genres: readonly string[]): string[] {
    return Array.from(
      new Set(
        genres
          .map(genre => genre.trim())
          .filter(Boolean),
      ),
    );
  }

  /**
   * Compara listas de generos preservando a ordem selecionada.
   */
  private areGenresEqual(
    previousGenres: readonly string[],
    currentGenres: readonly string[],
  ): boolean {
    return (
      previousGenres.length === currentGenres.length &&
      previousGenres.every((genre, index) => genre === currentGenres[index])
    );
  }
}
