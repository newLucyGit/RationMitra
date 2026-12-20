import ApplicationDetails from "./components/application-details";

export const instant = false;

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ApplicationDetails applicationId={id} />;
}