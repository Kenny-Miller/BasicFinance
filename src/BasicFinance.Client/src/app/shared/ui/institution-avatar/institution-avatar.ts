import { Component, computed, input, linkedSignal } from '@angular/core';

@Component({
  selector: 'app-institution-avatar',
  imports: [],
  templateUrl: './institution-avatar.html',
  styleUrl: './institution-avatar.css',
})
export class InstitutionAvatar {
  readonly name = input.required<string>();

  /** The institution's logo; the initials show when it is missing or fails to load. */
  readonly logoUrl = input<string | null | undefined>();

  /** Whether the logo has loaded successfully. */
  protected readonly logoLoaded = linkedSignal({ source: this.logoUrl, computation: () => true });

  /** The initials to display when the logo is missing or fails to load. */
  protected readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(word => word[0]?.toUpperCase() ?? '')
      .join(''),
  );
}
