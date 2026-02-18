import type { ChannelRepository } from "../repo";
import type { ChannelListResponse } from "../model";

export class GetChannelListUseCase {
  constructor(private channelRepository: ChannelRepository) {}

  async execute(req?: any): Promise<ChannelListResponse> {
    return this.channelRepository.getChannelList(req);
  }
}
