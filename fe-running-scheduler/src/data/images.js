import { apiUrl, request } from "./http";

// URL for <img src>, undefined without an image
export const getImageUrl = (imageId) =>
  imageId ? apiUrl(`/images/${imageId}`) : undefined;

// Returns the id of the new image
export const uploadImage = async (file, name) => {
  const body = new FormData();
  body.append("image", file);
  body.append("name", name);
  const { id } = await request("/images", { method: "POST", body });
  return id;
};
