import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

import { LibraryDataService } from '../shared/services/library-data.service';

/**
 * Pagina responsavel pela autenticacao do utilizador.
 *
 * Funcionalidades:
 * - Validacao simples de email
 * - Inicio de sessao local
 * - Navegacao para cadastro
 */
@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage {
  email = '';
  password = '';
  emailValid = false;
  showPassword = false;
  errorMessage = '';

  constructor(
    private readonly alertController: AlertController,
    private router: Router,
    private libraryDataService: LibraryDataService,
  ) {}

  /**
   * Valida o formato do email informado.
   */
  validateEmail(): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.emailValid = emailRegex.test(this.email);
  }

  /**
   * Alterna a visibilidade da senha.
   */
  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Abre o modal de recuperacao de senha.
   * Como o armazenamento e local, exibe a senha do utilizador encontrado.
   */
  async forgotPassword(): Promise<void> {
    const inputAlert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: 'Recuperar Senha',
      message: 'Informe o email cadastrado para recuperar sua senha.',
      inputs: [
        {
          name: 'email',
          type: 'email',
          placeholder: 'Seu email',
        },
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Recuperar',
          handler: (data) => {
            const found = this.libraryDataService.findPasswordByEmail(data.email?.trim() ?? '');

            if (!found) {
              this.showPasswordResult(false, '');
              return;
            }

            this.showPasswordResult(true, found);
          },
        },
      ],
    });

    await inputAlert.present();
  }

  /**
   * Exibe o resultado da recuperacao de senha.
   */
  private async showPasswordResult(found: boolean, password: string): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'paper-form-alert',
      header: found ? 'Senha Encontrada' : 'Email nao encontrado',
      message: found
        ? `Sua senha e: <strong>${password}</strong>`
        : 'Nao encontramos nenhuma conta com esse email.',
      buttons: [{ text: 'OK', role: 'cancel' }],
    });

    await alert.present();
  }

  /**
   * Valida o formulario e inicia sessao quando as credenciais sao aceites.
   */
  onContinue(): void {
    this.validateEmail();

    if (!this.emailValid || !this.password) {
      this.errorMessage = 'Preencha todos os campos.';
      return;
    }

    const result = this.libraryDataService.login(this.email, this.password);

    if (!result.success) {
      this.errorMessage = result.message || 'Nao foi possivel entrar.';
      return;
    }

    this.errorMessage = '';
    this.router.navigate(['/home']);
  }

  /**
   * Navega para o cadastro de novo utilizador.
   */
  goToCadastro(): void {
    this.router.navigate(['/cadastro']);
  }
}
