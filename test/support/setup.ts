// The tests empty this database, so it has to be a local one that is made for them.
const uri =
  process.env.MONGODB_TEST_URI ||
  "mongodb://localhost:27017/gdgcloudhanoi_test_homepage?replicaSet=rs0&retryWrites=false";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/gdgcloudhanoi_test\w*(\?|$)/.test(uri)) {
  throw new Error("MONGODB_TEST_URI must be a local database named gdgcloudhanoi_test...");
}
process.env.MONGODB_URI = uri;

// Only a fake mail server of a test may ever be reached, and no test may depend on the shell.
for (const name of Object.keys(process.env)) {
  if (/^(SMTP_|TICKET_|REGISTRATION_|TRUSTED_PROXIES)/.test(name)) delete process.env[name];
}
