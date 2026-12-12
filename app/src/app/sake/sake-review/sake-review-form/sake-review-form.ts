import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '../../../services/auth-service';
import {
  SAKE_REVIEW_LIMITS,
  SakeReviewInitialValues,
  SakeReviewService,
  SakeTagOption,
  filterValidTags,
} from '../../../services/sake-review-service';

function nonWhitespaceValidator(control: AbstractControl): ValidationErrors | null {
  if (typeof control.value !== 'string') {
    return { required: true };
  }
  return control.value.trim().length > 0 ? null : { whitespace: true };
}

function integerValidator(control: AbstractControl): ValidationErrors | null {
  if (control.value === null || control.value === '') {
    return null;
  }
  const num = Number(control.value);
  return Number.isInteger(num) ? null : { integer: true };
}

@Component({
  selector: 'sake-review-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
  ],
  templateUrl: './sake-review-form.html',
  styleUrl: './sake-review-form.css',
})
export class SakeReviewForm implements OnChanges {
  @Input() tagOptions: SakeTagOption[] = [];
  @Input() sentiments: string[] = [];
  @Input() initialValues: Partial<SakeReviewInitialValues> | null = null;
  @Input() showCancel = true;
  @Input() submitLabel = '送信';
  @Input() externalLoading = false;

  @Output() submitted = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  protected isSubmitting = false;
  protected errorMessage = '';
  protected readonly limits = SAKE_REVIEW_LIMITS;

  protected readonly form = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [
        Validators.required,
        nonWhitespaceValidator,
        Validators.maxLength(SAKE_REVIEW_LIMITS.nameMaxLength),
      ],
    }),
    score: new FormControl<number>(0, {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.min(SAKE_REVIEW_LIMITS.scoreMin),
        Validators.max(SAKE_REVIEW_LIMITS.scoreMax),
        integerValidator,
      ],
    }),
    sentiment: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(SAKE_REVIEW_LIMITS.sentimentMaxLength)],
    }),
    reason: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(SAKE_REVIEW_LIMITS.reasonMaxLength)],
    }),
    review: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.maxLength(SAKE_REVIEW_LIMITS.reviewMaxLength)],
    }),
    tags: new FormControl<string[]>([], { nonNullable: true }),
  });

  private appliedInitialValues = false;

  constructor(
    private sakeReviewService: SakeReviewService,
    private authService: AuthService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialValues'] && this.initialValues) {
      this.applyInitialValues(this.initialValues);
      this.appliedInitialValues = true;
    } else if (changes['sentiments'] && this.appliedInitialValues && this.initialValues?.sentiment) {
      // sentiments が非同期ロードされた後、未検証の sentiment を整理する
      const requested = this.initialValues.sentiment;
      if (this.sentiments.length > 0 && this.sentiments.includes(requested)) {
        this.form.controls.sentiment.setValue(requested);
      }
    }
  }

  get isBusy(): boolean {
    return this.isSubmitting || this.externalLoading;
  }

  resetForm(): void {
    this.errorMessage = '';
    this.form.reset({
      name: '',
      score: 0,
      sentiment: '',
      reason: '',
      review: '',
      tags: [],
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }

  async submit(): Promise<void> {
    this.errorMessage = '';

    if (!this.authService.isLoggedIn()) {
      this.errorMessage = 'ログインしているユーザのみ登録できます。';
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();

    // 印象リストが取得済みの場合は、定義外の値を送信させない
    const selectedSentiment =
      this.sentiments.length > 0 && raw.sentiment && !this.sentiments.includes(raw.sentiment)
        ? ''
        : raw.sentiment;

    this.isSubmitting = true;
    try {
      await this.sakeReviewService.submitReview({
        name: raw.name,
        score: Number(raw.score),
        sentiment: selectedSentiment,
        tags: filterValidTags(raw.tags),
        reason_summary: raw.reason,
        review: raw.review,
      });
      this.submitted.emit();
    } catch (error: unknown) {
      console.error('Error submitting review:', error);
      this.errorMessage =
        error instanceof Error ? error.message : 'レビューの送信に失敗しました。';
    } finally {
      this.isSubmitting = false;
    }
  }

  private applyInitialValues(values: Partial<SakeReviewInitialValues>): void {
    const validTags = values.tags ? filterValidTags(values.tags) : [];
    const safeSentiment =
      values.sentiment && (this.sentiments.length === 0 || this.sentiments.includes(values.sentiment))
        ? values.sentiment
        : '';

    this.form.patchValue({
      name: values.name ?? '',
      score: values.score ?? 0,
      sentiment: safeSentiment,
      reason: values.reason ?? '',
      review: values.review ?? '',
      tags: validTags,
    });
  }
}
