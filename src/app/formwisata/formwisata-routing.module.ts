import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { FormwisataPage } from './formwisata.page';

const routes: Routes = [
  {
    path: '',
    component: FormwisataPage
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FormwisataPageRoutingModule {}
