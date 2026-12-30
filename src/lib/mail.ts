/** Opens the mailbox, from anywhere on the site. Its detail is what the letter should already say, if anything. */
export const WRITE_EVENT = "contact:write";

export const writeToAce = (text = "") => window.dispatchEvent(new CustomEvent<string>(WRITE_EVENT, { detail: text }));
