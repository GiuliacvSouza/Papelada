import { Component, OnInit, inject } from '@angular/core';
import { OrientationService } from './shared/services/orientation.service';

/**
 * Componente raiz responsavel por hospedar o router outlet da aplicacao.
 *
 * Funcionalidades:
 * - Inicializar controlo de orientacao do dispositivo
 */
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit {
  private readonly orientationService = inject(OrientationService);

  /**
   * Bloqueia a orientacao em portrait na inicializacao da app.
   */
  ngOnInit(): void {
    this.orientationService.initialize();
  }
}
