import { Injectable } from '@angular/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { Capacitor } from '@capacitor/core';

/**
 * Servico responsavel pelo controlo da orientacao do dispositivo.
 *
 * Funcionalidades:
 * - Forcar modo portrait na app
 * - Detectar plataforma nativa ou web
 * - Bloquear acelerómetro para impedir visualização em landscape
 */
@Injectable({
  providedIn: 'root',
})
export class OrientationService {
  /**
   * Inicializa o servico e bloqueia a orientacao em portrait.
   */
  async initialize(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      // Bloqueia a orientação em portrait
      await ScreenOrientation.lock({
        orientation: 'portrait',
      });

      console.log('Orientação bloqueada em portrait');
    } catch (error) {
      console.error('Erro ao bloquear orientação:', error);
    }
  }

  /**
   * Desbloqueia a orientação permitindo rotação.
   */
  async unlock(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      await ScreenOrientation.unlock();
      console.log('Orientação desbloqueada');
    } catch (error) {
      console.error('Erro ao desbloquear orientação:', error);
    }
  }
}
