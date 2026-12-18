import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// No ISR or on-demand revalidation is used, so the prerendered cache is served
// from the static assets bundle and needs no R2/KV bucket.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
