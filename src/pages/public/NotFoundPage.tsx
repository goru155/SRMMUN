import { RouteStubPage } from '@/components/common/RouteStubPage';

export function NotFoundPage() {
  return (
    <RouteStubPage
      title="Page Not Found"
      routePath="*"
      milestone="404"
      description="The page you requested does not exist."
      nextLinks={[{ label: 'Back to Home', to: '/' }]}
    />
  );
}
