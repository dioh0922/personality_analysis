import { Component, OnDestroy, OnInit, ViewChild, effect, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth-service';
import {
  SakeReviewInitialValues,
  SakeReviewService,
  SakeTagOption,
  sanitizeSakeReviewQuery,
} from '../../services/sake-review-service';
import { SakeReviewForm } from '../sake-review/sake-review-form/sake-review-form';

@Component({
  selector: 'app-sake-review-page',
  imports: [
    MatCardModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    SakeReviewForm,
  ],
  templateUrl: './sake-review-page.html',
  styleUrl: './sake-review-page.css',
})
export class SakeReviewPage implements OnInit, OnDestroy {
  @ViewChild(SakeReviewForm) private reviewForm?: SakeReviewForm;

  protected readonly authService = inject(AuthService);
  private readonly sakeReviewService = inject(SakeReviewService);
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);

  protected isLoadingOptions = false;
  protected isLoggingIn = false;
  protected loginError = '';
  protected submittedNotice = false;
  protected sentiments: string[] = [];
  protected tagOptions: SakeTagOption[] = [];
  protected initialValues: Partial<SakeReviewInitialValues> | null = null;

  private optionsLoaded = false;
  private querySub?: Subscription;

  constructor() {
    this.tagOptions = this.sakeReviewService.getDefaultTagOptions();

    effect(() => {
      const ready = this.authService.authReady();
      const loggedIn = this.authService.isLoggedIn();

      if (ready && loggedIn && !this.optionsLoaded) {
        this.optionsLoaded = true;
        void this.loadOptions();
      } else if (!loggedIn) {
        this.optionsLoaded = false;
        this.sentiments = [];
      }
    });
  }

  ngOnInit(): void {
    this.querySub = this.route.queryParams.subscribe((params) => {
      const sanitized = sanitizeSakeReviewQuery(params);
      this.initialValues = Object.keys(sanitized).length > 0 ? sanitized : null;
    });
  }

  ngOnDestroy(): void {
    this.querySub?.unsubscribe();
  }

  async login(): Promise<void> {
    this.loginError = '';
    this.isLoggingIn = true;
    try {
      await this.authService.login();
    } catch (error) {
      console.error('Login failed:', error);
      this.loginError = 'ログインに失敗しました。再度お試しください。';
    } finally {
      this.isLoggingIn = false;
    }
  }

  async logout(): Promise<void> {
    await this.authService.logout();
  }

  onSubmitted(): void {
    this.submittedNotice = true;
    this.reviewForm?.resetForm();
    this.snackBar.open('酒レビューを登録しました', '閉じる', { duration: 4000 });
  }

  private async loadOptions(): Promise<void> {
    this.isLoadingOptions = true;
    try {
      const data = await this.sakeReviewService.fetchReviewData();
      this.tagOptions = data.tagOptions;
      this.sentiments = data.sentiments;
    } catch (error) {
      console.error('Error loading review options:', error);
    } finally {
      this.isLoadingOptions = false;
    }
  }
}
