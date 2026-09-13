import type { PlaceDetailView } from "@/types/api/place";

export function PlaceJsonLd({ place }: { place: PlaceDetailView }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: place.name,
    description: place.shortDescription || place.description,
    image: place.coverImageUrl ? [place.coverImageUrl] : undefined,
    telephone: place.phone || undefined,
    url: place.website || undefined,
    geo: {
      "@type": "GeoCoordinates",
      latitude: place.latitude,
      longitude: place.longitude,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: place.address || undefined,
      addressLocality: "Damietta",
      addressRegion: "Damietta Governorate",
      addressCountry: "EG",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
