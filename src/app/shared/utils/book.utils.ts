/**
 * Funções utilitárias para manipulação e normalização de livros.
 *
 * Contém:
 * - Conversão de Google Books para modelo interno
 * - Ranking de relevância para pesquisa
 * - Remoção de duplicatas
 * - Normalização de texto, autores e notas
 */

import { AppBook, GoogleBook, RankedAppBook, RecommendedBook } from '../interfaces/book.interfaces';
import { NO_BOOK_COVER } from '../constants/app.constants';

/**
 * Converte um volume do Google Books para o modelo usado pela aplicação.
 */
export function mapGoogleBook(item: GoogleBook): AppBook {
  const volumeInfo = item.volumeInfo ?? {};
  const thumbnail =
    volumeInfo.imageLinks?.thumbnail ||
    volumeInfo.imageLinks?.smallThumbnail ||
    NO_BOOK_COVER;

  return {
    id: item.id,
    title: volumeInfo.title || 'Livro sem titulo',
    author: volumeInfo.authors?.join(', ') || 'Autor desconhecido',
    description: volumeInfo.description || 'Sem descricao disponivel.',
    googleBooksLink:
      volumeInfo.infoLink ||
      volumeInfo.canonicalVolumeLink ||
      `https://books.google.com/books?id=${encodeURIComponent(item.id)}`,
    thumbnail: normalizeBookCoverUrl(thumbnail),
    rating: volumeInfo.averageRating || 0,
    ratingsCount: volumeInfo.ratingsCount || 0,
    categories: volumeInfo.categories || [],
    publishedDate: volumeInfo.publishedDate || '',
    publisher: volumeInfo.publisher || '',
    pageCount: volumeInfo.pageCount || 0,
  };
}

/**
 * Garante que capas carregadas por HTTP sejam usadas via HTTPS.
 */
function normalizeBookCoverUrl(url: string): string {
  return url.replace(/^http:/, 'https:');
}

/**
 * Calcula a relevância de um livro para a pesquisa informada.
 */
export function rankBookForSearch(book: AppBook, term: string): number {
  const normalizedTerm = normalizeSearchText(term);

  if (!normalizedTerm) {
    return 0;
  }

  const title = normalizeSearchText(book.title);
  const author = normalizeSearchText(book.author);
  const authors = book.author.split(',').map(item => normalizeSearchText(item));
  const description = normalizeSearchText(book.description);

  if (title === normalizedTerm) {
    return 100;
  }

  if (author === normalizedTerm || authors.some(item => item === normalizedTerm)) {
    return 95;
  }

  if (title.includes(normalizedTerm)) {
    return 80;
  }

  if (
    author.includes(normalizedTerm) ||
    authors.some(item => item.includes(normalizedTerm))
  ) {
    return 70;
  }

  if (description.includes(normalizedTerm)) {
    return 50;
  }

  return 0;
}

/**
 * Remove livros repetidos preservando a primeira ocorrência de cada id.
 */
export function removeDuplicateBooksById<T extends AppBook>(
  books: readonly T[],
): T[] {
  const uniqueBooks = new Map<string, T>();

  books.forEach(book => {
    if (!uniqueBooks.has(book.id)) {
      uniqueBooks.set(book.id, book);
    }
  });

  return Array.from(uniqueBooks.values());
}

/**
 * Normaliza texto para comparações de pesquisa sem acentos e sem caixa.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Mantém notas sempre dentro do intervalo aceito pelos componentes de estrelas.
 */
export function normalizeRatingValue(rating: number): number {
  return Number.isFinite(rating) ? Math.min(Math.max(Math.round(rating), 1), 5) : 5;
}

/**
 * Divide o campo de autores do modelo interno em uma lista limpa.
 */
export function splitBookAuthors(author: string): string[] {
  return author && author !== 'Autor desconhecido'
    ? author.split(',').map(item => item.trim()).filter(Boolean)
    : [];
}

/**
 * Devolve a linha textual de autores exibida para livros recomendados.
 */
export function getRecommendedBookAuthors(book: RecommendedBook): string {
  return book.authors.length > 0 ? book.authors.join(', ') : 'Autor desconhecido';
}
