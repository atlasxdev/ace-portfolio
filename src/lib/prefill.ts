/** Puts words in the contact form's message, from anywhere on the site. The form listens for this event. */
export const PREFILL_EVENT = "contact:prefill";

export const prefillMessage = (text: string) => {
  window.dispatchEvent(new CustomEvent<string>(PREFILL_EVENT, { detail: text }));
};
