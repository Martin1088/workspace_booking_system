import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { DemoBarComponent } from './demo/demo-bar/demo-bar.component';
import { DEMO_MODE } from './demo/demo-mode';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, DemoBarComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.css',
})
export class AppComponent {
  protected readonly demo = inject(DEMO_MODE);
}
