import { Component, Input } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

import { VectorService } from '../../services/vector-service';
import { GeneratedSummary } from './generated-summary/generated-summary';

@Component({
  selector: 'sake-summary',
  imports: [MatCardModule, MatListModule, MatIconModule, MatProgressSpinner],
  templateUrl: './sake-summary.html',
  styleUrl: './sake-summary.css',
})
export class SakeSummary {
  @Input() data: any = null;
  constructor(
    private vectorService: VectorService,
    private dialog: MatDialog,
  ) {}
  isGenerate = false;
  isLoading = false;
  private generatedData: any = null;
  openSummary = () => {
    if(!this.isGenerate){
      this.generateSummary();
    }else{
      this.openDialog();
    }
  }
  private generateSummary = () => {
    this.isLoading = true;
    this.vectorService.getSakeFavoriteVector()
    .then((res: any) => {
      this.generatedData = res.data.result;
    })
    .catch((err: any) => {
      this.generatedData = {summary: err};
    }).finally(() => {
      this.isGenerate = true;
      this.isLoading = false;
      this.openDialog();
    });
  }
  private openDialog = () => {
    this.dialog.open(GeneratedSummary, {
      data: this.generatedData ?? {summary : "none"},
      maxWidth: '95vw',
      maxHeight: '90vh',
    });
  }
}
