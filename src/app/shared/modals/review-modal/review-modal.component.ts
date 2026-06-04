import { Component, Input, OnInit, inject } from '@angular/core';
import {
  ActionSheetController,
  ModalController,
  ToastController,
} from '@ionic/angular';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

import { RecommendedBook } from '../../interfaces/book.interfaces';
import {
  getRecommendedBookAuthors as formatRecommendedBookAuthors,
  normalizeRatingValue,
} from '../../utils/book.utils';
import { BookReview } from '../../services/library-data.service';
import { RecommendedBookSearchModalComponent } from '../recommended-book-search-modal/recommended-book-search-modal.component';

export interface ReviewModalResult {
  rating: number;
  text: string;
  photos: string[];
  recommendedBooks: RecommendedBook[];
}

/**
 * Modal responsavel pela criacao e edicao de avaliacoes de livros.
 *
 * Funcionalidades:
 * - Nota por estrelas
 * - Texto de comentario
 * - Fotos pela camera ou galeria
 * - Livros recomendados relacionados
 */
@Component({
  selector: 'app-review-modal',
  standalone: false,
  templateUrl: './review-modal.component.html',
  styleUrls: ['./review-modal.component.scss'],
})
export class ReviewModalComponent implements OnInit {
  @Input() currentBookId?: string;
  @Input() review?: BookReview;

  readonly maxPhotos = 5;
  readonly maxRecommendedBooks = 5;
  photos: string[] = [];
  rating = 5;
  recommendedBooks: RecommendedBook[] = [];
  text = '';

  private readonly actionSheetController = inject(ActionSheetController);
  private readonly modalController = inject(ModalController);
  private readonly toastController = inject(ToastController);

  /**
   * Titulo exibido de acordo com o modo do modal.
   */
  get title(): string {
    return this.review ? 'Editar comentario' : 'Novo comentario';
  }

  /**
   * Indica se o limite de fotos foi atingido.
   */
  get isPhotoLimitReached(): boolean {
    return this.photos.length >= this.maxPhotos;
  }

  /**
   * Indica se o limite de livros recomendados foi atingido.
   */
  get isRecommendedBooksLimitReached(): boolean {
    return this.recommendedBooks.length >= this.maxRecommendedBooks;
  }

  /**
   * Preenche o formulario quando o modal e aberto em modo de edicao.
   */
  ngOnInit(): void {
    if (!this.review) {
      return;
    }

    this.rating = this.normalizeRating(this.review.rating);
    this.text = this.review.text;
    this.photos = [...(this.review.photos ?? [])].slice(0, this.maxPhotos);
    this.recommendedBooks = [...(this.review.recommendedBooks ?? [])].slice(
      0,
      this.maxRecommendedBooks,
    );
  }

  /**
   * Abre o modal de pesquisa para adicionar um livro recomendado.
   */
  async openRecommendedBookSearch(): Promise<void> {
    if (this.isRecommendedBooksLimitReached) {
      await this.presentToast('Limite de 5 livros semelhantes atingido.');
      return;
    }

    const modal = await this.modalController.create({
      component: RecommendedBookSearchModalComponent,
      componentProps: {
        excludedBookIds: [
          this.currentBookId,
          ...this.recommendedBooks.map(book => book.id),
        ].filter(Boolean),
      },
    });

    await modal.present();

    const { data, role } = await modal.onDidDismiss<RecommendedBook>();

    if (role !== 'select' || !data) {
      return;
    }

    if (this.recommendedBooks.some(book => book.id === data.id)) {
      await this.presentToast('Este livro ja foi recomendado.');
      return;
    }

    this.recommendedBooks = [
      ...this.recommendedBooks,
      data,
    ].slice(0, this.maxRecommendedBooks);
  }

  /**
   * Remove um livro recomendado pelo id.
   */
  removeRecommendedBook(bookId: string): void {
    this.recommendedBooks = this.recommendedBooks.filter(book => book.id !== bookId);
  }

  /**
   * Formata autores exibidos na lista de recomendacoes.
   */
  getRecommendedBookAuthors(book: RecommendedBook): string {
    return formatRecommendedBookAuthors(book);
  }

  /**
   * Exibe as opcoes de camera ou galeria.
   */
  async openPhotoOptions(): Promise<void> {
    if (this.isPhotoLimitReached) {
      await this.presentToast('Limite de 5 fotos por comentario atingido.');
      return;
    }

    const actionSheet = await this.actionSheetController.create({
      header: 'Adicionar Foto',
      buttons: [
        {
          text: 'Tirar Foto',
          icon: 'camera-outline',
          handler: () => {
            void this.addPhoto(CameraSource.Camera);
          },
        },
        {
          text: 'Escolher da Galeria',
          icon: 'image-outline',
          handler: () => {
            void this.addPhoto(CameraSource.Photos);
          },
        },
        {
          text: 'Cancelar',
          role: 'cancel',
        },
      ],
    });

    await actionSheet.present();
  }

  /**
   * Remove uma foto pelo indice atual.
   */
  removePhoto(index: number): void {
    this.photos = this.photos.filter((_, photoIndex) => photoIndex !== index);
  }

  /**
   * Valida e devolve os dados da avaliacao para a pagina.
   */
  async save(): Promise<void> {
    if (!this.text.trim() && this.photos.length === 0 && this.recommendedBooks.length === 0) {
      await this.presentToast('Escreva um comentario, adicione uma foto ou recomende um livro.');
      return;
    }

    await this.modalController.dismiss(
      {
        rating: this.normalizeRating(this.rating),
        text: this.text.trim(),
        photos: [...this.photos],
        recommendedBooks: [...this.recommendedBooks],
      } satisfies ReviewModalResult,
      'save',
    );
  }

  /**
   * Fecha o modal sem guardar alteracoes.
   */
  async cancel(): Promise<void> {
    await this.modalController.dismiss(null, 'cancel');
  }

  /**
   * Captura ou seleciona uma foto e guarda como base64 para persistencia local.
   */
  private async addPhoto(source: CameraSource): Promise<void> {
    if (this.isPhotoLimitReached) {
      await this.presentToast('Limite de 5 fotos por comentario atingido.');
      return;
    }

    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        resultType: CameraResultType.Base64,
        source,
      });

      if (!photo.base64String || !photo.format) {
        await this.presentToast('Nao foi possivel carregar esta imagem.');
        return;
      }

      this.photos = [
        ...this.photos,
        `data:image/${photo.format};base64,${photo.base64String}`,
      ].slice(0, this.maxPhotos);
    } catch (error) {
      await this.presentToast(this.getPhotoErrorMessage(error));
    }
  }

  /**
   * Traduz erros comuns da camera/galeria para mensagens da interface.
   */
  private getPhotoErrorMessage(error: unknown): string {
    const message = error instanceof Error ? error.message.toLowerCase() : '';

    if (
      message.includes('permission') ||
      message.includes('denied') ||
      message.includes('not authorized')
    ) {
      return 'Permissao da camera ou galeria negada.';
    }

    return 'Falha ao selecionar imagem.';
  }

  /**
   * Normaliza a nota antes de preencher ou guardar o formulario.
   */
  private normalizeRating(rating: number): number {
    return normalizeRatingValue(rating);
  }

  /**
   * Apresenta uma mensagem curta no rodape do modal.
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
