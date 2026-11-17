import "server-only";
// The Next boundary is retained; the OS worker shares only the Node transport.
export { mailIsConfigured, sendContactEmail } from "./mail-transport";
