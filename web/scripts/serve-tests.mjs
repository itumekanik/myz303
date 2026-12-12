import { serve } from "./serve.mjs";

// Keep the preview in the runner process. Windows shells can otherwise retain a
// listening child after all the tests have finished. Never reuse a stale preview.
export default async function setup({ metadata: { site, port } }) {
  const server = await serve(site, port);
  return () =>
    new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
      server.closeAllConnections();
    });
}
