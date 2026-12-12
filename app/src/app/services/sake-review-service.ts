import { Injectable } from '@angular/core';
import axios from 'axios';
import * as taste from '../../resources/taste.json';
import { environment } from '../../environments/environment';
import { AuthService } from './auth-service';

export interface SakeTagOption {
  value: string;
  label: string;
}

export interface SakeReviewPayload {
  name: string;
  score: number;
  sentiment: string;
  tags: string[];
  reason_summary: string;
  review: string;
}

export interface SakeReviewInitialValues {
  name: string;
  score: number;
  sentiment: string;
  tags: string[];
  reason: string;
  review: string;
}

export interface SakeReviewViewData {
  records: any[];
  tagOptions: SakeTagOption[];
  sentiments: string[];
}

export const SAKE_REVIEW_LIMITS = {
  nameMaxLength: 100,
  sentimentMaxLength: 50,
  reasonMaxLength: 500,
  reviewMaxLength: 2000,
  scoreMin: 0,
  scoreMax: 10,
} as const;

const TASTE_MAP: Record<string, string> = Object.entries(taste).reduce<Record<string, string>>(
  (acc, [key, value]) => {
    if (key !== 'default' && typeof value === 'string') {
      acc[key] = value;
    }
    return acc;
  },
  {}
);

/**
 * 制御文字（改行・タブ以外）を除去し、最大文字数で切り詰める。
 */
function sanitizeText(value: unknown, maxLength: number, allowNewlines = false): string {
  if (typeof value !== 'string') {
    return '';
  }
  const controlPattern = allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  return value.replace(controlPattern, '').trim().slice(0, maxLength);
}

/**
 * 許可されたタグキー（taste.json に存在するもの）のみを重複排除して返す。
 */
export function filterValidTags(rawTags: unknown): string[] {
  const list = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === 'string'
      ? rawTags.split(',')
      : [];

  const validSet = new Set<string>();
  for (const item of list) {
    if (typeof item === 'string') {
      const normalized = item.trim();
      if (normalized && Object.prototype.hasOwnProperty.call(TASTE_MAP, normalized)) {
        validSet.add(normalized);
      }
    }
  }
  return Array.from(validSet);
}

/**
 * 外部から渡されたクエリパラメータ等を検証・サニタイズし、安全な初期値へ変換する。
 * 許可されていないキーや範囲外の値は破棄する。
 */
export function sanitizeSakeReviewQuery(
  params: Record<string, unknown>
): Partial<SakeReviewInitialValues> {
  const result: Partial<SakeReviewInitialValues> = {};

  if (typeof params['name'] === 'string') {
    const name = sanitizeText(params['name'], SAKE_REVIEW_LIMITS.nameMaxLength);
    if (name) {
      result.name = name;
    }
  }

  if (params['score'] !== undefined && params['score'] !== null && params['score'] !== '') {
    const num = Number(params['score']);
    if (
      Number.isInteger(num) &&
      num >= SAKE_REVIEW_LIMITS.scoreMin &&
      num <= SAKE_REVIEW_LIMITS.scoreMax
    ) {
      result.score = num;
    }
  }

  if (typeof params['sentiment'] === 'string') {
    const sentiment = sanitizeText(params['sentiment'], SAKE_REVIEW_LIMITS.sentimentMaxLength);
    if (sentiment) {
      result.sentiment = sentiment;
    }
  }

  if (typeof params['reason'] === 'string') {
    const reason = sanitizeText(params['reason'], SAKE_REVIEW_LIMITS.reasonMaxLength, true);
    if (reason) {
      result.reason = reason;
    }
  }

  if (typeof params['review'] === 'string') {
    const review = sanitizeText(params['review'], SAKE_REVIEW_LIMITS.reviewMaxLength, true);
    if (review) {
      result.review = review;
    }
  }

  if (params['tags'] !== undefined) {
    const tags = filterValidTags(params['tags']);
    if (tags.length > 0) {
      result.tags = tags;
    }
  }

  return result;
}

@Injectable({
  providedIn: 'root',
})
export class SakeReviewService {
  constructor(private authService: AuthService) {}

  /**
   * taste.json で定義されたすべての有効タグ選択肢を返す。
   */
  getDefaultTagOptions(): SakeTagOption[] {
    return Object.entries(TASTE_MAP).map(([value, label]) => ({ value, label }));
  }

  /**
   * 既存のレビューおよび選択肢候補を取得する。
   */
  async fetchReviewData(): Promise<SakeReviewViewData> {
    const res = await axios.get(`${environment.apiBaseUrl}/ext_api/api/vector/review`);
    const records = Array.isArray(res.data) ? res.data : [];

    const discoveredTags = new Set<string>();
    const discoveredSentiments = new Set<string>();

    for (const item of records) {
      if (typeof item?.tags === 'string') {
        try {
          const parsed = JSON.parse(item.tags);
          for (const tag of filterValidTags(parsed)) {
            discoveredTags.add(tag);
          }
        } catch {
          // 不正なJSON文字列は無視して処理を継続する
        }
      } else if (Array.isArray(item?.tags)) {
        for (const tag of filterValidTags(item.tags)) {
          discoveredTags.add(tag);
        }
      }

      if (typeof item?.sentiment === 'string' && item.sentiment.trim()) {
        discoveredSentiments.add(item.sentiment.trim());
      }
    }

    // taste.json の全定義を含めつつ、既存データとの整合性を保つ
    const defaultOptions = this.getDefaultTagOptions();
    const tagOptions =
      defaultOptions.length > 0
        ? defaultOptions
        : Array.from(discoveredTags).map((value) => ({
            value,
            label: TASTE_MAP[value] ?? value,
          }));

    return {
      records,
      tagOptions,
      sentiments: Array.from(discoveredSentiments),
    };
  }

  /**
   * 入力を検証・正規化したうえでレビューを送信する。
   * 未ログイン状態では実行を拒否する。
   */
  async submitReview(raw: SakeReviewPayload): Promise<void> {
    if (!this.authService.isLoggedIn()) {
      throw new Error('ログインしていないユーザはレビューを登録できません。');
    }

    const name = sanitizeText(raw.name, SAKE_REVIEW_LIMITS.nameMaxLength);
    if (!name) {
      throw new Error('銘柄名は必須です。');
    }

    const score = Number(raw.score);
    if (
      !Number.isInteger(score) ||
      score < SAKE_REVIEW_LIMITS.scoreMin ||
      score > SAKE_REVIEW_LIMITS.scoreMax
    ) {
      throw new Error('スコアは0〜10の整数で入力してください。');
    }

    const payload: SakeReviewPayload = {
      name,
      score,
      sentiment: sanitizeText(raw.sentiment, SAKE_REVIEW_LIMITS.sentimentMaxLength),
      tags: filterValidTags(raw.tags),
      reason_summary: sanitizeText(raw.reason_summary, SAKE_REVIEW_LIMITS.reasonMaxLength, true),
      review: sanitizeText(raw.review, SAKE_REVIEW_LIMITS.reviewMaxLength, true),
    };

    await axios.post(`${environment.apiBaseUrl}/ext_api/api/vector/review`, payload);
  }

  /**
   * レビューを削除する。未ログイン状態では実行を拒否する。
   */
  async deleteReview(id: number): Promise<void> {
    if (!this.authService.isLoggedIn()) {
      throw new Error('ログインしていないユーザはレビューを削除できません。');
    }

    await axios.delete(`${environment.apiBaseUrl}/ext_api/api/vector/review/${id}`);
  }
}
