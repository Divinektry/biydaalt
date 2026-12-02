import 'dotenv/config';
export const env = {
  port: Number(process.env.PORT || 4000),
  isProd: process.env.NODE_ENV === 'production',
  jwtSecret: process.env.JWT_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  dbPath: process.env.DB_PATH || './data/aquapure.db',
};
if (!env.jwtSecret || env.jwtSecret.length < 32) {
  throw new Error('server/.env дотор JWT_SECRET (32+ тэмдэгт) заавал тохируулна уу.');
}
