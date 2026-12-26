import { photosPage } from "@/content/photos";

// Shared by the metadata and the viewer, which changes the title without a navigation.
export const photoTitle = (photo?: { caption: string }) =>
  photo ? `Ảnh ${photo.caption}` : photosPage.title;
