import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

import { LibraryDataService } from '../shared/services/library-data.service';

/**
 * Pagina responsavel pela autenticacao do utilizador.
 *
 * Funcionalidades:
 * - Validacao com Reactive Forms
 * - Inicio de sessao local
 * - Navegacao para cadastro
 * - Recuperacao de senha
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
   * Navega para o cadastro de novo utilizador.
   */
  goToCadastro(): void {
    this.router.navigate(['/cadastro']);
  }

  /**
   * Autentica o utilizador com os valores do formulario reativo.
   */
  onContinue(): void {
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.errorMessage = 'Preencha todos os campos corretamente.';
      return;
    }

    const { email, password } = this.loginForm.value;
    const result = this.libraryDataService.login(email, password);

    if (!result.success) {
      this.errorMessage = result.message || 'Nao foi possivel entrar.';
      return;
    }

    this.router.navigate(['/home']);
  }
}
