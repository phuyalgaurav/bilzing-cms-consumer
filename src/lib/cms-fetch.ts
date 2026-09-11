// All server-side CMS requests go through this boundary. Mock mode never falls
// through to the network, even for an unknown resource or disabled capability.
export async function cmsFetch(url: string, init?: RequestInit & { next?: { revalidate?: number; tags?: string[] } }) {
  if (process.env.CMS_MOCK_MODE === "true") {
    const { mockFetch } = await import("./mock/backend");
    return mockFetch(url, init);
  }
  return fetch(url, init);
}
