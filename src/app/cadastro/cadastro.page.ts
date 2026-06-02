import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { LibraryDataService } from '../shared/services/library-data.service';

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

  validateNome(): void {
    this.nomeValid = this.nome.trim().length >= 3;
  }

  validateEmail(): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.emailValid = emailRegex.test(this.email);
  }

  validatePasswords(): void {
    this.confirmPasswordError =
      this.confirmPassword.length > 0 && this.password !== this.confirmPassword;
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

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
