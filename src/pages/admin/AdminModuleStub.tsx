import { RouteStubPage } from '@/components/common/RouteStubPage';

export interface AdminModuleStubProps {
  title: string;
  routePath: string;
  description: string;
}

export function AdminModuleStub({
  title,
  routePath,
  description,
}: AdminModuleStubProps) {
  return (
    <RouteStubPage
      title={title}
      routePath={routePath}
      milestone="Milestone 1 Shell — Full Module in Milestone 6"
      description={description}
    />
  );
}
