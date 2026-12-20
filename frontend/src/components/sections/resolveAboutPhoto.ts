const croppedPhotoPath = "/arturodev/projects/t1jm2jnko3bxsvwhfk4n.jpg";

export function resolveAboutPhoto(photoUrl?: string): string | undefined {
  return photoUrl?.includes(croppedPhotoPath)
    ? "/images/arturo-portrait.webp"
    : photoUrl;
}
