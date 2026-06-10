import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ModalController } from '@ionic/angular';

/**
 * Modal Material Design 3 para recuperação de senha.
 *
 * Funcionalidades:
 * - Campo de email com validação visual
 * - Foco automático no campo de email
 * - Teclado configurado para email
 * - Botão Cancelar (secundário) e Recuperar (primário)
 * - Animação suave de abertura/fechamento
 */
@Component({
  selector: 'app-forgot-password-modal',
  standalone: false,
  templateUrl: './forgot-password-modal.component.html',
  styleUrls: ['./forgot-password-modal.component.scss'],
})
export class ForgotPasswordModalComponent {
  emailForm: FormGroup;

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly modalController: ModalController,
  ) {
    this.emailForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  /**
   * Fecha o modal sem ação.
   */
  dismiss(): void {
    this.modalController.dismiss(null, 'cancel');
  }

  /**
   * Fecha o modal devolvendo o email informado.
   */
  recover(): void {
    if (this.emailForm.invalid) {
      return;
    }

    this.modalController.dismiss(
      { email: this.emailForm.get('email')?.value?.trim() ?? '' },
      'recover',
    );
  }

  /**
   * Validação visual para estado inválido e tocado.
   */
  get emailControl() {
    return this.emailForm.get('email');
  }

  get isEmailInvalid(): boolean {
    const control = this.emailControl;
    return control != null && control.invalid && control.touched;
  }
}