const PING_CLIENT_ID = process.env.REACT_APP_PING_CLIENT_ID;
const PING_CLIENT_SECRET = process.env.REACT_APP_PING_CLIENT_SECRET;
const PING_DISCOVERY_URL = 'https://stage-identity.informa.com/am/oauth2/.well-known/openid-configuration';
const PING_AUTH_URL = 'https://stage-identity.informa.com/am/oauth2/authorize';
const PING_TOKEN_URL = 'https://stage-identity.informa.com/am/oauth2/access_token';
const PING_INTROSPECT_URL = 'https://stage-identity.informa.com/am/oauth2/introspect';
const PING_REDIRECT_URI = process.env.REACT_APP_PING_REDIRECT_URI;
// const PING_SCOPES = process.env.REACT_APP_SCOPES;

export default {
  clientId: PING_CLIENT_ID,
  clientSecret: PING_CLIENT_SECRET,
  discoveryUrl: PING_DISCOVERY_URL,
  authorizationEndpoint: PING_AUTH_URL,
  tokenEndpoint: PING_TOKEN_URL,
  introspectEndpoint: PING_INTROSPECT_URL,
  scopes: "manage_project:informa-commerce ar:r:profiles",
  redirectUri: PING_REDIRECT_URI,
};