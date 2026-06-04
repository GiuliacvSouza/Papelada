/**
 * Constantes globais da aplicação.
 */

/** Imagem exibida quando um livro não possui capa disponível. */
export const NO_BOOK_COVER = 'assets/no-book.svg';

/** Chave usada para persistência no Ionic Storage. */
export const STORAGE_KEY = 'papelada-sql-db-v1';

/** Chaves legadas removidas na migração de versão. */
export const LEGACY_STORAGE_KEYS = [
  'papelada-local-db-v1',
  'papelada-readings',
];
