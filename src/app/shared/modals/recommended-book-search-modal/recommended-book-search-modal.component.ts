import { Component, DestroyRef, Input, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ModalController, ToastController } from '@ionic/angular';
import { catchError, finalize, of } from 'rxjs';

import { AppBook, RecommendedBook } from '../../interfaces/book.interfaces';
import { splitBookAuthors } from '../../utils/book.utils';
import { GoogleBooksService } from '../../services/google-books.service';
import { LibraryDataService } from '../../services/library-data.service';

/**
 * Modal responsavel pela pesquisa de livros recomendados para uma avaliacao.
 *
 * Funcionalidades:
 * - Pesquisa no Google Books
 * - Exclusao de livros ja selecionados
 * - Conversao do livro para o modelo de recomendacao
 */
@Component({
  selector: 'app-recommended-book-search-modal',
  standalone: false,
  templateUrl: './recommended-book-search-modal.component.html',
  styleUrls: ['./recommended-book-search-modal.component.scss'],
})
export class RecommendedBookSearchModalComponent {
  @Input() excludedBookIds: string[] = [];

  books: AppBook[] = [];
  errorMessage = '';
  isLoading = false;
  searchTerm = '';

  private readonly destroyRef = inject(DestroyRef);
  private readonly googleBooksService = inject(GoogleBooksService);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly modalController = inject(ModalController);
  private readonly toastController = inject(ToastController);

  /**
   * Executa a pesquisa e remove resultados ja excluidos pelo formulario pai.
   */
  search(): void {
    const term = this.searchTerm.trim();

    if (term.length < 2) {
      void this.presentToast('Escreva pelo menos 2 caracteres para pesquisar.');
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.googleBooksService
      .searchRecommendedBooks(term, 12)
      .pipe(
        catchError(() => {
          this.errorMessage = 'Nao foi possivel pesquisar livros agora.';
          return of([]);
        }),
        finalize(() => {
          this.isLoading = false;
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(books => {
        const excludedIds = new Set(this.excludedBookIds);
        this.books = books.filter(book => !excludedIds.has(book.id));
        this.libraryDataService.saveBooks(this.books);

        if (this.books.length === 0 && !this.errorMessage) {
          this.errorMessage = 'Nenhum livro encontrado para esta pesquisa.';
        }
      });
  }

  /**
   * Confirma o livro escolhido e fecha o modal.
   */
  async selectBook(book: AppBook): Promise<void> {
    await this.modalController.dismiss(this.toRecommendedBook(book), 'select');
  }

  /**
   * Fecha o modal sem selecionar livro.
   */
  async cancel(): Promise<void> {
    await this.modalController.dismiss(null, 'cancel');
  }

  /**
   * Converte o livro da app no formato enxuto guardado na avaliacao.
   */
  private toRecommendedBook(book: AppBook): RecommendedBook {
    return {
      id: book.id,
      title: book.title,
      authors: splitBookAuthors(book.author),
      thumbnail: book.thumbnail,
    };
  }

  /**
   * Apresenta uma mensagem curta no rodape do modal.
   */
  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      position: 'bottom',
    });

    await toast.present();
  }
}
