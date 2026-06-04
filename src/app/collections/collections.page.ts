import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

import { BookCardData } from '../shared/interfaces/book.interfaces';
import {
  CollectionWithBooks,
  LibraryDataService,
} from '../shared/services/library-data.service';

/**
 * Pagina responsavel pelas colecoes personalizadas do utilizador.
 *
 * Funcionalidades:
 * - Listagem de colecoes personalizadas
 * - Criacao, edicao e remocao de colecoes
 * - Navegacao para detalhes dos livros da colecao
 */
@Component({
  selector: 'app-collections',
  standalone: false,
  templateUrl: './collections.page.html',
  styleUrls: ['./collections.page.scss'],
})
export class CollectionsPage implements OnInit {
  collections: CollectionWithBooks[] = [];

  private readonly alertController = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly router = inject(Router);

  /**
   * Observa as colecoes e exibe apenas as personalizadas.
   */
  ngOnInit(): void {
    this.libraryDataService
      .getCollections()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(collections => {
        this.collections = collections.filter(c => c.type === 'PERSONALIZADA');
      });
  }

  /**
   * Devolve os primeiros livros exibidos no resumo da colecao.
   */
  getCollectionPreviewBooks(collection: CollectionWithBooks): BookCardData[] {
    return collection.books.slice(0, 5);
  }

  /**
   * Calcula quantos livros ficam ocultos no resumo da colecao.
   */
  getRemainingBooksCount(collection: CollectionWithBooks): number {
    return Math.max(collection.books.length - 5, 0);
  }

  /**
   * Navega para a pagina com todos os livros da colecao.
   */
  openCollection(collection: CollectionWithBooks): void {
    this.router.navigate(['/collections', collection.id]);
  }

  /**
   * Navega para o detalhe do livro escolhido no carrossel da colecao.
   */
  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }

  /**
   * Abre o formulario de criacao de colecao.
   */
  async onCreateCollection(): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: 'Criar Colecao',
      inputs: [
        {
          cssClass: 'paper-alert-input',
          name: 'name',
          placeholder: 'Nome da colecao',
        },
        {
          cssClass: 'paper-alert-textarea',
          name: 'description',
          placeholder: 'Descricao da colecao',
          type: 'textarea',
          attributes: {
            rows: 5,
          },
        },
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Criar',
          handler: data => {
            this.libraryDataService.createCollection(
              data.name || '',
              data.description || '',
            );
          },
        },
      ],
    });

    await alert.present();
  }

  /**
   * Confirma a remocao de uma colecao personalizada.
   */
  async confirmDeleteCollection(collection: CollectionWithBooks): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Apagar colecao',
      message: `Tem certeza que deseja apagar a colecao "${collection.name}"? Esta acao nao pode ser desfeita.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Apagar',
          handler: () => {
            this.libraryDataService.deleteCollection(collection.id);
          },
        },
      ],
    });

    await alert.present();
  }

  /**
   * Abre o formulario de edicao de colecao.
   */
  async onEditCollection(collection: CollectionWithBooks): Promise<void> {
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
   * Mantem botoes internos sem acionar o clique da colecao.
   */
  stopCollectionClick(event: Event): void {
    event.stopPropagation();
  }
}
