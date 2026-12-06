import { Component, Inject, Optional } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

@Component({
  selector: 'sake-generated-summary',
  imports: [CommonModule, MatCardModule, MatListModule, MatIconModule, MatDialogModule],
  templateUrl: './generated-summary.html',
  styleUrl: './generated-summary.css',
})
export class GeneratedSummary {
  constructor(
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any = null
  ) {}

  get result() {
    return this.data?.result ?? this.data;
  }

  isArray(val: any): boolean {
    return Array.isArray(val);
  }

  isObject(val: any): boolean {
    return val !== null && typeof val === 'object' && !Array.isArray(val);
  }
}

