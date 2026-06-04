import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { LibraryDataService } from '../shared/services/library-data.service';

/**
 * Pagina responsavel pelo cadastro de novos utilizadores.
 *
 * Funcionalidades:
 * - Validacao de nome, email e senha
 * - Confirmacao de senha
 * - Criacao de conta local
 */
@Component({
  selector: 'app-cadastro',
  standalone: false,
  templateUrl: './cadastro.page.html',
  styleUrls: ['./cadastro.page.scss'],
})
export class CadastroPage {
  nome = '';
  email = '';
  password = '';
  confirmPassword = '';

  nomeValid = false;
  emailValid = false;
  showPassword = false;
  showConfirmPassword = false;
  confirmPasswordError = false;
  errorMessage = '';

  constructor(
    private router: Router,
    private libraryDataService: LibraryDataService,
  ) {}

  /**
   * Volta para a pagina de login.
   */
  goBack(): void {
    this.router.navigate(['/login']);
  }

  /**
   * Valida o nome minimo exigido no formulario.
   */
  validateNome(): void {
    this.nomeValid = this.nome.trim().length >= 3;
  }

  /**
   * Valida o formato do email informado.
   */
  validateEmail(): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.emailValid = emailRegex.test(this.email);
  }

  /**
   * Verifica se a senha de confirmacao diverge da senha principal.
   */
  validatePasswords(): void {
    this.confirmPasswordError =
      this.confirmPassword.length > 0 && this.password !== this.confirmPassword;
  }

  /**
   * Alterna a visibilidade da senha principal.
   */
  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Alterna a visibilidade da senha de confirmacao.
   */
  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  /**
   * Valida o formulario, cria a conta e navega para a home quando aceite.
   */
  onContinue(): void {
    this.validateNome();
    this.validateEmail();
    this.validatePasswords();

    if (!this.nomeValid || !this.emailValid || !this.password || this.confirmPasswordError) {
      this.errorMessage = 'Preencha todos os campos corretamente.';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'As senhas nao coincidem.';
      return;
    }

    const result = this.libraryDataService.registerUser({
      name: this.nome.trim(),
      email: this.email.trim(),
      password: this.password,
    });

    if (!result.success) {
      this.errorMessage = result.message || 'Nao foi possivel criar a conta.';
      return;
    }

    this.errorMessage = '';
    this.router.navigate(['/home']);
  }
}
