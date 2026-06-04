import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalController, ToastController } from '@ionic/angular';
import { EMPTY, catchError, finalize, firstValueFrom, map, of, switchMap } from 'rxjs';

import {
  Colecao,
  FilterList,
  FilterModalComponent,
  FilterResult,
} from '../shared/modals/filter-modal/filter-modal.component';
import { BookCardData } from '../shared/interfaces/book.interfaces';
import { AppBook, RecommendedBook } from '../shared/interfaces/book.interfaces';
import { getRecommendedBookAuthors as formatRecommendedBookAuthors } from '../shared/utils/book.utils';
import { BookShareService } from '../shared/services/book-share.service';
import { GoogleBooksService } from '../shared/services/google-books.service';
import {
  BookReview,
  LibraryDataService,
  ReadingStatus,
} from '../shared/services/library-data.service';
import {
  ReviewModalComponent,
  ReviewModalResult,
} from '../shared/modals/review-modal/review-modal.component';

/**
 * Pagina responsavel pelos detalhes de um livro.
 *
 * Funcionalidades:
 * - Carregamento de metadados do Google Books
 * - Inclusao do livro em leituras e colecoes
 * - Partilha de livro
 * - Avaliacoes com fotos e recomendacoes
 */
@Component({
  selector: 'app-book-detail',
  standalone: false,
  templateUrl: './book-detail.page.html',
  styleUrls: ['./book-detail.page.scss'],
})
export class BookDetailPage implements OnInit {
  book?: AppBook;
  similarBooks: AppBook[] = [];
  reviews: BookReview[] = [];
  descriptionExpanded = false;
  errorMessage = '';
  isLoading = false;
  readingAdded = false;
  selectedPhoto = '';
  private activeUserId = 0;

  private readonly destroyRef = inject(DestroyRef);
  private readonly bookShareService = inject(BookShareService);
  private readonly googleBooksService = inject(GoogleBooksService);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly modalController = inject(ModalController);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);

  /**
   * Carrega o livro da rota, mantem o utilizador ativo e inicia dados dependentes.
   */
  ngOnInit(): void {
    this.libraryDataService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(profile => {
        this.activeUserId = profile.id;
      });

    this.route.paramMap
      .pipe(
        switchMap(params => {
          const bookId = params.get('id');

          if (!bookId) {
            this.router.navigate(['/search']);
            return EMPTY;
          }

          this.isLoading = true;
          this.errorMessage = '';
          this.descriptionExpanded = false;

          return this.googleBooksService.getBookById(bookId).pipe(
            catchError(() => {
              this.errorMessage = 'Nao foi possivel carregar os detalhes deste livro.';
              return EMPTY;
            }),
            finalize(() => {
              this.isLoading = false;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(book => {
        this.book = book;
        this.libraryDataService.saveBook(book);
        this.readingAdded = this.libraryDataService.hasBookInAnyCollection(book.id);
        this.loadReviews(book.id);
        this.loadSimilarBooks(book);
      });
  }

  /**
   * Devolve os metadados exibidos abaixo do titulo do livro.
   */
  get metadata(): string[] {
    if (!this.book) {
      return [];
    }

    return [
      this.book.publisher,
      this.book.publishedDate,
      this.book.pageCount ? `${this.book.pageCount} paginas` : '',
      this.book.categories[0] || '',
    ].filter(Boolean);
  }

  /**
   * Calcula a media das avaliacoes da aplicacao.
   */
  get averageReviewRating(): number {
    if (this.reviews.length === 0) {
      return 0;
    }

    const total = this.reviews.reduce((sum, review) => sum + review.rating, 0);
    return total / this.reviews.length;
  }

  /**
   * Escolhe a nota exibida entre avaliacoes locais e nota do Google Books.
   */
  get displayedRating(): number {
    return this.reviews.length > 0
      ? this.averageReviewRating
      : this.book?.rating ?? 0;
  }

  /**
   * Escolhe a quantidade exibida entre avaliacoes locais e contagem da API.
   */
  get displayedRatingCount(): number {
    return this.reviews.length > 0
      ? this.reviews.length
      : this.book?.ratingsCount ?? 0;
  }

  /**
   * Formata a nota para exibicao no template.
   */
  get displayedRatingLabel(): string {
    return this.displayedRating > 0
      ? `${this.displayedRating.toFixed(1)}/5`
      : 'Sem nota';
  }

  /**
   * Converte uma nota numerica na lista de icones de estrela.
   */
  getStars(rating: number): string[] {
    const stars: string[] = [];
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    const empty = 5 - full - (half ? 1 : 0);

    for (let i = 0; i < full; i++) {
      stars.push('star');
    }
    if (half) {
      stars.push('star-half');
    }
    for (let i = 0; i < empty; i++) {
      stars.push('star-outline');
    }

    return stars;
  }

  /**
   * Alterna a exibicao completa da descricao.
   */
  toggleDescription(): void {
    this.descriptionExpanded = !this.descriptionExpanded;
  }

  /**
   * Adiciona o livro atual a lista ativa de leitura.
   */
  addReading(): void {
    if (!this.book || this.readingAdded) {
      return;
    }

    this.libraryDataService.addReading(this.book, 'ativas');
    this.readingAdded = true;
  }

  /**
   * Partilha o livro atual usando a melhor opcao disponivel na plataforma.
   */
  async shareBook(): Promise<void> {
    if (!this.book) {
      return;
    }

    try {
      const result = await this.bookShareService.shareBook(this.book);

      if (result === 'copied') {
        await this.presentToast('Link do livro copiado para a area de transferencia.');
      }
    } catch {
      await this.presentToast('Nao foi possivel partilhar este livro.');
    }
  }

  /**
   * Abre o modal de listas e colecoes ja preenchido com o estado atual do livro.
   */
  async openFilterModal(): Promise<void> {
    if (!this.book) {
      return;
    }

    const currentBook = this.book;
    const allCollections = await firstValueFrom(this.libraryDataService.getCollections());
    const systemCollections = allCollections.filter(c => c.type === 'SISTEMA');
    const personalCollections = allCollections.filter(c => c.type === 'PERSONALIZADA');

    let initialLista: FilterList = '';
    for (const c of systemCollections) {
      if (c.bookIds.includes(currentBook.id)) {
        switch (c.systemCategory) {
          case 'ATIVA':
            initialLista = 'ativa';
            break;
          case 'PENDENTE':
            initialLista = 'pendente';
            break;
          case 'CONCLUIDA':
            initialLista = 'concluida';
            break;
          case 'INTERROMPIDA':
            initialLista = 'interrompida';
            break;
        }
        break;
      }
    }

    const colecoes: Colecao[] = personalCollections.map(col => ({
      id: col.id,
      nome: col.name,
      checked: col.bookIds.includes(currentBook.id),
    }));

    const modal = await this.modalController.create({
      component: FilterModalComponent,
      componentProps: {
        initialLista,
        initialColecoes: colecoes,
      },
    });

    await modal.present();

    const { data, role } = await modal.onDidDismiss();
    if (role === 'apply' && data) {
      const result: FilterResult = data as FilterResult;

      const status = this.mapListaToStatus(result.lista);

      if (status) {
        this.libraryDataService.addReading(currentBook, status);
      } else {
        this.libraryDataService.removeReading(currentBook.id);
      }

      result.colecoes.forEach(col => {
        if (col.checked) {
          this.libraryDataService.addBookToCollection(col.id, currentBook);
        } else {
          this.libraryDataService.removeBookFromCollection(col.id, currentBook);
        }
      });

      this.readingAdded = this.libraryDataService.hasBookInAnyCollection(currentBook.id);
    }
  }

  /**
   * Converte o valor visual do modal para o estado interno de leitura.
   */
  private mapListaToStatus(lista: FilterList): ReadingStatus | null {
    switch (lista) {
      case 'ativa':
        return 'ativas';
      case 'pendente':
        return 'pendentes';
      case 'concluida':
        return 'concluidas';
      case 'interrompida':
        return 'interrompidas';
      default:
        return null;
    }
  }

  /**
   * Abre o modal para criar uma nova avaliacao.
   */
  async addReview(): Promise<void> {
    await this.openReviewModal();
  }

  /**
   * Abre o modal para editar uma avaliacao existente.
   */
  async editReview(review: BookReview): Promise<void> {
    await this.openReviewModal(review);
  }

  /**
   * Abre a pre-visualizacao de uma foto de avaliacao.
   */
  openPhoto(photo: string): void {
    this.selectedPhoto = photo;
  }

  /**
   * Fecha a pre-visualizacao de foto.
   */
  closePhoto(): void {
    this.selectedPhoto = '';
  }

  /**
   * Indica se a avaliacao pertence ao utilizador ativo.
   */
  canEditReview(review: BookReview): boolean {
    return review.userId === this.activeUserId;
  }

  /**
   * Navega para outro livro selecionado na lista de semelhantes.
   */
  onSimilarBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }

  /**
   * Navega para um livro recomendado dentro de uma avaliacao.
   */
  onRecommendedBookClick(book: RecommendedBook): void {
    this.router.navigate(['/book-detail', book.id]);
  }

  /**
   * Formata os autores de um livro recomendado.
   */
  getRecommendedBookAuthors(book: RecommendedBook): string {
    return formatRecommendedBookAuthors(book);
  }

  /**
   * Carrega livros semelhantes e guarda os resultados para reutilizacao local.
   */
  private loadSimilarBooks(book: AppBook): void {
    const query = this.getSimilarBooksQuery(book);

    this.googleBooksService
      .searchBooks(query, 8)
      .pipe(
        map(books => books.filter(similarBook => similarBook.id !== book.id).slice(0, 4)),
        catchError(() => of([])),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(books => {
        this.similarBooks = books;
        this.libraryDataService.saveBooks(books);
      });
  }

  /**
   * Escolhe a melhor query para encontrar livros parecidos.
   */
  private getSimilarBooksQuery(book: AppBook): string {
    if (book.categories.length > 0) {
      return `subject:${book.categories[0]}`;
    }

    if (book.author && book.author !== 'Autor desconhecido') {
      return `inauthor:${book.author}`;
    }

    return book.title;
  }

  /**
   * Mantem as avaliacoes do livro atual sincronizadas com a base local.
   */
  private loadReviews(bookId: string): void {
    this.libraryDataService
      .getReviews(bookId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(reviews => {
        this.reviews = reviews;
      });
  }

  /**
   * Abre o modal de avaliacao e persiste criacao ou edicao quando confirmado.
   */
  private async openReviewModal(review?: BookReview): Promise<void> {
    if (!this.book) {
      return;
    }

    const modal = await this.modalController.create({
      component: ReviewModalComponent,
      componentProps: {
        review,
        currentBookId: this.book.id,
      },
    });

    await modal.present();

    const { data, role } = await modal.onDidDismiss<ReviewModalResult>();

    if (role !== 'save' || !data) {
      return;
    }

    if (review) {
      this.libraryDataService.updateReview(
        review.id,
        data.rating,
        data.text,
        data.photos,
        data.recommendedBooks,
      );
      return;
    }

    this.libraryDataService.addReview(
      this.book.id,
      data.rating,
      data.text,
      data.photos,
      data.recommendedBooks,
    );
  }

  /**
   * Apresenta uma mensagem curta no rodape da pagina.
   */
  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2200,
      position: 'bottom',
    });

    await toast.present();
  }
}
