import http from "node:http";
import { URL } from "node:url";
import { createOAuthClient, saveToken, GOOGLE_SCOPES, LOOPBACK_PORT } from "@/lib/google/auth";

/**
 * One-time setup: run `npm run auth:google`, open the printed URL, approve access,
 * and this short-lived local server catches the redirect and saves the token to
 * data/google-token.json (gitignored). See SETUP.md for creating the OAuth client first.
 */
async function main() {
  const client = createOAuthClient();
  const authUrl = client.generateAuthUrl({ access_type: "offline", scope: GOOGLE_SCOPES, prompt: "consent" });

  console.log("\nOpen this URL in your browser and approve access:\n");
  console.log(authUrl);
  console.log(`\nWaiting for the redirect on http://127.0.0.1:${LOOPBACK_PORT}/oauth2callback ...\n`);

  const code = await new Promise<string>((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url ?? "", `http://127.0.0.1:${LOOPBACK_PORT}`);
      const code = url.searchParams.get("code");
      const error = url.searchParams.get("error");
      res.end(error ? "Authorization failed — you can close this tab." : "Authorized! You can close this tab and return to the terminal.");
      server.close();
      if (error) reject(new Error(error));
      else if (code) resolve(code);
      else reject(new Error("No code or error in callback"));
    });
    server.listen(LOOPBACK_PORT);
  });

  const { tokens } = await client.getToken(code);
  saveToken(tokens);
  console.log("\nSaved Google credentials to data/google-token.json. Turn off mock mode in Settings to use them.");
}

main().catch((err) => {
  console.error("\nGoogle auth failed:", err.message);
  process.exit(1);
});
