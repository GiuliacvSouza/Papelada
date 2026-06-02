import { Component } from '@angular/core';
import { Router } from '@angular/router';

import { LibraryDataService } from '../shared/services/library-data.service';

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
    private router: Router,
    private libraryDataService: LibraryDataService,
  ) {}

  validateEmail(): void {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    this.emailValid = emailRegex.test(this.email);
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  forgotPassword(): void {
    console.log('Esqueceu sua senha');
  }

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

  goToCadastro(): void {
    this.router.navigate(['/cadastro']);
  }
}
