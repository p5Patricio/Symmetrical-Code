export const WHATSAPP_URL = 'https://wa.me/524737374224';
export const CONTACT_EMAIL = 'contacto@symmetricalcode.com';

/** Opens the chat with a message already written. */
export const whatsappUrl = (message: string) => `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
