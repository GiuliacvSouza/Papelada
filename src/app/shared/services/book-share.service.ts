import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';

import { AppBook } from '../interfaces/book.interfaces';

export type BookShareResult = 'shared' | 'copied' | 'cancelled';

type WebShareNavigator = Navigator & {
  share?: (data: ShareData) => Promise<void>;
};

/**
 * Servico responsavel por partilhar livros em plataformas nativas e web.
 *
 * Funcionalidades:
 * - Partilha nativa via Capacitor
 * - Partilha web quando disponivel
 * - Copia de link como fallback
 */
@Injectable({
  providedIn: 'root',
})
export class BookShareService {
  /**
   * Partilha um livro e informa qual estrategia foi usada.
   */
  async shareBook(book: AppBook): Promise<BookShareResult> {
    const url = this.getBookUrl(book);
    const text = this.createShareText(book, url);
    const title = book.title;

    if (Capacitor.isNativePlatform()) {
      await Share.share({
        title,
        text,
        url,
        dialogTitle: 'Partilhar livro',
      });
      return 'shared';
    }

    const webNavigator = navigator as WebShareNavigator;

    if (webNavigator.share) {
      try {
        await webNavigator.share({
          title,
          text,
          url,
        });
        return 'shared';
      } catch (error) {
        if (this.isShareCancelled(error)) {
          return 'cancelled';
        }
      }
    }

    await this.copyLink(url);
    return 'copied';
  }

  /**
   * Monta o texto usado na partilha do livro.
   */
  private createShareText(book: AppBook, url: string): string {
    const summary = this.summarizeDescription(book.description);
    const parts = [
      `Estou a ler "${book.title}".`,
      '',
      `Autor: ${book.author}`,
      summary ? `Resumo: ${summary}` : '',
      '',
      'Veja este livro:',
      url,
    ];

    return parts.filter(part => part !== '').join('\n');
  }

  /**
   * Remove HTML e limita a descricao usada na mensagem de partilha.
   */
  private summarizeDescription(description: string): string {
    const text = description
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (text.length <= 220) {
      return text;
    }

    return `${text.slice(0, 217).trim()}...`;
  }

  /**
   * Escolhe o link publico do livro.
   */
  private getBookUrl(book: AppBook): string {
    return book.googleBooksLink || `https://books.google.com/books?id=${encodeURIComponent(book.id)}`;
  }

  /**
   * Copia o link para a area de transferencia com fallback para browsers antigos.
   */
  private async copyLink(url: string): Promise<void> {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.setAttribute('readonly', 'true');
    textarea.style.left = '-9999px';
    textarea.style.position = 'fixed';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }

  /**
   * Identifica cancelamento explicito da partilha web.
   */
  private isShareCancelled(error: unknown): boolean {
    return error instanceof DOMException && error.name === 'AbortError';
  }
}
