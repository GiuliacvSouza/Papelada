import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { BehaviorSubject, Observable, map } from 'rxjs';

import { AppBook, RecommendedBook } from '../interfaces/book.interfaces';
import { normalizeRatingValue } from '../utils/book.utils';
import { STORAGE_KEY, LEGACY_STORAGE_KEYS } from '../constants/app.constants';
import { hashPassword, verifyPassword, createResetToken, isTokenValid } from './auth.service';

/**
 * Servico responsavel pela persistencia local de utilizadores, livros,
 * colecoes, leituras e comentarios.
 *
 * Funcionalidades:
 * - Autenticacao local simples
 * - Gestao de perfil e preferencias
 * - Gestao de leituras e colecoes
 * - Gestao de avaliacoes com fotos e recomendacoes
 */

export type ReadingStatus =
  | 'concluidas'
  | 'pendentes'
  | 'interrompidas'
  | 'ativas';

export type SystemCollectionCategory =
  | 'ATIVA'
  | 'PENDENTE'
  | 'CONCLUIDA'
  | 'INTERROMPIDA';

export type CollectionType = 'SISTEMA' | 'PERSONALIZADA';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  passwordMask: string;
  favoriteGenres: string[];
  foto_perfil?: string;
}

export interface RegisterUserData {
  name: string;
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  message?: string;
}

export type LibraryBook = AppBook & {
  status: ReadingStatus;
};

export interface UserCollection {
  id: number;
  userId: number;
  name: string;
  description: string;
  type: CollectionType;
  systemCategory: SystemCollectionCategory | null;
  bookIds: string[];
  createdAt: string;
}

export interface CollectionWithBooks extends UserCollection {
  books: AppBook[];
}

export interface BookReview {
  id: number;
  userId: number;
  googleBookId: string;
  name: string;
  rating: number;
  date: string;
  text: string;
  photos: string[];
  recommendedBooks: RecommendedBook[];
}

interface PasswordResetEntry {
  email: string;
  token: string;
  expiresAt: number;
}

interface StoredUser {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  bio: string;
  passwordMask: string;
  favoriteGenres: string[];
  foto_perfil?: string;
  createdAt: string;
}

interface LocalDatabase {
  activeUserId: number | null;
  users: StoredUser[];
  books: Record<string, AppBook>;
  collections: UserCollection[];
  reviews: BookReview[];
  resetTokens: PasswordResetEntry[];
  nextUserId: number;
  nextCollectionId: number;
  nextReviewId: number;
}

type StoredDatabaseSnapshot = Partial<LocalDatabase>;

const SYSTEM_COLLECTIONS: Array<{
  name: string;
  description: string;
  category: SystemCollectionCategory;
  status: ReadingStatus;
}> = [
  {
    name: 'Ativa',
    description: 'Livros que estao em leitura.',
    category: 'ATIVA',
    status: 'ativas',
  },
  {
    name: 'Pendente',
    description: 'Livros guardados para ler depois.',
    category: 'PENDENTE',
    status: 'pendentes',
  },
  {
    name: 'Concluida',
    description: 'Livros ja terminados.',
    category: 'CONCLUIDA',
    status: 'concluidas',
  },
  {
    name: 'Interrompida',
    description: 'Livros pausados ou abandonados.',
    category: 'INTERROMPIDA',
    status: 'interrompidas',
  },
];

@Injectable({
  providedIn: 'root',
})
export class LibraryDataService {
  private readonly dbSubject = new BehaviorSubject<LocalDatabase>(this.createEmptyDatabase());
  private readonly readyPromise: Promise<void>;

  constructor(private readonly storage: Storage) {
    this.readyPromise = this.initializeStorage();
  }

  /**
   * Creates a password reset token for the given email and returns it.
   * If the email does not exist, returns null.
   */
  createPasswordResetToken(emailValue: string): { token: string; expiresAt: number } | null {
    const email = this.normalizeEmail(emailValue);
    const db = this.dbSubject.value;
    const user = db.users.find(u => u.email === email);

    if (!user) {
      return null;
    }

    const resetEntry = createResetToken(30);

    this.commit({
      ...db,
      resetTokens: [
        ...db.resetTokens.filter(t => t.email !== email),
        {
          email,
          token: resetEntry.token,
          expiresAt: resetEntry.expiresAt,
        },
      ],
    });

    return resetEntry;
  }

  /**
   * Validates a reset token and returns the associated email if valid.
   */
  validateResetToken(token: string): string | null {
    const db = this.dbSubject.value;
    const entry = db.resetTokens.find(t => t.token === token);

    if (!entry || !isTokenValid(entry.expiresAt)) {
      return null;
    }

    return entry.email;
  }

  /**
   * Updates the password for the user associated with a valid reset token.
   */
  async resetPasswordWithToken(token: string, newPassword: string): Promise<boolean> {
    const db = this.dbSubject.value;
    const entry = db.resetTokens.find(t => t.token === token);

    if (!entry || !isTokenValid(entry.expiresAt)) {
      return false;
    }

    const hash = await hashPassword(newPassword);

    this.commit({
      ...db,
      users: db.users.map(u =>
        u.email === entry.email
          ? {
              ...u,
              passwordHash: hash,
              passwordMask: '*'.repeat(newPassword.length),
            }
          : u,
      ),
      resetTokens: db.resetTokens.filter(t => t.token !== token),
    });

    return true;
  }

  /**
   * Indica se existe uma sessao ativa no armazenamento local.
   */
  get isLoggedIn(): boolean {
    return this.dbSubject.value.activeUserId !== null;
  }

  /**
   * Aguarda a inicializacao do Ionic Storage antes de usar a base local.
   */
  ready(): Promise<void> {
    return this.readyPromise;
  }

  /**
   * Observa o utilizador ativo da sessao atual.
   */
  getSession(): Observable<number | null> {
    return this.dbSubject.pipe(map(db => db.activeUserId));
  }

  /**
   * Cria um utilizador e as suas colecoes de sistema iniciais.
   * Uses async SHA-256 hashing for secure password storage.
   */
  async registerUserAsync(data: RegisterUserData): Promise<AuthResult> {
    const name = data.name.trim();
    const email = this.normalizeEmail(data.email);
    const password = data.password.trim();

    if (!name || !email || !password) {
      return {
        success: false,
        message: 'Preencha todos os campos.',
      };
    }

    const db = this.dbSubject.value;

    if (db.users.some(user => user.email === email)) {
      return {
        success: false,
        message: 'Já existe uma conta associada a este e-mail.',
      };
    }

    const passwordHash = await hashPassword(password);
    const now = new Date().toISOString();
    const user: StoredUser = {
      id: db.nextUserId,
      name,
      email,
      passwordHash,
      bio: 'Ainda sem bio.',
      passwordMask: '*'.repeat(password.length),
      favoriteGenres: [],
      createdAt: now,
    };

    const { collections, nextCollectionId } = this.createSystemCollections(
      db.nextCollectionId,
      user.id,
      now,
    );

    this.commit({
      ...db,
      activeUserId: user.id,
      users: [...db.users, user],
      collections: [...db.collections, ...collections],
      nextUserId: db.nextUserId + 1,
      nextCollectionId,
    });

    return {
      success: true,
    };
  }

  /**
   * Valida credenciais e ativa a sessao do utilizador encontrado.
   * Uses async SHA-256 verification.
   */
  async loginAsync(emailValue: string, passwordValue: string): Promise<AuthResult> {
    const email = this.normalizeEmail(emailValue);
    const password = passwordValue.trim();
    const db = this.dbSubject.value;
    const user = db.users.find(candidate => candidate.email === email);

    if (!user) {
      return {
        success: false,
        message: 'Email ou senha inválidos.',
      };
    }

    const isValid = await verifyPassword(password, user.passwordHash);

    if (!isValid) {
      return {
        success: false,
        message: 'Email ou senha inválidos.',
      };
    }

    this.commit({
      ...db,
      activeUserId: user.id,
    });

    return {
      success: true,
    };
  }

  /**
   * Termina a sessao atual sem apagar dados persistidos.
   */
  logout(): void {
    this.commit({
      ...this.dbSubject.value,
      activeUserId: null,
    });
  }

  /**
   * Observa o perfil do utilizador ativo.
   */
  getProfile(): Observable<UserProfile> {
    return this.dbSubject.pipe(map(db => this.mapUserToProfile(this.requireActiveUser(db))));
  }

  /**
   * Atualiza campos editaveis do perfil do utilizador ativo.
   */
  updateProfile(profile: Partial<UserProfile>): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return;
    }

    this.commit({
      ...db,
      users: db.users.map(user =>
        user.id === db.activeUserId
          ? {
              ...user,
              name: profile.name ?? user.name,
              email: profile.email ? this.normalizeEmail(profile.email) : user.email,
              bio: profile.bio ?? user.bio,
              passwordMask: profile.passwordMask ?? user.passwordMask,
              favoriteGenres: profile.favoriteGenres ?? user.favoriteGenres,
              foto_perfil: profile.foto_perfil ?? user.foto_perfil,
            }
          : user,
      ),
    });
  }

  /**
   * Guarda um livro no catalogo local.
   */
  saveBook(book: AppBook): void {
    this.saveBooks([book]);
  }

  /**
   * Guarda varios livros no catalogo local, substituindo dados pelo mesmo id.
   */
  saveBooks(books: readonly AppBook[]): void {
    if (books.length === 0) {
      return;
    }

    const db = this.dbSubject.value;
    const nextBooks = { ...db.books };

    for (const book of books) {
      nextBooks[book.id] = book;
    }

    this.commit({
      ...db,
      books: nextBooks,
    });
  }

  /**
   * Observa as leituras do utilizador, opcionalmente filtradas por estado.
   */
  getReadings(status?: ReadingStatus): Observable<LibraryBook[]> {
    return this.dbSubject.pipe(
      map(db => {
        if (db.activeUserId === null) {
          return [];
        }

        return db.collections
          .filter(collection => collection.userId === db.activeUserId)
          .filter(collection => collection.type === 'SISTEMA')
          .filter(collection => !status || this.categoryToStatus(collection.systemCategory) === status)
          .reduce<LibraryBook[]>((books, collection) => {
            const collectionStatus = this.categoryToStatus(collection.systemCategory);

            if (!collectionStatus) {
              return books;
            }

            const collectionBooks = collection.bookIds
              .map(bookId => db.books[bookId])
              .filter((book): book is AppBook => Boolean(book))
              .map(book => ({
                ...book,
                status: collectionStatus,
              }));

            return [...books, ...collectionBooks];
          }, []);
      }),
    );
  }

  /**
   * Move o livro para uma colecao de sistema que representa o estado de leitura.
   */
  addReading(book: AppBook, status: ReadingStatus = 'ativas'): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return;
    }

    const category = this.statusToCategory(status);
    const nextCollections = db.collections.map(collection => {
      if (collection.userId !== db.activeUserId || collection.type !== 'SISTEMA') {
        return collection;
      }

      const bookIdsWithoutCurrentBook = collection.bookIds.filter(bookId => bookId !== book.id);

      if (collection.systemCategory === category) {
        return {
          ...collection,
          bookIds: [...bookIdsWithoutCurrentBook, book.id],
        };
      }

      return {
        ...collection,
        bookIds: bookIdsWithoutCurrentBook,
      };
    });

    this.commit({
      ...db,
      books: {
        ...db.books,
        [book.id]: book,
      },
      collections: nextCollections,
    });
  }

  /**
   * Remove um livro de todas as listas de leitura de sistema.
   */
  removeReading(bookId: string): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return;
    }

    this.commit({
      ...db,
      collections: db.collections.map(collection =>
        collection.userId === db.activeUserId && collection.type === 'SISTEMA'
          ? {
              ...collection,
              bookIds: collection.bookIds.filter(id => id !== bookId),
            }
          : collection,
      ),
    });
  }

  /**
   * Verifica se o livro esta em alguma lista de leitura do utilizador ativo.
   */
  hasReading(bookId: string): boolean {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return false;
    }

    return db.collections
      .filter(collection => collection.userId === db.activeUserId)
      .filter(collection => collection.type === 'SISTEMA')
      .some(collection => collection.bookIds.includes(bookId));
  }

  /**
   * Verifica se o livro esta em qualquer lista ou colecao do utilizador ativo.
   */
  hasBookInAnyCollection(bookId: string): boolean {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return false;
    }

    return db.collections
      .filter(collection => collection.userId === db.activeUserId)
      .some(collection => collection.bookIds.includes(bookId));
  }

  /**
   * Observa todas as colecoes do utilizador ativo com os livros resolvidos.
   */
  getCollections(): Observable<CollectionWithBooks[]> {
    return this.dbSubject.pipe(
      map(db => {
        if (db.activeUserId === null) {
          return [];
        }

        return db.collections
          .filter(collection => collection.userId === db.activeUserId)
          .map(collection => ({
            ...collection,
            books: collection.bookIds
              .map(bookId => db.books[bookId])
              .filter((book): book is AppBook => Boolean(book)),
          }));
      }),
    );
  }

  /**
   * Cria uma colecao personalizada para o utilizador ativo.
   */
  createCollection(name: string, description = ''): void {
    const db = this.dbSubject.value;
    const trimmedName = name.trim();

    if (!trimmedName || db.activeUserId === null) {
      return;
    }

    this.commit({
      ...db,
      collections: [
        ...db.collections,
        {
          id: db.nextCollectionId,
          userId: db.activeUserId,
          name: trimmedName,
          description,
          type: 'PERSONALIZADA',
          systemCategory: null,
          bookIds: [],
          createdAt: new Date().toISOString(),
        },
      ],
      nextCollectionId: db.nextCollectionId + 1,
    });
  }

  /**
   * Adiciona um livro a uma colecao personalizada ou de sistema existente.
   */
  addBookToCollection(collectionId: number, book: AppBook): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return;
    }

    this.commit({
      ...db,
      books: {
        ...db.books,
        [book.id]: book,
      },
      collections: db.collections.map(collection =>
        collection.id === collectionId && collection.userId === db.activeUserId
          ? {
              ...collection,
              bookIds: Array.from(new Set([...collection.bookIds, book.id])),
            }
          : collection,
      ),
    });
  }

  /**
   * Remove um livro de uma colecao existente.
   */
  removeBookFromCollection(collectionId: number, book: AppBook): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return;
    }

    this.commit({
      ...db,
      books: {
        ...db.books,
        [book.id]: book,
      },
      collections: db.collections.map(collection =>
        collection.id === collectionId && collection.userId === db.activeUserId
          ? {
              ...collection,
              bookIds: collection.bookIds.filter(id => id !== book.id),
            }
          : collection,
      ),
    });
  }

  /**
   * Remove varios livros de uma colecao sem apagar os livros do catalogo.
   */
  removeBooksFromCollection(collectionId: number, bookIds: readonly string[]): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null || bookIds.length === 0) {
      return;
    }

    const idsToRemove = new Set(bookIds);

    this.commit({
      ...db,
      collections: db.collections.map(collection =>
        collection.id === collectionId && collection.userId === db.activeUserId
          ? {
              ...collection,
              bookIds: collection.bookIds.filter(id => !idsToRemove.has(id)),
            }
          : collection,
      ),
    });
  }

  /**
   * Atualiza nome e descricao de uma colecao do utilizador ativo.
   */
  updateCollection(collectionId: number, name: string, description = ''): void {
    const db = this.dbSubject.value;
    const trimmedName = name.trim();

    if (!trimmedName || db.activeUserId === null) {
      return;
    }

    this.commit({
      ...db,
      collections: db.collections.map(collection =>
        collection.id === collectionId && collection.userId === db.activeUserId
          ? { ...collection, name: trimmedName, description }
          : collection,
      ),
    });
  }

  /**
   * Apaga uma colecao personalizada do utilizador ativo.
   */
  deleteCollection(collectionId: number): void {
    const db = this.dbSubject.value;

    if (db.activeUserId === null) {
      return;
    }

    const target = db.collections.find(c => c.id === collectionId && c.userId === db.activeUserId);
    if (!target || target.type === 'SISTEMA') {
      return;
    }

    this.commit({
      ...db,
      collections: db.collections.filter(c => c.id !== collectionId),
    });
  }

  /**
   * Observa os comentarios associados a um livro.
   */
  getReviews(googleBookId: string): Observable<BookReview[]> {
    return this.dbSubject.pipe(
      map(db =>
        db.reviews
          .filter(review => review.googleBookId === googleBookId)
          .map(review => ({
            ...review,
            rating: this.normalizeReviewRating(review.rating),
            photos: this.normalizeReviewPhotos(review.photos ?? []),
            recommendedBooks: this.normalizeRecommendedBooks(review.recommendedBooks ?? []),
          })),
      ),
    );
  }

  /**
   * Cria uma avaliacao do utilizador ativo para um livro.
   */
  addReview(
    googleBookId: string,
    rating: number,
    text: string,
    photos: readonly string[] = [],
    recommendedBooks: readonly RecommendedBook[] = [],
  ): void {
    const db = this.dbSubject.value;
    const trimmedText = text.trim();

    if (
      (!trimmedText && photos.length === 0 && recommendedBooks.length === 0) ||
      db.activeUserId === null
    ) {
      return;
    }

    const user = this.requireActiveUser(db);
    const now = new Date();

    this.commit({
      ...db,
      reviews: [
        ...db.reviews,
        {
          id: db.nextReviewId,
          userId: user.id,
          googleBookId,
          name: user.name,
          rating: this.normalizeReviewRating(rating),
          date: now.toLocaleDateString('pt-PT', {
            day: '2-digit',
            month: 'short',
          }),
          text: trimmedText,
          photos: this.normalizeReviewPhotos(photos),
          recommendedBooks: this.normalizeRecommendedBooks(recommendedBooks),
        },
      ],
      nextReviewId: db.nextReviewId + 1,
    });
  }

  /**
   * Atualiza uma avaliacao existente pertencente ao utilizador ativo.
   */
  updateReview(
    reviewId: number,
    rating: number,
    text: string,
    photos: readonly string[] = [],
    recommendedBooks: readonly RecommendedBook[] = [],
  ): void {
    const db = this.dbSubject.value;
    const trimmedText = text.trim();

    if (
      (!trimmedText && photos.length === 0 && recommendedBooks.length === 0) ||
      db.activeUserId === null
    ) {
      return;
    }

    this.commit({
      ...db,
      reviews: db.reviews.map(review =>
        review.id === reviewId && review.userId === db.activeUserId
          ? {
              ...review,
              rating: this.normalizeReviewRating(rating),
              text: trimmedText,
              photos: this.normalizeReviewPhotos(photos),
              recommendedBooks: this.normalizeRecommendedBooks(recommendedBooks),
              date: new Date().toLocaleDateString('pt-PT', {
                day: '2-digit',
                month: 'short',
              }),
            }
          : review,
      ),
    });
  }

  /**
   * Normaliza a nota de uma avaliacao para o intervalo visual aceito.
   */
  private normalizeReviewRating(rating: number): number {
    return normalizeRatingValue(rating);
  }

  /**
   * Remove fotos invalidas e limita a quantidade guardada.
   */
  private normalizeReviewPhotos(photos: readonly string[]): string[] {
    return photos.filter(photo => typeof photo === 'string' && photo.trim()).slice(0, 5);
  }

  /**
   * Remove recomendacoes invalidas, duplicadas e excedentes.
   */
  private normalizeRecommendedBooks(books: readonly RecommendedBook[]): RecommendedBook[] {
    const uniqueBooks = new Map<string, RecommendedBook>();

    books.forEach(book => {
      const id = typeof book.id === 'string' ? book.id.trim() : '';
      const title = typeof book.title === 'string' ? book.title.trim() : '';

      if (!id || !title || uniqueBooks.has(id) || uniqueBooks.size >= 5) {
        return;
      }

      uniqueBooks.set(id, {
        id,
        title,
        authors: Array.isArray(book.authors)
          ? book.authors
              .filter(author => typeof author === 'string' && author.trim())
              .slice(0, 4)
              .map(author => author.trim())
          : [],
        thumbnail:
          typeof book.thumbnail === 'string' && book.thumbnail.trim()
            ? book.thumbnail.trim()
            : undefined,
      });
    });

    return Array.from(uniqueBooks.values());
  }

  /**
   * Cria as colecoes fixas usadas para estados de leitura.
   */
  private createSystemCollections(
    firstCollectionId: number,
    userId: number,
    createdAt: string,
  ): {
    collections: UserCollection[];
    nextCollectionId: number;
  } {
    let nextCollectionId = firstCollectionId;

    const collections = SYSTEM_COLLECTIONS.map(systemCollection => ({
      id: nextCollectionId++,
      userId,
      name: systemCollection.name,
      description: systemCollection.description,
      type: 'SISTEMA' as CollectionType,
      systemCategory: systemCollection.category,
      bookIds: [],
      createdAt,
    }));

    return {
      collections,
      nextCollectionId,
    };
  }

  /**
   * Inicializa o Ionic Storage e carrega a base local.
   */
  private async initializeStorage(): Promise<void> {
    await this.storage.create();
    const db = await this.loadDatabase();
    this.dbSubject.next(db);
  }

  /**
   * Carrega a base local ou cria uma nova quando nao ha dados persistidos.
   */
  private async loadDatabase(): Promise<LocalDatabase> {
    for (const key of LEGACY_STORAGE_KEYS) {
      await this.storage.remove(key);
    }

    const stored = await this.readStorage(STORAGE_KEY);

    if (stored) {
      return {
        ...this.createEmptyDatabase(),
        ...stored,
        activeUserId: stored.activeUserId ?? null,
        users: stored.users ?? [],
        collections: stored.collections ?? [],
      };
    }

    const db = this.createEmptyDatabase();
    await this.writeStorage(db);
    return db;
  }

  /**
   * Cria a estrutura vazia da base local.
   */
  private createEmptyDatabase(): LocalDatabase {
    return {
      activeUserId: null,
      users: [],
      books: {},
      collections: [],
      reviews: [],
      resetTokens: [],
      nextUserId: 1,
      nextCollectionId: 1,
      nextReviewId: 1,
    };
  }

  /**
   * Converte o utilizador persistido no modelo publico de perfil.
   */
  private mapUserToProfile(user: StoredUser): UserProfile {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      bio: user.bio,
      passwordMask: user.passwordMask,
      favoriteGenres: user.favoriteGenres,
      foto_perfil: user.foto_perfil,
    };
  }

  /**
   * Devolve o utilizador ativo ou um utilizador vazio para estados sem sessao.
   */
  private requireActiveUser(db: LocalDatabase): StoredUser {
    const user = db.users.find(candidate => candidate.id === db.activeUserId);

    if (user) {
      return user;
    }

    return {
      id: 0,
      name: '',
      email: '',
      passwordHash: '',
      bio: '',
      passwordMask: '',
      favoriteGenres: [],
      createdAt: '',
    };
  }

  /**
   * Converte o estado de leitura para a categoria da colecao de sistema.
   */
  private statusToCategory(status: ReadingStatus): SystemCollectionCategory {
    switch (status) {
      case 'concluidas':
        return 'CONCLUIDA';
      case 'pendentes':
        return 'PENDENTE';
      case 'interrompidas':
        return 'INTERROMPIDA';
      case 'ativas':
      default:
        return 'ATIVA';
    }
  }

  /**
   * Converte a categoria da colecao de sistema para o estado de leitura.
   */
  private categoryToStatus(category: SystemCollectionCategory | null): ReadingStatus | null {
    switch (category) {
      case 'CONCLUIDA':
        return 'concluidas';
      case 'PENDENTE':
        return 'pendentes';
      case 'INTERROMPIDA':
        return 'interrompidas';
      case 'ATIVA':
        return 'ativas';
      default:
        return null;
    }
  }

  /**
   * Normaliza email para comparacao e persistencia.
   */
  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  /**
   * Gera um hash simples usado apenas pela persistencia local da app.
   */
  private hashPassword(password: string): string {
    return btoa(unescape(encodeURIComponent(password)));
  }

  /**
   * Atualiza o estado em memoria e persiste a base local.
   */
  private commit(db: LocalDatabase): void {
    this.dbSubject.next(db);
    void this.writeStorage(db);
  }

  /**
   * Le dados do Ionic Storage tolerando erros de leitura.
   */
  private async readStorage(key: string): Promise<StoredDatabaseSnapshot | null> {
    try {
      return await this.storage.get(key);
    } catch {
      return null;
    }
  }

  /**
   * Escreve a base local no Ionic Storage.
   */
  private async writeStorage(db: LocalDatabase): Promise<void> {
    await this.storage.set(STORAGE_KEY, db);
  }

  /**
   * Limpa todos os dados de usuário e reinicializa o banco de dados vazio.
   * Útil para entregar a aplicação em estado limpo.
   */
  async clearAllData(): Promise<void> {
    // Remove todas as chaves legadas
    for (const key of LEGACY_STORAGE_KEYS) {
      await this.storage.remove(key);
    }
    
    // Remove a chave principal de armazenamento
    await this.storage.remove(STORAGE_KEY);
    
    // Reinicializa o banco de dados vazio
    const emptyDb = this.createEmptyDatabase();
    this.dbSubject.next(emptyDb);
    await this.writeStorage(emptyDb);
  }
}
