/** Dispatched by whatever opens the chat: the header, Ag on the jeepney, a blog
 *  post. Lives here, not in chatbot.tsx, so importing it doesn't pull the whole
 *  chat into the page. Its detail is a question to ask straight away, if any. */
export const OPEN_CHAT_EVENT = "ag:open-chat";

export const openChat = (question = "") =>
  window.dispatchEvent(new CustomEvent<string>(OPEN_CHAT_EVENT, { detail: question }));

export const questionIn = (e: Event) => (e as CustomEvent<string | null>).detail ?? "";
