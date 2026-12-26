import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const TYPE_SPEED_MS = 60;
const BACK_SPEED_MS = 60;
const PAUSE_AFTER_TYPE_MS = 1500;
const PAUSE_AFTER_ERASE_MS = 300;

type Phase = 'typing' | 'erasing';

function commonPrefixLength(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

// Signal-driven replacement for ngx-typed-js (a few dozen lines instead of a
// third-party dependency). typed.js calls getComputedStyle() and otherwise
// assumes a real browser, which throws under Domino during server-side
// prerendering - this component sidesteps that entirely by only ever
// starting the animation loop client-side, and shows the first string
// statically everywhere else (SSR, and prefers-reduced-motion).
@Component({
  selector: 'app-typewriter',
  standalone: true,
  template: `<h3 class="typing">{{ text() }}</h3>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypewriterComponent implements OnInit {
  // Read once in ngOnInit (guaranteed to see the bound value, with no effect()
  // delay on the very first paint of the static fallback text). If the
  // parent later binds different strings (the language was switched), the
  // effect below restarts the animation with them.
  readonly strings = input<string[]>([]);

  readonly text = signal('');

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private timer: ReturnType<typeof setTimeout> | undefined;

  private started = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));

    effect(() => {
      const strings = this.strings();
      if (!this.started) return;
      this.start(strings);
    });
  }

  ngOnInit(): void {
    this.started = true;
    this.start(this.strings());
  }

  private start(strings: string[]): void {
    clearTimeout(this.timer);
    if (!strings.length) {
      return;
    }

    const prefersReducedMotion =
      this.isBrowser &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (this.isBrowser && !prefersReducedMotion) {
      // Types the first string out from empty, same as typed.js did.
      this.step(strings, 0, 0, 'typing');
    } else {
      // No animation runs during SSR (Domino has no getComputedStyle-backed
      // layout to type into) or when the visitor prefers reduced motion -
      // show the first string statically instead.
      this.text.set(strings[0]);
    }
  }

  private step(
    strings: string[],
    stringIndex: number,
    charIndex: number,
    phase: Phase,
  ): void {
    const full = strings[stringIndex];

    if (phase === 'typing') {
      this.text.set(full.slice(0, charIndex));
      this.timer =
        charIndex < full.length
          ? setTimeout(
              () => this.step(strings, stringIndex, charIndex + 1, 'typing'),
              TYPE_SPEED_MS,
            )
          : setTimeout(
              () => this.step(strings, stringIndex, full.length, 'erasing'),
              PAUSE_AFTER_TYPE_MS,
            );
      return;
    }

    this.text.set(full.slice(0, charIndex));
    // Only erase back to what the next string shares with this one ("I am a "
    // / "我是一名"), then type on from there instead of retyping the prefix.
    const nextIndex = (stringIndex + 1) % strings.length;
    const keep =
      nextIndex === stringIndex
        ? 0
        : commonPrefixLength(full, strings[nextIndex]);
    if (charIndex > keep) {
      this.timer = setTimeout(
        () => this.step(strings, stringIndex, charIndex - 1, 'erasing'),
        BACK_SPEED_MS,
      );
    } else {
      this.timer = setTimeout(
        () => this.step(strings, nextIndex, keep, 'typing'),
        PAUSE_AFTER_ERASE_MS,
      );
    }
  }
}
