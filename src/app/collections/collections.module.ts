import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';

import { CollectionDetailsPage } from './collection-details.page';
import { CollectionsPage } from './collections.page';
import { CollectionsPageRoutingModule } from './collections-routing.module';
import { SharedModule } from '../shared/shared.module';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    CollectionsPageRoutingModule,
    SharedModule,
  ],
  declarations: [CollectionsPage, CollectionDetailsPage],
})
export class CollectionsPageModule {}
