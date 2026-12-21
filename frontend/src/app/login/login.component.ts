import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { DEMO_CONTROLS, DemoRole } from '../demo/demo-mode';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [ CommonModule, FormsModule, RouterModule ],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  email: string = '';
  password: string = '';
  isDisabled = true;
  defaultLogin = false;
  /** Set only in the demo build: the role picker replaces the real sign-in. */
  protected readonly demo = inject(DEMO_CONTROLS);
  protected readonly demoRoles: DemoRole[] = ['user', 'admin'];

  constructor(private authService: AuthService) {
  }

  async onLogin() {
    await this.authService.requestLogin(this.email, this.password);
  }
  async onOAuthLogin() {
    let url = await this.authService.requestOAuthLogin();
    window.location.href = url;
  }
}
