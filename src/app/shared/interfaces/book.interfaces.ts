/**
 * Interfaces responsáveis pela tipagem de livros na aplicação.
 *
 * Contém:
 * - Modelos de resposta do Google Books API
 * - Modelo interno de livro (AppBook)
 * - Interface de dados do card de livro
 * - Tipos auxiliares de ranking e recomendação
 */

export interface GoogleBook {
  id: string;
  volumeInfo?: GoogleBookVolumeInfo;
}

export interface GoogleBookVolumeInfo {
  title?: string;
  authors?: string[];
  description?: string;
  infoLink?: string;
  canonicalVolumeLink?: string;
  averageRating?: number;
  ratingsCount?: number;
  categories?: string[];
  publishedDate?: string;
  publisher?: string;
  pageCount?: number;
  imageLinks?: {
    smallThumbnail?: string;
    thumbnail?: string;
  };
}

export interface GoogleBooksResponse {
  items?: GoogleBook[];
  totalItems?: number;
}

export interface AppBook {
  id: string;
  title: string;
  author: string;
  description: string;
  googleBooksLink: string;
  thumbnail: string;
  rating: number;
  ratingsCount: number;
  categories: string[];
  publishedDate: string;
  publisher: string;
  pageCount: number;
}

export interface RankedAppBook extends AppBook {
  score: number;
}

export interface RecommendedBook {
  id: string;
  title: string;
  authors: string[];
  thumbnail?: string;
}

/**
 * Dados mínimos aceitos pelo componente de card de livro.
 */
export interface BookCardData {
  id?: string | number;
  title: string;
  author: string;
  thumbnail?: string;
  coverUrl?: string;
  image?: string;
  cover?: string;
}
