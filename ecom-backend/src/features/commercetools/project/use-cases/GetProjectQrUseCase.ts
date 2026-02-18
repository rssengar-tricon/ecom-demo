import { ProjectRepository } from "../repo";

export class GetProjectQrUseCase {
    constructor(private projectRepository: ProjectRepository) { }

    async execute(categoryId?: string): Promise<void> {
        return this.projectRepository.getProjectQr(categoryId);
    }
}
