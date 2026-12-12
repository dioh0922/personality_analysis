import { Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { LoginButton } from './login-button/login-button';
import { DumpBeer } from './dump/dump-beer/dump-beer';
import { DumpDiscussion } from './dump/dump-discussion/dump-discussion';
import { DumpSake } from './dump/dump-sake/dump-sake';
import { ThemeSwitcherComponent } from './components/theme-switcher/theme-switcher.component';
import { ThemeService } from './services/theme.service';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterModule,
    MatIconModule,
    MatToolbarModule,
    MatButtonModule,
    MatMenuModule,
    LoginButton,
    DumpBeer,
    DumpDiscussion,
    DumpSake,
    ThemeSwitcherComponent
  ],
  templateUrl: './page.html',
})
export class Page {
  protected readonly title = signal('パーソナル分析');
  protected readonly isStandalonePage = signal(false);
  private readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);

  constructor() {
    this.updateStandaloneState(this.router.url);
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((event) => {
        this.updateStandaloneState(event.urlAfterRedirects);
      });

    effect(() => {
      document.body.className = this.themeService.theme();
    });
  }

  private updateStandaloneState(url: string): void {
    const path = url.split('?')[0].split('#')[0];
    this.isStandalonePage.set(path === '/sake-review');
  }
}
