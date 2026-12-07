interface Config {
  port: number;
  nodeEnv: string;
  database: {
    url: string;
  };
  ws: {
    notificationInterval: number;
  };
  oauth: {
    google: {
      clientId: string;
      clientSecret: string;
      redirectUri: string;
    };
    github: {
      clientId: string;
      clientSecret: string;
      redirectUri: string;
    };
  };
}

const defaults: Config = require('./default.json');

export const config: Config = {
  ...defaults,
  port: parseInt(process.env.PORT || String(defaults.port)),
  nodeEnv: process.env.NODE_ENV || defaults.nodeEnv,
  database: {
    url: process.env.DATABASE_URL || defaults.database.url,
  },
  ws: {
    notificationInterval: parseInt(
      process.env.WS_NOTIFICATION_INTERVAL || String(defaults.ws.notificationInterval)
    ),
  },
  oauth: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      redirectUri: process.env.GOOGLE_REDIRECT_URI || '',
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
      redirectUri: process.env.GITHUB_REDIRECT_URI || '',
    },
  },
};

export default config;
