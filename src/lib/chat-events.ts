/** Dispatched by whatever opens the chat: the header, Ag on the jeepney, a blog
 *  post. Lives here, not in chatbot.tsx, so importing it doesn't pull the whole
 *  chat into the page. */
export const OPEN_CHAT_EVENT = "ag:open-chat";
