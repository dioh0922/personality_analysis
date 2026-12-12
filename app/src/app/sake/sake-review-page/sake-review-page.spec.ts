import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth-service';
import { SakeReviewService } from '../../services/sake-review-service';
import { SakeReviewPage } from './sake-review-page';

describe('SakeReviewPage', () => {
  const authReadySig = signal(false);
  const isLoggedInSig = signal(false);
  const currentUserSig = signal<{ displayName?: string; email?: string } | null>(null);

  const mockAuthService = {
    authReady: authReadySig,
    isLoggedIn: isLoggedInSig,
    currentUser: currentUserSig,
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
  };

  const mockSakeReviewService = {
    getDefaultTagOptions: vi.fn().mockReturnValue([{ value: 'clean', label: '透明感' }]),
    fetchReviewData: vi.fn().mockResolvedValue({
      records: [],
      tagOptions: [{ value: 'clean', label: '透明感' }],
      sentiments: ['好み'],
    }),
    submitReview: vi.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    authReadySig.set(false);
    isLoggedInSig.set(false);
    currentUserSig.set(null);
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [SakeReviewPage],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: SakeReviewService, useValue: mockSakeReviewService },
        { provide: ActivatedRoute, useValue: { queryParams: of({ name: '獺祭', score: '8' }) } },
      ],
    }).compileComponents();
  });

  it('does not render form while auth state is loading', () => {
    const fixture = TestBed.createComponent(SakeReviewPage);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('認証状態を確認しています');
    expect(el.querySelector('sake-review-form')).toBeNull();
    expect(el.querySelector('sake-review-list')).toBeNull();
  });

  it('shows login prompt and hides form when unauthenticated', () => {
    authReadySig.set(true);
    isLoggedInSig.set(false);

    const fixture = TestBed.createComponent(SakeReviewPage);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('登録にはログインが必要です');
    expect(el.querySelector('sake-review-form')).toBeNull();
    expect(el.querySelector('sake-review-list')).toBeNull();
  });

  it('renders only the review form when authenticated', async () => {
    authReadySig.set(true);
    isLoggedInSig.set(true);
    currentUserSig.set({ displayName: 'Test User' });

    const fixture = TestBed.createComponent(SakeReviewPage);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('sake-review-form')).not.toBeNull();
    expect(el.querySelector('sake-review-list')).toBeNull();
    expect(mockSakeReviewService.fetchReviewData).toHaveBeenCalledTimes(1);
  });
});
