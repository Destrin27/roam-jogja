import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { FormwisataPageRoutingModule } from './formwisata-routing.module';

import { FormwisataPage } from './formwisata.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    FormwisataPageRoutingModule
  ],
  declarations: [FormwisataPage]
})
export class FormwisataPageModule {}
