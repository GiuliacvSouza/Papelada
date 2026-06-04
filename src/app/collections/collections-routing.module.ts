import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { CollectionDetailsPage } from './collection-details.page';
import { CollectionsPage } from './collections.page';

const routes: Routes = [
  {
    path: ':id',
    component: CollectionDetailsPage,
  },
  {
    path: '',
    pathMatch: 'full',
    component: CollectionsPage,
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class CollectionsPageRoutingModule {}
