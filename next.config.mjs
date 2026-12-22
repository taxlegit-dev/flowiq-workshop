/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // Old addresses still in use on the live site: the Agent page moved from /agent to /, and the sign-in page from
  // / to /login (links like /?product=bi keep their product).
  async redirects() {
    return [
      { source: "/agent", destination: "/", permanent: false },
      { source: "/", has: [{ type: "query", key: "product" }], destination: "/login", permanent: false },
    ];
  },
};
