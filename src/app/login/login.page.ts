import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController, LoadingController, ModalController } from '@ionic/angular';

import { ForgotPasswordModalComponent } from '../shared/modals/forgot-password-modal/forgot-password-modal.component';
import { LibraryDataService } from '../shared/services/library-data.service';

/**
 * Pagina responsavel pela autenticacao do utilizador.
 *
 * Funcionalidades:
 * - Validacao com Reactive Forms
 * - Inicio de sessao local
 * - Navegacao para cadastro
 * - Recuperacao de senha com redefinicao local
 */
@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage implements OnInit {
  loginForm!: FormGroup;
  showPassword = false;
  errorMessage = '';

  constructor(
    private readonly alertController: AlertController,
    private readonly formBuilder: FormBuilder,
    private readonly loadingController: LoadingController,
    private readonly modalController: ModalController,
    private readonly router: Router,
    private readonly libraryDataService: LibraryDataService,
  ) {}

  /**
   * Inicializa o formulario reativo com validacoes.
   */
  ngOnInit(): void {
    this.loginForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(3)]],
    });
  }

  /**
   * Alterna a visibilidade da senha.
   */
  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Abre o modal Material Design 3 de recuperacao de senha.
   * Se o email existir, permite redefinir a senha diretamente.
   */
  async forgotPassword(): Promise<void> {
    const modal = await this.modalController.create({
      component: ForgotPasswordModalComponent,
      cssClass: 'forgot-password-modal',
      showBackdrop: true,
      backdropDismiss: true,
      animated: true,
      presentingElement: await this.modalController.getTop(),
    });

    await modal.present();

    const { data, role } = await modal.onWillDismiss<{ email: string }>();

    if (role !== 'recover' || !data?.email) {
      return;
    }

    const email = data.email;
    const result = this.libraryDataService.createPasswordResetToken(email);

    if (!result) {
      await this.showEmailNotFound();
      return;
    }

    // Email found — show reset password dialog directly (local app, no email sending)
    await this.showResetPasswordDialog(email);
  }

  /**
   * Exibe dialogo para redefinir a senha do email informado.
   */
  private async showResetPasswordDialog(email: string): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: 'Redefinir Senha',
      message: `Nova senha para <strong>${email}</strong>`,
      inputs: [
        {
          cssClass: 'paper-alert-input',
          name: 'newPassword',
          placeholder: 'Nova senha',
          type: 'password',
          attributes: {
            minlength: 3,
          },
        },
        {
          cssClass: 'paper-alert-input',
          name: 'confirmPassword',
          placeholder: 'Confirmar nova senha',
          type: 'password',
          attributes: {
            minlength: 3,
          },
        },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Redefinir',
          handler: data => {
            if (!data.newPassword || data.newPassword.length < 3) {
              // Keep alert open and show error
              return false;
            }

            if (data.newPassword !== data.confirmPassword) {
              // Keep alert open and show error
              return false;
            }

            return true;
          },
        },
      ],
    });

    await alert.present();

    const { data, role } = await alert.onWillDismiss<{
      newPassword: string;
      confirmPassword: string;
    }>();

    if (role === 'cancel' || !data?.newPassword) {
      return;
    }

    if (data.newPassword !== data.confirmPassword) {
      const errorAlert = await this.alertController.create({
        cssClass: 'paper-form-alert',
        header: 'Erro',
        message: 'As senhas nao coincidem. Tente novamente.',
        buttons: [{ text: 'OK', role: 'cancel' }],
      });
      await errorAlert.present();
      return;
    }

    // Create a fresh token and use it to reset the password
    const result = this.libraryDataService.createPasswordResetToken(email);
    if (!result) {
      await this.showGenericError();
      return;
    }

    const success = await this.libraryDataService.resetPasswordWithToken(
      result.token,
      data.newPassword,
    );

    if (success) {
      const successAlert = await this.alertController.create({
        cssClass: 'paper-form-alert',
        header: 'Senha Redefinida',
        message: 'Sua senha foi redefinida com sucesso. Faca o login com a nova senha.',
        buttons: [{ text: 'OK', role: 'cancel' }],
      });
      await successAlert.present();
    } else {
      await this.showGenericError();
    }
  }

  /**
   * Exibe alerta de email nao encontrado.
   */
  private async showEmailNotFound(): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: 'Email nao encontrado',
      message: 'Nao encontramos nenhuma conta com esse email.',
      buttons: [{ text: 'OK', role: 'cancel' }],
    });
    await alert.present();
  }

  /**
   * Exibe alerta de erro generico.
   */
  private async showGenericError(): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: 'Erro',
      message: 'Nao foi possivel redefinir a senha. Tente novamente.',
      buttons: [{ text: 'OK', role: 'cancel' }],
    });
    await alert.present();
  }

  /**
   * Navega para o cadastro de novo utilizador.
   */
  goToCadastro(): void {
    this.router.navigate(['/cadastro']);
  }

  /**
   * Autentica o utilizador com os valores do formulario reativo.
   */
  async onContinue(): Promise<void> {
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      if (this.loginForm.get('email')?.errors?.['required']) {
        this.errorMessage = 'Preencha o email.';
      } else if (this.loginForm.get('email')?.errors?.['email']) {
        this.errorMessage = 'Informe um email válido.';
      } else if (this.loginForm.get('password')?.errors?.['required']) {
        this.errorMessage = 'Preencha a senha.';
      } else {
        this.errorMessage = 'Preencha todos os campos corretamente.';
      }
      return;
    }

    const loading = await this.loadingController.create({
      message: 'Entrando...',
      spinner: 'circles',
    });
    await loading.present();

    const { email, password } = this.loginForm.value;
    const result = await this.libraryDataService.loginAsync(email, password);

    await loading.dismiss();

    if (!result.success) {
      this.errorMessage = result.message || 'Não foi possível entrar.';
      return;
    }

    this.router.navigate(['/home']);
  }
}