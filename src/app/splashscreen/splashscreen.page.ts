import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-splashscreen',
  templateUrl: './splashscreen.page.html',
  styleUrls: ['./splashscreen.page.scss'],
  standalone: false,
})
export class SplashscreenPage implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);

  async ngOnInit() {
    // tunggu minimal 2,2 detik DAN status login selesai dicek
    const [user] = await Promise.all([
      this.authService.waitForUser(),
      new Promise((r) => setTimeout(r, 2200)),
    ]);
    this.router.navigateByUrl(user ? '/tabs/tab1' : '/login', { replaceUrl: true });
  }
}
