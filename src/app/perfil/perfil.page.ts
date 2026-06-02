import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { catchError, finalize, of } from 'rxjs';

import { normalizeSearchText } from '../shared/models/book.model';
import {
  LibraryDataService,
  UserProfile,
} from '../shared/services/library-data.service';
import { GoogleBooksService } from '../shared/services/google-books.service';
import { UserPreferencesService } from '../shared/services/user-preferences.service';

@Component({
  selector: 'app-perfil',
  standalone: false,
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
})
export class PerfilPage implements OnInit {
  readonly maxPreferredGenres = 10;

  user: UserProfile = {
    id: 1,
    name: '',
    email: '',
    bio: '',
    passwordMask: '',
    favoriteGenres: [],
  };
  availableGenres: string[] = [];
  genreSearch = '';
  genresErrorMessage = '';
  isGenreModalOpen = false;
  isLoadingGenres = false;
  selectedGenres: string[] = [];

  private readonly alertController = inject(AlertController);
  private readonly destroyRef = inject(DestroyRef);
  private readonly googleBooksService = inject(GoogleBooksService);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);
  private readonly userPreferencesService = inject(UserPreferencesService);

  get filteredGenres(): string[] {
    const normalizedSearch = normalizeSearchText(this.genreSearch);

    if (!normalizedSearch) {
      return this.availableGenres;
    }

    return this.availableGenres.filter(genre =>
      normalizeSearchText(genre).includes(normalizedSearch),
    );
  }

  ngOnInit(): void {
    this.libraryDataService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => {
        this.user = user;
      });
  }

  async onEditName(): Promise<void> {
    await this.editTextField('Nome', 'name', this.user.name);
  }

  async onEditEmail(): Promise<void> {
    await this.editTextField('Email', 'email', this.user.email);
  }

  async onEditBio(): Promise<void> {
    await this.editTextField('Bio', 'bio', this.user.bio, 'textarea');
  }

  async onEditGenres(): Promise<void> {
    this.selectedGenres = [...this.user.favoriteGenres];
    this.genreSearch = '';
    this.isGenreModalOpen = true;
    this.loadAvailableGenres();
  }

  onGenreSearchChange(event: Event): void {
    const searchEvent = event as CustomEvent<{
      value?: string | null;
    }>;

    this.genreSearch = searchEvent.detail.value || '';
  }

  isGenreSelected(genre: string): boolean {
    return this.selectedGenres.includes(genre);
  }

  async toggleGenre(genre: string): Promise<void> {
    if (this.isGenreSelected(genre)) {
      this.selectedGenres = this.selectedGenres.filter(item => item !== genre);
      return;
    }

    if (this.selectedGenres.length >= this.maxPreferredGenres) {
      await this.presentToast('Pode selecionar no maximo 10 generos.');
      return;
    }

    this.selectedGenres = [...this.selectedGenres, genre];
  }

  closeGenreModal(): void {
    this.isGenreModalOpen = false;
  }

  onGenreModalDismiss(): void {
    this.isGenreModalOpen = false;
  }

  async confirmPreferredGenres(): Promise<void> {
    if (this.selectedGenres.length < 1) {
      await this.presentToast('Selecione pelo menos 1 genero.');
      return;
    }

    this.userPreferencesService.savePreferredGenres(this.selectedGenres);
    this.closeGenreModal();
  }

  async onEditPassword(): Promise<void> {
    await this.editTextField('Senha', 'passwordMask', this.user.passwordMask);
  }

  onNotifications(): void {
    console.log('Notifications');
  }

  onTerms(): void {
    console.log('Terms and conditions');
  }

  onSupport(): void {
    console.log('Support');
  }

  onLogout(): void {
    this.libraryDataService.logout();
    this.router.navigate(['/login']);
  }

  private async editTextField(
    label: string,
    field: keyof Pick<UserProfile, 'name' | 'email' | 'bio' | 'passwordMask'>,
    value: string,
    type: 'text' | 'textarea' = 'text',
  ): Promise<void> {
    const alert = await this.alertController.create({
      header: label,
      inputs: [
        {
          name: 'value',
          value,
          type,
        },
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Guardar',
          handler: data => {
            this.libraryDataService.updateProfile({
              [field]: data.value || '',
            });
          },
        },
      ],
    });

    await alert.present();
  }

  private loadAvailableGenres(): void {
    this.isLoadingGenres = true;
    this.genresErrorMessage = '';

    this.googleBooksService
      .getAvailableGenres()
      .pipe(
        catchError(() => {
          this.genresErrorMessage =
            'Nao foi possivel carregar os generos agora.';

          return of([]);
        }),
        finalize(() => {
          this.isLoadingGenres = false;
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(genres => {
        this.availableGenres = Array.from(
          new Set([...genres, ...this.selectedGenres]),
        ).sort((a, b) => a.localeCompare(b));
      });
  }

  private async presentToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2200,
      position: 'bottom',
    });

    await toast.present();
  }
}
