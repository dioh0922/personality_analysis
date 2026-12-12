import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axios from 'axios';
import { vi } from 'vitest';
import { AuthService } from './auth-service';
import {
  SakeReviewService,
  filterValidTags,
  sanitizeSakeReviewQuery,
} from './sake-review-service';

describe('SakeReviewService & sanitizers', () => {
  const isLoggedInSig = signal(false);

  beforeEach(() => {
    isLoggedInSig.set(false);
    vi.restoreAllMocks();

    TestBed.configureTestingModule({
      providers: [
        SakeReviewService,
        {
          provide: AuthService,
          useValue: {
            isLoggedIn: () => isLoggedInSig(),
          },
        },
      ],
    });
  });

  it('filterValidTags filters out unknown keys and deduplicates valid keys', () => {
    const result = filterValidTags('clean, unknown_tag, fruity, clean, <script>');
    expect(result).toEqual(['clean', 'fruity']);
  });

  it('sanitizeSakeReviewQuery validates range, length, tags, and drops unknown keys', () => {
    const sanitized = sanitizeSakeReviewQuery({
      name: '  獺祭\u0000  ',
      score: '8',
      sentiment: '好み',
      reason: '香りが良い',
      review: 'とても飲みやすい',
      tags: 'clean,invalid_tag,smooth',
      autoSubmit: 'true',
      id: 999,
    });

    expect(sanitized).toEqual({
      name: '獺祭',
      score: 8,
      sentiment: '好み',
      reason: '香りが良い',
      review: 'とても飲みやすい',
      tags: ['clean', 'smooth'],
    });
  });

  it('sanitizeSakeReviewQuery ignores out-of-range or non-integer scores', () => {
    expect(sanitizeSakeReviewQuery({ score: '11' }).score).toBeUndefined();
    expect(sanitizeSakeReviewQuery({ score: '-1' }).score).toBeUndefined();
    expect(sanitizeSakeReviewQuery({ score: '7.5' }).score).toBeUndefined();
    expect(sanitizeSakeReviewQuery({ score: 'abc' }).score).toBeUndefined();
  });

  it('submitReview rejects unauthenticated users without calling API', async () => {
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} });
    const service = TestBed.inject(SakeReviewService);

    await expect(
      service.submitReview({
        name: '獺祭',
        score: 8,
        sentiment: '好み',
        tags: ['clean'],
        reason_summary: '美味しい',
        review: 'すっきり',
      })
    ).rejects.toThrow('ログインしていないユーザはレビューを登録できません。');

    expect(postSpy).not.toHaveBeenCalled();
  });

  it('submitReview posts sanitized payload when logged in', async () => {
    isLoggedInSig.set(true);
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({ data: {} });
    const service = TestBed.inject(SakeReviewService);

    await service.submitReview({
      name: '  新政  ',
      score: 9,
      sentiment: '  華やか ',
      tags: ['fruity', 'not_allowed'],
      reason_summary: 'バランスが良い',
      review: '甘みと酸味',
    });

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy.mock.calls[0][1]).toEqual({
      name: '新政',
      score: 9,
      sentiment: '華やか',
      tags: ['fruity'],
      reason_summary: 'バランスが良い',
      review: '甘みと酸味',
    });
  });
});
