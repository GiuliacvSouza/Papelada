import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoadingController } from '@ionic/angular';

import { LibraryDataService } from '../shared/services/library-data.service';
import { checkPasswordRequirements, isPasswordStrong } from '../shared/utils/password-validator';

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
 * Validador que verifica se a senha atende aos requisitos de segurança.
 */
function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const password = control.value || '';
    return isPasswordStrong(password) ? null : { weakPassword: true };
  };
}

/**
 * Pagina responsavel pelo cadastro de novos utilizadores.
 *
 * Funcionalidades:
 * - Validacao com Reactive Forms
 * - Verificacao de correspondencia de senhas
 * - Validacao de senha forte (8+ chars, maiúscula, minúscula, número, símbolo)
 * - Feedback visual em tempo real dos requisitos da senha
 * - Validacao de nome, email e senha
 * - Criacao de conta local com hash SHA-256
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
  passwordRequirements: { key: string; label: string; passed: boolean }[] = [];

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly loadingController: LoadingController,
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
        password: ['', [Validators.required, Validators.minLength(8), strongPasswordValidator()]],
        confirmPassword: ['', [Validators.required, Validators.minLength(8)]],
      },
      { validators: passwordMatchValidator() }
    );

    // Atualizar requisitos em tempo real
    this.cadastroForm.get('password')?.valueChanges.subscribe(value => {
      this.passwordRequirements = checkPasswordRequirements(value || '');
    });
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
  async onContinue(): Promise<void> {
    this.errorMessage = '';

    if (this.cadastroForm.invalid) {
      if (this.cadastroForm.get('nome')?.errors?.['required']) {
        this.errorMessage = 'Preencha o nome.';
      } else if (this.cadastroForm.get('nome')?.errors?.['minlength']) {
        this.errorMessage = 'O nome deve ter pelo menos 3 caracteres.';
      } else if (this.cadastroForm.get('email')?.errors?.['required']) {
        this.errorMessage = 'Preencha o email.';
      } else if (this.cadastroForm.get('email')?.errors?.['email']) {
        this.errorMessage = 'Informe um email válido.';
      } else if (this.cadastroForm.get('password')?.errors?.['required']) {
        this.errorMessage = 'Preencha a senha.';
      } else if (this.cadastroForm.get('password')?.errors?.['weakPassword']) {
        this.errorMessage = 'A senha não cumpre os requisitos mínimos.';
      } else if (this.cadastroForm.hasError('passwordMismatch')) {
        this.errorMessage = 'As senhas não coincidem.';
      } else {
        this.errorMessage = 'Preencha todos os campos corretamente.';
      }
      return;
    }

    const loading = await this.loadingController.create({
      message: 'Criando conta...',
      spinner: 'circles',
    });
    await loading.present();

    const { nome, email, password } = this.cadastroForm.value;
    const result = await this.libraryDataService.registerUserAsync({
      name: nome.trim(),
      email: email.trim(),
      password,
    });

    await loading.dismiss();

    if (!result.success) {
      this.errorMessage = result.message || 'Não foi possível criar a conta.';
      return;
    }

    this.router.navigate(['/home']);
  }
}