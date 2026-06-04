import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { LibraryDataService } from '../shared/services/library-data.service';

/**
 * Validador customizado para verificar correspondencia de senhas.
 */
function passwordMatchValidator(): ValidatorFn {
  return (formGroup: AbstractControl): ValidationErrors | null => {
    if (!(formGroup instanceof FormGroup)) {
      return null;
    }

    const password = formGroup.get('password')?.value;
    const confirmPassword = formGroup.get('confirmPassword')?.value;

    if (!password || !confirmPassword) {
      return null;
    }

    return password === confirmPassword ? null : { passwordMismatch: true };
  };
}

/**
 * Pagina responsavel pelo cadastro de novos utilizadores.
 *
 * Funcionalidades:
 * - Validacao com Reactive Forms
 * - Verificacao de correspondencia de senhas
 * - Validacao de nome, email e senha
 * - Criacao de conta local
 */
@Component({
  selector: 'app-cadastro',
  standalone: false,
  templateUrl: './cadastro.page.html',
  styleUrls: ['./cadastro.page.scss'],
})
export class CadastroPage implements OnInit {
  cadastroForm!: FormGroup;
  showPassword = false;
  showConfirmPassword = false;
  errorMessage = '';

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly router: Router,
    private readonly libraryDataService: LibraryDataService,
  ) {}

  /**
   * Inicializa o formulario reativo com validacoes.
   */
  ngOnInit(): void {
    this.cadastroForm = this.formBuilder.group(
      {
        nome: ['', [Validators.required, Validators.minLength(3)]],
        email: ['', [Validators.required, Validators.email]],
        password: ['', [Validators.required, Validators.minLength(3)]],
        confirmPassword: ['', [Validators.required, Validators.minLength(3)]],
      },
      { validators: passwordMatchValidator() }
    );
  }

  /**
   * Volta para a pagina de login.
   */
  goBack(): void {
    this.router.navigate(['/login']);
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
   * Cria a conta com os valores do formulario reativo.
   */
  onContinue(): void {
    this.errorMessage = '';

    if (this.cadastroForm.invalid) {
      if (this.cadastroForm.hasError('passwordMismatch')) {
        this.errorMessage = 'As senhas nao coincidem.';
      } else {
        this.errorMessage = 'Preencha todos os campos corretamente.';
      }
      return;
    }

    const { nome, email, password } = this.cadastroForm.value;
    const result = this.libraryDataService.registerUser({
      name: nome.trim(),
      email: email.trim(),
      password,
    });

    if (!result.success) {
      this.errorMessage = result.message || 'Nao foi possivel criar a conta.';
      return;
    }

    this.router.navigate(['/home']);
  }
}
