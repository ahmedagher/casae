import type { Property } from '@/types/properties';
import { PropertyCard } from './PropertyCard';

interface PropertiesGridProps {
  properties: Property[];
}

/**
 * Server component that renders a grid of property cards.
 * Handles empty state display.
 */
export function PropertiesGrid({ properties }: PropertiesGridProps) {
  if (properties.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No properties found.</p>
        <p className="text-sm text-gray-400 mt-2">
          No properties found.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {properties.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
}

