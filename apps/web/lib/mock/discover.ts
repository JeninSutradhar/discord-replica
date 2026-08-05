export type DiscoverServer = {
  id: string;
  name: string;
  description: string;
  members: string;
  online: string;
  icon: string;
  banner: string;
  tags: string[];
};

/** Empty until discover is backed by API. No mock seed. */
export const discoverServers: DiscoverServer[] = [];
