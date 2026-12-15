// Fælles opsætning til browsertestene.
import { existsSync, readdirSync } from "node:fs";

// Playwrights browser ligger et sted under /opt/pw-browsers, og mappenavnet
// bærer et versionsnummer, der skifter. Den skal FINDES og ikke skrives af:
// en hårdkodet sti holdt præcis til næste gang maskinen blev bygget.
export function findChromium() {
  const rod = "/opt/pw-browsers";
  if (!existsSync(rod)) return undefined;
  for (const mappe of readdirSync(rod)) {
    for (const sti of ["chrome-linux64/chrome", "chrome-linux/chrome"]) {
      const fuld = `${rod}/${mappe}/${sti}`;
      if (existsSync(fuld)) return fuld;
    }
  }
  return undefined;   // lad playwright selv lede
}

export const REF  = "mohrmjirotuabsjppank";
export const BASE = process.env.RVK_BASE || "http://127.0.0.1:4192";

// Et svar fra PostgREST, som appen tror på.
export const svar = (route, krop, status = 200) =>
  route.fulfill({
    status, contentType: "application/json",
    headers: { "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" },
    body: JSON.stringify(krop),
  });

// PostgREST svarer 406 med PGRST116, når .maybeSingle() ikke finder noget.
// Uden det ville en stub give [] tilbage, og [] er sandt i JavaScript.
export const ingenRaekke = (route) =>
  route.fulfill({ status: 406, contentType: "application/json",
    headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ code: "PGRST116", message: "ingen rækker" }) });

// En gyldig session i localStorage, så appen starter som logget ind.
export const loginSom = (page, id, email = "test@rvk.dk") =>
  page.addInitScript(([ref, uid, mail]) => {
    localStorage.setItem(`sb-${ref}-auth-token`, JSON.stringify({
      access_token: "stub.token.stub", token_type: "bearer", expires_in: 3600,
      expires_at: 4102444800, refresh_token: "stub-refresh",
      user: { id: uid, email: mail, aud: "authenticated", role: "authenticated",
              app_metadata: {}, user_metadata: {} },
    }));
  }, [REF, id, email]);
