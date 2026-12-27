import React from 'react';
import {
  Building2,
  CloudRain,
  Construction,
  Droplets,
  Footprints,
  Lightbulb,
  Signpost,
  Trash2,
  Trees,
} from 'lucide-react';
import { ServiceCategoryMeta } from '../types/civic';

export const ServiceCategoryIcon: React.FC<{
  iconName: ServiceCategoryMeta['iconName'];
  className?: string;
}> = ({ iconName, className = 'h-5 w-5' }) => {
  switch (iconName) {
    case 'Lightbulb':
      return <Lightbulb className={className} />;
    case 'Construction':
      return <Construction className={className} />;
    case 'CloudRain':
      return <CloudRain className={className} />;
    case 'Droplets':
      return <Droplets className={className} />;
    case 'Trash2':
      return <Trash2 className={className} />;
    case 'Trees':
      return <Trees className={className} />;
    case 'Footprints':
      return <Footprints className={className} />;
    case 'Signpost':
      return <Signpost className={className} />;
    case 'Building2':
    default:
      return <Building2 className={className} />;
  }
};
