// The tests empty this database, so it has to be a local one that is made for them.
const uri =
  process.env.MONGODB_TEST_URI ||
  "mongodb://localhost:27017/gdgcloudhanoi_test_h4?replicaSet=rs0&retryWrites=false";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/gdgcloudhanoi_test\w*(\?|$)/.test(uri)) {
  throw new Error("MONGODB_TEST_URI must be a local database named gdgcloudhanoi_test...");
}
process.env.MONGODB_URI = uri;
