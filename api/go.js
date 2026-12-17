// Redirects /go/<app> to the live app URL held in an environment variable.
// Routed by vercel.json: /go/:app -> /api/go?app=:app
// Destinations come only from env (or the defaults below), never from the request,
// so this cannot be used as an open redirect.

const TARGETS = {
  match: {
    env: "MATCH_APP_URL",
    live: "https://match.bryndeli.app",
    fallback: "/carers",
  },
  // TODO: set CIRCLE_APP_URL in Vercel once the Circle app has a live address.
  circle: {
    env: "CIRCLE_APP_URL",
    fallback: "/circle#waitlist",
  },
  // TODO: set COMPANION_APP_URL in Vercel once the Companion app address is confirmed.
  companion: {
    env: "COMPANION_APP_URL",
    fallback: "/",
  },
  // Carer sign up: CARER_SIGNUP_URL if set, otherwise the Match app.
  "carer-signup": {
    env: "CARER_SIGNUP_URL",
    alt: "MATCH_APP_URL",
    live: "https://match.bryndeli.app",
    fallback: "/carers",
  },
};

function httpsUrl(value) {
  try {
    const url = new URL(String(value || "").trim());
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

module.exports = (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const requested = new URL(req.url, "https://bryndeli.co.uk");
  const target = TARGETS[requested.searchParams.get("app")];
  if (!target) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const destination = httpsUrl(process.env[target.env]) ||
    (target.alt && httpsUrl(process.env[target.alt])) ||
    httpsUrl(target.live);
  let location = target.fallback;
  if (destination) {
    // Pass campaign tags through, but never the routing parameter.
    for (const [key, value] of requested.searchParams) {
      if (key !== "app") destination.searchParams.set(key, value);
    }
    location = destination.toString();
  }
  res.statusCode = 302;
  res.setHeader("Location", location);
  res.end();
};
