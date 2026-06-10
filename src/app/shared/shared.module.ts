import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { IonicModule } from '@ionic/angular';

import { BookCardComponent } from './components/book-card/book-card.component';
import { BooksGridComponent } from './components/books-grid/books-grid.component';
import { RatingStarsComponent } from './components/rating-stars/rating-stars.component';
import { TabBarComponent } from './components/tab-bar/tab-bar.component';
import { FilterModalComponent } from './modals/filter-modal/filter-modal.component';
import { ForgotPasswordModalComponent } from './modals/forgot-password-modal/forgot-password-modal.component';
import { ReviewModalComponent } from './modals/review-modal/review-modal.component';
import { RecommendedBookSearchModalComponent } from './modals/recommended-book-search-modal/recommended-book-search-modal.component';

/**
 * Módulo compartilhado que centraliza componentes e modais reutilizáveis.
 *
 * Exporta:
 * - BookCardComponent
 * - BooksGridComponent
 * - RatingStarsComponent
 * - FilterModalComponent
 * - ReviewModalComponent
 * - RecommendedBookSearchModalComponent
 */
@NgModule({
  declarations: [
    BookCardComponent,
    BooksGridComponent,
    RatingStarsComponent,
    TabBarComponent,
    FilterModalComponent,
    ForgotPasswordModalComponent,
    ReviewModalComponent,
    RecommendedBookSearchModalComponent,
  ],
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule, IonicModule],
  exports: [
    BookCardComponent,
    BooksGridComponent,
    RatingStarsComponent,
    TabBarComponent,
    FilterModalComponent,
    ForgotPasswordModalComponent,
    ReviewModalComponent,
    RecommendedBookSearchModalComponent,
  ],
})
export class SharedModule {}
