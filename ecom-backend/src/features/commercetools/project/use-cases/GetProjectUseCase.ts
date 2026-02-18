import type { ProjectRepository } from "../repo";
import type { Project } from "../model";

export class GetProjectUseCase {
  constructor(private projectRepository: ProjectRepository) {}

  async execute(req?: any): Promise<Project> {
    return this.projectRepository.getProject(req);
  }
}
