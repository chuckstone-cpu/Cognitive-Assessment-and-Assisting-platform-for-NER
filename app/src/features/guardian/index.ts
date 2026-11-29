/**
 * True once a guardian has confirmed step 5 of onboarding.
 * There is no consent record until task A13, so for now the Family card always opens onboarding.
 */
export function hasGuardianConsent(): boolean {
  return false;
}
