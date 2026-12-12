import { Injectable, computed, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, user, User } from '@angular/fire/auth';
import { Observable, map } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  public readonly user$: Observable<User | null>;
  public readonly currentUser: Signal<User | null>;
  public readonly isLoggedIn: Signal<boolean>;
  public readonly authReady: Signal<boolean>;

  constructor(private auth: Auth) {
    this.user$ = user(this.auth);
    this.currentUser = toSignal(this.user$, { initialValue: null });
    this.isLoggedIn = computed(() => !!this.currentUser());
    // Firebase Auth の初回状態復元が完了するまでローディング判定に利用する
    this.authReady = toSignal(this.user$.pipe(map(() => true)), { initialValue: false });
  }

  isLogin(){
    return this.isLoggedIn();
  }

  getCurrentUser(){
    return this.currentUser();
  }

  async getIdToken(): Promise<string | null> {
    const current = this.currentUser();
    if (!current) {
      return null;
    }
    return current.getIdToken();
  }

  async login() {
    await signInWithPopup(this.auth, new GoogleAuthProvider());
  }

  logout() {
    return signOut(this.auth);
  }
}
