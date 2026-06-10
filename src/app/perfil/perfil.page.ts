import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AlertController, ToastController, ActionSheetController } from '@ionic/angular';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { catchError, finalize, of } from 'rxjs';

import { normalizeSearchText } from '../shared/utils/book.utils';
import {
  LibraryDataService,
  UserProfile,
} from '../shared/services/library-data.service';
import { GoogleBooksService } from '../shared/services/google-books.service';
import { UserPreferencesService } from '../shared/services/user-preferences.service';

/**
 * Pagina responsavel pelo perfil e preferencias do utilizador.
 *
 * Funcionalidades:
 * - Edicao de nome, email, bio e senha exibida
 * - Escolha de generos preferidos
 * - Termino de sessao
 */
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
  private readonly actionSheetController = inject(ActionSheetController);
  private readonly destroyRef = inject(DestroyRef);
  private readonly googleBooksService = inject(GoogleBooksService);
  private readonly libraryDataService = inject(LibraryDataService);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);
  private readonly userPreferencesService = inject(UserPreferencesService);

  /**
   * Filtra os generos disponiveis pelo texto pesquisado no modal.
   */
  get filteredGenres(): string[] {
    const normalizedSearch = normalizeSearchText(this.genreSearch);

    if (!normalizedSearch) {
      return this.availableGenres;
    }

    return this.availableGenres.filter(genre =>
      normalizeSearchText(genre).includes(normalizedSearch),
    );
  }

  /**
   * Mantem o perfil em memoria sincronizado com o servico local.
   */
  ngOnInit(): void {
    this.libraryDataService
      .getProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(user => {
        this.user = user;
      });
  }

  /**
   * Abre a edicao do nome.
   */
  async onEditName(): Promise<void> {
    await this.editTextField('Nome', 'name', this.user.name);
  }

  /**
   * Abre a edicao do email.
   */
  async onEditEmail(): Promise<void> {
    await this.editTextField('Email', 'email', this.user.email);
  }

  /**
   * Abre a edicao da bio.
   */
  async onEditBio(): Promise<void> {
    await this.editTextField('Bio', 'bio', this.user.bio, 'textarea');
  }

  /**
   * Edita/atualiza a foto de perfil usando Capacitor Camera.
   */
  async onEditAvatar(): Promise<void> {
    const buttons: any[] = [
      {
        text: 'Tirar foto',
        icon: 'camera',
        handler: async () => {
          try {
            const photo = await Camera.getPhoto({
              quality: 80,
              resultType: CameraResultType.DataUrl,
              source: CameraSource.Camera,
            });

            if (photo) {
              try {
                const saved = await this.savePicture(photo);
                this.libraryDataService.updateProfile({ foto_perfil: saved ?? photo.dataUrl });
              } catch {
                this.libraryDataService.updateProfile({ foto_perfil: photo.dataUrl });
              }
            }
          } catch {
            /* cancel/error */
          }
        },
      },
      {
        text: 'Escolher da galeria',
        icon: 'image',
        handler: async () => {
          try {
            const photo = await Camera.getPhoto({
              quality: 80,
              resultType: CameraResultType.DataUrl,
              source: CameraSource.Photos,
            });

            if (photo) {
              try {
                const saved = await this.savePicture(photo);
                this.libraryDataService.updateProfile({ foto_perfil: saved ?? photo.dataUrl });
              } catch {
                this.libraryDataService.updateProfile({ foto_perfil: photo.dataUrl });
              }
            }
          } catch {
            /* cancel/error */
          }
        },
      },
    ];

    if (this.user.foto_perfil) {
      buttons.push({
        text: 'Remover foto',
        icon: 'trash',
        role: 'destructive',
        handler: () => this.libraryDataService.updateProfile({ foto_perfil: '' }),
      });
    }

    buttons.push({ text: 'Cancelar', role: 'cancel' });

    const sheet = await this.actionSheetController.create({ header: 'Editar foto de perfil', buttons });
    await sheet.present();
  }

  /**
   * Retorna uma src utilizável para o avatar (DataURL ou caminho convertido).
   */
  get avatarSrc(): string | undefined {
    if (!this.user?.foto_perfil) {
      return undefined;
    }

    try {
      if (this.user.foto_perfil.startsWith('data:')) {
        return this.user.foto_perfil;
      }
    } catch {
      // ignore
    }

    try {
      return Capacitor.convertFileSrc(this.user.foto_perfil);
    } catch {
      return this.user.foto_perfil;
    }
  }

  private async savePicture(photo: { dataUrl?: string; webPath?: string } ): Promise<string | undefined> {
    // Obter base64 a partir do DataURL ou fetch da webPath
    let base64Data: string | undefined;

    if (photo.dataUrl) {
      const parts = photo.dataUrl.split(',');
      base64Data = parts.length > 1 ? parts[1] : parts[0];
    } else if (photo.webPath) {
      const response = await fetch(photo.webPath);
      const blob = await response.blob();
      const dataUrl = await this.blobToDataURL(blob);
      const parts = dataUrl.split(',');
      base64Data = parts.length > 1 ? parts[1] : parts[0];
    }

    if (!base64Data) {
      return undefined;
    }

    const fileName = `profile_${this.user?.id ?? 'user'}_${new Date().getTime()}.jpeg`;

    const saved = await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Data,
    });

    return saved.uri ?? undefined;
  }

  private blobToDataURL(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        resolve(reader.result as string);
      };
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Abre o modal de generos e carrega as opcoes disponiveis.
   */
  async onEditGenres(): Promise<void> {
    this.selectedGenres = [...this.user.favoriteGenres];
    this.genreSearch = '';
    this.isGenreModalOpen = true;
    this.loadAvailableGenres();
  }

  /**
   * Atualiza o texto de pesquisa de generos.
   */
  onGenreSearchChange(event: Event): void {
    const searchEvent = event as CustomEvent<{
      value?: string | null;
    }>;

    this.genreSearch = searchEvent.detail.value || '';
  }

  /**
   * Indica se um genero esta selecionado.
   */
  isGenreSelected(genre: string): boolean {
    return this.selectedGenres.includes(genre);
  }

  /**
   * Alterna um genero respeitando o limite maximo configurado.
   */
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

  /**
   * Fecha o modal de generos.
   */
  closeGenreModal(): void {
    this.isGenreModalOpen = false;
  }

  /**
   * Sincroniza o estado quando o modal de generos e dispensado.
   */
  onGenreModalDismiss(): void {
    this.isGenreModalOpen = false;
  }

  /**
   * Guarda os generos preferidos selecionados.
   */
  async confirmPreferredGenres(): Promise<void> {
    if (this.selectedGenres.length < 1) {
      await this.presentToast('Selecione pelo menos 1 genero.');
      return;
    }

    this.userPreferencesService.savePreferredGenres(this.selectedGenres);
    this.closeGenreModal();
  }

  /**
   * Abre a edicao da mascara de senha exibida no perfil.
   */
  async onEditPassword(): Promise<void> {
    await this.editTextField('Senha', 'passwordMask', this.user.passwordMask);
  }

  /**
   * Termina a sessao e volta para o login.
   */
  onLogout(): void {
    this.libraryDataService.logout();
    this.router.navigate(['/login']);
  }

  /**
   * Abre um alerta para editar um campo textual do perfil.
   */
  private async editTextField(
    label: string,
    field: keyof Pick<UserProfile, 'name' | 'email' | 'bio' | 'passwordMask'>,
    value: string,
    type: 'text' | 'textarea' = 'text',
  ): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: label,
      inputs: [
        {
          cssClass: type === 'textarea' ? 'paper-alert-textarea' : 'paper-alert-input',
          name: 'value',
          placeholder: label,
          value,
          type,
          attributes: type === 'textarea' ? { rows: 5 } : undefined,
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
            const raw = data?.value ?? '';
            const val = String(raw).trim();

            if (field === 'name' && !val) {
              this.presentToast('Nome não pode ficar vazio.');
              return false;
            }

            if (field === 'email') {
              const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
              if (!emailRegex.test(val)) {
                this.presentToast('Email inválido.');
                return false;
              }
            }

            if (field === 'bio' && val.length > 300) {
              this.presentToast('Bio deve ter no máximo 300 caracteres.');
              return false;
            }

            if (field === 'passwordMask') {
              this.presentToast('Alteração de senha não disponível aqui.');
              return false;
            }

            this.libraryDataService.updateProfile({
              [field]: val,
            });
            return true;
          },
        },
      ],
    });

    await alert.present();
  }

  /**
   * Carrega generos do servico e preserva os ja selecionados.
   */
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
