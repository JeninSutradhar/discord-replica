import { ServerSettingsLayout } from "@/components/discord/settings/ServerSettingsLayout";

type Props = {
  params: Promise<{ serverId: string; section: string }>;
};

export default async function ServerSettingsPage({ params }: Props) {
  const { serverId, section } = await params;
  return <ServerSettingsLayout serverId={serverId} section={section} />;
}
