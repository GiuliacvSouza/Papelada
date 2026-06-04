import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { BookDetailPage } from './book-detail.page';
import { BookDetailPageRoutingModule } from './book-detail-routing.module';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    BookDetailPageRoutingModule,
    SharedModule,
  ],
  declarations: [
    BookDetailPage,
  ],
})
export class BookDetailPageModule {}
