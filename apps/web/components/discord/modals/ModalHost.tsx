import { useDiscordApp } from "@/lib/discord-app-context";
import { CreateServerModal } from "./CreateServerModal";
import { InviteModal } from "./InviteModal";
import { CreateChannelModal } from "./CreateChannelModal";
import { ChannelSettingsModal } from "./ChannelSettingsModal";
import { BrowseChannelsModal } from "./BrowseChannelsModal";
import { ProfileModal } from "./ProfileModal";
import { UserPopout } from "./UserPopout";
import { StatusPicker } from "./StatusPicker";
import { EmojiPicker, GifPicker, StickerPicker } from "../pickers/MediaPickers";
import { PinsPopout, InboxPopout, ThreadsPanel, SearchPopout } from "./PinsPopout";
import { QuickSwitcher } from "./QuickSwitcher";
import { CreateGroupDmModal } from "./CreateGroupDmModal";

export function ModalHost() {
  const {
    modal,
    closeModal,
    profileUserId,
    openProfile,
    profilePopout,
    closeProfilePopout,
  } = useDiscordApp();

  return (
    <>
      {modal === "create-server" && <CreateServerModal onClose={closeModal} />}
      {modal === "join-server" && <CreateServerModal onClose={closeModal} startAt="join" />}
      {modal === "invite" && <InviteModal onClose={closeModal} />}
      {modal === "create-channel" && <CreateChannelModal onClose={closeModal} />}
      {modal === "channel-settings" && <ChannelSettingsModal onClose={closeModal} />}
      {modal === "browse-channels" && <BrowseChannelsModal onClose={closeModal} />}
      {modal === "emoji" && <EmojiPicker onClose={closeModal} />}
      {modal === "gif" && <GifPicker onClose={closeModal} />}
      {modal === "sticker" && <StickerPicker onClose={closeModal} />}
      {modal === "pins" && <PinsPopout onClose={closeModal} />}
      {modal === "inbox" && <InboxPopout onClose={closeModal} />}
      {modal === "threads" && <ThreadsPanel onClose={closeModal} />}
      {modal === "quick-switcher" && <QuickSwitcher onClose={closeModal} />}
      {modal === "status" && <StatusPicker onClose={closeModal} />}
      {modal === "search" && <SearchPopout onClose={closeModal} />}
      {modal === "create-group-dm" && <CreateGroupDmModal onClose={closeModal} />}
      {profilePopout ? (
        <UserPopout
          userId={profilePopout.userId}
          anchor={{ x: profilePopout.x, y: profilePopout.y }}
          onClose={closeProfilePopout}
          onViewFull={() => {
            const id = profilePopout.userId;
            closeProfilePopout();
            openProfile(id);
          }}
        />
      ) : null}
      {profileUserId && (
        <ProfileModal userId={profileUserId} onClose={() => openProfile(null)} />
      )}
    </>
  );
}
