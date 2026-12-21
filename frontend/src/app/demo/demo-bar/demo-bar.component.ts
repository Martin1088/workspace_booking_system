import { Component, inject, ChangeDetectionStrategy } from '@angular/core';

import { DEMO_CONTROLS, DemoControls, DemoRole } from '../demo-mode';

/** The banner on every demo page: says what this is, switches role, resets the data. */
@Component({
  selector: 'app-demo-bar',
  standalone: true,
  templateUrl: './demo-bar.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './demo-bar.component.scss',
})
export class DemoBarComponent {
  protected readonly controls = inject(DEMO_CONTROLS) as DemoControls;
  protected readonly roles: DemoRole[] = ['user', 'admin'];

  onRoleChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as DemoRole;
    if (value) this.controls.switchTo(value);
  }
}
