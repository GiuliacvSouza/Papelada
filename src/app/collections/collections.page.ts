import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

import { BookCardData } from '../shared/components/book-card/book-card.component';
import {
  CollectionWithBooks,
  LibraryDataService,
} from '../shared/services/library-data.service';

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

  ngOnInit(): void {
    this.libraryDataService
      .getCollections()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(collections => {
        this.collections = collections.filter(c => c.type === 'PERSONALIZADA');
      });
  }

  onBookClick(book: BookCardData): void {
    if (book.id) {
      this.router.navigate(['/book-detail', book.id]);
    }
  }

  async onCreateCollection(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Nova colecao',
      inputs: [
        {
          name: 'name',
          placeholder: 'Nome da colecao',
        },
        {
          name: 'description',
          placeholder: 'Descricao',
          type: 'textarea',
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

  async onEditCollection(collection: CollectionWithBooks): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Editar colecao',
      inputs: [
        { name: 'name', placeholder: 'Nome da colecao', value: collection.name },
        { name: 'description', placeholder: 'Descricao', type: 'textarea', value: collection.description },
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
}
