import { AfterViewInit, Component } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ReviewList } from './review-list/review-list';
import { SakeReviewForm } from './sake-review-form/sake-review-form';
import { SakeReviewService, SakeTagOption } from '../../services/sake-review-service';

@Component({
  selector: 'app-sake-review',
  imports: [MatDialogModule, ReviewList, SakeReviewForm],
  templateUrl: './sake-review.html',
  styleUrl: './sake-review.css',
})
export class SakeReview implements AfterViewInit {
  protected isLoading = false;
  protected sentiments: string[] = [];
  protected tagOptions: SakeTagOption[] = [];
  protected reviewList: any[] = [];

  constructor(
    private dialogRef: MatDialogRef<SakeReview>,
    private sakeReviewService: SakeReviewService
  ) {
    this.tagOptions = this.sakeReviewService.getDefaultTagOptions();
  }

  ngAfterViewInit(): void {
    this.loadViewData();
  }

  async loadViewData(): Promise<void> {
    this.isLoading = true;
    try {
      const data = await this.sakeReviewService.fetchReviewData();
      this.reviewList = data.records;
      this.tagOptions = data.tagOptions;
      this.sentiments = data.sentiments;
    } catch (error) {
      console.error('Error loading review data:', error);
    } finally {
      this.isLoading = false;
    }
  }

  cancel(): void {
    this.dialogRef.close();
  }

  onSubmitted(): void {
    this.dialogRef.close();
  }

  async delete(id: number): Promise<void> {
    this.isLoading = true;
    try {
      await this.sakeReviewService.deleteReview(id);
      await this.loadViewData();
    } catch (error) {
      console.error('Error deleting review:', error);
    } finally {
      this.isLoading = false;
    }
  }
}
