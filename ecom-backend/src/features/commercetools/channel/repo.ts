import type { ChannelListResponse } from "./model";

export interface ChannelRepository {
  getChannelList(req?: any): Promise<ChannelListResponse>;
}
