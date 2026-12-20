import { Component, ChangeDetectionStrategy } from '@angular/core';

import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

@Component({
  standalone: true,
  selector: 'app-login',
  imports: [FormsModule, RouterModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  email: string = '';
  password: string = '';
  isDisabled = true;
  defaultLogin = false;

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
