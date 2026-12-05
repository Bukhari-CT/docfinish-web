import type { Metadata } from "next";
import { ProjectsContainer } from "@/containers/ProjectsContainer";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return <ProjectsContainer />;
}
