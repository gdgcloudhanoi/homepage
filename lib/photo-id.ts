// UUID v7 in lower case, as the database stores it. Anything else is not a photo, so it is turned
// away without a query.
const photoId = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export const isPhotoId = (value: string) => photoId.test(value);
