import { type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import CatalogPage from '../catalog/CatalogPage';
import CatalogPlaceholder from './CatalogPlaceholder';
import { isMediaType } from './AppShell';

function CatalogSurfaceRoute(): ReactNode {
  const { mediaType } = useParams<{ mediaType: string }>();
  if (isMediaType(mediaType)) {
    return <CatalogPage key={mediaType} mediaType={mediaType} />;
  }
  return <CatalogPlaceholder />;
}

export default CatalogSurfaceRoute;
