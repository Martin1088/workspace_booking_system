import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-loading-modal',
  standalone: true,
  imports: [],
  templateUrl: './loading-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './loading-modal.component.css',
})
export class LoadingModalComponent {
  @Input() message: string = 'Prossessing your request ...';
}
