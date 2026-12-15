
import { Suspense } from "react";
import CourseDetails from "../../../components/CourseDetails";

function CourseDetailsFallback() {
  return (
    <main className="course-details-page">
      <p>Loading course page...</p>
    </main>
  );
}

async function CourseDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <CourseDetails courseId={id} />;
}

export default function CourseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<CourseDetailsFallback />}>
      <CourseDetailsContent params={params} />
    </Suspense>
  );
}
