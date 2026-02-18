import { ProjectRepository } from "../repo";

export class RemoveQrUseCase {
    constructor(private projectRepository: ProjectRepository) { }

    async execute(label: string): Promise<void> {
        return this.projectRepository.removeQrCodeByLabel(label);
    }
}