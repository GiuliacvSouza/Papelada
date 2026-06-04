import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ModalController, ToastController } from '@ionic/angular';
import { combineLatest } from 'rxjs';

import {
  Colecao,
  FilterList,
  FilterModalComponent,
  FilterResult,
} from '../shared/modals/filter-modal/filter-modal.component';
import {
  BookSelectionChange,
} from '../shared/components/books-grid/books-grid.component';
import { BookCardData } from '../shared/interfaces/book.interfaces';
import { AppBook } from '../shared/interfaces/book.interfaces';
import {
  CollectionWithBooks,
  LibraryDataService,
  ReadingStatus,
  SystemCollectionCategory,
} from '../shared/services/library-data.service';

/**
 * Pagina de detalhe de uma colecao do utilizador.
 *
 * Funcionalidades:
 * - Exibicao de metadados da colecao
 * - Listagem de todos os livros com o grid reutilizavel
 * - Edicao em lote das associacoes livro/colecao
 */
@Component({
  selector: 'app-collection-details',
  standalone: false,
  templateUrl: './collection-details.page.html',
  styleUrls: ['./collection-details.page.scss'],
})
export class CollectionDetailsPage implements OnInit {
  collection?: CollectionWithBooks;
  collections: CollectionWithBooks[] = [];
  errorMessage = '';
  isEditing = false;
  selectedBookIds = new Set<string>();

  private readonly alertController = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly modalController = inject(ModalController);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);

  /**
   * Mantem a colecao atual sincronizada com a rota e a persistencia local.
   */
  ngOnInit(): void {
    combineLatest([
      this.route.paramMap,
      this.libraryDataService.getCollections(),
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(([params, collections]) => {
        const collectionId = Number(params.get('id'));

        this.collections = collections;
        this.collection = collections.find(collection => collection.id === collectionId);
        this.errorMessage = this.collection ? '' : 'Colecao nao encontrada.';
        this.syncSelectionWithCurrentBooks();
      });
  }

  /**
   * Lista de ids selecionados usada pelo grid reutilizavel.
   */
  get selectedBookIdList(): string[] {
    return Array.from(this.selectedBookIds);
  }

  /**
   * Quantidade de livros selecionados.
   */
  get selectedCount(): number {
    return this.selectedBookIds.size;
  }

  /**
   * Indica se a barra de acoes deve aparecer.
   */
  get hasSelection(): boolean {
    return this.selectedCount > 0;
  }

  /**
   * Texto da quantidade de livros da colecao.
   */
  get bookCountLabel(): string {
    const count = this.collection?.books.length ?? 0;
    return count === 1 ? '1 livro' : `${count} livros`;
  }

  /**
   * Texto da quantidade de livros selecionados.
   */
  get selectedCountLabel(): string {
    return this.selectedCount === 1
      ? '1 livro selecionado'
      : `${this.selectedCount} livros selecionados`;
  }

  /**
   * Ativa o modo de edicao.
   */
  enterEditMode(): void {
    this.isEditing = true;
  }

  /**
   * Sai do modo de edicao e limpa a selecao.
   */
  cancelEditing(): void {
    this.isEditing = false;
    this.selectedBookIds.clear();
  }

  /**
   * Seleciona todos os livros atualmente exibidos.
   */
  selectAllBooks(): void {
    if (!this.collection) {
      return;
    }

    this.selectedBookIds = new Set(this.collection.books.map(book => book.id));
  }

  /**
   * Abre o popup de edicao do nome e descricao da colecao atual.
   */
  async onEditCollectionDetails(): Promise<void> {
    if (!this.collection) {
      return;
    }

    const collection = this.collection;
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: 'Editar Colecao',
      inputs: [
        {
          cssClass: 'paper-alert-input',
          name: 'name',
          placeholder: 'Nome da colecao',
          value: collection.name,
        },
        {
          cssClass: 'paper-alert-textarea',
          name: 'description',
          placeholder: 'Descricao da colecao',
          type: 'textarea',
          value: collection.description,
          attributes: {
            rows: 5,
          },
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: data => {
            this.libraryDataService.updateCollection(
              collection.id,
              data.name || collection.name,
              data.description || collection.description,
            );
          },
        },
      ],
    });

    await alert.present();
  }

  /**
   * Atualiza a selecao a partir do grid.
   */
  onBookSelectionChange(change: BookSelectionChange): void {
    const bookId = this.normalizeBookId(change.book);

    if (!bookId) {
      return;
    }

    if (change.selected) {
      this.selectedBookIds.add(bookId);
    } else {
      this.selectedBookIds.delete(bookId);
    }
  }

  /**
   * Navega para o detalhe do livro quando nao esta em modo de edicao.
   */
  onBookClick(book: BookCardData): void {
    if (book.id && !this.isEditing) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }

  /**
   * Remove a associacao dos livros selecionados com a colecao atual.
   */
  removeSelectedBooks(): void {
    if (!this.collection || this.selectedCount === 0) {
      return;
    }

    this.libraryDataService.removeBooksFromCollection(
      this.collection.id,
      this.selectedBookIdList,
    );
    void this.presentToast('Livros removidos da colecao.');
    this.cancelEditing();
  }

  /**
   * Abre o modal reutilizado de gestao de listas e colecoes.
   */
  async openCollectionsModal(): Promise<void> {
    const selectedBooks = this.getSelectedBooks();

    if (selectedBooks.length === 0) {
      return;
    }

    const personalCollections = this.collections.filter(
      collection => collection.type === 'PERSONALIZADA',
    );
    const initialColecoes: Colecao[] = personalCollections.map(collection => ({
      id: collection.id,
      nome: collection.name,
      checked: this.areAllBooksInCollection(selectedBooks, collection),
    }));

    const modal = await this.modalController.create({
      component: FilterModalComponent,
      componentProps: {
        initialLista: this.getSharedReadingList(selectedBooks),
        initialColecoes,
      },
    });

    await modal.present();

    const { data, role } = await modal.onDidDismiss<FilterResult>();

    if (role !== 'apply' || !data) {
      return;
    }

    this.applyCollectionChanges(selectedBooks, data);
    void this.presentToast('Colecoes atualizadas.');
    this.cancelEditing();
  }

  /**
   * Mantem a selecao apenas com ids que ainda pertencem a colecao atual.
   */
  private syncSelectionWithCurrentBooks(): void {
    if (!this.collection || this.selectedBookIds.size === 0) {
      return;
    }

    const currentBookIds = new Set(this.collection.books.map(book => book.id));
    this.selectedBookIds = new Set(
      Array.from(this.selectedBookIds).filter(bookId => currentBookIds.has(bookId)),
    );
  }

  /**
   * Devolve os livros selecionados que ainda estao visiveis na colecao atual.
   */
  private getSelectedBooks(): AppBook[] {
    if (!this.collection) {
      return [];
    }

    return this.collection.books.filter(book => this.selectedBookIds.has(book.id));
  }

  /**
   * Verifica se todos os livros selecionados pertencem a colecao informada.
   */
  private areAllBooksInCollection(
    books: readonly AppBook[],
    collection: CollectionWithBooks,
  ): boolean {
    return books.length > 0 && books.every(book => collection.bookIds.includes(book.id));
  }

  /**
   * Calcula a lista de leitura marcada somente quando todos compartilham a mesma.
   */
  private getSharedReadingList(books: readonly AppBook[]): FilterList {
    const systemCollections = this.collections.filter(collection => collection.type === 'SISTEMA');
    const sharedCollection = systemCollections.find(collection =>
      books.length > 0 && books.every(book => collection.bookIds.includes(book.id)),
    );

    return this.mapSystemCategoryToLista(sharedCollection?.systemCategory ?? null);
  }

  /**
   * Aplica marcacoes e desmarcacoes do modal para todos os livros selecionados.
   */
  private applyCollectionChanges(books: readonly AppBook[], result: FilterResult): void {
    const status = this.mapListaToStatus(result.lista);

    books.forEach(book => {
      if (status) {
        this.libraryDataService.addReading(book, status);
      } else {
        this.libraryDataService.removeReading(book.id);
      }

      result.colecoes.forEach(colecao => {
        if (colecao.checked) {
          this.libraryDataService.addBookToCollection(colecao.id, book);
        } else {
          this.libraryDataService.removeBookFromCollection(colecao.id, book);
        }
      });
    });
  }

  /**
   * Converte a categoria da colecao de sistema para o valor usado pelo modal.
   */
  private mapSystemCategoryToLista(
    category: SystemCollectionCategory | null,
  ): FilterList {
    switch (category) {
      case 'ATIVA':
        return 'ativa';
      case 'PENDENTE':
        return 'pendente';
      case 'CONCLUIDA':
        return 'concluida';
      case 'INTERROMPIDA':
        return 'interrompida';
      default:
        return '';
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
   * Converte ids aceitos pelo card para string persistida no modelo de livro.
   */
  private normalizeBookId(book: BookCardData): string {
    return book.id === undefined || book.id === null ? '' : String(book.id);
  }

  /**
   * Apresenta uma mensagem curta no rodape.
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
