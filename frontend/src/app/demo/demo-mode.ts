import { InjectionToken, Signal } from '@angular/core';

/** The two people the demo can be looked at as. Replaces the real sign-in. */
export type DemoRole = 'user' | 'admin';

/**
 * True only in the `demo` build configuration, where `app.config.demo.ts`
 * overrides it. Every other build gets `false` from the default factory, so
 * nothing outside the demo has to know it exists.
 */
export const DEMO_MODE = new InjectionToken<boolean>('DEMO_MODE', {
  providedIn: 'root',
  factory: () => false,
});

/** What the demo bar and the login page may do. Implemented in the demo build only. */
export interface DemoControls {
  /** `null` until the visitor has picked a role on the login page. */
  readonly role: Signal<DemoRole | null>;
  /** The seeded person behind each role, by name only. */
  readonly people: Readonly<Record<DemoRole, { readonly name: string }>>;
  /** Switches the active person and lands on that role's start page. */
  switchTo(role: DemoRole): void;
  /** Back to the seed data and the login page. */
  reset(): void;
}

/**
 * Null in every build but `demo`. This token keeps the seed data out of the
 * production bundle: the demo bar is compiled into every build, but it only
 * sees this token, never `DemoDb`, which only `app.config.demo.ts` reaches.
 */
export const DEMO_CONTROLS = new InjectionToken<DemoControls | null>('DEMO_CONTROLS', {
  providedIn: 'root',
  factory: () => null,
});
