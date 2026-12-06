import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { authGuard } from './auth.guard';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./splashscreen/splashscreen.module').then((m) => m.SplashscreenPageModule),
  },
  {
    path: 'login',
    loadChildren: () => import('./login/login.module').then((m) => m.LoginPageModule),
  },
  {
    path: 'register',
    loadChildren: () => import('./register/register.module').then((m) => m.RegisterPageModule),
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadChildren: () => import('./tabs/tabs.module').then((m) => m.TabsPageModule),
  },
  // satu halaman untuk tambah (/formwisata) dan ubah (/formwisata/:key)
  {
    path: 'formwisata',
    canActivate: [authGuard],
    loadChildren: () => import('./formwisata/formwisata.module').then((m) => m.FormwisataPageModule),
  },
  {
    path: 'formwisata/:key',
    canActivate: [authGuard],
    loadChildren: () => import('./formwisata/formwisata.module').then((m) => m.FormwisataPageModule),
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
